/* Checks every paired move: grips that slip, bodies inside each other, parts under the floor, jerks.
   node tests/moves.js [-v] */
const vm = require('vm'), fs = require('fs'), path = require('path');
for (const f of ['core/rng', 'ui/skeleton', 'ui/moves']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), f);
const { sub, add, mul, dot, len } = BX.Skel.v, cl = (x) => Math.max(0, Math.min(1, x));
const PARTS = [['belly', 'P', 'M', 0.33], ['chest', 'M', 'C', 0.34], ['shoulders', 'SL', 'SR', 0.19], ['head', 'N', 'H', 0.24], ['thighL', 'QL', 'KL', 0.2], ['thighR', 'QR', 'KR', 0.2], ['shinL', 'KL', 'AL', 0.11], ['shinR', 'KR', 'AR', 0.11], ['armL', 'SL', 'EL', 0.13], ['armR', 'SR', 'ER', 0.13], ['foreL', 'EL', 'WL', 0.09], ['foreR', 'ER', 'WR', 0.09]];
function gap(p1, q1, p2, q2) {                             // distance between two bones
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b;
  let s = den > 1e-9 ? cl((b * f - c * e) / den) : 0, t = (b * s + f) / e; if (t < 0) { t = 0; s = cl(-c / a); } else if (t > 1) { t = 1; s = cl((b - c) / a); }
  return len(sub(add(p1, mul(d1, s)), add(p2, mul(d2, t))));
}
let bad = 0;
for (const n in BX.Moves.LIST) {
  const m = BX.Moves.LIST[n], worst = {}, log = {}; let pv = null, top = [0, ''];
  for (let t = 0; t <= m.time; t += 1 / 60) {
    const j = BX.Moves.at(n, t);
    for (const [an, a1, a2, ar] of PARTS) for (const [bn, b1, b2, br] of PARTS) { const g = ar + br - gap(j[0][a1], j[0][a2], j[1][b1], j[1][b2]), k = `${an} in his ${bn}`; if (g > 0.12 && g > (worst[k] || [0])[0]) worst[k] = [+g.toFixed(2), +t.toFixed(2)]; }
    j.forEach((q, i) => { for (const k of ['WL', 'WR', 'AL', 'AR']) if (q['miss' + k] > 0.4) { const o = (log[`${'AB'[i]} ${k} cannot reach`] ||= [0, 0]); if (q['miss' + k] > o[0]) { o[0] = +q['miss' + k].toFixed(2); o[1] = +t.toFixed(2); } }
      for (const k in q) if (Array.isArray(q[k]) && k[0] !== 'T') { if (q[k][2] < 0.02) log[`${'AB'[i]} ${k} under the floor`] = [+q[k][2].toFixed(2), +t.toFixed(2)]; if (pv) { const v = len(sub(q[k], pv[i][k])) * 60; if (v > top[0]) top = [+v.toFixed(1), `${'AB'[i]} ${k} at ${t.toFixed(2)}`]; } } });
    pv = j;
  }
  const deep = Object.entries(worst).sort((a, b) => b[1][0] - a[1][0]).slice(0, 9), fail = deep.length && deep[0][1][0] > 0.35 || Object.keys(log).length || top[0] > 95; if (fail) bad++;
  console.log(`${fail ? 'LOOK' : 'ok  '} ${n}: fastest ${top.join(' ')}`); for (const [k, v] of [...deep, ...Object.entries(log)]) console.log(`       ${k}: ${v[0]} ft at ${v[1]} s`);
}
process.exitCode = bad ? 1 : 0;
