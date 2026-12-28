/* Rule sets. A rule set names its gear and venue; resolve() turns that into the
   numbers the engine uses. */
(function (root) {
  const BX = (root.BX = root.BX || {});

  /* dmg, cut, swell, bone, hand: damage multipliers. chip: force that gets through a block.
     cover: how much less (+) or more (-) a guard covers. clinchWork: punches a second in the clinch.
     size: glove radius on screen, in feet. */
  const GLOVES = {
    bare:   { label: 'Bareknuckle', bare: true, dmg: 1.5,  cut: 9,   swell: 1.7,  bone: 4,   hand: 8,   chip: 0.26, cover: 0.28,  clinchWork: 1.1,  size: 0.19 },
    mma:    { label: '4 oz MMA gloves',         dmg: 1.3,  cut: 4.5, swell: 1.45, bone: 2.4, hand: 3.5, chip: 0.21, cover: 0.2,   clinchWork: 0.9,  size: 0.215 },
    '8oz':  { label: '8 oz',                    dmg: 1.06, cut: 2,   swell: 1.2,  bone: 1.1, hand: 1.1, chip: 0.14, cover: 0.03,  clinchWork: 0.35, size: 0.265 },
    '10oz': { label: '10 oz',                   dmg: 1,    cut: 1.7, swell: 1.15, bone: 1,   hand: 1,   chip: 0.13, cover: 0,     clinchWork: 0.35, size: 0.285 },
    '12oz': { label: '12 oz',                   dmg: 0.9,  cut: 1.2, swell: 1.05, bone: 0.8, hand: 0.7, chip: 0.12, cover: -0.05, clinchWork: 0.3,  size: 0.31 },
    '16oz': { label: '16 oz sparring',          dmg: 0.74, cut: 0.6, swell: 0.9,  bone: 0.5, hand: 0.4, chip: 0.1,  cover: -0.14, clinchWork: 0.3,  size: 0.355 },
  };
  const VENUES = {
    ring:    { label: 'Boxing ring', shape: 'square', ring: 20 },
    small:   { label: 'Small ring (16 ft)', shape: 'square', ring: 16 },
    octagon: { label: 'Octagon cage', shape: 'octagon', ring: 25 },
    circle:  { label: 'Round pit', shape: 'circle', ring: 18 },
  };
  const COMMON = {
    rounds: 10, roundTime: 180, restTime: 60,
    knockdownRule: 0,          // stop after N knockdowns in a round (0 = off)
    scoring: 'judges',         // 'judges' (three) or 'referee' (referee is sole scorer)
    referee: 'any',            // 'any', quick | normal | lenient, or a referee by name
    judges: ['any', 'any', 'any'],
    doctor: 'normal',          // strict | normal | lenient
    weighIn: 'day before',     // 'day before' or 'same day' (less time to put the weight back)
    gloves: 'auto',            // 'auto' = 8 oz up to welterweight, 10 oz above, as the pros do
    headgear: false, vest: false, venue: 'ring',
  };

  const PRESETS = {
    'Youth amateur': { ...COMMON, rounds: 3, roundTime: 120, weighIn: 'same day', gloves: '12oz', headgear: true, vest: true, knockdownRule: 3, referee: 'quick', doctor: 'strict' },
    'Amateur': { ...COMMON, rounds: 3, weighIn: 'same day', gloves: '12oz', headgear: true, vest: true, knockdownRule: 3, referee: 'quick', doctor: 'strict' },
    'Sparring': { ...COMMON, rounds: 6, gloves: '16oz', headgear: true, venue: 'small', scoring: 'referee', referee: 'quick' },
    'Pro debut': { ...COMMON, rounds: 4, scoring: 'referee' },
    'Contender': { ...COMMON, rounds: 10 },
    'Title fight': { ...COMMON, rounds: 12 },
    'Old school 15': { ...COMMON, rounds: 15, gloves: '8oz', referee: 'lenient', doctor: 'lenient' },
    'Cage boxing': { ...COMMON, rounds: 5, gloves: 'mma', venue: 'octagon' },
    'Bareknuckle': { ...COMMON, rounds: 5, roundTime: 120, gloves: 'bare', venue: 'circle', referee: 'lenient' },
  };

  function resolve(rules, weight) {
    const key = rules.gloves === 'auto' ? (weight <= 4 ? '8oz' : '10oz') : rules.gloves;
    const g = GLOVES[key], out = { bare: false, ...rules, ...g, ...VENUES[rules.venue], gloveKey: key };
    if (rules.headgear) { out.cut *= 0.35; out.bone *= 0.5; out.swell *= 0.7; out.dmg *= 0.92; }
    return out;
  }

  BX.Rules = { PRESETS, GLOVES, VENUES, resolve };
})(globalThis);
