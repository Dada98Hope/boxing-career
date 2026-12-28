/* One man's career inside the world: training, food, money, offers, tournaments and what
   every fight leaves behind. Plain data plus rules; the screens are in ui/careerview.js.

     const c = BX.Career.create(world, { name, nat, ... });
     c.week();                       // live one week; returns 'fight' when it is fight night
     const card = c.card();          // what to hand to the bout engine
     c.settle(result);               // write down what happened */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { clamp, lerp, KEYS, WEIGHTS, World } = BX, { overall, scales, clone } = BX.Fighter;
  const YEAR = World.YEAR;

  /* load: how tiring one session is; gain: what it teaches */
  const DRILLS = {
    road:    { name: 'Roadwork', load: 1, cardio: 1.5, gain: { stamina: 1.3, recovery: 0.8 }, hint: 'Long runs before breakfast. The base of your fitness, and burns the most fat.' },
    weights: { name: 'Strength', load: 1.1, cardio: 0.3, gain: { strength: 1.2, body: 0.4, power: 0.3 }, hint: 'Weights in the gym. Adds muscle if you eat enough.' },
    speed:   { name: 'Sprints and jumps', load: 1.2, cardio: 1, gain: { speed: 1.3, reflexes: 0.5, footwork: 0.3 }, hint: 'Short, explosive work on the track.' },
    bag:     { name: 'Heavy bag', load: 1, cardio: 1, gain: { power: 1.1, workRate: 0.9, stamina: 0.3 }, hint: 'Rounds of hard punching. Hit harder, and more often.' },
    pads:    { name: 'Pads', load: 0.8, cardio: 0.7, gain: { jab: 1.2, reflexes: 0.6, counter: 0.4 }, hint: 'Your trainer calls the punches. Also keeps you a little sharp.' },
    feet:    { name: 'Footwork', load: 0.7, cardio: 0.7, gain: { footwork: 1.2, defense: 0.5 }, hint: 'Moving, turning, staying off the ropes. Not very tiring.' },
    guard:   { name: 'Defence', load: 0.6, cardio: 0.4, gain: { defense: 1.2, reflexes: 0.5, counter: 0.4 }, hint: 'Slipping, blocking and rolling. Not very tiring.' },
    inside:  { name: 'Inside work', load: 0.9, cardio: 0.7, gain: { inside: 1.3, strength: 0.3, body: 0.4 }, hint: 'Short punches and wrestling for position up close.' },
    spar:    { name: 'Sparring', load: 1.4, cardio: 1.1, gain: { iq: 0.8, counter: 0.9, defense: 0.5, heart: 0.6, inside: 0.4, workRate: 0.3 }, hint: 'Real rounds against real men. The main way to get sharp before a fight.' },
    film:    { name: 'Tape study', load: 0.15, cardio: 0, gain: { iq: 1.1, counter: 0.3 }, hint: 'Watching fights with your trainer. Costs almost no energy.' },
    core:    { name: 'Neck and core', load: 0.6, cardio: 0.3, gain: { chin: 1, body: 1, cutRes: 0.3 }, hint: 'Makes you harder to hurt.' },
  };
  /* What comes by itself, just from being a fighter and growing up. */
  const NATURAL = { heart: 0.9, chin: 0.8, cutRes: 1, inside: 0.45, reflexes: 0.4, speed: 0.35, recovery: 0.4, body: 0.35 };
  const LEARN = { speed: 0.85, strength: 1, stamina: 1, reflexes: 0.85, body: 0.9, chin: 0.85, cutRes: 0.8, jab: 1.2, power: 1.1, footwork: 1.1, defense: 1.1, inside: 1.1, counter: 1.1, iq: 1.1, workRate: 0.9, heart: 0.85, aggression: 0, recovery: 0.9 };
  const PLANS = {
    base: { road: 1, weights: 1, speed: 1, bag: 1, pads: 1, feet: 1, guard: 1, inside: 0, spar: 0, film: 1, core: 1 },
    camp: { road: 2, weights: 0, speed: 1, bag: 1, pads: 1, feet: 1, guard: 1, inside: 0, spar: 2, film: 1, core: 0 },
    taper: { road: 1, weights: 0, speed: 0, bag: 0, pads: 1, feet: 0, guard: 1, inside: 0, spar: 0, film: 2, core: 0 },
  };
  const TEAM = {
    coach: { name: 'Trainer', what: 'How much you learn from every session.', tiers: [['Volunteer at the local gym', 0, 0.85], ['Club coach', 70, 1], ['Professional trainer', 700, 1.14], ['World-class trainer', 4000, 1.28]] },
    food: { name: 'Nutritionist', what: 'Keeps muscle on while you diet and makes the weight cut safer.', tiers: [['Nobody', 0, 0], ['Online plan', 60, 0.35], ['Full-time nutritionist', 900, 0.8]] },
    physio: { name: 'Physio', what: 'Faster recovery from training and injuries.', tiers: [['Ice and hope', 0, 0], ['Physio on call', 120, 0.45], ['Full-time physio', 1200, 1]] },
    spar: { name: 'Sparring partners', what: 'Better partners teach more.', tiers: [['Whoever is in the gym', 0, 1], ['Hired partners', 400, 1.25], ['World-ranked partners', 2500, 1.5]] },
  };
  const FOOD = { cheap: ['Takeaway and tins', 45, -1], whole: ['Home-cooked whole food', 110, 0], chef: ['Prepared by a chef', 450, 1] };
  const CARBS = { low: 'Low', normal: 'Normal', high: 'High' };
  /* Amateur year. need: what gets you in. */
  const EVENTS = [
    { wk: 6, name: 'City Championships', size: 8, reach: 'city', need: () => true, needs: 'Open to everyone' },
    { wk: 16, name: 'National Championships', size: 16, reach: 'nation', need: (c) => c.rec.aW >= 3, needs: 'Three amateur wins' },
    { wk: 22, name: 'World Youth Championships', size: 16, reach: 'world', youth: true, on: () => true, need: (c) => c.age < 19 && (c.medals('National') || c.amRank(true) <= 16), needs: 'Under 19, with a national medal or a top 16 youth ranking' },
    { wk: 30, name: 'World Games', size: 16, reach: 'world', on: (y) => y % 4 === 0, need: (c) => c.age >= 18 && (c.medals('National') || c.amRank() <= 12), needs: '18 or older, with a national medal or a top 12 ranking. Every four years' },
    { wk: 35, name: 'Continental Championships', size: 16, reach: 'region', on: (y) => y % 2 === 0, need: (c) => c.age >= 17 && c.medals('National'), needs: 'A national medal. Even years' },
    { wk: 40, name: 'World Amateur Championships', size: 16, reach: 'world', on: (y) => y % 2 === 1, need: (c) => c.age >= 18 && (c.medals('National') || c.amRank() <= 16), needs: '18 or older, with a national medal or a top 16 ranking. Odd years' },
  ];
  const PROMOTERS = [
    { name: 'Northgate Promotions', cut: 0.3, bonus: 1.5, step: -35, text: 'Big signing bonus, careful matchmaking, takes 30% of every purse.' },
    { name: 'Bell & Sons', cut: 0.2, bonus: 0.8, step: 0, text: 'Family firm. Fair fights, fair money, takes 20%.' },
    { name: 'Ironworks Boxing', cut: 0.12, bonus: 0.35, step: 45, text: 'Hardly any bonus and hard fights from the start, but only takes 12%.' },
  ];
  const NIGGLES = [['Sore hand', 2], ['Pulled hamstring', 3], ['Cut in sparring', 3], ['Bruised ribs', 4], ['Strained shoulder', 5], ['Bad back', 3]];
  const HOW = { KO: 'by knockout', TKO: 'by stoppage', RTD: 'when the corner pulled out', DQ: 'by disqualification', UD: 'on points', SD: 'on a split decision', MD: 'on a majority decision', PTS: 'on points' };

  class Career {
    /* ---------------- birth ---------------- */
    static create(world, o) {
      const c = new Career(), { rng } = world, talent = { gifted: 92, good: 85, honest: 76 }[o.talent] || 85, d = o.weight;
      const pot = Math.round(talent + rng.range(-3, 3));
      const f = BX.Fighter.generate(rng, { name: o.name, style: o.style, weight: d, level: 40 + (talent - 85) * 0.35, age: 16, spread: 4, potential: pot, temper: o.temper });
      Object.assign(f, { nick: o.nick || f.nick, stance: o.stance, height: o.height, reach: o.reach, look: { ...o.look } });
      f.walk = Math.round(WEIGHTS[d].lb * (WEIGHTS[d].open ? 0.88 : 1.03));
      // Nobody still boxing shares your name.
      world.hero = o.name; for (const x of world.men.values()) if (x.name === o.name && x.st !== 'ret' && !x.belt) { const N = BX.NATIONS[x.nat]; do x.name = `${rng.pick(N.first)} ${rng.pick(N.last)}`; while (x.name === o.name); }
      const m = world.make(d, 16, { name: o.name, nat: o.nat, style: o.style, pot, lvl: overall(f) });
      m.you = f; m.born = world.w - 16 * YEAR; m.cliff = f.cliffAge; m.next = 1e9; world.live = true;
      Object.assign(c, {
        world, id: m.id, f, start: world.w, money: 400, earned: 0, fame: 0, fit: 55, tired: 10, fat: 15, sharp: 40, injuries: [], banned: 0,
        plans: JSON.parse(JSON.stringify(PLANS)), diet: { kcal: 0, protein: 0.8, carbs: 'normal', food: 'whole' }, team: { coach: 1, food: 0, physio: 0, spar: 0 },
        promoter: null, offers: [], fight: null, cup: null, log: [], track: [], lastWeek: null, asked: {}, over: null, weeksOut: 0,
      });
      c.diet.kcal = Math.round(c.maintenance() / 10) * 10; c.newOffers(); c.note(`${o.name} walks into the gym for the first time.`, 'you'); c.mark();
      return c;
    }
    pack() { const { world, f, ...o } = this; return { ...o, world: world.pack() }; }
    static unpack(o) { const c = Object.assign(new Career(), o); c.world = World.unpack(o.world); c.f = c.rec.you; for (const d of c.world.div) d.rankAt = -99; return c; }

    get rec() { return this.world.get(this.id); }
    get age() { return this.world.age(this.rec); }
    get pro() { return this.rec.st === 'pro'; }
    get w() { return this.world.w; }
    get wk() { return this.world.w % YEAR; }
    get rng() { return this.world.rng; }
    note(text, kind = 'you') { this.log.push([this.w, text, kind]); if (this.log.length > 400) this.log.shift(); }
    medals(word) { return this.rec.hon.some((h) => h[1].startsWith(word)); }
    amRank(youth) { const i = this.world.amRanking(this.rec.div, youth).findIndex((m) => m.id === this.id); return i < 0 ? 999 : i + 1; }
    rank() { return this.world.place(this.rec); }      // 0 while he is a world champion
    orgRank(key) { const i = this.world.contenders(this.rec.div, key, 40).findIndex((m) => m.id === this.id); return i < 0 ? 999 : i + 1; }
    tier(k) { return TEAM[k].tiers[this.team[k]]; }

    /* ---------------- food ---------------- */
    get phase() { const n = this.fight ? this.fight.w - this.w : this.nextCup ? this.nextCup.w - this.w : 99; return n <= 1 ? 'taper' : n <= 9 ? 'camp' : 'base'; }
    load(plan = this.plans[this.phase]) { let l = 0, cardio = 0, n = 0; for (const k in plan) { l += plan[k] * DRILLS[k].load; cardio += plan[k] * DRILLS[k].cardio; n += plan[k]; } return { load: l, cardio, n }; }
    /* What he burns a day at this weight and this much work. */
    maintenance() { const l = this.load(); return this.f.walk * 13.2 + 260 + l.load * 62 + l.cardio * 34; }
    /* Pounds a week, split into fat and lean. */
    diets(kcal = this.diet.kcal) {
      const { diet } = this, gap = kcal - this.maintenance(), lb = clamp((gap * 7) / 3500, -3, 2), help = this.tier('food')[2], lift = Math.min(1, this.plans[this.phase].weights / 2), young = this.age < 22 ? 1.4 : this.age < 30 ? 1 : 0.7;
      let lean;
      if (lb < 0) lean = lb * clamp(0.36 - (diet.protein - 0.6) * 0.3 - help * 0.1 + Math.max(0, -lb - 1.2) * 0.18 - (this.fat - 12) * 0.012, 0.06, 0.7);
      else lean = Math.min(lb * 0.75, (0.05 + 0.3 * lift) * young * clamp(diet.protein / 0.9, 0.5, 1.1)) + (this.age < 21 ? 0.03 : 0);
      return { gap, lb, lean, fat: lb - lean };
    }
    get fatBest() { return WEIGHTS[this.rec.div].open ? 17 : 11; }
    /* On fight night: how the scales will treat him if he walks round at this weight. */
    scale(walk = this.f.walk, same = !this.pro) { const g = clone(this.f); g.walk = walk; return scales(g, same); }
    /* Chance of missing the limit. */
    missRisk(walk = this.f.walk, same = !this.pro) { const s = this.scale(walk, same); return s.limit ? clamp((s.cut - (same ? 0.055 : 0.105) - this.tier('food')[2] * 0.015) * 22, 0, 0.98) : 0; }

    /* ---------------- a week in the gym ---------------- */
    train() {
      const { f, rng, diet } = this, plan = this.plans[this.phase], hurt = this.injuries.reduce((m, i) => Math.max(m, i.weeks), 0), { load, cardio, n } = this.load(plan);
      const phys = this.tier('physio')[2], quality = FOOD[diet.food][2], d = this.diets(), out = { gains: {}, notes: [] };
      const factor = (hurt ? 0.4 : 1), energy = clamp(1 + (diet.carbs === 'high' ? 0.05 : diet.carbs === 'low' ? -0.1 : 0) + Math.min(0, d.gap + 250) / 2600 + quality * 0.04, 0.6, 1.12);
      const fresh = clamp(1.12 - Math.max(0, this.tired - 45) / 75, 0.35, 1.1), ovr = overall(f), past = this.age - BX.Fighter.effectiveCliff(f);
      const learn = this.age < 21 ? 0.2 : this.age < 26 ? 0.17 : this.age < 30 ? 0.1 : 0.04, s = {};
      for (const k in plan) for (const a in DRILLS[k].gain) s[a] = (s[a] || 0) + plan[k] * DRILLS[k].gain[a] * (k === 'spar' ? this.tier('spar')[2] : 1);
      for (const a of KEYS) {
        const work = Math.min(2, (NATURAL[a] || 0.2) + 0.95 * Math.sqrt(s[a] || 0)), top = clamp(Math.max(f.attr[a], f.potential + (f.attr[a] - ovr) * 0.75), 1, 99);
        let g = Math.max(0, top - f.attr[a]) * learn * LEARN[a] * work * this.tier('coach')[2] * energy * fresh * factor * rng.range(0.6, 1.4) / YEAR;
        if (past > 0) g -= ({ speed: 2.4, strength: 0.9, stamina: 2, reflexes: 2.6, body: 1.5, chin: 1.9, cutRes: 1.4, jab: 0.5, power: 0.7, footwork: 1.8, defense: 0.8, inside: 0.3, counter: 1, iq: -0.4, workRate: 1.6, recovery: 2.1 }[a] || 0) * (1 + past * 0.45) * (1.25 - Math.min(0.35, work * 0.18)) / YEAR;
        f.attr[a] = clamp(f.attr[a] + g, 1, 99); if (Math.abs(g) > 0.004) out.gains[a] = g;
      }
      f.attr.aggression = clamp(f.attr.aggression + overall(f) - ovr, 1, 99);      // a temperament, not a skill: it keeps pace
      const real = load * (hurt ? 0.5 : 1);
      this.tired = clamp(this.tired + real * 3.2 - 14 - phys * 3 - quality * 1.5 - f.attr.recovery * 0.03 - this.tired * 0.22 + Math.max(0, -d.gap - 500) * 0.006, 0, 100);
      this.fit = clamp(this.fit + (clamp(26 + real * 3.4 + cardio * (hurt ? 0.5 : 1) * 3.6, 0, 100) - this.fit) * (this.fit > 26 + real * 7 ? 0.09 : 0.18), 0, 100);
      this.sharp = clamp(this.sharp + (plan.spar * 7 + plan.pads * 2) * (hurt ? 0 : 1) - 2 - this.sharp * 0.16, 0, 100);
      if (plan.spar && !hurt) f.wear += plan.spar * 0.025;
      // Food becomes weight.
      const lean0 = f.walk * (1 - this.fat / 100), water = (diet.carbs === 'low' ? -0.015 : diet.carbs === 'high' ? 0.008 : 0) - (this.water || 0); this.water = (this.water || 0) + water;
      const lean = lean0 + d.lean, fat = Math.max(f.walk * 0.045, f.walk * (this.fat / 100) + d.fat);
      out.lb = lean + fat - f.walk; f.walk = (lean + fat) * (1 + water); this.fat = (100 * fat) / (lean + fat);
      f.attr.strength = clamp(f.attr.strength + d.lean * 0.22, 1, 99);
      // Bodies break when they are tired.
      if (!hurt && rng.chance(0.004 + Math.max(0, this.tired - 55) * 0.0016 + plan.spar * 0.004 + (d.gap < -900 ? 0.015 : 0))) { const [label, wk] = rng.pick(NIGGLES), weeks = Math.max(1, Math.round(wk * (1 - phys * 0.35))); this.injuries.push({ label, weeks }); out.notes.push(`${label} in training: about ${weeks} week${weeks > 1 ? 's' : ''}.`); this.note(`${label} in training.`, 'hurt'); }
      if (this.tired > 75) out.notes.push('You are run down. Tired bodies learn little and break easily.');
      if (this.fat < 6) out.notes.push('Too lean: there is nothing left to burn, and your engine suffers.');
      if (d.gap < -900) out.notes.push('Starving yourself: you are losing muscle and energy.');
      out.sessions = n; return out;
    }

    heal() { const k = 1 + this.tier('physio')[2] * 0.4; for (const i of this.injuries) i.weeks -= k; this.injuries = this.injuries.filter((i) => i.weeks > 0.01); }
    costs() { let c = FOOD[this.diet.food][1] + (this.pro ? 90 : 25); for (const k in TEAM) c += this.tier(k)[1]; return c; }
    income() { return this.pro ? (this.rec.W + this.rec.L < 10 ? 160 : 0) : 190 + (this.medals('World') ? 260 : this.medals('National') ? 90 : 0); }

    /* How he would perform tonight, as attribute changes. Also shown on the condition panel. */
    condition(extra = 0) {
      const x = {}, add = (k, v) => (x[k] = (x[k] || 0) + v), fatMore = Math.max(0, this.fat - this.fatBest - 4), hurt = this.injuries.reduce((m, i) => Math.max(m, i.weeks), 0);
      add('stamina', (this.fit - 72) * 0.36); add('speed', (this.fit - 72) * 0.06); add('recovery', (this.fit - 72) * 0.1);
      for (const k of ['speed', 'reflexes', 'footwork', 'strength']) add(k, -this.tired * 0.07); add('stamina', -this.tired * 0.13);
      add('reflexes', (this.sharp - 55) * 0.07); add('counter', (this.sharp - 55) * 0.05); add('defense', (this.sharp - 55) * 0.05);
      for (const k of ['speed', 'stamina', 'footwork']) add(k, -fatMore * 0.8);
      if (this.fat < 7) for (const k of ['stamina', 'recovery', 'chin']) add(k, (this.fat - 7) * 3);
      if (hurt) for (const k of ['strength', 'speed', 'power', 'defense', 'jab']) add(k, -Math.min(9, 2 + hurt));
      if (extra) for (const k of ['stamina', 'chin', 'speed', 'reflexes']) add(k, -extra);
      return x;
    }
    ready(extra) { const g = clone(this.f), x = this.condition(extra); for (const k in x) g.attr[k] = clamp(g.attr[k] + x[k], 1, 99); g.walk = Math.round(g.walk * 10) / 10; g.age = this.age; return g; }

    /* ---------------- finding fights ---------------- */

    /* A rough public idea of how good a man is. */
    scout(m) {
      const f = this.world.full(m), avg = overall(f), s = KEYS.filter((k) => k !== 'aggression' && k !== 'cutRes').map((k) => [k, f.attr[k] - avg]).sort((a, b) => b[1] - a[1]);
      const mine = overall(this.ready()), d = m.lvl - mine;
      return { f, strong: s.slice(0, 3).map((x) => x[0]), weak: s.slice(-3).reverse().map((x) => x[0]), diff: d, word: d < -14 ? 'Should be easy' : d < -6 ? 'You are the favourite' : d < -2 ? 'You have the edge' : d < 2 ? 'Even fight' : d < 6 ? 'He has the edge' : d < 14 ? 'You are the underdog' : 'He is far better right now' };
    }
    /* What a fight is worth to you, before the promoter's share. */
    purse(o, rounds, keys = []) {
      const n = this.rec.W + this.rec.L + this.rec.D, top = keys.filter((k) => World.BELTS[k].tier === 'world').length, name = Math.max(this.fame, 0) * 0.7 + this.world.fame(o) * 0.3;
      let p = 900 * Math.exp(name / 14.5) * (0.7 + rounds / 20) * (0.8 + this.rec.div * 0.05) * (n < 3 ? 0.9 : 1.1);
      if (keys.length) p *= top ? 1.9 + top * 0.35 : 1.35; if (top) p = Math.max(p, 60000);
      return Math.round(p / (p > 1e5 ? 5000 : p > 1e4 ? 500 : 50)) * (p > 1e5 ? 5000 : p > 1e4 ? 500 : 50);
    }
    free(m, by) { return m && !m.you && m.st === 'pro' && !m.booked && m.next - this.w <= by; }
    offer(o, weeks, rounds, keys = [], more = {}) {
      const N = BX.NATIONS[this.rng.chance(0.6) ? this.rec.nat : o.nat];
      return { o: o.id, w: this.w + weeks, rounds, keys, purse: this.pro ? Math.round(this.purse(o, rounds, keys) * (more.pay || 1)) : 0, city: this.rng.pick(N.cities), until: this.w + 2, ...more };
    }

    newOffers() {
      this.offers = [];
      if (this.over || this.cup) return;
      if (!this.pro) return this.clubOffers();
      const { world, rec, rng } = this, d = rec.div, n = rec.W + rec.L + rec.D, pool = world.ranking(d).map((i) => world.get(i)).filter((m) => this.free(m, 10) && m.belt < 3), rounds = World.roundsFor(n), last = rec.hist.slice(-3).map((h) => h[1]), used = new Set(last);
      const mine = world.beltsOf(rec), top = mine.filter((k) => World.WORLD.includes(k)), step = PROMOTERS.find((p) => p.name === this.promoter)?.step || 0;
      // Matchmakers know who can fight: [how much better than you he is, how his ranking compares]
      const pick = (better, lo, hi) => { let b = null, g = 1e9; for (const m of pool) { if (used.has(m.id)) continue; const x = Math.abs(m.lvl - rec.lvl - better) * 7 + Math.max(0, rec.pts + lo - m.pts, m.pts - rec.pts - hi) + rng.next() * 25; if (x < g) { g = x; b = m; } } if (b) used.add(b.id); return b; };
      const push = (o, ...a) => { if (o) this.offers.push(this.offer(o, ...a)); };
      if (top.length) {                                    // a champion is offered challengers
        for (const r of [0, 3, 8]) { const c = world.contenders(d, top[0], 15).filter((m) => this.free(m, 14) && !used.has(m.id))[r]; if (c) { used.add(c.id); push(c, rng.int(9, 14), 12, top, { kind: r ? 'Voluntary defence' : 'Mandatory defence', pay: r ? 0.9 : 1.1 }); } }
        const rival = World.WORLD.map((k) => world.belts[d][k]).filter((b) => b && b.champ && b.champ !== rec.id).map((b) => world.get(b.champ)).find((m) => this.free(m, 14));
        if (rival && rng.chance(0.6)) push(rival, 14, 12, [...top, ...world.worldBelts(rival)], { kind: 'Unification', pay: 1.3 });
        return;
      }
      push(pick(-13 + step / 12, -260, -30), rng.int(5, 9), rounds, [], { kind: 'Tune-up', pay: 0.8 });
      push(pick(-6 + step / 12, -110, 60), rng.int(6, 11), rounds, [], { kind: 'Even match' });
      push(pick(-1 + step / 15, 25, 220), rng.int(7, 12), rounds, [], { kind: 'Step up', pay: 1.3 });
      if (rng.chance(0.3)) push(pick(-2 + step / 12, -30, 150), rng.int(1, 2), rounds, [], { kind: 'Short notice', pay: 1.7 });
      // Titles come to those who have earned a ranking.
      const keys = Object.keys(World.BELTS).filter((k) => world.belts[d][k] && !mine.includes(k));
      for (const k of keys) {
        const B = World.BELTS[k], r = this.orgRank(k), lim = B.tier === 'world' ? 12 : B.tier === 'regional' ? 8 : 6;
        if (r > lim || !rng.chance(r <= 2 ? 0.8 : B.tier === 'world' ? 0.3 : 0.45)) continue;
        const b = world.belts[d][k], c = b.champ ? world.get(b.champ) : world.contenders(d, k, 8).find((m) => this.free(m, 12) && !used.has(m.id));
        if (!c || used.has(c.id) || !this.free(c, 14)) continue;
        used.add(c.id); push(c, rng.int(8, 13), B.tier === 'youth' ? 10 : 12, B.tier === 'world' && b.champ ? world.worldBelts(c) : [k], { kind: b.champ ? 'Title shot' : 'Vacant title', pay: b.champ ? 0.85 : 1 });
      }
      for (const k of mine) { const c = world.contenders(d, k, 8).find((m) => this.free(m, 12) && !used.has(m.id)); if (c) { used.add(c.id); push(c, rng.int(8, 12), k === 'YTH' ? 10 : 12, [k], { kind: 'Title defence' }); } }
    }
    clubOffers() {
      const { world, rec, rng } = this, young = this.age < 19, used = new Set(rec.hist.slice(-2).map((h) => h[1]));
      const pool = world.amRanking(rec.div).filter((m) => !m.you && (young ? world.age(m) < 20 : world.age(m) >= 17));
      for (const [kind, shift] of [['Club night', -7], ['Club night', 0], ['Dual meet', 6]]) {
        let b = null, g = 1e9; for (const m of pool) { const x = Math.abs(m.lvl - rec.lvl - shift) + rng.next() * 3; if (x < g && !used.has(m.id)) { g = x; b = m; } }
        if (b) { used.add(b.id); this.offers.push(this.offer(b, rng.int(3, 6), 3, [], { kind })); }
      }
    }
    /* The bigger the night, the bigger the hall. Older saves get theirs the first time it is looked at. */
    venue(o = this.fight) {
      const cup = this.cup, warm = (w) => { const k = ((w % YEAR) + YEAR) % YEAR; return k > 15 && k < 40; };
      if (cup) return (cup.v = cup.v || (() => { const N = BX.NATIONS[cup.reach === 'world' || cup.reach === 'region' ? Object.keys(BX.NATIONS)[BX.RNG.hash(`${cup.name}${this.w}`) % Object.keys(BX.NATIONS).length] : this.rec.nat], city = N.cities[BX.RNG.hash(`${cup.name}${this.w}c`) % N.cities.length]; return { ...BX.Rules.venueFor('am', { city: 26, nation: 48, region: 62 }[cup.reach] || 88, city, `${this.world.seed}${cup.name}${this.w}`, { warm: warm(this.w) }), city }; })());
      if (o.v) return o.v;
      const foe = this.world.get(o.o), big = o.keys.filter((k) => World.WORLD.includes(k)).length;
      const hype = !this.pro ? ({ 'Club night': 5, 'Dual meet': 17 }[o.kind] || 9) + Math.max(0, 40 - this.amRank()) * 0.16 + this.medals('National') * 3 : Math.max(big ? 58 : 0, this.fame * 0.62 + (foe ? this.world.fame(foe) : 0) * 0.38 + (big ? 16 + big * 5 : o.keys.length ? 9 : 0) + (o.kind === 'Step up' ? 3 : 0));
      return (o.v = BX.Rules.venueFor(this.pro ? 'pro' : 'am', hype, o.city, `${this.world.seed}${o.o}${o.w}`, { warm: warm(o.w) }));
    }
    /* Clash with the calendar, bans and injuries. */
    blocked() { return this.over ? 'Your career is over.' : this.cup ? 'You are in a tournament.' : this.fight ? 'You already have a fight.' : this.banned > this.w ? `The doctors will not clear you for another ${this.banned - this.w} weeks.` : ''; }
    accept(i) {
      const o = this.offers[i]; if (!o || this.blocked()) return false;
      const m = this.world.get(o.o); if (!m || m.booked) { this.offers.splice(i, 1); return false; }
      if (o.w < this.banned) return false;
      this.fight = { ...o, seed: (this.rng.next() * 2 ** 32) >>> 0, camp: this.w }; m.booked = true; this.offers = []; this.entered = null;
      this.note(`Signed to face ${m.name} in ${o.city}${o.keys.length ? ` for the ${this.beltText(o.keys)}` : ''}.`); return true;
    }
    /* One go at more money. */
    haggle(i) { const o = this.offers[i]; if (!o || o.haggled) return null; o.haggled = true; if (this.rng.chance(0.45 + this.fame / 250)) { o.purse = Math.round((o.purse * this.rng.range(1.1, 1.3)) / 50) * 50; return true; } if (this.rng.chance(0.3)) { this.offers.splice(i, 1); return false; } return null; }
    /* Call a man out. Returns what his people say. */
    callOut(id) {
      const m = this.world.get(id), { rec } = this; if (this.blocked()) return this.blocked(); if (!m || m.you) return '';
      if (this.asked[id] > this.w) return 'His people have already answered. Try again in a few weeks.';
      this.asked[id] = this.w + 8;
      if (!this.pro) { if (m.lvl > rec.lvl + 14) return 'His coach says you are not ready for him.'; this.offers.push(this.offer(m, this.rng.int(2, 4), 3, [], { kind: 'You asked for it' })); return 'His club says yes. The offer is on your list.'; }
      if (m.booked || m.next - this.w > 16) return 'He is injured, resting or already booked.';
      const theirs = this.world.worldBelts(m), gap = m.pts - rec.pts, mine = this.world.beltsOf(rec);
      if (theirs.length && Math.min(...theirs.map((k) => this.orgRank(k))) > 15 && !this.world.worldBelts(rec).length) return 'You need a top 15 ranking before a champion will look at you.';
      if (!this.rng.chance(clamp(0.75 - gap / 260 + this.fame / 220, 0.03, 0.95))) return gap > 60 ? 'He says he has nothing to gain from you. Win more, then ask again.' : 'His people turned it down.';
      const reg = this.world.beltsOf(m).filter((k) => !theirs.includes(k) && this.orgRank(k) <= 15), keys = [...new Set([...theirs, ...reg, ...mine.filter((k) => World.BELTS[k].tier === 'world')])];
      this.offers.push(this.offer(m, this.rng.int(8, 13), keys.length ? 12 : World.roundsFor(rec.W + rec.L), keys, { kind: 'You asked for it' })); return 'He says yes. The offer is on your list.';
    }
    withdraw() { const m = this.world.get(this.fight.o); if (m) { m.booked = false; m.next = this.w + 3; } this.note(`Pulled out of the fight with ${m ? m.name : 'his opponent'}.`, 'hurt'); if (this.pro) { this.fame = Math.max(0, this.fame - 4); this.rec.pts -= 18; } this.fight = null; this.newOffers(); }
    beltText(keys) { const w = keys.filter((k) => World.WORLD.includes(k)), l = WEIGHTS[this.rec.div].name.toLowerCase(); return w.length ? `${w.join(', ')} world ${l} title${w.length > 1 ? 's' : ''}` : `${World.BELTS[keys[0]].name.replace(' title', '')} ${l} title`; }

    /* ---------------- weight class and turning professional ---------------- */
    moveTo(d) { if (this.fight || this.cup || d < 0 || d >= WEIGHTS.length) return false; this.world.move(this.rec, d); this.f.weight = d; this.entered = null; this.note(`Moved to ${WEIGHTS[d].name.toLowerCase()}.`); this.newOffers(); return true; }
    bonus(p) { const g = this.rec.hon.reduce((s, h) => s + ({ gold: 3, silver: 2, bronze: 1 }[h[2]] * (/^World/.test(h[1]) ? 14000 : /Nat|Cont/.test(h[1]) ? 3000 : 400)), 0); return Math.round(((3000 + g + Math.max(0, 40 - this.amRank()) * 150) * p.bonus) / 100) * 100; }
    turnPro(i) {
      const p = PROMOTERS[i]; if (this.pro || this.age < 18 || this.fight || this.cup) return false;
      const b = this.bonus(p); this.world.turnPro(this.rec); this.rec.next = 1e9; this.promoter = p.name; this.money += b; this.earned += b; this.entered = null;
      this.fame = Math.min(30, this.rec.hon.filter((h) => h[2] === 'gold').length * 4 + this.rec.hon.length * 1.5);
      this.note(`Turned professional with ${p.name} for a $${b.toLocaleString('en-US')} bonus. Amateur record ${this.rec.aW}-${this.rec.aL}.`, 'belt'); this.newOffers(); return true;
    }

    /* ---------------- tournaments ---------------- */
    eventsAhead() {
      const out = []; if (this.pro) return out;
      for (let k = 0; k < 2; k++) for (const e of EVENTS) { const y = this.world.year + k, w = (y - World.START) * YEAR + e.wk; if (w <= this.w || w > this.w + YEAR || (e.on && !e.on(y))) continue; out.push({ ...e, w, year: y, open: e.need(this) }); }
      return out;
    }
    get nextCup() { return this.entered || null; }
    enter(name) { const e = this.eventsAhead().find((x) => x.name === name); if (!e || !e.open || this.fight) return false; this.entered = this.entered && this.entered.name === name ? null : { name, w: e.w }; return true; }
    startCup() {
      const e = EVENTS.find((x) => x.name === this.entered.name), { world, rec, rng } = this; this.entered = null;
      if (this.banned > this.w || !e.need(this)) { this.note(`Could not take part in the ${e.name}.`, 'hurt'); return; }
      if (rng.chance(this.missRisk())) { this.note(`Missed the weight at the ${e.name} and was sent home.`, 'hurt'); this.lastWeek.notes.push('You missed the weight and were sent home.'); return; }
      const young = this.age < 19 && e.reach !== 'world' ? true : !!e.youth, all = world.amRanking(rec.div).filter((m) => !m.you && (young ? world.age(m) < 19 : world.age(m) >= 18));
      let list = e.reach === 'nation' ? all.filter((m) => m.nat === rec.nat) : e.reach === 'region' ? all.filter((m) => BX.NATIONS[m.nat].region === BX.NATIONS[rec.nat].region) : e.reach === 'world' ? all : [];
      if (!young && (e.reach === 'world' || e.reach === 'region')) {      // national teams keep a few grown men who never turned professional
        const near = Object.keys(BX.NATIONS).filter((n) => e.reach === 'world' || BX.NATIONS[n].region === BX.NATIONS[rec.nat].region);
        const old = Array.from({ length: e.reach === 'world' ? 5 : 3 }, () => { const m = world.make(rec.div, rng.range(22, 30), { nat: rng.pick(near), lvl: rng.range(62, e.reach === 'world' ? 80 : 74) }); m.aW = rng.int(60, 190); m.aL = rng.int(8, 40); m.ap = 1000 + (m.lvl - 40) * 9; return m; });
        list = [...old, ...list];
      }
      list = list.slice(0, e.size - 1);
      while (list.length < e.size - 1) {                   // locals nobody has heard of yet
        const age = young ? rng.range(16, 18.9) : rng.range(18, 24), lo = { city: 27, nation: 36, region: 48 }[e.reach] || 50, m = world.make(rec.div, age, { nat: rec.nat, lvl: rng.range(lo, lo + 17) + (young ? 0 : 7) });
        m.aW = rng.int(2, 25); m.aL = rng.int(1, 12); list.push(m);
      }
      list.push(rec); list.sort((a, b) => b.ap - a.ap);
      this.cup = { name: e.name, left: world.draw(list), size: e.size, reach: e.reach, trauma: 0, path: [], seeds: {} };
      this.note(`Entered the ${e.name}: ${e.size} men, one winner.`);
    }
    cupFoe() { const { left } = this.cup, i = left.indexOf(this.id); return this.world.get(left[i ^ 1]); }
    cupStage() { return { 2: 'Final', 4: 'Semi-final', 8: 'Quarter-final', 16: 'First round' }[this.cup.left.length]; }
    cupNext(r) {
      const { cup, world, rec } = this, next = [], event = cup.name, mine = cup.left.indexOf(rec.id), last = cup.left.length === 2, semi = cup.left.length === 4, give = cup.reach !== 'city';
      for (let i = 0; i < cup.left.length; i += 2) {
        const a = world.get(cup.left[i]), b = world.get(cup.left[i + 1]), us = i === (mine & ~1); let x;
        if (us) x = r; else { x = world.quick(a, b, 3); if (x.win === null) x = { win: 0, m: 'SD', rd: 3 }; world.record(a, b, x, { am: true, event }); }
        const W = x.win ? b : a, L = W === a ? b : a;
        if (last) { world.medal(W, event, 'gold'); world.medal(L, event, 'silver'); if (give && /^World/.test(event)) world.honour(event, rec.div, W); } else if (semi) world.medal(L, event, 'bronze');
        next.push(W.id);
      }
      cup.left = next; const alive = next.includes(rec.id);
      if (alive && next.length > 1) return;
      const h = rec.hon[rec.hon.length - 1], won = h && h[1] === event && h[0] === world.year ? h[2] : '';
      this.fame += { gold: 3, silver: 1.5, bronze: 0.8 }[won] * (/^World/.test(event) ? 2 : 1) || 0;
      if (won) this.note(`${won[0].toUpperCase()}${won.slice(1)} at the ${event}.`, 'belt'); else this.note(`Out of the ${event}.`);
      while (cup.left.length > 1) { const n = []; for (let i = 0; i < cup.left.length; i += 2) { const a = world.get(cup.left[i]), b = world.get(cup.left[i + 1]); let x = world.quick(a, b, 3); if (x.win === null) x = { win: 0, m: 'SD', rd: 3 }; world.record(a, b, x, { am: true, event }); const W = x.win ? b : a, L = W === a ? b : a; if (cup.left.length === 2) { world.medal(W, event, 'gold'); world.medal(L, event, 'silver'); if (/^World/.test(event)) world.honour(event, rec.div, W); } else if (cup.left.length === 4) world.medal(L, event, 'bronze'); n.push(W.id); } cup.left = n; }
      this.cupDone = { name: event, medal: won }; this.cup = null; this.newOffers();
    }

    /* ---------------- time ---------------- */
    /* Live one week. Returns 'fight', 'cup' or ''. */
    week() {
      if (this.over || this.due) return this.due || '';
      const { world, rec } = this; this.cupDone = null;
      const wk = (this.lastWeek = this.train()); this.heal();
      const inc = this.income(), out = this.costs(); this.money += inc - out; wk.money = inc - out;
      if (this.money < 0) { let cut = false; for (const k of ['spar', 'physio', 'food', 'coach']) while (this.team[k] && this.money < 0 && this.costs() > this.income()) { this.team[k]--; cut = true; } if (cut) wk.notes.push('You are broke. The people you could not pay have left.'); if (this.costs() > this.income()) this.diet.food = 'cheap'; this.money = Math.max(this.money, -2000); }
      this.f.age = this.age; rec.lvl = overall(this.f); rec.wear = this.f.wear;
      this.fame = clamp(this.fame - 0.03, 0, 100);
      const soon = EVENTS.find((e) => e.wk === (this.w + 1) % YEAR && this.entered && this.entered.name === e.name);
      world.step(soon ? { event: soon.name, div: rec.div } : {});
      this.mark();
      if (this.fight) { const m = world.get(this.fight.o); if (!m || m.st !== 'pro' && this.pro) { this.fight = null; wk.notes.push('Your opponent has pulled out. The fight is off.'); this.newOffers(); } }
      if (soon) { this.startCup(); if (this.cup) return (this.due = 'cup'); }
      if (this.fight && this.w >= this.fight.w) { const f = this.fight; f.miss = this.rng.chance(this.missRisk()); return (this.due = 'fight'); }
      this.offers = this.offers.filter((o) => o.until > this.w);
      if (!this.fight && (!this.offers.length || this.w % 3 === 0) && this.banned <= this.w + 4) this.newOffers();
      if (this.age >= 46 || this.f.wear > 260) this.retire(this.age >= 46 ? 'The commission will not license a man of 46.' : 'The doctors have taken away your licence. Too many hard fights.');
      return '';
    }
    mark() { if (this.w % 4 === 0 || !this.track.length) this.track.push([this.w, +overall(this.f).toFixed(1), +this.f.walk.toFixed(1), Math.round(this.money)]); }

    /* Who and what, for the engine. You are always the red corner. */
    card() {
      const { cup, fight } = this, v = this.venue(), m = cup ? this.cupFoe() : this.world.get(fight.o), P = BX.Rules.PRESETS, young = this.age < 19;
      const base = !this.pro ? P[young ? 'Youth amateur' : 'Amateur'] : P[fight.rounds >= 12 ? 'Title fight' : fight.rounds === 4 ? 'Pro debut' : 'Contender'];
      const b = BX.Fighter.clone(this.world.full(m)); b.attr = { ...b.attr };
      const key = cup ? `${cup.name}${this.w}${cup.left.length}` : 0, seed = cup ? BX.RNG.hash(`${this.world.seed}${key}${m.id}`) : fight.seed;
      return { a: this.ready(cup ? Math.min(9, cup.trauma * 0.12) : 0), b, rules: { ...base, judges: [...base.judges], rounds: cup ? 3 : fight.rounds, venue: v.k, place: v.n, fill: v.fill }, seed };
    }

    /* The fight is over: records, belts, money, body, reputation. Returns a summary for the screen. */
    settle(r) {
      const { cup, fight, world, rec, f, rng } = this, foe = cup ? this.cupFoe() : world.get(fight.o), me = r.corners[0], out = { foe: foe.name, foeId: foe.id, lines: [] };
      let win = r.winner; if (win === null && !this.pro) { win = rng.chance(0.5) ? 0 : 1; out.lines.push(`Level on the cards. The judges had to pick a winner, and it was ${win ? foe.name : 'you'}.`); }
      const res = { win, m: win === null ? 'D' : r.winner === null ? 'SD' : r.method, rd: r.round }, won = win === 0, stop = r.early, rank0 = this.pro ? this.rank() : this.amRank(); this.due = '';
      out.won = win === null ? null : won;
      const keys = !cup && fight.miss ? [] : cup ? [] : fight.keys, before = world.beltsOf(rec);
      if (!cup && fight.miss) out.lines.push(`You missed the weight${this.pro ? ' and lost a quarter of your purse' : ''}.${fight.keys.length ? ' No title could change hands to you.' : ''}`);
      if (cup) { const i = cup.left.indexOf(rec.id), first = i % 2 === 0; world.record(first ? rec : foe, first ? foe : rec, { ...res, win: win === null ? null : first ? win : 1 - win }, { am: true, event: cup.name }); }
      else if (this.pro) { const lost = fight.miss ? fight.keys.filter((k) => before.includes(k)) : []; world.record(rec, foe, res, { keys, rounds: fight.rounds }); for (const k of lost) world.vacate(rec.div, k, 'lost on the scales'); }
      else world.record(rec, foe, res, { am: true });
      rec.next = 1e9; foe.booked = false; f.wear = rec.wear;
      // The body.
      BX.Fighter.applyWear(f, { ...me, trauma: me.trauma * (this.pro ? 0.3 : 0.12), knockdowns: me.knockdowns * (this.pro ? 0.6 : 0.3) }); rec.wear = f.wear; const phys = this.tier('physio')[2];
      if (!cup || !won) {
        for (const i of me.injuries) this.injuries.push({ label: i.label, weeks: Math.max(1, Math.round(i.weeks * (1 - phys * 0.25) * (i.label === 'Concussion' ? 0.8 : 1))) });
        const longest = me.injuries.reduce((m, i) => Math.max(m, i.weeks), 0); this.banned = this.w + (me.stopped ? (this.pro ? 9 : 5) : 0) + (longest > 5 ? Math.round(longest * 0.5) : 0) + (this.pro ? 1 : 0);
      }
      this.tired = clamp(this.tired + 12 + me.trauma * 0.35 + r.round * 1.2, 0, 100); this.sharp = clamp(this.sharp + 10, 0, 100);
      // What the night taught him.
      if (this.age < 32) for (const k of ['iq', 'heart', 'defense', 'counter']) f.attr[k] = clamp(f.attr[k] + Math.max(0, f.potential + 4 - f.attr[k]) * 0.004 * Math.min(8, r.round), 1, 99);
      // Money and name.
      if (this.pro) {
        const cut = PROMOTERS.find((p) => p.name === this.promoter).cut, net = Math.round(fight.purse * (fight.miss ? 0.75 : 1) * (1 - cut)); this.money += net; this.earned += net; out.purse = net;
        const big = keys.filter((k) => World.WORLD.includes(k)).length, gain = won ? 1.2 + Math.max(0, world.fame(foe) - this.fame) * 0.09 + (stop ? 1 : 0) + (big ? 7 : keys.length ? 3 : 0) : win === null ? 0.3 : -2.5 - (stop ? 1.5 : 0); this.fame = clamp(this.fame + gain * (1 - Math.max(0, this.fame) / 130), 0, 100);
      }
      const after = world.beltsOf(rec), got = after.filter((k) => !before.includes(k)), gone = before.filter((k) => !after.includes(k)), how = HOW[res.m] || '';
      if (got.length) out.lines.push(`You are the new ${this.beltText(got)} holder.`); if (gone.length) out.lines.push(`You have lost the ${this.beltText(gone)}.`);
      if (keys.length && !got.length && after.length && won) out.lines.push(`You keep the ${this.beltText(keys.filter((k) => after.includes(k)).length ? keys.filter((k) => after.includes(k)) : keys)}.`);
      this.note(`${win === null ? 'Drew with' : won ? 'Beat' : 'Lost to'} ${foe.name}${win === null ? '' : ` ${how}`}${stop ? `, round ${r.round}` : ''}${cup ? ` (${cup.name}, ${this.cupStage().toLowerCase()})` : keys.length ? ` for the ${this.beltText(keys)}` : ''}.`, got.length ? 'belt' : won ? 'win' : 'loss');
      if (cup) { cup.trauma += me.trauma + me.knockdowns * 8; cup.path.push([foe.name, won]); const i = cup.left.indexOf(rec.id); this.cupNext({ ...res, win: i % 2 === 0 ? win : 1 - win }); if (this.cup && this.cup.left.includes(this.id)) { this.due = 'cup'; if (me.injuries.some((x) => x.weeks >= 6)) { out.lines.push('The doctor will not let you box on in this tournament.'); this.scratch(me); } else out.lines.push(`Through to the ${this.cupStage().toLowerCase()}.`); } else if (this.cupDone) out.lines.push(this.cupDone.medal ? `${this.cupDone.name}: ${this.cupDone.medal} medal.` : `Your ${this.cupDone.name} is over.`); }
      else { this.fight = null; }
      rec.lvl = overall(f); world.div[rec.div].rankAt = -99; const rank1 = this.pro ? this.rank() : this.amRank(); out.rank = [rank0, rank1];
      if (!this.cup) this.newOffers();
      return out;
    }
    /* Hurt between two tournament bouts: the next man goes through. */
    scratch(me) { for (const i of me.injuries) this.injuries.push({ label: i.label, weeks: i.weeks }); this.banned = this.w + 4; const i = this.cup.left.indexOf(this.id), foe = this.cupFoe(); this.due = ''; this.cupNext({ win: i % 2 === 0 ? 1 : 0, m: 'WO', rd: 0 }); return foe; }

    /* ---------------- the end ---------------- */
    score() { const r = this.rec, m = r.hon.reduce((s, h) => s + ({ gold: 3, silver: 2, bronze: 1 }[h[2]] * (/^World/.test(h[1]) ? 2 : 0.5)), 0); return Math.round(r.reigns * 8 + r.defs * 6 + ((r.divs || []).length - 1 > 0 ? ((r.divs || []).length - 1) * 18 : 0) + r.W * 0.8 + r.K * 0.3 - r.L * 1.5 + m + this.fame * 0.3); }
    standing(s = this.score()) { return s > 260 ? 'One of the greatest of all time' : s > 140 ? 'Hall of Fame' : this.rec.reigns ? 'A real champion' : s > 25 ? 'A respected contender' : s > 10 ? 'A solid professional' : 'He gave it a go'; }
    retire(why = '') {
      if (this.over) return; if (this.fight) { const m = this.world.get(this.fight.o); if (m) m.booked = false; this.fight = null; } this.cup = null; this.due = ''; this.offers = []; this.entered = null;
      this.rec.keep = true; this.over = { w: this.w, age: this.age, why, score: this.score(), text: this.standing() }; this.note(`Retired at ${Math.floor(this.age)}. ${why}`, 'belt'); this.world.retire(this.rec);
    }
  }

  BX.Career = Object.assign(Career, { DRILLS, PLANS, TEAM, FOOD, CARBS, EVENTS, PROMOTERS });
})(globalThis);
