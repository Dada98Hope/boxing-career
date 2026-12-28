/* node tests/balance.js [bouts] [presets,weights,styles,attrs,size,personas] [attribute,attribute...]
   Simulates many bouts, spread over the CPU cores, and prints the numbers to tune against. */
const { Worker, isMainThread, parentPort } = require('worker_threads');
for (const f of ['rng', 'looks', 'people', 'styles', 'fighter', 'rules', 'injuries', 'scoring', 'engine']) require(`../js/core/${f}.js`);
const BX = globalThis.BX, N = +process.argv[2] || 600;
const ONLY = (process.argv[3] || 'presets,weights,styles,attrs,size,personas').split(',');

const flat = (style, level = 65, weight = 5) => BX.Fighter.generate(new BX.RNG(7), { style, level, weight, spread: 0, age: 27, temper: 'Quiet professional' });
function simulate(a, b, rules, n = N, base = 0) {
  const out = { w: [0, 0, 0], m: {}, inj: {}, thrown: 0, landed: 0, pow: 0, rounds: 0, kd: 0, en: 0, enN: 0, side: [0, 1].map(() => ({ thrown: 0, jabT: 0, landed: 0, bodyL: 0, early: 0 })) };
  for (let s = 0; s < n; s++) {
    const swap = s % 2, r = new BX.Bout({ a: swap ? b : a, b: swap ? a : b, rules, seed: base * 104729 + s * 7919 + 13 }).run();
    r.corners.forEach((c, i) => { const t = out.side[swap ? 1 - i : i]; for (const k of ['thrown', 'jabT', 'landed', 'bodyL']) t[k] += c.stats[k]; if (r.early && r.winner === i) t.early++; });
    out.w[r.winner === null ? 2 : swap ? 1 - r.winner : r.winner]++;
    const k = r.early ? `${r.method}: ${r.detail}` : r.method;
    out.m[k] = (out.m[k] || 0) + 1;
    out.rounds += r.round;
    for (const c of r.corners) {
      out.thrown += c.stats.thrown; out.landed += c.stats.landed; out.pow += c.stats.powL; out.kd += c.knockdowns;
      if (!r.early) { out.en += c.energy; out.enN++; }
      for (const i of c.injuries) { const t = i.label.replace(/,.*| (left|right).*|Left |Right /g, ''); out.inj[t] = (out.inj[t] || 0) + 1; }
    }
  }
  return out;
}
const pct = (x, n) => `${((100 * x) / n).toFixed(1)}%`;
function show(title, o, n = N) {
  console.log(`\n== ${title}`);
  console.log(`  win ${pct(o.w[0], n)} / ${pct(o.w[1], n)}  draw ${pct(o.w[2], n)}   avg rounds ${(o.rounds / n).toFixed(1)}  kd/bout ${(o.kd / n).toFixed(2)}`);
  console.log(`  per man per round: thrown ${(o.thrown / 2 / o.rounds).toFixed(1)} landed ${(o.landed / 2 / o.rounds).toFixed(1)} (${pct(o.landed, o.thrown)}), power landed ${(o.pow / 2 / o.rounds).toFixed(1)}; energy at final bell ${(o.en / o.enN).toFixed(2)}`);
  console.log('  ' + Object.entries(o.m).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${pct(v, n)}`).join(' | '));
  console.log('  injuries per bout: ' + Object.entries(o.inj).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${(v / n).toFixed(2)}`).join(', '));
}


/* A small pool: each worker takes the next series when it is free. */
const queue = [], pool = [];
function series(a, b, rules, n = N, base = 0) { return new Promise((done) => queue.push({ job: [a, b, rules, n, base], done })); }
function startPool() {
  const feed = (w) => { const q = queue.shift(); if (!q) return w.terminate(); w.done = q.done; w.postMessage(q.job); };
  const size = Math.max(1, Math.min(queue.length, require('os').cpus().length - 2));
  for (let i = 0; i < size; i++) {
    const w = new Worker(__filename);
    w.on('message', (o) => { w.done(o); feed(w); });
    w.on('error', (e) => { console.error(e); process.exit(1); });
    pool.push(w); feed(w);
  }
}

async function main() {
  const P = BX.Rules.PRESETS, bp = flat('Boxer-puncher'), out = [];
  const add = (title, promise, n) => out.push(async () => show(title, await promise, n));
  if (ONLY.includes('presets')) {
    for (const k in P) add(k, series(bp, bp, P[k]));
    add('10-point mismatch', series(flat('Boxer-puncher', 72), flat('Boxer-puncher', 62), P.Contender));
  }
  if (ONLY.includes('weights')) for (const [w, t] of [[0, 'Flyweight 12'], [8, 'Heavyweight 12']]) add(t, series(flat('Boxer-puncher', 65, w), flat('Boxer-puncher', 65, w), P['Title fight']));
  if (ONLY.includes('styles')) {
    const names = Object.keys(BX.STYLES).filter((s) => BX.STYLES[s].family === 'Classic');
    const grid = names.map((r, i) => names.map((c, j) => (j > i ? series(flat(r), flat(c), P['Title fight']) : null)));
    out.push(async () => {
      console.log('\n== Styles, win% of row over column (12 rounds)');
      for (const [i, r] of names.entries()) console.log(r.padEnd(16) + (await Promise.all(grid[i])).map((o) => (o ? pct(o.w[0] + o.w[2] / 2, N) : '-').padStart(8)).join(''));
    });
  }
  if (ONLY.includes('attrs')) {
    const keys = process.argv[4] ? process.argv[4].split(',') : BX.KEYS;
    const rows = keys.map((k) => {
      const up = BX.Fighter.clone(bp); up.attr[k] = Math.min(99, up.attr[k] + 20);
      return [k, ['Contender', 'Bareknuckle'].map((r) => series(up, bp, P[r], N * 2))];
    });
    out.push(async () => {
      console.log('\n== Every attribute matters: win% with +20 in one attribute (gloved / bareknuckle)');
      for (const [k, ps] of rows) console.log(k.padEnd(12) + (await Promise.all(ps)).map((o) => pct(o.w[0] + o.w[2] / 2, N * 2).padStart(8)).join(''));
    });
  }
  if (ONLY.includes('size')) {
    const mod = (o) => Object.assign(BX.Fighter.clone(bp), o);
    const rows = [['height +10 cm', { height: bp.height + 10 }], ['reach +10 cm', { reach: bp.reach + 10 }], ['both +10 cm', { height: bp.height + 10, reach: bp.reach + 10 }],
      ...[160, 165, 169, 178, 183, 188, 194].map((w) => [`walks at ${w} lb`, { walk: w }])]
      .map(([t, o]) => [t, ['Amateur', 'Contender'].map((r) => series(mod(o), bp, P[r], N * 2))]);
    out.push(async () => {
      console.log(`\n== Size: win% against the same man at ${bp.height} cm, reach ${bp.reach}, walking at ${bp.walk} lb (same-day weigh-in, 3 rounds / day before, 10 rounds)`);
      for (const [t, ps] of rows) console.log(t.padEnd(16) + (await Promise.all(ps)).map((o) => pct(o.w[0] + o.w[2] / 2, N * 2).padStart(8)).join(''));
    });
  }
  if (ONLY.includes('personas')) {
    const names = Object.keys(BX.STYLES), men = names.map((s) => flat(s)), n = Math.max(2, Math.round(N / 50)), jobs = [];
    men.forEach((a, i) => men.forEach((b, j) => { if (j > i) jobs.push([i, j, series(a, b, P.Contender, n, i * 97 + j)]); }));
    out.push(async () => {
      const t = names.map(() => ({ w: 0, n: 0, r: 0, thrown: 0, jabT: 0, landed: 0, bodyL: 0, early: 0 }));
      for (const [i, j, p] of jobs) {
        const o = await p;
        [i, j].forEach((k, s) => { t[k].w += o.w[s] + o.w[2] / 2; t[k].n += n; t[k].r += o.rounds; for (const x in o.side[s]) t[k][x] += o.side[s][x]; });
      }
      console.log(`\n== ${names.length} personas, all against all (${t[0].n} bouts each, middleweight, 10 rounds)`);
      console.log('persona'.padEnd(32) + 'win%   by stoppage   thrown/rd   jab share   body share');
      names.map((s, i) => [s, t[i]]).sort((x, y) => y[1].w / y[1].n - x[1].w / x[1].n).forEach(([s, x]) =>
        console.log(s.padEnd(32) + [pct(x.w, x.n), pct(x.early, x.n), (x.thrown / x.r).toFixed(0), pct(x.jabT, x.thrown), pct(x.bodyL, x.landed)].map((v) => v.padEnd(12)).join('')));
    });
  }
  const t0 = Date.now();
  startPool();
  for (const f of out) await f();
  console.log(`\n${((Date.now() - t0) / 1000).toFixed(1)}s on ${pool.length} workers`);
}
if (isMainThread) main();
else parentPort.on('message', (job) => parentPort.postMessage(simulate(...job)));
