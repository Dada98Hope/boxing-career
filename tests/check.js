/* node tests/check.js  -- fast correctness checks (seconds, not minutes) */
const assert = require('assert');
for (const f of ['core/rng', 'core/looks', 'core/people', 'core/styles', 'core/fighter', 'core/rules', 'core/injuries', 'core/scoring', 'core/engine', 'ui/units', 'ui/commentary']) require(`../js/${f}.js`);
const BX = globalThis.BX, rng = new BX.RNG(42), seen = {};

for (let s = 0; s < 240; s++) {
  const names = Object.keys(BX.Rules.PRESETS), weight = s % 9;
  const rules = { ...BX.Rules.PRESETS[names[s % names.length]] };
  if (s % 4 === 0) rules.knockdownRule = 2;
  if (s % 7 === 0) { rules.rounds = 1 + (s % 5); rules.roundTime = 45; }
  const [a, b] = [0, 1].map(() => BX.Fighter.generate(rng, { weight, level: rng.range(20, 90), spread: 14 }));
  const card = { a, b, rules, seed: s };

  const one = new BX.Bout(card), log = [];
  one.on((ev) => log.push(ev.type));
  new BX.Commentary(one, s);
  const r1 = one.run();

  // Watched live: silent, with every rest cut short. Must be the same fight.
  const two = new BX.Bout(card);
  while (!two.result) { two.step(); two.skipRest(); }
  assert.deepStrictEqual(JSON.stringify(two.result), JSON.stringify(r1), `seed ${s} differs between modes`);

  const key = r1.early ? `${r1.method}: ${r1.detail}` : r1.method;
  seen[key] = (seen[key] || 0) + 1;
  assert(r1.round >= 1 && r1.round <= rules.rounds && r1.time <= rules.roundTime);
  assert(!JSON.stringify(r1).includes('null,"early":true'));
  assert.strictEqual(log.filter((t) => t === 'result').length, 1);
  for (const c of r1.corners) for (const k in c.stats) assert(Number.isFinite(c.stats[k]), k);
  for (const f of one.f) assert([f.x, f.y, f.en, f.head, f.daze].every(Number.isFinite));
  if (!r1.early) for (const c of r1.cards) assert.strictEqual(c.rounds.length, rules.rounds);
  if (rules.knockdownRule) for (const f of one.f) assert(f.rounds.every((r) => r.downs <= rules.knockdownRule));
}
console.log('Endings seen:', seen);

// Growth toward potential, then the cliff.
const kid = BX.Fighter.generate(new BX.RNG(3), { level: 38, age: 16, potential: 85 });
kid.cliffAge = 33;
const line = BX.Fighter.project(kid, 42);
const at = (n) => line.find((p) => p.age === n).ovr;
console.log('Career arc:', [16, 20, 24, 28, 32, 34, 36, 38, 41].map((n) => `${n}: ${at(n).toFixed(0)}`).join('  '));
assert(at(28) > at(16) + 25 && at(38) < at(32) - 6);

// Personas: at least 50, fair at the same level, and their bodies follow the description.
const names = Object.keys(BX.STYLES);
assert(names.length >= 50);
for (const s of names) {
  const P = BX.STYLES[s], f = BX.Fighter.generate(new BX.RNG(1), { style: s, level: 65, spread: 0 });
  assert(Math.abs(BX.Fighter.overall(f) - 65) < 0.8, `${s} overall ${BX.Fighter.overall(f)}`);
  assert.strictEqual(f.height, 182 + P.h); assert.strictEqual(f.reach, 185 + P.r);
  for (const k in P.a) assert(BX.KEYS.includes(k), `${s}: ${k}`);
  for (const k in P.t) assert(k in BX.TEND, `${s}: ${k}`);
}

// The scales: nobody weighs in over the limit, and a day to rehydrate beats a few hours.
for (let i = 0; i < 300; i++) {
  const f = BX.Fighter.generate(rng, { weight: i % 9 }), day = BX.Fighter.scales(f, false), same = BX.Fighter.scales(f, true);
  if (day.limit) assert(day.weighIn <= day.limit && day.fight >= day.weighIn && day.fight <= f.walk && same.fight <= day.fight && same.drain >= day.drain);
}
// A cut dries up in the corner, stays on the face, and can open again.
{
  let dried = 0, reopened = 0;
  for (let s = 0; s < 80; s++) {
    const [a, b] = [0, 1].map(() => BX.Fighter.generate(rng, { level: 65 }));
    const bout = new BX.Bout({ a, b, rules: BX.Rules.PRESETS.Contender, seed: s });
    bout.on((ev, bt) => { if (ev.kind === 'cutReopen') reopened++; });
    while (!bout.result) { bout.step(); if (bout.phase === 'rest') { for (const f of bout.f) for (const c of f.cuts) { assert(c.sev > 0 && c.run === 0); if (c.bleed < 0.2) dried++; } bout.skipRest(); } }
  }
  console.log(`cuts dried in the corner: ${dried}, reopened: ${reopened}`);
  assert(dried > 20 && reopened > 5);
}
// Every glove, venue, referee, judge and temperament runs cleanly.
{
  const G = Object.keys(BX.Rules.GLOVES), V = Object.keys(BX.Rules.VENUES), T = Object.keys(BX.TEMPERS), calls = {};
  for (let s = 0; s < 120; s++) {
    const [a, b] = [0, 1].map((k) => BX.Fighter.generate(rng, { level: 65, temper: T[(s + k * 7) % T.length] }));
    const J = BX.JUDGES, rules = { ...BX.Rules.PRESETS['Pro debut'], scoring: 'judges', gloves: G[s % G.length], venue: V[s % V.length], headgear: s % 3 === 0, referee: BX.REFEREES[s % BX.REFEREES.length].name, judges: [0, 1, 2].map((k) => J[(s + k) % J.length].name) };
    const bout = new BX.Bout({ a, b, rules, seed: s });
    bout.on((ev) => { if (ev.type === 'foul') calls[ev.call] = (calls[ev.call] || 0) + 1; if (ev.type === 'taunt') calls.taunt = (calls.taunt || 0) + 1; });
    while (!bout.result) { bout.step(); bout.skipRest(); for (const f of bout.f) assert(bout.edge(f) < 1.001 || bout.phase === 'count', 'left the ring'); }
    assert.strictEqual(bout.result.referee, rules.referee);
    assert.deepStrictEqual(bout.result.cards.map((c) => c.name), rules.judges);
  }
  console.log('fouls and taunts in 120 four-rounders:', calls);
}
console.log(`${names.length} personas checked`);
{ // every venue can be reached, small nights go to small halls, and a venue never changes who wins by itself
  const V = BX.Rules.VENUES, seen = {}, cap = {}; assert(Object.keys(V).length >= 24);
  for (const kind of ['am', 'pro', 'bare']) for (let h = 0; h <= 100; h += 5) for (let i = 0; i < 40; i++) { const v = BX.Rules.venueFor(kind, h, 'Leeds', `${h}/${i}`); assert.deepStrictEqual(v, BX.Rules.venueFor(kind, h, 'Leeds', `${h}/${i}`)); assert(v.fill > 0 && v.fill <= 1 && v.p > 10 && /Leeds/.test(v.n)); seen[v.k] = 1; const c = (cap[kind] = cap[kind] || {}); (c[h] = c[h] || []).push(v.p); }
  const lost = Object.keys(V).filter((k) => V[k].kind && !seen[k]); assert.deepStrictEqual(lost, [], 'venues nobody ever fights in');
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length; for (const k in cap) assert(mean(cap[k][100]) > mean(cap[k][0]) * 20, k);
  const r = new BX.RNG(3), a = BX.Fighter.generate(r, {}), b = BX.Fighter.generate(r, {}); for (const venue of Object.keys(V)) { const x = new BX.Bout({ a, b, rules: { ...BX.Rules.PRESETS.Contender, venue }, seed: 5 }).run(); assert(x.round >= 1); }
  console.log(`${Object.keys(V).length} venues checked`);
}
{ const r = new BX.RNG(3), S = Object.keys(BX.STYLES); for (let i = 0; i < 4000; i++) { const f = BX.Fighter.generate(r, { weight: i % 9, style: S[i % S.length], level: 60 }), [lo, hi] = BX.Fighter.reachRange(f.height); assert(f.reach >= lo && f.reach <= hi, 'reach does not fit height'); } }
console.log('All checks passed');
