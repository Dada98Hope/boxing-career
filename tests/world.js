/* node tests/world.js [seed]  -- runs a century and checks that it looks like boxing */
const assert = require('assert');
for (const f of ['core/rng', 'core/looks', 'core/people', 'core/styles', 'core/fighter', 'core/rules', 'core/injuries', 'core/scoring', 'core/engine', 'career/nations', 'career/hall', 'career/world']) require(`../js/${f}.js`);
const BX = globalThis.BX, W = BX.World, t0 = Date.now(), w = new W(+process.argv[2] || 7);
let least = 1e9;
while (w.year < 2026) { w.step(); if (w.w % 52 === 0) for (const d of w.div) least = Math.min(least, d.pro.length); }
console.log(`century in ${((Date.now() - t0) / 1000).toFixed(1)}s, men kept ${w.men.size}, ever ${w.nextId}, fewest professionals in a division ${least}`);
assert(least >= 200);
for (const d of [0, 4, 8]) {
  const r = w.ranking(d).map((i) => w.get(i)), line = (m, i) => `${i + 1}. ${m.name} ${m.W}-${m.L}-${m.D} (${m.K}) pts ${m.pts.toFixed(0)} lvl ${m.lvl.toFixed(0)} age ${w.age(m).toFixed(0)} ${w.beltsOf(m).join('/')}`;
  console.log(`\n${BX.WEIGHTS[d].name}: pros ${r.length}, amateurs ${w.div[d].am.length}`); console.log([0, 1, 2, 3, 4, 7, 14, 29, 59, 119, 199, 239].map((i) => r[i] && line(r[i], i)).filter(Boolean).join('\n'));
  for (const k in w.belts[d]) { const b = w.belts[d][k]; console.log(`  ${k}: ${b.name || 'vacant'} def ${b.defs}; ${b.log.length} reigns`); }
}
const all = w.div.flatMap((d) => d.pro).map((i) => w.get(i)), n = all.reduce((s, m) => s + m.W + m.L + m.D, 0), k = all.reduce((s, m) => s + m.K, 0), won = all.reduce((s, m) => s + m.W, 0);
console.log(`\nfights per man ${(n / all.length).toFixed(1)}, stoppages ${(100 * k / won).toFixed(0)}% of wins, age ${(all.reduce((s, m) => s + w.age(m), 0) / all.length).toFixed(1)}, level ${(all.reduce((s, m) => s + m.lvl, 0) / all.length).toFixed(0)}`);
console.log(w.records);
const great = [...w.men.values()].filter((m) => m.reigns).sort((a, b) => b.defs + b.reigns * 2 - a.defs - a.reigns * 2).slice(0, 6); console.log(great.map((m) => `${m.name} ${m.W}-${m.L}-${m.D} reigns ${m.reigns} defs ${m.defs} divs ${m.divs}`).join('\n'));
for (const d of w.div) for (const list of [d.pro, d.am]) assert.strictEqual(new Set(list).size, list.length);
for (const [d, B] of w.belts.entries()) for (const x of Object.values(B)) if (x.champ) { const m = w.get(x.champ); assert(m && m.st === 'pro' && m.div === d && m.belt); }
for (const [d, D] of w.div.entries()) {      // champions first, most belts on top, then contenders numbered from 1
  D.rankAt = -99; const r = w.ranking(d).map((i) => w.get(i)), belts = r.map((m) => w.worldBelts(m).length), places = r.map((m) => w.place(m)), n = belts.filter(Boolean).length;
  assert(belts.every((b, i) => !i || b <= belts[i - 1])); assert.deepStrictEqual(places, r.map((_, i) => (i < n ? 0 : i - n + 1)));
}
{ const H = BX.Hall.ofBoxing(w); console.log(`hall of fame: ${H.in.length} men, best ${H.in[0][0].name} with ${H.in[0][1]}`); assert(H.in.every(([m, p], i) => m.st === 'ret' && p >= 100 && Number.isFinite(p) && (!i || p <= H.in[i - 1][1]))); if (w.year >= 2020) assert(H.in.length > 80 && H.in.length < 280); }
const size = JSON.stringify({ ...w.pack(), men: [...w.men] }).length; console.log(`save ${(size / 1e6).toFixed(1)} MB`);
const again = W.unpack(structuredClone(w.pack())); for (let i = 0; i < 20; i++) { w.step(); again.step(); } assert.strictEqual(JSON.stringify([...w.men]), JSON.stringify([...again.men]));
console.log('World checks passed');
