/* Fighter model: attributes (1-99), styles, generation, and how a fighter
   grows toward potential and falls off after the age cliff. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { clamp } = BX;

  const GROUPS = {
    Physical: { speed: 'Speed', strength: 'Strength', stamina: 'Stamina', reflexes: 'Reflexes', body: 'Body', chin: 'Chin', cutRes: 'Cut resistance' },
    Technical: { jab: 'Jab', power: 'Power punching', footwork: 'Footwork', defense: 'Defense', inside: 'Inside fighting', counter: 'Counter punching' },
    Mental: { iq: 'Ring IQ', workRate: 'Work rate', heart: 'Heart', aggression: 'Aggression', recovery: 'Recovery' },
  };
  const KEYS = Object.values(GROUPS).flatMap((g) => Object.keys(g));

  /* Arms go with the body: from 10 cm shorter than a man is tall to 16 cm longer. */
  const reachRange = (height) => [height - 10, height + 16];
  const fitReach = (height, reach) => { const [lo, hi] = reachRange(height); return Math.max(lo, Math.min(hi, reach)); };

  /* Aggression is a tendency, not a quality, so it stays out of the overall. */
  const OVR_W = { speed: 1.2, strength: 1, stamina: 1.1, reflexes: 1.1, body: 0.6, chin: 0.8, cutRes: 0.2, jab: 1, power: 1.1, footwork: 1, defense: 1.3, inside: 0.9, counter: 0.7, iq: 1.1, workRate: 0.9, heart: 0.5, aggression: 0, recovery: 0.7 };
  const OVR_SUM = Object.values(OVR_W).reduce((a, b) => a + b, 0);

  /* power: how much harder punches land relative to what a chin can take. */
  const WEIGHTS = [
    { name: 'Flyweight', lb: 112, power: 0.82, reach: 165, height: 165 },
    { name: 'Bantamweight', lb: 118, power: 0.85, reach: 168, height: 168 },
    { name: 'Featherweight', lb: 126, power: 0.88, reach: 172, height: 171 },
    { name: 'Lightweight', lb: 135, power: 0.92, reach: 175, height: 174 },
    { name: 'Welterweight', lb: 147, power: 0.97, reach: 181, height: 178 },
    { name: 'Middleweight', lb: 160, power: 1.01, reach: 185, height: 182 },
    { name: 'Light heavyweight', lb: 175, power: 1.05, reach: 189, height: 185 },
    { name: 'Cruiserweight', lb: 200, power: 1.09, reach: 192, height: 188 },
    { name: 'Heavyweight', lb: 240, open: true, power: 1.15, reach: 198, height: 193 },
  ];

  /* Weigh-in and rehydration. `walk` is what he weighs in training camp, in lb.
     He boils down to the limit, then puts most of it back before the bell.
     fight  what he weighs in the ring
     ratio  that weight against a typical man in the division on fight night
     drain  0 = fresh, 1 = badly dried out. Small cuts are free, big ones are not */
  /* band: a combined class, { ref: the division it is built round, lb: its top limit or null }. */
  function scales(f, sameDay, band) {
    if (band) {
      const ref = WEIGHTS[band.ref].lb, lb = band.lb || 999, weighIn = Math.min(f.walk, lb), cut = 1 - weighIn / f.walk, fight = weighIn + (f.walk - weighIn) * 0.8;
      return { limit: band.lb, weighIn, fight, cut, drain: clamp((cut - 0.075) / 0.08, 0, 1.6), ratio: 1 + clamp(fight / (ref * 1.07) - 1, -0.14, 0.16) * 0.6 };
    }
    const w = WEIGHTS[f.weight];
    if (w.open) return { limit: null, weighIn: f.walk, fight: f.walk, cut: 0, drain: 0, ratio: f.walk / w.lb };
    const weighIn = Math.min(f.walk, w.lb), cut = 1 - weighIn / f.walk;
    const regain = sameDay ? 0.3 + f.attr.recovery / 500 : 0.68 + f.attr.recovery / 400;
    const fight = weighIn + (f.walk - weighIn) * regain;
    const drain = clamp((cut - (sameDay ? 0.03 : 0.075)) / (sameDay ? 0.07 : 0.08), 0, 1.6);
    return { limit: w.lb, weighIn, fight, cut, drain, ratio: fight / (w.lb * (sameDay ? 1.035 : 1.07)) };
  }

  const FIRST = ['Danny', 'Marcus', 'Luis', 'Tommy', 'Andre', 'Viktor', 'Kenji', 'Omar', 'Sean', 'Rico', 'Emil', 'Tariq', 'Jonas', 'Mateo', 'Curtis', 'Dmitri', 'Kofi', 'Billy', 'Rafael', 'Ivan', 'Leon', 'Hector', 'Nico', 'Samir'];
  const LAST = ['Vance', 'Okafor', 'Reyes', 'Doyle', 'Kovacs', 'Tanaka', 'Brandt', 'Salazar', 'Whitlock', 'Petrov', 'Mbeki', 'Castellano', 'Quinn', 'Haddad', 'Lindqvist', 'Cruz', 'Barlow', 'Novak', 'Mensah', 'Rourke', 'Delgado', 'Volkov', 'Pike', 'Amari'];
  const NICK = ['Hammer', 'Ghost', 'Bricklayer', 'Showtime', 'Viper', 'Mule', 'Professor', 'Butcher', 'Lights Out', 'Stone', 'Razor', 'Machine', 'Quiet Man', 'Anvil', 'Southside', 'Undertow'];

  function overall(f) {
    let s = 0;
    for (const k of KEYS) s += f.attr[k] * OVR_W[k];
    return s / OVR_SUM;
  }

  function generate(rng, opts = {}) {
    const style = opts.style || rng.pick(Object.keys(BX.STYLES));
    const level = opts.level ?? rng.range(50, 80);
    const wIdx = opts.weight ?? 5;
    const age = opts.age ?? rng.int(20, 33);
    const attr = {}, P = BX.STYLES[style], w = WEIGHTS[wIdx];
    const tilt = KEYS.reduce((s, k) => s + (P.a[k] || 0) * OVR_W[k], 0) / OVR_SUM;   // keeps every persona at `level` overall
    for (const k of KEYS) attr[k] = Math.round(clamp(level - tilt + (P.a[k] || 0) + rng.gauss(0, opts.spread ?? 6), 5, 99));
    const vary = opts.spread === 0 ? 0 : 1;                                          // spread 0 = the textbook example
    const height = Math.round(w.height + P.h + rng.gauss(0, 2.5) * vary);
    const walk = Math.round(w.lb * (w.open
      ? clamp(1 + P.h * 0.007 + (P.cut || 0) * 2 + rng.gauss(0, 0.06) * vary, 0.86, 1.25)
      : clamp(1.085 + P.h * 0.0015 + (P.cut || 0) + rng.gauss(0, 0.018) * vary, 1, 1.18)));
    const f = {
      name: opts.name || `${rng.pick(FIRST)} ${rng.pick(LAST)}`,
      nick: rng.pick(NICK),
      style, age, weight: wIdx,
      height, walk,
      reach: fitReach(height, Math.round(w.reach + P.r + (height - w.height - P.h) + rng.gauss(0, 2.5) * vary)),
      stance: P.stance ? (P.stance === 'S' ? 'Southpaw' : 'Orthodox') : rng.chance(0.15) ? 'Southpaw' : 'Orthodox',
      look: BX.makeLook(rng, age),
      temper: opts.temper || rng.pick(Object.keys(BX.TEMPERS)),
      attr,
      potential: 0,
      cliffAge: Math.round(clamp(rng.gauss(33.5, 2), 28, 40)),
      wear: 0,
    };
    const ovr = overall(f);
    const room = clamp((29 - age) * 1.9, 0, 26);
    f.potential = opts.potential ?? Math.round(clamp(ovr + Math.abs(rng.gauss(room * 0.7, 5)), ovr, 99));
    return f;
  }

  /* ---- Career ageing ----
     GROW  how trainable an attribute is
     FADE  points lost in the first year past the cliff (it accelerates) */
  const GROW = { speed: 0.7, strength: 1, stamina: 1.1, reflexes: 0.6, body: 0.8, chin: 0.35, cutRes: 0.2, jab: 1.2, power: 1.1, footwork: 1.1, defense: 1.1, inside: 1.1, counter: 1.1, iq: 1.1, workRate: 0.9, heart: 0.5, aggression: 0, recovery: 0.8 };
  const FADE = { speed: 2.4, strength: 0.9, stamina: 2.0, reflexes: 2.6, body: 1.5, chin: 1.9, cutRes: 1.4, jab: 0.5, power: 0.7, footwork: 1.8, defense: 0.8, inside: 0.3, counter: 1.0, iq: -0.4, workRate: 1.6, heart: 0, aggression: 0, recovery: 2.1 };

  /* Ring wear (ko's, wars) drags the cliff forward by up to five years. */
  const effectiveCliff = (f) => f.cliffAge - Math.min(5, f.wear / 40);

  /* Attribute ceilings follow potential but keep the fighter's own shape. */
  const ceiling = (f, k, ovr) => clamp(Math.max(f.attr[k], f.potential + (f.attr[k] - ovr) * 0.75), 1, 99);

  /* Advance a fighter by `years` (use 1/12 for months). training: 0 idle .. 1 normal .. 1.5 elite camp */
  function develop(f, rng, { years = 1, training = 1 } = {}) {
    const ovr = overall(f);
    const cliff = effectiveCliff(f);
    const past = f.age + years - cliff;
    const learn = f.age < 21 ? 0.2 : f.age < 26 ? 0.17 : f.age < 30 ? 0.1 : 0.04;
    for (const k of KEYS) {
      let d = 0;
      if (past <= 0) {
        d = (ceiling(f, k, ovr) - f.attr[k]) * learn * GROW[k] * training * rng.range(0.6, 1.4);
      } else {
        d = -FADE[k] * (1 + past * 0.45) * rng.range(0.7, 1.3) * (FADE[k] > 0 ? 1.2 - 0.2 * training : 1);
      }
      f.attr[k] = clamp(f.attr[k] + d * years, 1, 99);
    }
    // Height and reach are set for life. Weight is not: men fill out, then thicken.
    f.walk *= 1 + (f.age < 23 ? 0.012 : f.age > 31 ? 0.006 : 0.002) * years;
    f.age += years;
    return f;
  }

  const clone = (f) => ({ ...f, attr: { ...f.attr }, look: { ...f.look } });

  /* Expected overall by age, from now to `until`. */
  function project(f, until = 44) {
    const g = clone(f), rng = new BX.RNG(f.name + f.potential + f.cliffAge);
    const out = [{ age: g.age, ovr: overall(g) }];
    while (g.age < until) { develop(g, rng); out.push({ age: g.age, ovr: overall(g) }); }
    return out;
  }

  /* Carry a finished bout's punishment into the career record. */
  function applyWear(f, corner) {
    f.wear += corner.trauma * 0.12 + corner.knockdowns * 2 + (corner.stopped ? 5 : 0);
    return f;
  }

  Object.assign(BX, { GROUPS, KEYS, WEIGHTS });
  BX.Fighter = { overall, scales, generate, develop, project, clone, applyWear, effectiveCliff, reachRange, fitReach };
})(globalThis);
