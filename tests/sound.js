/* Measures every synthesised sound: is it clean, how long, how bright? */
require('../js/core/rng.js'); require('../js/ui/sound.js');
const { S, SR } = BX.Synth, assert = require('assert');
function measure(b) {
  let sum = 0, peak = 0, dc = 0; for (const v of b) { assert(Number.isFinite(v)); sum += v * v; peak = Math.max(peak, Math.abs(v)); dc += v; }
  let acc = 0, t50 = 0, t95 = 0; b.forEach((v, i) => { acc += v * v; if (!t50 && acc > sum / 2) t50 = i / SR; if (!t95 && acc > sum * 0.95) t95 = i / SR; });
  // energy by octave band, from a plain DFT at log-spaced frequencies
  let e = 0, c = 0; const from = Math.max(0, Math.floor(t50 * SR) - 4096), seg = b.slice(from, from + 8192);
  for (let f = 45; f < 12000; f *= 1.06) { let re = 0, im = 0; seg.forEach((v, i) => { const w = (6.28319 * f * i) / SR; re += v * Math.cos(w); im += v * Math.sin(w); }); const p = (re * re + im * im) * f; e += p; c += p * Math.log(f); }
  return { sec: +(b.length / SR).toFixed(2), 'half energy ms': Math.round(t50 * 1000), '95% ms': Math.round(t95 * 1000), 'centre Hz': Math.round(Math.exp(c / e)), peak: +peak.toFixed(2), dc: +(dc / b.length).toFixed(4) };
}
const out = {}; let t0 = Date.now();
for (const k in S) { const t = Date.now(), b = S[k](), ms = Date.now() - t; out[k] = { ...measure(b), 'build ms': ms }; assert(out[k].peak <= 0.91 && Math.abs(out[k].dc) < 0.02, k); }
console.table(out);
assert(out.body['centre Hz'] < out.head['centre Hz'] && out.head['centre Hz'] < out.bare['centre Hz'], 'body < head < bare knuckle in brightness');
