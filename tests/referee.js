/* How often is the referee in the way? Runs the real camera code with a canvas that draws nothing. */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 6 }) : /Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => ((t[k] = v), true) });
const canvas = () => ({ getContext: () => ctx, clientWidth: 800, clientHeight: 588, width: 0, height: 0 });
globalThis.document = { createElement: canvas };
for (const f of ['core/rng', 'core/looks', 'core/people', 'core/styles', 'core/fighter', 'core/rules', 'core/injuries', 'core/scoring', 'core/engine', 'ui/paint', 'ui/faceview', 'ui/arena', 'ui/figure', 'ui/fall', 'ui/ringview']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), f);
let n = 0, between = 0, near = 0, touch = 0, top = 0, still = 0, clinch = 0, far = 0, jump = 0;
const presets = ['Contender', 'Bareknuckle', 'Cage boxing', 'Sparring'];
for (let s = 0; s < +(process.argv[2] || 24); s++) {
  const r = new BX.RNG(s), mk = () => BX.Fighter.generate(r, { weight: s % 8, level: 70 }), bout = new BX.Bout({ a: mk(), b: mk(), rules: BX.Rules.PRESETS[presets[s % 4]], seed: s }), v = new BX.RingView(canvas(), bout);
  let px = null, py, open = 0;
  while (!bout.result && bout.round < 4) {
    bout.step(); if (bout.phase === 'rest') { bout.skipRest(); px = null; continue; }
    if (bout.result) break;
    v.draw({ mode: 'live', dt: BX.TICK, alpha: 1 });
    const [a, b] = bout.f, q = v.ref, dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy, u = BX.clamp(((q.x - a.x) * dx + (q.y - a.y) * dy) / L, 0, 1), d = Math.hypot(q.x - a.x - dx * u, q.y - a.y - dy * u);
    if (px !== null) { const sp = Math.hypot(q.x - px, q.y - py) / BX.TICK; if (sp > top) top = sp; if (sp > 12) jump++; if (bout.phase === 'fight' && sp < 0.3) still++; } px = q.x; py = q.y;
    if (bout.phase !== 'fight') { open = 0; continue; }
    if (bout.clinch) { clinch++; open = 0; continue; }
    if (++open < 24) continue;                             // a moment to step out after a break
    n++; if (d < 1.1) touch++; if (d < 1.9) near++; if (u > 0.05 && u < 0.95 && d < 1.3) between++; if (d > 9) far++;
  }
}
const pc = (x) => `${((100 * x) / n).toFixed(2)}%`;
console.log({ frames: n, 'between them': pc(between), 'touching': pc(touch), 'too close': pc(near), 'too far': pc(far), 'standing still': pc(still), 'top speed ft/s': +top.toFixed(1), jumps: jump });
