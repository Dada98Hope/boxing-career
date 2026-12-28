/* Cuts, swelling and broken bones: how they happen, what they do, how long they heal. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { clamp } = BX;

  const CUT_SITES = {
    'left eyebrow': { eye: 1, w: 4 }, 'right eyebrow': { eye: 1, w: 4 },
    'left eyelid': { eye: 1.3, w: 1 }, 'right eyelid': { eye: 1.3, w: 1 },
    'left cheek': { eye: 0.25, w: 2 }, 'right cheek': { eye: 0.25, w: 2 },
    'bridge of the nose': { eye: 0.3, w: 1.5 }, 'lip': { eye: 0.35, w: 1.5 }, 'forehead': { eye: 0.7, w: 1.5 },
  };
  const BREAKS = {
    nose: { label: 'Broken nose', weeks: 6, risk: 0.12 },
    jaw: { label: 'Broken jaw', weeks: 14, risk: 0.75 },
    orbital: { label: 'Fractured orbital bone', weeks: 20, risk: 0.6 },
    ribs: { label: 'Broken ribs', weeks: 9, risk: 0.3 },
    handL: { label: 'Broken left hand', weeks: 12, risk: 0.05 },
    handR: { label: 'Broken right hand', weeks: 12, risk: 0.05 },
  };

  const tough = (v) => Math.exp((v - 50) / 45);

  function addBreak(bout, f, kind) {
    if (f.breaks[kind]) return;
    f.breaks[kind] = true;
    if (kind === 'nose') f.noseBleed = 1;
    bout.emit({ type: 'injury', who: f.i, kind, label: BREAKS[kind].label });
  }

  /* A head shot of force F landed on f. side: 'L' or 'R' of f's face. */
  /* Where each punch leaves its mark on the face. */
  const ZONE = { jab: 'nose', cross: 'cheek', leadHook: 'cheek', overhand: 'brow', leadUpper: 'chin', rearUpper: 'chin', shortHook: 'cheek', shortUpper: 'chin', club: 'brow', elbow: 'brow', leadElbow: 'brow' };
  const SPLIT = { elbow: 4, leadElbow: 4 };        // a point of bone cuts where a fist bruises

  function headHit(bout, f, F, side, punch) {
    const { rng, rules } = bout;
    const skin = tough(f.a.cutRes);
    const word = side === 'L' ? 'left' : 'right';

    const zone = ZONE[punch] + (ZONE[punch] === 'cheek' || ZONE[punch] === 'brow' ? side : '');
    f.marks[zone] = Math.min(1, (f.marks[zone] || 0) + (F * 0.012 * rules.swell) / skin ** 0.5);

    // A cut the corner had closed can be punched open again.
    for (const c of f.cuts) if (c.bleed < 0.35 && !c.site.includes(side === 'L' ? 'right' : 'left') && rng.chance((F * (0.012 + 0.012 * c.sev) * Math.min(3, rules.cut) ** 0.5) / skin)) {
      c.bleed = 1; c.sev = Math.min(4, c.sev + 0.15);
      bout.emit({ type: 'injury', who: f.i, kind: 'cutReopen', site: c.site, sev: c.sev, label: `Cut on the ${c.site} is open again` });
    }

    // Swelling builds under one eye until it shuts.
    const before = f.swell[side];
    f.swell[side] = Math.min(1.3, before + (F * 0.0068 * rules.swell * rng.range(0.4, 1.6)) / skin);
    for (const mark of [0.5, 1]) {
      if (before < mark && f.swell[side] >= mark) {
        bout.emit({ type: 'injury', who: f.i, kind: mark === 1 ? 'eyeShut' : 'swelling', side, label: mark === 1 ? `${word} eye swollen shut` : `Swelling around the ${word} eye` });
      }
    }

    // Open cuts get worse; otherwise there is a chance of a new one.
    if (rng.chance((F * 0.0021 * (SPLIT[punch] ? Math.max(rules.cut, SPLIT[punch] * 2.5) : rules.cut)) / skin)) {
      const old = f.cuts.length && rng.chance(0.55) ? rng.pick(f.cuts) : null;
      if (old) {
        old.sev = Math.min(4, old.sev + rng.range(0.4, 1.1));
        old.bleed = 1;
        bout.emit({ type: 'injury', who: f.i, kind: 'cutWorse', site: old.site, sev: old.sev, label: `Cut on the ${old.site} opens up` });
      } else {
        const sites = Object.entries(CUT_SITES).filter(([s]) => !f.cuts.some((c) => c.site === s) && !s.includes(side === 'L' ? 'right' : 'left'));
        if (sites.length) {
          const site = rng.weighted(sites.map(([s, d]) => [s, d.w * (s === 'forehead' && !rules.bare ? 0.2 : 1)]));
          const cut = { site, sev: rng.range(0.5, 1.5) + F * 0.09, bleed: 1, run: 0 };
          f.cuts.push(cut);
          bout.emit({ type: 'injury', who: f.i, kind: 'cut', site, sev: cut.sev, label: `Cut on the ${site}` });
        }
      }
    }

    if (punch === 'jab' || punch === 'cross') { if ((f.breaks.nose || f.marks.nose > 0.5) && F > 1.4) f.noseBleed = Math.min(1, f.noseBleed + F * 0.09); }
    const bone = F * rules.bone;
    if ((rules.bare || rules.gloveKey === 'mma') && F > 3.2 && f.teeth < 6 && rng.chance(F * 0.006)) { f.teeth++; f.noseBleed = Math.max(f.noseBleed, 0.4); bout.emit({ type: 'injury', who: f.i, kind: 'tooth', label: 'Tooth knocked out' }); }
    if (rng.chance(bone * 0.00042)) addBreak(bout, f, 'nose');
    if (F > 2.6 && rng.chance((bone * 0.00016) / tough(f.a.chin))) addBreak(bout, f, 'jaw');
    if (F > 2.6 && f.swell[side] > 0.6 && rng.chance(bone * 0.00028)) addBreak(bout, f, 'orbital');
  }

  /* A clash of heads. */
  function butt(bout, f) {
    const site = bout.rng.pick(['left eyebrow', 'right eyebrow', 'forehead']);
    if (f.cuts.some((c) => c.site === site) || !bout.rng.chance(0.45 / tough(f.a.cutRes))) return;
    const cut = { site, sev: bout.rng.range(0.8, 1.9), bleed: 1, run: 0 };
    f.cuts.push(cut);
    bout.emit({ type: 'injury', who: f.i, kind: 'cut', site, sev: cut.sev, label: `Cut on the ${site} from a clash of heads` });
  }

  function bodyHit(bout, f, F) {
    if (F > 2 && bout.rng.chance((F * 0.00055 * bout.rules.bone ** 0.5 * (1 + f.bodyD / 60)) / tough(f.a.body))) addBreak(bout, f, 'ribs');
  }

  /* Throwing hard at a skull is hard on the hand that does it. */
  function handStress(bout, f, hand, F) {
    const key = f.handSide(hand);
    if (bout.rng.chance(F * 0.00006 * bout.rules.hand)) addBreak(bout, f, key);
  }

  /* 1 = sees everything, 0.3 = nearly blind. */
  function vision(f) {
    let v = 1;
    for (const s of ['L', 'R']) v -= f.swell[s] >= 1 ? 0.3 : f.swell[s] > 0.5 ? 0.08 : 0;
    for (const c of f.cuts) v -= 0.05 * c.sev * c.bleed * CUT_SITES[c.site].eye;
    if (f.breaks.orbital) v -= 0.12;
    return clamp(v, 0.3, 1);
  }

  const bleeding = (f) => f.cuts.reduce((s, c) => s + c.sev * c.bleed, 0) + f.noseBleed * 0.8;

  /* What the ringside doctor adds up when looking a fighter over. */
  function medicalRisk(f, bare) {
    let r = f.head * 0.0035;
    for (const c of f.cuts) r += c.sev * CUT_SITES[c.site].eye * (0.12 + 0.13 * c.bleed) * (bare ? 1.1 : 1);
    const shut = (f.swell.L >= 1) + (f.swell.R >= 1);
    r += shut === 2 ? 1.2 : shut * 0.3;
    for (const k in f.breaks) r += BREAKS[k].risk;
    return r;
  }

  /* The cutman's minute between rounds. */
  function cutman(f) {
    // Adrenaline and pressure stop a small cut and slow a big one. The wound stays.
    for (const c of f.cuts) c.bleed *= c.sev > 2.4 ? 0.45 : c.sev > 1.4 ? 0.2 : 0.05;
    f.noseBleed *= 0.35;
    for (const s of ['L', 'R']) f.swell[s] = Math.max(0, f.swell[s] - 0.03);
  }

  /* Post-fight list with recovery time, for the results page and career mode. */
  function report(f, knockedOut) {
    const out = [];
    if (knockedOut) out.push({ label: 'Concussion', weeks: 12 });
    for (const k in f.breaks) out.push({ label: BREAKS[k].label, weeks: BREAKS[k].weeks });
    if (f.teeth) out.push({ label: f.teeth > 1 ? `${f.teeth} teeth lost` : 'Lost a tooth', weeks: 1 });
    for (const c of f.cuts) out.push({ label: `${c.sev > 2.4 ? 'Deep cut' : c.sev > 1.4 ? 'Cut' : 'Small cut'}, ${c.site}`, weeks: Math.round(1 + c.sev * 1.8) });
    for (const s of ['L', 'R']) if (f.swell[s] > 0.5) out.push({ label: `${s === 'L' ? 'Left' : 'Right'} eye ${f.swell[s] >= 1 ? 'swollen shut' : 'swollen'}`, weeks: f.swell[s] >= 1 ? 3 : 1 });
    return out.sort((a, b) => b.weeks - a.weeks);
  }

  BX.Injuries = { headHit, butt, bodyHit, handStress, vision, bleeding, medicalRisk, cutman, report };
})(globalThis);
