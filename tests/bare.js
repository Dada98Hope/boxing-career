/* node tests/bare.js [careers] [first] -- robots climb the bare-knuckle ladder, checking the books as they go */
const assert = require('assert');
for (const f of ['core/rng', 'core/looks', 'core/people', 'core/styles', 'core/fighter', 'core/rules', 'core/injuries', 'core/scoring', 'core/engine', 'career/nations', 'career/hall', 'career/world', 'career/career', 'career/bare']) require(`../js/${f}.js`);
const BX = globalThis.BX, { Bare } = BX, { ORGS, TOP } = Bare, n = +process.argv[2] || 24, from = +process.argv[3] || 0, sum = { n: 0, f: 0, age: 0, top: 0, champ: 0, best: 0, w: 0, stop: 0, tr: 0, cuts: 0, mins: 0 }, by = {};
function play(seed, talent, weight) {
  const W = BX.WEIGHTS[weight]; let c = Bare.create(seed, { name: 'Test Man', nat: Object.keys(BX.NATIONS)[seed % 26], style: Object.keys(BX.STYLES)[(seed * 7) % 50], talent, weight, stance: 'Orthodox', height: W.height, reach: W.reach, look: BX.makeLook(new BX.RNG(seed), 20), temper: Object.keys(BX.TEMPERS)[0] });
  let g = 0; const ages = [];
  while (!c.over && g++ < 1300) {
    if (g === 150) c = Bare.unpack(structuredClone(c.pack()));            // a save in the middle must change nothing
    if (c.invite && !c.fight) c.sign();
    c.plan = c.fight && c.fight.w - c.w < 2 ? { bag: 0, craft: 1, road: 1, clinch: 0, spar: 0, tough: 0 } : { bag: 1, craft: 2, road: 2, clinch: 1, spar: 1, tough: 1 };
    if (!c.fight && c.offers.length && c.injuries.every((i) => i.weeks < 2)) { const s = c.offers.map((o, i) => [i, (o.kind === 'title' ? 30 : o.kind === 'contender' ? 15 : 0) - Math.abs(c.get(o.o).lvl - c.rec.lvl + 2)]).sort((a, b) => b[1] - a[1]); c.accept(s[0][0]); }
    if (c.hands > 45) c.care('hands'); if (c.skin > 50) c.care('skin');
    if (c.week()) {
      const o = c.fight, O = ORGS[o.org], card = c.card(), b = new BX.Bout(card), r = b.run(), foe = c.get(o.o);
      assert(O.venues.includes(card.rules.venue)); assert(Math.abs(foe.div - c.div) <= 1, 'outside the combined class'); assert.deepStrictEqual([card.rules.rounds, card.rules.roundTime], O[o.kind]); assert(b.f.every((f) => Number.isFinite(f.weightIn ?? 0)));
      const was = c.champ, out = c.settle(r); assert(out.lines.every((l) => !/undefined|NaN/.test(l)), out.lines.join()); if (o.kind === 'title' && out.won && !c.over) assert(c.champ);
      sum.f++; sum.stop += r.early; sum.tr += r.corners[0].trauma; sum.cuts += r.corners[0].face.cuts.length; const x = (by[O.key] = by[O.key] || { n: 0, w: 0, early: 0, lvl: 0, me: 0 }); x.n++; x.w += out.won === true; x.early += r.early; x.lvl += foe.lvl; x.me += c.rec.lvl;
    }
    for (const k of BX.KEYS) assert(Number.isFinite(c.f.attr[k])); for (const k of ['rep', 'head', 'hands', 'skin', 'fit', 'tired', 'money']) assert(Number.isFinite(c[k]), k);
    for (let i = 0; i <= TOP; i++) { const t = c.roster(i).length; assert(t >= 6 && t < 30, `${ORGS[i].key} has ${t} men`); const ch = c.champs[i]; assert(!ch || c.get(ch).org === i, 'champion of another organisation'); }
    if (c.rec.run <= -4 && c.age() > 31 || c.age() > 36) c.retire('Enough.');
  }
  // The books: every reign follows the last one, and the open one is the champion.
  c.line.forEach((l, o) => { l.forEach((r, i) => { assert(r[4] === null ? i === l.length - 1 : r[4] >= r[3], 'reign'); if (i) assert(l[i - 1][4] <= r[3], 'two champions at once'); }); const open = l.length && l[l.length - 1][4] === null; assert.strictEqual(open ? l[l.length - 1][1] : 0, c.champs[o]); });
  const you = c.rec.t || { b: {}, w: {}, d: {} }, titles = c.rec.hist.filter((h) => / title$/.test(h[6])), add = (o) => Object.values(o).reduce((s, n) => s + n, 0);
  assert.strictEqual(add(you.b), titles.length); assert.strictEqual(add(you.w), c.belts.length); assert.strictEqual(add(you.w) + add(you.d), titles.filter((h) => h[3] === 'W').length);
  const hall = BX.Hall.ofBare(c), pts = BX.Hall.bare(c.rec, TOP).points; assert(hall.in.length > 8 && hall.in.length < 90, `${hall.in.length} in the hall`); assert.strictEqual(hall.in.some(([m]) => m.you), pts >= 100); sum.hall = (sum.hall || 0) + (pts >= 100); if (c.belts.some((b) => b[1] === TOP)) (sum.pts = sum.pts || []).push(pts);
  // A save from before the history existed must get one, and keep its own man.
  if (seed % 4 === 0) { const o = structuredClone(c.pack()); delete o.line; for (const m of o.men.values()) delete m.t; const d = Bare.unpack(o); assert(d.line.every((l) => l.length > 20)); assert.strictEqual(d.men.size > 100, true); assert(BX.Hall.ofBare(d).in.length > 8); assert(Math.abs(BX.Hall.bare(d.rec, TOP).points - pts) <= 1, 'points changed'); assert.deepStrictEqual(d.champs, c.champs); }
  const r = c.rec; assert.strictEqual(r.hist.length, r.W + r.L + r.D);
  sum.n++; sum.age += c.over.age; sum.top += c.best === TOP; sum.champ += c.belts.some((b) => b[1] === TOP); sum.best += c.best;
  console.log(`${talent.padEnd(7)} ${r.W}-${r.L}-${r.D} (${r.K} KO), best ${ORGS[c.best].key}, ${c.belts.map((b) => ORGS[b[1]].key).join('/') || 'no belts'}, age ${c.over.age.toFixed(1)}, rep ${c.rep.toFixed(0)}, head ${c.head.toFixed(0)}, hands ${c.hands.toFixed(0)}, skin ${c.skin.toFixed(0)}, level ${c.rec.lvl.toFixed(0)}/${c.f.potential}, $${Math.round(c.money)}: ${c.over.text}`);
}
const t = Date.now(); for (let i = from; i < from + n; i++) play(1000 + i, ['gifted', 'good', 'honest'][i % 3], i % 9);
for (const o of ORGS) if (by[o.key]) { const x = by[o.key]; console.log(o.key.padEnd(5), `${x.n} fights, won ${Math.round((100 * x.w) / x.n)}%, stopped early ${Math.round((100 * x.early) / x.n)}%, opponents ${Math.round(x.lvl / x.n)} against ${Math.round(x.me / x.n)}`); }
console.log(`${sum.n} careers: ${(sum.f / sum.n).toFixed(1)} fights, over at ${(sum.age / sum.n).toFixed(1)}, reached the BKC ${sum.top}, champions ${sum.champ}, hall ${sum.hall} (BKC champions' points ${(sum.pts || []).join(' ')}), stopped early ${Math.round((100 * sum.stop) / sum.f)}%, trauma ${(sum.tr / sum.f).toFixed(1)}, cuts ${(sum.cuts / sum.f).toFixed(1)}; ${((Date.now() - t) / 1000).toFixed(1)} s`);
// The levels of the ladder must stay apart by themselves.
{ const c = Bare.create(5, { name: 'Nobody', nat: 'Ireland', style: 'Boxer-puncher', talent: 'good', weight: 4, stance: 'Orthodox', height: 178, reach: 181, look: BX.makeLook(new BX.RNG(1), 20), temper: Object.keys(BX.TEMPERS)[0] }); for (let i = 0; i < 520; i++) c.week(); const l = ORGS.map((o, i) => { const r = c.roster(i).filter((m) => !m.you); return Math.round(r.reduce((s, m) => s + m.lvl, 0) / r.length); }); console.log('Average level by organisation after ten years:', l.join(' ')); assert(l[9] > l[0] + 25); }
