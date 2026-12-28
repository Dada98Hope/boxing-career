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
    ring:    { label: 'Boxing ring', shape: 'square', ring: 20, hall: 0.8 },
    small:   { label: 'Gym sparring ring', shape: 'square', ring: 16, hall: 0.12 },
    octagon: { label: 'Octagon cage', shape: 'octagon', ring: 25, hall: 0.8 },
    circle:  { label: 'Round pit', shape: 'circle', ring: 18, hall: 0.8 },
  };
  /* Places where fights happen. kind: am, pro, bare; hype: how big a night suits the place (0 to 100);
     cap: how many it holds; hall: how loud and echoing; name: {c} is the town. How they look is in ui/arena.js. */
  const place = (key, label, name, kind, hype, cap, ring, hall, more = {}) => { VENUES[key] = { label, name, kind: kind.split(' '), hype, cap, ring, hall, shape: 'square', group: 'Boxing', ...more }; };
  place('boxclub', 'Boxing club', '{c} Boxing Club', 'am', [0, 14], 90, 16, 0.2);
  place('school', 'School gym', '{c} High School Gym', 'am', [0, 16], 220, 18, 0.34);
  place('church', 'Church hall', 'St Mark\'s Church Hall, {c}', 'am', [0, 15], 140, 16, 0.26);
  place('social', 'Working men\'s club', '{c} Working Men\'s Club', 'am pro', [0, 24], 260, 16, 0.34);
  place('barracks', 'Army drill hall', '{c} Barracks Drill Hall', 'am', [6, 28], 400, 18, 0.4);
  place('fair', 'City fair', '{c} City Fair', 'am', [6, 34], 700, 18, 0.42, { out: true });
  place('market', 'Market square', 'Market Square, {c}', 'am pro', [6, 38], 900, 18, 0.42, { out: true });
  place('sportscentre', 'City sports centre', '{c} City Sports Centre', 'am pro', [0, 42], 1200, 20, 0.5);
  place('college', 'University gym', 'University of {c} Fieldhouse', 'am', [18, 46], 1800, 20, 0.52);
  place('townhall', 'Town hall', '{c} Town Hall', 'am pro', [9, 42], 1100, 18, 0.5);
  place('nightclub', 'Nightclub', 'Club Saturn, {c}', 'pro', [0, 36], 600, 16, 0.5);
  place('ballroom', 'Hotel ballroom', 'Grand Hotel Ballroom, {c}', 'pro', [22, 48], 900, 18, 0.45);
  place('theatre', 'Old theatre', 'Palace Theatre, {c}', 'pro', [26, 52], 1500, 18, 0.6);
  place('icerink', 'Ice rink', '{c} Ice Rink', 'am pro', [30, 56], 3200, 20, 0.62);
  place('expo', 'Exhibition hall', '{c} Expo Hall', 'am pro', [36, 62], 4500, 20, 0.66);
  place('palace', 'Palace of sport', '{c} Palace of Sport', 'am pro', [44, 74], 7000, 20, 0.78);
  place('casino', 'Casino resort', 'The Golden Mile Casino, {c}', 'pro', [48, 80], 6000, 20, 0.74);
  place('bullring', 'Bullring', 'Plaza de Toros, {c}', 'pro', [46, 78], 9000, 20, 0.8, { out: true });
  place('beach', 'Beach arena', '{c} Beach Arena', 'pro', [50, 80], 8000, 20, 0.7, { out: true });
  place('gamesarena', 'World games arena', '{c} Games Arena', 'am', [68, 100], 12000, 20, 0.92);
  place('bigarena', 'National arena', '{c} National Arena', 'pro', [66, 94], 18000, 20, 1);
  place('stadium', 'Football stadium', '{c} Stadium', 'pro', [84, 120], 60000, 20, 1.1, { out: true });
  const bare = (key, label, name, hype, cap, ring, hall, more) => place(key, label, name, 'bare', hype, cap, ring, hall, { group: 'Bare knuckle', shape: 'circle', ...more });
  bare('barn', 'Barn', 'Hollis Farm Barn, near {c}', [0, 22], 120, 16, 0.35);
  bare('carpark', 'Underground car park', 'Level -3, {c}', [0, 26], 160, 16, 0.55);
  bare('scrapyard', 'Scrapyard', '{c} Scrapyard', [4, 34], 250, 17, 0.4, { out: true });
  bare('slaughter', 'Old slaughterhouse', 'The Old Slaughterhouse, {c}', [10, 44], 350, 16, 0.55, { shape: 'square' });
  bare('docks', 'Shipyard dock', 'Pier 9, {c} Docks', [16, 50], 600, 18, 0.48, { shape: 'square', out: true });
  bare('quarry', 'Quarry', '{c} Quarry', [24, 58], 1200, 20, 0.5, { out: true });
  bare('warehouse', 'Warehouse', 'Warehouse 12, {c}', [30, 70], 1500, 18, 0.66);
  bare('tramshed', 'Tram shed', '{c} Tram Shed', [46, 84], 3500, 18, 0.76);
  bare('bkcarena', 'BKC arena', 'BKC at the {c} Arena', [74, 120], 14000, 19, 1);

  /* Where would a night like this be held? The same key always gives the same answer. */
  function venueFor(kind, hype, city, key, { warm = true, only } = {}) {
    const rng = new BX.RNG(BX.RNG.hash(`venue${key}`)), h = BX.clamp(hype, 0, 100);
    const all = Object.entries(VENUES).filter(([k, v]) => v.kind && (only ? only.includes(k) : v.kind.includes(kind)) && (warm || !v.out || only)), mid = ([, v]) => Math.max(v.hype[0] - h, h - v.hype[1], 0), low = Math.min(...all.map(mid));
    const [k, v] = rng.pick(all.filter((e) => mid(e) === low)), full = BX.clamp(0.3 + ((h - v.hype[0]) / (v.hype[1] - v.hype[0])) * 0.55 + rng.range(-0.15, 0.2), 0.25, 1);
    return { k, n: v.name.replace('{c}', city), fill: Math.round(full * 100) / 100, p: Math.round(v.cap * full) };
  }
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
    clinch: 'break',           // 'break': the referee parts them; 'fight': they may fight out of it
    elbows: false,
  };

  const PRESETS = {
    'Youth amateur': { ...COMMON, rounds: 3, roundTime: 120, weighIn: 'same day', gloves: '12oz', headgear: true, vest: true, knockdownRule: 3, referee: 'quick', doctor: 'strict', venue: 'school' },
    'Amateur': { ...COMMON, rounds: 3, weighIn: 'same day', gloves: '12oz', headgear: true, vest: true, knockdownRule: 3, referee: 'quick', doctor: 'strict', venue: 'sportscentre' },
    'Sparring': { ...COMMON, rounds: 6, gloves: '16oz', headgear: true, venue: 'small', scoring: 'referee', referee: 'quick' },
    'Pro debut': { ...COMMON, rounds: 4, scoring: 'referee', venue: 'townhall' },
    'Contender': { ...COMMON, rounds: 10, venue: 'palace' },
    'Title fight': { ...COMMON, rounds: 12, venue: 'bigarena' },
    'Old school 15': { ...COMMON, rounds: 15, gloves: '8oz', referee: 'lenient', doctor: 'lenient' },
    'Cage boxing': { ...COMMON, rounds: 5, gloves: 'mma', venue: 'octagon' },
    'Bareknuckle': { ...COMMON, rounds: 5, roundTime: 120, gloves: 'bare', venue: 'circle', referee: 'lenient' },
    'Bareknuckle, anything goes': { ...COMMON, rounds: 3, roundTime: 180, gloves: 'bare', venue: 'barn', referee: 'lenient', doctor: 'lenient', clinch: 'fight', elbows: true, rough: 1.6, blind: 0.5 },
  };

  function resolve(rules, weight) {
    const key = rules.gloves === 'auto' ? (weight <= 4 ? '8oz' : '10oz') : rules.gloves;
    const g = GLOVES[key], out = { bare: false, ...rules, ...g, ...VENUES[rules.venue], gloveKey: key };
    out.gore = rules.gore || 1; out.cut *= out.gore ** 0.75; out.swell *= out.gore ** 0.3;
    if (!rules.fill) out.fill = 0.93;
    if (rules.headgear) { out.cut *= 0.35; out.bone *= 0.5; out.swell *= 0.7; out.dmg *= 0.92; }
    return out;
  }

  BX.Rules = { PRESETS, GLOVES, VENUES, resolve, venueFor };
})(globalThis);
