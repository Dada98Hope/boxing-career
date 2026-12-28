/* node tests/career.js [careers] -- robots play whole careers, checking the books as they go */
const assert = require('assert'), { Worker, isMainThread, parentPort } = require('worker_threads');
for (const f of ['core/rng', 'core/looks', 'core/people', 'core/styles', 'core/fighter', 'core/rules', 'core/injuries', 'core/scoring', 'core/engine', 'career/nations', 'career/hall', 'career/world', 'career/career']) require(`../js/${f}.js`);
const BX = globalThis.BX, { World, Career } = BX, OVR = BX.Fighter.overall;

function play({ seed, talent, kind, weight }) {
  const world = new World(seed); while (world.year < 2026) world.step();
  const w = BX.WEIGHTS[weight], nat = Object.keys(BX.NATIONS)[seed % 26];
  let c = Career.create(world, { name: 'Test Man', nat, style: 'Boxer-puncher', talent, weight, stance: 'Orthodox', height: w.height, reach: w.reach, look: BX.makeLook(new BX.RNG(seed), 16), temper: 'Quiet professional' });
  const good = kind === 'good', arc = [], missed = { n: 0 }, tired = []; const D = { n: 0, exp: 0, real: 0, st: 0, ref: 0, fit: 0, tir: 0, shp: 0, cut: 0, wt: 0, gap: 0 }; let fights = 0, weeks = 0, inj = 0, wide = 0; const t = Date.now();
  while (!c.over && weeks++ < 1700) {
    if (weeks === 300 && seed % 2) c = Career.unpack(structuredClone(c.pack()));      // a save in the middle must change nothing
    const lim = w.open ? w.lb * 0.95 : w.lb * (c.pro ? 1.085 : 1.035);
    if (good) {
      c.diet.protein = 1; const m = c.maintenance(); c.diet.kcal = m + BX.clamp((lim - c.f.walk) * 160, -650, 300);
      const rich = c.money; c.team.coach = rich > 250000 ? 3 : rich > 25000 ? 2 : 1; c.team.food = rich > 60000 ? 2 : rich > 2500 ? 1 : 0; c.team.physio = rich > 90000 ? 2 : rich > 4000 ? 1 : 0; c.team.spar = rich > 200000 ? 2 : rich > 15000 ? 1 : 0;
    } else { c.diet.kcal = 3300; c.diet.food = 'cheap'; c.plans.base = { ...c.plans.base, road: 0, weights: 2, film: 0, core: 0, guard: 0, feet: 0 }; }
    for (const e of c.eventsAhead()) if (e.open && !c.entered && e.w - c.w < 6 && !c.fight) c.enter(e.name);
    if (!c.pro && c.age >= (good ? 20 : 18.2) && !c.fight && !c.cup) c.turnPro(1);
    if (!c.fight && c.offers.length && !c.blocked() && c.injuries.every((i) => i.weeks < 4) && !(c.entered && c.entered.w - c.w < 5)) {
      const s = c.offers.map((o, i) => { const m = world.men.get(o.o) || c.world.get(o.o); return [i, m ? (o.keys.length ? 30 : 0) - Math.abs(m.lvl - c.rec.lvl + 5) * 1.5 + Math.log(o.purse + 1) : -99]; }).sort((a, b) => b[1] - a[1]);
      c.accept(s[0][0]);
    }
    const due = c.week(); let guard = 0;
    while (c.due && guard++ < 6) { const card = c.card(), hall = c.venue(); assert(BX.Rules.VENUES[hall.k].kind.includes(c.pro ? 'pro' : 'am') && card.rules.venue === hall.k, 'wrong kind of venue'); (globalThis.halls = globalThis.halls || {})[hall.k] = (globalThis.halls[hall.k] || 0) + 1; assert(card.a && card.b && card.b.attr); assert.strictEqual(card.b.weight, card.a.weight, 'opponent from another division'); if (c.fight && c.fight.miss) missed.n++; const r = new BX.Bout(card).run(); if (c.pro) { const x = c.condition(); D.n++; D.exp += BX.logistic((c.rec.lvl - (c.world.get(c.fight.o)).lvl) / 4.5); D.real += r.winner === 0 ? 1 : r.winner === null ? 0.5 : 0; D.st += x.stamina; D.ref += x.reflexes; D.fit += c.fit; D.tir += c.tired; D.shp += c.sharp; D.cut += c.scale().drain; D.wt += c.scale().ratio; D.gap += c.rec.lvl - OVR(card.a); }
      const out = c.settle(r); fights++; assert(out.foe); }
    assert(!c.due, 'stuck on a fight'); tired.push(c.tired); inj += c.injuries.length > 0; 
    for (const k of BX.KEYS) assert(Number.isFinite(c.f.attr[k])); assert(Number.isFinite(c.money) && Number.isFinite(c.f.walk) && c.fat > 3 && c.fat < 60, `body ${c.f.walk} ${c.fat}`);
    if (weeks % 156 === 0) arc.push(`${c.age.toFixed(0)}:${OVR(c.f).toFixed(0)}/${Math.round(c.f.walk)}lb/${c.fat.toFixed(0)}%${c.pro ? '#' + c.rank() : 'am#' + c.amRank()}`);
    if (c.pro && ((c.age > 31 && c.rec.run <= -3) || c.age > 38 || OVR(c.f) < 45 && c.age > 30)) c.retire('Had enough.');
  }
  const r = c.rec;
  arc.push('| ' + Object.entries(globalThis.halls).sort((a, b) => b[1] - a[1]).map((h) => h.join(' ')).join(', ')); globalThis.halls = {};
  return { seed, talent, kind, div: w.name, arc: arc.join(' '), am: `${r.aW}-${r.aL}`, medals: r.hon.map((h) => h[2][0] + ':' + h[1].replace(/ Championships/, '')).join(', '), rec: `${r.W}-${r.L}-${r.D} (${r.K})`, reigns: r.reigns, defs: r.defs, belts: [...new Set(r.hist.filter((h) => h[6] && h[3] === 'W' && r.pro && h[0] >= r.pro).map((h) => h[6]))].join(' '), earned: c.earned, fame: Math.round(c.fame), score: c.over.score, text: c.over.text, missed: missed.n, end: `${c.over.age.toFixed(0)} wear ${c.f.wear.toFixed(0)} ${c.over.why}`, D: Object.entries(D).map(([k, v]) => `${k} ${(k === 'n' ? v : v / D.n).toFixed(2)}`).join(' '), tired: Math.round(tired.reduce((a, b) => a + b, 0) / tired.length), injWeeks: inj, fights: r.hist.filter((h) => h[0] >= r.pro && h[3] === 'W').map((h) => h[4]).join(' '), sec: (Date.now() - t) / 1000 };
}
if (isMainThread) {
  const N = +process.argv[2] || 12, jobs = Array.from({ length: N }, (_, i) => ({ seed: 11 + i, talent: ['gifted', 'good', 'honest'][i % 3], kind: i % 4 === 3 ? 'lazy' : 'good', weight: (i * 2 + 1) % 9 }));
  const size = Math.max(1, Math.min(N, require('os').cpus().length - 2)); let left = N;
  for (let i = 0; i < size; i++) { const k = new Worker(__filename); const next = () => (jobs.length ? k.postMessage(jobs.shift()) : k.terminate()); k.on('message', (o) => { const { arc, ...r } = o; console.log(`\n#${r.seed} ${r.talent}, ${r.kind}, ${r.div}: am ${r.am}, pro ${r.rec}, reigns ${r.reigns}, defences ${r.defs}, $${r.earned.toLocaleString('en-US')}, fame ${r.fame}, score ${r.score} "${r.text}"\n  ${arc}\n  medals: ${r.medals || '-'} | titles: ${r.belts || '-'} | missed weight ${r.missed}, tired ${r.tired}, weeks hurt ${r.injWeeks}, ${r.sec.toFixed(0)}s, ended ${r.end}\n  ${r.D}\n  ${r.fights}`); if (!--left) console.log('\nCareer checks passed'); next(); }); k.on('error', (e) => { console.error(e); process.exit(1); }); next(); }
} else parentPort.on('message', (j) => parentPort.postMessage(play(j)));
