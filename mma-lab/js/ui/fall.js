/* Going down and getting up. A fall is a list of timed poses chosen from the punch that caused
   it. Poses are 3D skeletons (forward, sideways, height, in feet) drawn from above.
   Sideways is measured toward the lead side, so southpaws mirror by themselves. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { clamp, lerp } = BX, { TAU, shade, blob, oval } = BX.paint;

  // pelvis, chest, head, then lead and rear: knee, foot, hand. roll: 1 = shoulders stacked on their side
  const J = ['P', 'C', 'H', 'Ka', 'Fa', 'Ga', 'Kb', 'Fb', 'Gb'];
  const pose = (roll, ...v) => { const o = { roll }; J.forEach((j, i) => (o[j] = v[i])); return o; };
  const POSES = {
    stand:  pose(0, [-.2, 0, 3.1], [-.17, 0, 4.7], [.07, 0, 5.6], [.1, .26, 1.7], [.36, .24, .1], [.78, .3, 4.8], [-.35, -.3, 1.7], [-.62, -.34, .1], [.5, -.3, 4.8]),
    reel:   pose(0, [-.3, 0, 3], [-.72, 0, 4.4], [-1.1, .06, 5.1], [.15, .25, 1.7], [.42, .25, .1], [.05, .95, 4.5], [-.45, -.3, 1.6], [-.8, -.35, .1], [-.2, -1.05, 4.2]),
    buckle: pose(0, [-.2, 0, 2.4], [.12, 0, 3.8], [.45, .06, 4.4], [.48, .3, 1.4], [.3, .28, .1], [.42, .6, 2.5], [.1, -.35, 1.2], [-.7, -.35, .1], [.2, -.65, 2.4]),
    hunch:  pose(0, [-.4, 0, 2.7], [.25, 0, 3.7], [.72, .02, 4], [.3, .3, 1.5], [.3, .26, .1], [.34, .24, 3], [-.1, -.32, 1.4], [-.66, -.34, .1], [.3, -.2, 2.9]),
    knees:  pose(0, [-.3, 0, 1.6], [-.02, 0, 3.1], [.3, .05, 3.9], [.2, .3, .2], [-1, .3, .15], [.35, .75, 1.4], [.12, -.32, .2], [-1.05, -.35, .15], [.2, -.75, 1.3]),
    knee:   pose(0, [-.3, 0, 1.7], [.15, 0, 3.1], [.48, 0, 3.9], [.75, .32, 1.6], [.65, .32, .1], [.78, .4, 1.9], [-.15, -.3, .15], [-1.35, -.32, .15], [.8, -.65, .4]),
    fours:  pose(0, [-.5, 0, 1.75], [.95, 0, 1.7], [1.68, 0, 1.4], [-.35, .33, .15], [-1.6, .35, .15], [1.35, .55, .15], [-.6, -.33, .15], [-1.85, -.38, .15], [1.15, -.6, .15]),
    seat:   pose(0, [-1.2, 0, .45], [-1.7, 0, 1.9], [-1.52, 0, 2.8], [-.2, .42, 1.3], [.75, .45, .15], [-2.2, .9, .2], [-.15, -.4, .9], [.95, -.5, .15], [-.9, -.75, 1]),
    back:   pose(0, [-1.5, 0, .45], [-3, .04, .5], [-3.8, .12, .4], [-.32, .5, 1], [.72, .55, .15], [-2.95, 1.75, .2], [-.2, -.3, .4], [1.15, -.45, .15], [-2.05, -1.35, .2]),
    stiff:  pose(0, [-1.5, 0, .45], [-3, 0, .5], [-3.8, .04, .45], [-.2, .2, .3], [1.12, .24, .15], [-2.35, .45, 1.6], [-.2, -.2, .3], [1.1, -.26, .15], [-2.3, -.4, 1.5]),
    side:   pose(.75, [-1.3, 0, .6], [-2.72, .12, .65], [-3.4, .38, .5], [-.35, .7, .5], [.55, .3, .2], [-2.75, 1.35, .2], [-.15, .25, .4], [1, -.2, .2], [-2, .8, .35]),
    face:   pose(0, [.9, 0, .45], [2.4, 0, .45], [3.15, .14, .35], [-.4, .28, .3], [-1.7, .35, .15], [3.05, 1.2, .15], [-.4, -.3, .3], [-1.75, -.5, .15], [1.5, -.98, .15]),
    curl:   pose(.65, [-.2, 0, .55], [1, .25, .65], [1.6, .62, .5], [.55, 1, .6], [-.55, 1.35, .3], [.8, .72, .8], [.32, .8, .3], [-.85, 1.05, .2], [.58, .58, .9]),
  };
  const GET_UP = { back: ['seat', 'knee'], stiff: ['seat', 'knee'], side: ['seat', 'knee'], seat: ['knee'], face: ['fours', 'knee'], curl: ['fours', 'knee'], fours: ['knee'], knee: [] };

  /* hit: { p, side, F, body }; c: the engine's count { severity, riseAt, out }; worn: 0..1 damage already taken */
  function make(hit, c, worn = 0, chance = Math.random) {
    const hook = /Hook/.test(hit.p), over = hit.p === 'overhand', upper = /Upper/.test(hit.p), sev = c.severity, r = chance();
    let kind, keys, twist = 0;
    if (hit.body || c.body) {                              // a beat of nothing, then the legs refuse
      kind = sev > 0.7 || c.riseAt > 8 ? 'curl' : 'knee';
      keys = [[0.18, 'hunch', 0.1], [0.62, 'hunch', 0.2], [1.1, 'knees', 0.5]];
      keys.push(kind === 'curl' ? [1.75, 'fours', 0.8] : [1.6, 'knee', 1]);
      if (kind === 'curl') keys.push([2.6, 'curl', 1]);
      twist = (r - 0.5) * 0.7;
    } else if (c.out) {
      twist = hook ? -hit.side * (1.2 + r * 0.5) : (r - 0.5) * 0.5;
      if (over || (hook && r < 0.3)) { kind = 'face'; keys = [[0.3, 'buckle', 0.15], [0.58, 'knees', 0.3], [0.98, 'face', 1]]; }
      else if (hook && r > 0.7) { kind = 'side'; keys = [[0.16, 'reel', 0.3], [0.82, 'side', 1]]; }
      else { kind = 'stiff'; keys = [[0.14, 'reel', 0.2], [0.86, 'stiff', 1], [2.2, 'stiff', 1], [3.4, 'back', 1]]; }     // rigid as a plank
    } else if (worn > 0.62 || (hook && sev < 0.2)) {       // no single punch did it: the legs just go
      kind = sev > 0.5 ? 'side' : 'fours'; twist = hook ? -hit.side * 0.8 : (r - 0.5) * 1.1;
      keys = [[0.34, 'buckle', 0.2], [0.72, 'knees', 0.5], [1.15, kind, 1]];
    } else if (over) { kind = 'fours'; twist = -hit.side * 0.35; keys = [[0.26, 'buckle', 0.2], [0.74, 'fours', 1]]; }
    else if (sev < 0.42) { kind = 'seat'; twist = hook ? -hit.side * 0.9 : (r - 0.5) * 0.5; keys = [[0.24, 'reel', 0.45], [0.68, 'seat', 1]]; }     // more surprised than hurt
    else if (hook) { kind = 'side'; twist = -hit.side * (1 + r * 0.5); keys = [[0.22, 'reel', 0.4], [0.86, 'side', 1]]; }
    else { kind = 'back'; twist = (r - 0.5) * 0.5; keys = [[upper ? 0.3 : 0.22, 'reel', 0.4], [0.62, 'seat', 0.8], [0.92, 'back', 1]]; }
    keys = [{ t: 0, pose: 'stand', go: 0 }, ...keys.map(([t, p, go]) => ({ t, pose: p, go }))];
    const landing = keys.findIndex((k) => ['fours', 'seat', 'back', 'stiff', 'side', 'face', 'knees'].includes(k.pose));
    const fall = { t: 0, kind, keys, twist, land: keys[landing].t, landed: false, down: keys[keys.length - 1].t, cold: c.out, up: null };

    // The engine already knows which number he will beat. Get him there on time.
    const n = Math.max(2, Math.ceil(c.riseAt)), steps = GET_UP[kind];
    if (!c.out && n < 10) {
      const end = n + 1.2, need = 0.75 * (steps.length + 1), from = Math.max(fall.down + 0.1, end - need - sev * 0.6), each = (end - from) / (steps.length + 1);
      keys.push({ t: from, pose: kind, go: 1 });
      steps.forEach((s, i) => keys.push({ t: from + each * (i + 1), pose: s, go: 1 - (i + 1) / (steps.length + 1) }));
      keys.push({ t: end, pose: 'stand', go: 0 }); fall.up = end;
    } else if (!c.out && c.riseAt < 13.5 && steps.length) { // tries, and does not make it
      keys.push({ t: 7, pose: kind, go: 1 }, { t: 8.3, pose: steps[0], go: 1 }, { t: 9.6, pose: steps[0], go: 1 }, { t: 10.5, pose: kind === 'curl' ? 'curl' : steps[0] === 'seat' ? 'back' : 'face', go: 1 });
    }
    return fall;
  }

  const smooth = (x) => x * x * (3 - 2 * x);
  function at(fall) {
    const { keys, t } = fall;
    let i = 0;
    while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
    const a = keys[i], b = keys[i + 1] || a, u = b === a ? 0 : clamp((t - a.t) / (b.t - a.t || 1), 0, 1);
    const dropping = b.t <= fall.down, k = dropping && i ? u ** 1.7 : smooth(u);      // gravity speeds up, muscles ease
    const A = POSES[a.pose], B = POSES[b.pose], o = { roll: lerp(A.roll, B.roll, k), go: lerp(a.go, b.go, k) };
    for (const j of J) {                                   // hands trail behind, the head whips ahead
      const w = !dropping ? k : /^G/.test(j) ? k ** 1.5 : j === 'H' ? k ** 0.86 : k;
      o[j] = [0, 1, 2].map((n) => lerp(A[j][n], B[j][n], w));
    }
    const since = t - fall.land;
    if (since > 0 && since < 0.5) { const bounce = Math.sin(since * 13) * Math.exp(-since * 8); o.C[2] += bounce * 0.7; o.H[2] += bounce; for (const j of ['Ga', 'Gb', 'Fa', 'Fb']) o[j][0] += bounce * 0.12; }
    if (!fall.cold && t > fall.down) { const e = Math.sin(t * 2.1) * 0.05; o.H[1] += Math.sin(t * 1.3) * 0.1; o.Ga[0] += e; o.Kb[1] += e * 1.5; }
    return o;
  }

  /* Shift the whole fall so nobody lies through the ropes. */
  function fit(fall, man, half, shape) {
    const last = POSES[fall.kind], a = man.face + fall.twist, c = Math.cos(a), s = Math.sin(a), lim = half - 0.55;
    let sx = 0, sy = 0;
    for (const j of J) {
      const x = man.x + fall.push[0] + c * last[j][0] - s * last[j][1] * man.lead, y = man.y + fall.push[1] + s * last[j][0] + c * last[j][1] * man.lead;
      if (shape === 'square') { const ox = clamp(x, -lim, lim) - x, oy = clamp(y, -lim, lim) - y; if (Math.abs(ox) > Math.abs(sx)) sx = ox; if (Math.abs(oy) > Math.abs(sy)) sy = oy; }
      else { const d = Math.hypot(x, y); if (d > lim) { const ox = x * (lim / d - 1), oy = y * (lim / d - 1); if (Math.hypot(ox, oy) > Math.hypot(sx, sy)) { sx = ox; sy = oy; } } }
    }
    fall.push = [fall.push[0] + sx, fall.push[1] + sy];
  }

  /* Where the middle of him is, for the referee and the camera. */
  function centre(fall, man) {
    const o = at(fall), a = man.face + fall.twist * o.go, x = (o.C[0] + o.P[0]) / 2;
    return { x: man.x + fall.push[0] * o.go + Math.cos(a) * x, y: man.y + fall.push[1] * o.go + Math.sin(a) * x, axis: a, flat: clamp(Math.abs(o.C[0] - o.P[0]), 0, 1) };
  }

  /* ---------------- painting ---------------- */

  function limb(g, pts, w0, w1, color) {
    g.lineCap = g.lineJoin = 'round';
    for (const [k, add] of [[-0.6, 0.06], [-0.06, 0]]) {
      g.strokeStyle = shade(color, k);
      for (let i = 0; i < pts.length - 1; i++) { g.lineWidth = (i ? w1 : w0) + add; g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i + 1][0], pts[i + 1][1]); g.stroke(); }
    }
    g.strokeStyle = shade(color, 0.26, 0.45); g.lineWidth = w1 * 0.36; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] - 0.03, p[1] - 0.04)); g.stroke();
  }

  function trunk(g, p, o, flat, belly) {
    const { P, C } = o, wide = 0.66 * (1 - o.roll * 0.36), hip = 0.46 * (1 - o.roll * 0.25), cloth = p.vest ? p.main : p.skin;
    const shape = (grow) => {
      g.beginPath();
      const ang = Math.atan2(C[1] - P[1], C[0] - P[0]) * flat, dir = C[0] >= P[0] ? 1 : -1;
      g.ellipse(P[0], P[1], 0.3 + grow, hip + grow, 0, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(P[0], P[1] - hip - grow); g.quadraticCurveTo(lerp(P[0], C[0], 0.45), lerp(P[1], C[1], 0.45) - hip * 0.9 - grow, C[0] - dir * 0.1, C[1] - wide - grow);
      g.lineTo(C[0] - dir * 0.1, C[1] + wide + grow); g.quadraticCurveTo(lerp(P[0], C[0], 0.45), lerp(P[1], C[1], 0.45) + hip * 0.9 + grow, P[0], P[1] + hip + grow); g.fill();
      g.beginPath(); g.ellipse(C[0], C[1], 0.33 + grow, wide + 0.06 + grow, flat > 0.5 ? (ang > 1.6 ? ang - Math.PI : ang < -1.6 ? ang + Math.PI : ang) : 0, 0, TAU); g.fill();
    };
    g.fillStyle = shade(cloth, -0.62); shape(0.05);
    const lit = g.createLinearGradient(0, C[1] - wide, 0, C[1] + wide); lit.addColorStop(0, shade(cloth, 0.14)); lit.addColorStop(0.5, cloth); lit.addColorStop(1, shade(cloth, -0.36));
    g.fillStyle = lit; shape(0);
    for (const m of [-1, 1]) oval(g, C[0], C[1] + m * wide * 0.96, 0.21, 0.19, shade(p.skin, m < 0 ? 0.08 : -0.18));
    if (flat < 0.25 || p.vest) return;
    g.save(); g.globalAlpha = clamp((flat - 0.25) * 1.6, 0, 1);
    const mid = (t, lat) => [lerp(C[0], P[0], t), lerp(C[1], P[1], t) + lat * wide], line = shade(p.skin, -0.55, 0.5);
    g.strokeStyle = line; g.lineWidth = 0.032;
    const path = (...pts) => { g.beginPath(); g.moveTo(...pts[0]); if (pts.length > 2) g.quadraticCurveTo(...pts[1], ...pts[2]); else g.lineTo(...pts[1]); g.stroke(); };
    if (belly) {                                           // chest, ribs, stomach
      for (const m of [-1, 1]) { path(mid(0.06, m * 0.86), mid(0.36, m * 0.62), mid(0.27, m * 0.05)); blob(g, ...mid(0.1, m * 0.42), 0.2, 0.2, [255, 232, 208], 0.22, 'screen'); oval(g, ...mid(0.18, m * 0.55), 0.035, 0.035, shade(p.skin, -0.45)); path(mid(0.46, m * 0.62), mid(0.5, m * 0.36)); path(mid(0.6, m * 0.6), mid(0.63, m * 0.36)); }
      path(mid(0.02, 0), mid(0.82, 0)); for (const t of [0.44, 0.57, 0.69]) path(mid(t, -0.24), mid(t, 0.24)); oval(g, ...mid(0.76, 0), 0.035, 0.03, shade(p.skin, -0.7));
      if (p.f) { const b = clamp(p.f.bodyD / 70, 0, 0.75); for (const m of [-1, 1]) blob(g, ...mid(0.5, m * 0.55), 0.26, 0.2, [180, 44, 58], b, 'multiply'); }
    } else {                                               // spine and shoulder blades
      path(mid(-0.05, 0), mid(0.86, 0));
      for (const m of [-1, 1]) { path(mid(0, m * 0.3), mid(0.2, m * 0.2), mid(0.34, m * 0.46)); blob(g, ...mid(0.18, m * 0.5), 0.2, 0.17, [255, 230, 205], 0.16, 'screen'); }
    }
    g.restore();
  }

  function skull(g, p, o, flat, belly, fall) {
    const { H, C } = o, dx = H[0] - C[0], dy = H[1] - C[1], ang = Math.atan2(dy, dx), show = clamp((flat - 0.45) * 3.2, 0, 1);
    limb(g, [[C[0] + dx * 0.25, C[1] + dy * 0.25], [H[0], H[1]]], 0.32, 0.32, shadeHex(p.skin));
    if (show < 1) BX.Figure.head(g, { ...p, x: H[0] - 0.07, y: H[1], face: 0, twist: 0, dip: 0, off: null });
    if (!show) return;
    g.save(); g.globalAlpha = show; g.translate(H[0], H[1]); g.rotate(ang + Math.PI / 2 + (belly ? (fall.roll || 0) : 0));
    if (belly && p.f) {                                    // his own face, bruises and all
      if (!fall.face) { const c = (fall.face = document.createElement('canvas')); c.width = 320; c.height = 400; const q = c.getContext('2d'); q.save(); q.beginPath(); q.ellipse(160, 172, 146, 186, 0, 0, TAU); q.clip(); BX.drawFace(q, p.f, { scale: 1.6, headgear: p.headgear ? p.main : null }); q.restore(); }
      const k = 0.0061; g.drawImage(fall.face, -100 * k, -112 * k, 200 * k, 250 * k);
    } else {
      const L = p.look, bald = L.hair === 'Bald', cap = bald ? p.skin : L.hairColor;
      for (const m of [-1, 1]) oval(g, m * 0.4, 0.06, 0.06, 0.11, shade(p.skin, -0.2));
      oval(g, 0, 0, 0.42, 0.49, shade(p.skin, -0.5)); oval(g, 0, 0, 0.395, 0.465, p.skin);
      const d = g.createRadialGradient(-0.12, -0.16, 0.03, 0, -0.05, 0.46); d.addColorStop(0, shade(cap, 0.22)); d.addColorStop(0.5, cap); d.addColorStop(1, shade(cap, -0.4));
      g.fillStyle = d; g.beginPath(); g.ellipse(0, -0.06, 0.39, 0.4, 0, 0, TAU); g.fill();
      if (p.headgear) { g.strokeStyle = p.main; g.lineWidth = 0.13; g.beginPath(); g.ellipse(0, 0, 0.43, 0.48, 0, 0, TAU); g.moveTo(-0.42, 0); g.lineTo(0.42, 0); g.stroke(); }
    }
    g.restore();
  }
  const shadeHex = (c) => c;

  function draw(g, p, fall) {
    const o = at(fall), m = p.lead, Fig = BX.Figure;
    for (const j of J) o[j][1] *= m;
    const flat = clamp(Math.abs(o.C[0] - o.P[0]) / 1.25, 0, 1), belly = o.C[0] < o.P[0];
    g.save(); g.translate(p.x + fall.push[0] * o.go, p.y + fall.push[1] * o.go); g.rotate(p.face + fall.twist * o.go);
    for (const [j, r] of [['P', 0.62], ['C', 0.8], ['H', 0.52], ['Ka', 0.3], ['Kb', 0.3]]) { const z = o[j][2]; blob(g, o[j][0] + 0.06 + z * 0.06, o[j][1] + 0.08 + z * 0.08, r + z * 0.07, r + z * 0.07, [10, 14, 24], 0.55 - z * 0.03); }
    const parts = [], wide = 0.62 * (1 - o.roll * 0.4);
    for (const [k, s] of [['a', m], ['b', -m]]) {
      const K = o['K' + k], F = o['F' + k], G = o['G' + k], hip = [o.P[0], o.P[1] + s * 0.23], sh = [o.C[0], o.C[1] + s * wide];
      const boot = [lerp(K[0], F[0], 0.55), lerp(K[1], F[1], 0.55)], ang = Math.atan2(F[1] - K[1], F[0] - K[0]), bare = p.glove === 'mma';
      parts.push([K[2] * 0.6, () => {
        limb(g, [hip, K, F], 0.36, 0.27, p.skin);
        if (!bare) limb(g, [boot, F], 0.25, 0.25, p.trim);
        g.save(); g.translate(F[0], F[1]); g.rotate(ang + (belly ? 0 : Math.PI)); oval(g, 0.1, 0, 0.27, 0.14, shade(bare ? p.skin : p.trim, -0.55)); oval(g, 0.1, 0, 0.235, 0.11, bare ? p.skin : p.trim); g.restore();
        limb(g, [hip, [lerp(hip[0], K[0], 0.62), lerp(hip[1], K[1], 0.62)]], 0.46, 0.46, p.main);
      }]);
      const dx = G[0] - sh[0], dy = G[1] - sh[1], dz = G[2] - o.C[2], d = Math.hypot(dx, dy) || 0.01, d3 = Math.hypot(d, dz), bend = Math.min(0.55, Math.sqrt(Math.max(0, 1 - (d3 * d3) / 4)) * 0.6);
      const out = (dx / d) * s >= 0 || d < 0.3 ? 1 : -1, ex = (sh[0] + G[0]) / 2 - (dy / d) * bend * s * out, ey = (sh[1] + G[1]) / 2 + (dx / d) * bend * s * out;
      parts.push([(G[2] + o.C[2]) / 2 + (G[2] > o.C[2] ? 1 : -0.3), () => limb(g, [sh, [ex, ey], [G[0], G[1]]], 0.28, 0.23, p.skin)]);
      parts.push([G[2] + (G[2] > o.C[2] ? 1.2 : 0), () => Fig.glove(g, { ...p, face: 0 }, { ...p.hands[k === 'a' ? 0 : 1], x: G[0], y: G[1], side: s, ang: Math.atan2(G[1] - ey, G[0] - ex), low: true, lift: 0 })]);
    }
    parts.push([lerp(o.P[2], o.C[2], 0.5), () => {
      trunk(g, p, o, flat, belly);
      const dir = belly ? -1 : 1, hip = 0.47 * (1 - o.roll * 0.25);     // shorts and waistband
      const deep = belly ? 0.31 : 0.31 - flat * 0.08; oval(g, o.P[0], o.P[1], deep + 0.03, hip + 0.04, shade(p.main, -0.5)); oval(g, o.P[0], o.P[1], deep, hip, p.main);
      if (flat > 0.2) { g.strokeStyle = p.trim; g.lineWidth = 0.11; g.beginPath(); g.moveTo(o.P[0] + dir * 0.27, o.P[1] - hip * 0.86); g.quadraticCurveTo(o.P[0] + dir * 0.34, o.P[1], o.P[0] + dir * 0.27, o.P[1] + hip * 0.86); g.stroke(); }
    }]);
    parts.push([o.H[2] + 0.35, () => skull(g, p, o, flat, belly, fall)]);
    parts.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
    g.restore();
  }

  BX.Fall = { make, at, fit, centre, draw, POSES };
})(globalThis);
