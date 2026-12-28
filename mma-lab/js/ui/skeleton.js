/* One skeleton for everyone, in feet, with height. x and y are the canvas floor, z is up.
     BX.Skel.solve(spec, man)  -> joints, with bones that never change length
     BX.Skel.flesh(joints, man, out) -> the solid shapes the 3D painter draws
   spec: { p, q, spine, head, L, R, FL, FR, poles... } where q's are quaternions and hands and feet
   are places to reach for. Body axes are forward, right, up. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { clamp } = BX, RAD = Math.PI / 180;

  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.sqrt(dot(a, a)), norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const about = (n, r) => { const q = [0, 0, 0, Math.cos(r / 2)]; q[n] = Math.sin(r / 2); return q; };
  /* yaw: which way he faces. pitch: + leans forward, 90 = face down, -90 = on his back. roll: + leans to his right. Degrees. */
  const quat = (yaw = 0, pitch = 0, roll = 0) => qmul(qmul(about(2, yaw * RAD), about(1, pitch * RAD)), about(0, -roll * RAD));
  const frame = (q) => { const [x, y, z, w] = q; return { f: [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], r: [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], u: [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)] }; };
  const place = (o, F, v) => [0, 1, 2].map((i) => o[i] + F.f[i] * v[0] + F.r[i] * v[1] + F.u[i] * v[2]);
  const turn = (F, v) => place([0, 0, 0], F, v);

  const BONE = { spine1: 0.78, spine2: 0.86, neck: 0.62, shoulder: 0.6, hip: 0.31, upper: 1.0, fore: 0.98, thigh: 1.42, shin: 1.45 };

  /* Two bones reach for a target; the middle joint bends toward `pole`. */
  function reach(from, to, a, b, pole, floor = 0.12) {
    const v = sub(to, from), raw = len(v), d = clamp(raw, Math.abs(a - b) + 0.12, a + b - 0.004), dir = raw > 1e-4 ? mul(v, 1 / raw) : [1, 0, 0];
    const along = (a * a - b * b + d * d) / (2 * d), up = Math.sqrt(Math.max(0, a * a - along * along));
    let side = sub(pole, mul(dir, dot(pole, dir)));
    if (len(side) < 1e-3) side = cross(dir, [0.3, 0.5, 0.8]);
    side = norm(side);
    // No elbow or knee through the floor: swing it round until it clears.
    const base = from[2] + dir[2] * along, need = floor - base, lift = norm(sub([0, 0, 1], mul(dir, dir[2])));
    if (side[2] * up < need && lift[2] * up > 0.01) { let lo = 0, hi = 1; for (let i = 0; i < 9; i++) { const k = (lo + hi) / 2; if (norm(mix(side, lift, k))[2] * up < need) lo = k; else hi = k; } side = norm(mix(side, lift, hi)); }
    return { mid: add(add(from, mul(dir, along)), mul(side, up)), end: add(from, mul(dir, d)), miss: raw - d, side };
  }

  const bump = (pole, x) => (x ? add(norm(pole), mul(x, 2.4 / (1 + len(x) * 1.5))) : pole);      // an elbow or knee nudged out of the way

  function trunk(s) {
    const P = s.p, pq = s.q, cq = qmul(pq, s.spine || [0, 0, 0, 1]), hq = qmul(cq, s.head || [0, 0, 0, 1]);
    const FP = frame(pq), FC = frame(cq), FH = frame(hq), M = add(P, mul(FP.u, BONE.spine1)), C = add(M, mul(FC.u, BONE.spine2)), N = add(C, mul(FC.u, 0.16));
    return { P, M, C, N, H: add(N, mul(FH.u, BONE.neck)), FP, FC, FH };
  }

  function solve(s) {
    const j = s.trunk || trunk(s);
    for (const [k, m] of [['L', -1], ['R', 1]]) {
      let S = place(j.C, j.FC, [0, m * BONE.shoulder, -0.04]); const lead = s['w' + k] ? s['w' + k][0] : 0, e = s['e' + k] || [-0.25, 0.55, -0.8];
      const long = s.arm || 1, arm = reach(S, s[k], BONE.upper * long, BONE.fore * long, bump(s.world && s.world[k] ? s.world[k] : turn(j.FC, [e[0], e[1] * m, e[2]]), s['x' + k]));
      if (lead > 0.01) {                                   // the elbow leads: wrapping a neck, or throwing the elbow itself
        const aim = s['a' + k]; S = add(S, mul(norm(sub(aim, S)), 0.18 * lead));
        const E = add(S, mul(norm(sub(mix(arm.mid, aim, lead), S)), BONE.upper)); arm.mid = E; arm.end = add(E, mul(norm(sub(s[k], E)), BONE.fore)); arm.miss *= 1 - lead;
      }
      j['S' + k] = S; j['E' + k] = arm.mid; j['W' + k] = arm.end; j['missW' + k] = arm.miss;
      const Q = place(j.P, j.FP, [0, m * BONE.hip, -0.06]), n = s['k' + k] || [1, 0.22, 0.1], leg = reach(Q, s['F' + k], BONE.thigh, BONE.shin, bump(s.world && s.world['F' + k] ? s.world['F' + k] : turn(j.FP, [n[0], n[1] * m, n[2]]), s['xF' + k]), 0.17);
      j['Q' + k] = Q; j['K' + k] = leg.mid; j['A' + k] = leg.end; j['missA' + k] = leg.miss;
      // The foot lies flat on the floor, or follows the shin when it is in the air.
      const shin = norm(sub(leg.end, leg.mid)), fwd = norm(sub(leg.side, mul(shin, dot(leg.side, shin)))), given = s['t' + k];
      let flat = [leg.side[0] + shin[0] * 0.25, leg.side[1] + shin[1] * 0.25, 0]; flat = len(flat) > 0.12 ? norm(flat) : norm([fwd[0], fwd[1], 0.001]);
      const air = clamp((leg.end[2] - 0.34) / 0.5, 0, 1), lying = clamp(1 - Math.abs(shin[2]) * 1.8, 0, 1);
      const free = norm(add(mul(fwd, 0.62), mul(shin, 0.62)));
      j['T' + k] = given ? norm(given) : norm(mix(flat, free, Math.max(air, lying)));
    }
    return j;
  }

  /* ---------------- contact ---------------- */

  /* trunk: legs wrapped round him are meant to touch */
  const SOLID = [['P', 'M', 0.34], ['M', 'C', 0.35], ['SL', 'SR', 0.2], ['N', 'H', 0.25], ['QL', 'KL', 0.2], ['QR', 'KR', 0.2]], one = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  /* Closest points of two bones. */
  function nearest(p1, q1, p2, q2) {
    const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b;
    let s = den > 1e-9 ? one((b * f - c * e) / den) : 0, t = (b * s + f) / e; if (t < 0) { t = 0; s = one(-c / a); } else if (t > 1) { t = 1; s = one((b - c) / a); }
    return sub(add(p1, mul(d1, s)), add(p2, mul(d2, t)));
  }
  /* Arms and legs that run through the other man's trunk or head: { L, R, FL, FR } -> way out. */
  const LIMB = { L: [['SL', 'EL', 0.12], ['EL', 'WL', 0.09]], R: [['SR', 'ER', 0.12], ['ER', 'WR', 0.09]], FL: [['QL', 'KL', 0.18], ['KL', 'AL', 0.11]], FR: [['QR', 'KR', 0.18], ['KR', 'AR', 0.11]] };
  function clear(A, B, out) {
    for (const k in LIMB) for (const [a, b, r] of LIMB[k]) for (let i = 0; i < 4; i++) {
      const [c, d, q] = SOLID[i], v = nearest(A[a], A[b], B[c], B[d]), l = len(v), deep = r + q - 0.05 - l;
      if (deep > 0 && l > 0.01) out[k] = add(out[k] || [0, 0, 0], mul(v, (deep * 0.45) / l));
    }
    return out;
  }
  /* Which way, and how far, to push body A so that it stops sinking into body B. */
  function overlap(A, B, slack = 0.07, parts = SOLID) {
    let push = [0, 0, 0], most = 0;
    for (const [a, b, r] of parts) for (const [c, d, q] of parts) {
      const v = nearest(A[a], A[b], B[c], B[d]), l = len(v), deep = r + q - slack - l;
      if (deep <= 0) continue;
      const n = l > 0.02 ? mul(v, 1 / l) : [0, 0, 1]; push = add(push, mul(n, deep * deep)); most = Math.max(most, deep);
    }
    const l = len(push); return l > 1e-6 ? mul(push, most / l) : null;
  }

  /* ---------------- flesh ---------------- */

  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  const dark = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const MAT = { skin: 0, cloth: 1, glove: 2, hair: 3, face: 4, torso: 5, wrap: 6 };

  /* man: { skin, main, trim, look, kit, glove, size, vest, headgear, cell (face picture), id, girth, open:{L,R}, bruise, sweat, blood } */
  function flesh(j, man, out) {
    const skin = hex(man.skin), main = hex(man.main), trim = hex(man.trim), g = man.girth || 1, id = man.id * 8, second = man.kit === 'second', ref = man.kit === 'ref', clothed = second || ref;
    const top = second ? main : ref ? [0.87, 0.91, 0.95] : man.vest ? main : skin, legs = clothed ? [0.07, 0.08, 0.1] : skin, tight = man.glove === 'mma' && !clothed;
    const cone = (a, ra, b, rb, col, mat = 0, part = 0, col2 = col, cut = 2) => out.push([a[0], a[1], a[2], ra, b[0], b[1], b[2], rb, 0, 0, 0, 0, ...col, mat, ...col2, cut, id + part, 0, man.cell || 0, 0]);
    const egg = (c, F, rx, ry, rz, col, mat = 0, part = 0, col2 = col, cut = 2, extra = 0) => out.push([c[0], c[1], c[2], rx, F.f[0], F.f[1], F.f[2], ry, F.r[0], F.r[1], F.r[2], rz, ...col, mat, ...col2, cut, id + part, 1, man.cell || 0, extra]);
    const { P, M, C, N, H, FP, FC, FH } = j, bodyMat = clothed || man.vest ? MAT.cloth : MAT.torso, partTop = clothed || man.vest ? 1 : 0;

    // trunk: ribcage, waist, chest, back, shoulders
    egg(place(C, FC, [0, 0, -0.34]), FC, 0.385 * g, 0.585 * g, 0.62, top, bodyMat, partTop, top, 2, man.bruise || 0);
    egg(place(M, FP, [0.02, 0, 0.02]), { f: norm(add(FP.f, FC.f)), r: norm(add(FP.r, FC.r)) }, 0.33 * g, 0.44 * g, 0.6, top, bodyMat, partTop, top, 2, man.bruise || 0);
    for (const m of [-1, 1]) {
      egg(place(C, FC, [0.165 * g, m * 0.25 * g, -0.27]), FC, 0.2, 0.31 * g, 0.25, top, bodyMat === 5 ? 0 : bodyMat, partTop);        // chest
      egg(place(C, FC, [-0.17, m * 0.36 * g, -0.36]), FC, 0.2, 0.23 * g, 0.4, top, bodyMat === 5 ? 0 : bodyMat, partTop);               // back
      cone(place(C, FC, [-0.06, m * 0.42, 0.02]), 0.17 * g, place(N, FC, [-0.05, m * 0.1, 0.2]), 0.15, top, bodyMat === 5 ? 0 : bodyMat, partTop);
    }
    cone(N, 0.215 * g, mix(N, H, 0.75), 0.2 * g, skin);
    // hips and shorts
    const cloth = clothed ? legs : main;
    egg(place(P, FP, [0, 0, 0.03]), FP, 0.36 * g, 0.47 * g, 0.36, cloth, MAT.cloth, 2, clothed ? cloth : trim, clothed ? 2 : 0.62);
    for (const [k, m] of [['L', -1], ['R', 1]]) {
      egg(place(P, FP, [-0.17, m * 0.21, -0.12]), FP, 0.28 * g, 0.26 * g, 0.29, cloth, MAT.cloth, 2);
      const Q = j['Q' + k], K = j['K' + k], A = j['A' + k], T = j['T' + k], back = norm(sub(mul(norm(sub(A, Q)), dot(sub(K, Q), norm(sub(A, Q)))), sub(K, Q))), calf = len(sub(K, Q)) > 0 ? back : FP.f;
      cone(Q, 0.295 * g, K, 0.185 * g, legs, clothed ? 1 : 0, clothed ? 2 : 0);
      egg(add(mix(Q, K, 0.45), mul(calf, -0.07)), axis(sub(K, Q), calf), 0.55, 0.235 * g, 0.225 * g, legs, clothed ? 1 : 0, clothed ? 2 : 0);
      const down = tight ? 0.5 : 0.74;
      if (!clothed) cone(Q, 0.325 * g, mix(Q, K, down), (tight ? 0.27 : 0.3) * g, main, MAT.cloth, 2, trim, 0.86);
      cone(K, 0.185 * g, A, 0.105 * g, legs, clothed ? 1 : 0, clothed ? 2 : 0);
      egg(add(mix(K, A, 0.3), mul(calf, 0.075)), axis(sub(A, K), calf), 0.44, 0.165 * g, 0.155 * g, legs, clothed ? 1 : 0, clothed ? 2 : 0);
      egg(add(K, mul(calf, -0.06)), axis(sub(A, K), calf), 0.17, 0.15 * g, 0.15 * g, legs, clothed ? 1 : 0, clothed ? 2 : 0);
      const bare = man.glove === 'mma' && !clothed, shoe = clothed ? [0.05, 0.05, 0.06] : trim, foot = bare ? skin : shoe, heel = add(A, mul(T, -0.13)), low = [0, 0, bare ? -0.03 : -0.05];
      if (!bare && !clothed) cone(mix(K, A, 0.62), 0.14, A, 0.135, shoe, MAT.wrap, 3);
      cone(add(heel, low), bare ? 0.115 : 0.135, add(add(A, mul(T, 0.42)), [0, 0, T[2] < 0.3 && A[2] < 0.5 ? -0.09 : 0]), bare ? 0.105 : 0.125, foot, bare ? 0 : MAT.wrap, bare ? 0 : 3);
      if (bare) cone(add(A, mul(T, 0.42)), 0.1, add(A, mul(T, 0.6)), 0.075, foot);
    }
    // arms
    for (const [k, m] of [['L', -1], ['R', 1]]) {
      const S = j['S' + k], E = j['E' + k], W = j['W' + k], d = norm(sub(W, E)), sleeve = clothed ? top : skin, n = clothed ? 1 : 0, bi = norm(sub(W, S)), bulge = len(sub(E, S)) ? norm(add(sub(W, E), mul(sub(E, S), -0.2))) : bi;
      egg(place(S, FC, [0, m * 0.02, -0.02]), FC, 0.235 * g, 0.215 * g, 0.255, sleeve, n, n);
      cone(S, 0.19 * g, E, 0.135 * g, sleeve, n, n);
      egg(add(mix(S, E, 0.54), mul(bulge, 0.035)), axis(sub(E, S), bulge), 0.32, 0.165 * g, 0.16 * g, sleeve, n, n);
      const wrist = sub(W, mul(d, 0.2));
      cone(E, 0.14 * g, wrist, 0.092 * g, skin);
      egg(mix(E, W, 0.27), axis(sub(W, E), bulge), 0.31, 0.148 * g, 0.135 * g, skin);
      if (second) cone(E, 0.15 * g, mix(E, W, 0.25), 0.14 * g, top, 1, 1);
      hand(cone, egg, man, k, m, E, W, d, FC, skin, main, trim, clothed);
    }
    skull(cone, egg, man, H, FH, skin, main);
    return out;
  }
  const axis = (along, side) => { const f = norm(along), r = norm(sub(side, mul(f, dot(side, f)))); return { f, r: len(r) > 0.5 ? r : norm(cross(f, [0.2, 0.3, 0.9])) }; };

  function hand(cone, egg, man, k, m, E, W, d, FC, skin, main, trim, clothed) {
    const open = (man.open && man.open[k]) || 0, blood = (man.blood && man.blood[k]) || 0, red = (c) => mix(c, [0.45, 0.03, 0.04], Math.min(0.75, blood)), up = Math.abs(d[2]) > 0.92 ? FC.f : [0, 0, 1], F = axis(d, up), side = cross(F.f, F.r);
    const back = (v) => add(add(W, mul(d, v)), [0, 0, 0]), thumb = mul(side, m);      // thumbs point inward
    if (man.glove === 'bare' || clothed) {
      const c = man.kit === 'ref' ? [0.1, 0.11, 0.14] : skin;
      if (!clothed) cone(back(-0.28), 0.105, back(-0.1), 0.115, [0.88, 0.86, 0.79], MAT.wrap, 3);
      egg(back(0), F, 0.165, 0.12, 0.14, c, clothed ? 2 : 0, 3); egg(back(0.12), F, 0.1, 0.105, 0.145, red(c), clothed ? 2 : 0, 3); cone(add(back(-0.05), mul(thumb, 0.09)), 0.05, add(back(0.09), mul(thumb, 0.13)), 0.042, c, 0, 3);
    } else if (man.glove === 'mma') {                      // thin padding, wrist strap, free fingers
      cone(back(-0.3), 0.115, back(-0.13), 0.12, [0.06, 0.06, 0.07], MAT.wrap, 3, main, 0.45);
      egg(back(-0.01), F, 0.17, 0.115, 0.15, [0.07, 0.07, 0.085], MAT.glove, 3);
      egg(back(0.08 - open * 0.02), F, 0.1, 0.12 - open * 0.03, 0.155, red([0.13, 0.135, 0.155]), MAT.glove, 3);
      for (let i = 0; i < 4; i++) { const a = add(back(0.13), mul(side, (i - 1.5) * 0.072)), curl = 1 - open; cone(a, 0.043, add(add(a, mul(d, 0.03 + open * 0.16)), mul(F.r, -0.1 * curl - 0.03)), 0.037, skin, 0, 4); }
      cone(add(back(-0.06), mul(thumb, 0.1)), 0.052, add(back(0.08), mul(thumb, 0.15 + open * 0.05)), 0.043, skin, 0, 4);
    } else {
      const s = man.size;
      cone(back(-s * 1.25), s * 0.56, back(-s * 0.5), s * 0.62, trim, MAT.wrap, 3);
      egg(back(0), F, s * 1.02, s * 0.82, s * 0.9, red(main), MAT.glove, 4); egg(back(s * 0.35), F, s * 0.72, s * 0.8, s * 0.84, red(main), MAT.glove, 4);
      cone(add(back(-s * 0.35), mul(thumb, s * 0.72)), s * 0.27, add(back(s * 0.35), mul(thumb, s * 0.86)), s * 0.25, main, MAT.glove, 5);
    }
  }

  function skull(cone, egg, man, H, F, skin, main) {
    const L = man.look, c = hex(L.hairColor), at = (x, y, z) => place(H, F, [x, y, z]), hair = (x, z, rx, ry, rz, line) => egg(at(x, 0, z), F, rx, ry, rz, c, MAT.hair, 6, c, line);
    egg(at(0, 0, 0.05), F, 0.37, 0.305, 0.39, skin, MAT.face, 5, skin, 2, 0.05);
    egg(at(0.045, 0, -0.1), F, 0.285, 0.232, 0.31, skin, MAT.face, 5, skin, 2, -0.1);
    cone(at(0.33, 0, 0.03), 0.045, at(0.405, 0, -0.075), 0.062, skin, 0, 5);
    egg(at(0.29, 0, 0.115), F, 0.06, 0.18, 0.045, skin, MAT.face, 5, skin, 2, 0.115);
    for (const m of [-1, 1]) egg(at(-0.01, m * 0.305, 0), F, 0.075, 0.035, 0.105, skin, 0, 5);
    if (/Short beard|Full beard|Long beard|Mutton/.test(L.beard)) { const long = L.beard === 'Long beard' ? 0.14 : 0.03; egg(at(0.08, 0, -0.2 - long * 0.6), F, 0.265, 0.235, 0.22 + long, c, MAT.hair, 6, c, -2); }
    const st = L.hair;
    if (man.headgear && !man.kit.match(/ref|second/)) { hair(-0.015, 0.06, 0.43, 0.365, 0.45, 3); out3(egg, at, F, main); return; }
    if (st === 'Bald') return;
    if (st === 'Cornrows') {                               // tight rows from the hairline to the nape
      hair(-0.012, 0.062, 0.37, 0.309, 0.39, 0.32); const row = c.map((v, i) => (i < 3 ? Math.min(1, v * 1.5 + 0.035) : v));
      for (let i = -3; i <= 3; i++) { const y = i * 0.27, w = Math.sqrt(1 - y * y), pt = (a) => at(-0.012 + Math.cos(a) * w * 0.374, y * 0.313, 0.062 + Math.sin(a) * w * 0.395); for (let n = 0; n < 4; n++) cone(pt(0.85 + n * 0.55), 0.03, pt(1.4 + n * 0.55), 0.03, row, MAT.hair, 6); }
    }
    else if (st === 'Buzz cut' || st === 'Fade' || st === 'Receding') hair(-0.012, 0.062, 0.373, 0.312, 0.394, st === 'Receding' ? -0.15 : 0.34);
    else if (st === 'Afro') { hair(-0.012, 0.062, 0.375, 0.314, 0.396, 0.34); egg(at(-0.17, 0, 0.18), F, 0.43, 0.48, 0.46, c, MAT.hair, 6, c, 2); }
    else if (st === 'High top') { hair(-0.012, 0.062, 0.373, 0.312, 0.394, 0.3); egg(at(-0.03, 0, 0.36), F, 0.33, 0.29, 0.3, c, MAT.hair, 6, c, 2); }
    else if (st === 'Mohawk') egg(at(-0.06, 0, 0.18), F, 0.38, 0.075, 0.4, c, MAT.hair, 6, c, 0.55);
    else hair(-0.025, 0.075, 0.395, 0.33, 0.405, st === 'Fringe' ? 0.62 : 0.36);
    if (st === 'Curls') for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i / 16); egg(at(-0.07 + Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.28, 0.46 - r * r * 0.24), F, 0.1, 0.1, 0.09, c, MAT.hair, 6, c, 2); }
    if (st === 'Top knot') egg(at(-0.2, 0, 0.45), F, 0.13, 0.13, 0.13, c, MAT.hair, 7, c, 2);
    if (st === 'Mullet' || st === 'Dreadlocks') for (let i = -3; i <= 3; i++) cone(at(-0.3 + Math.abs(i) * 0.05, i * 0.085, 0.1), 0.075, at(-0.42 + Math.abs(i) * 0.06, i * 0.1, st === 'Mullet' ? -0.32 : -0.5), 0.05, c, MAT.hair, 6);
  }
  function out3(egg, at, F, main) { for (const [x, z, rx, ry, rz] of [[0.0, 0.3, 0.33, 0.3, 0.2], [-0.2, 0.05, 0.25, 0.33, 0.33]]) egg(at(x, 0, z), F, rx, ry, rz, main, MAT.glove, 7); for (const m of [-1, 1]) egg(at(0.08, m * 0.31, -0.08), F, 0.18, 0.08, 0.25, main, MAT.glove, 7); }

  BX.Skel = { solve, trunk, TRUNK: SOLID.slice(0, 4), overlap, clear, flesh, quat, qmul, frame, place, BONE, STRIDE: 24, v: { add, sub, mul, dot, len, norm, cross, mix } };
})(globalThis);
