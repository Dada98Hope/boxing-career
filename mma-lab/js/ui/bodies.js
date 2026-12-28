/* Puts the boxing camera's people (ringview.js) onto the 3D bodies: turns "standing here, fists there"
   or a fall into a skeleton, and paints everyone in one go.
     BX.Bodies.paint(g, people, cam, w, h) -> false when this browser cannot (the flat painter then steps in) */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { clamp, lerp, Skel } = BX, { quat, qmul, frame, BONE } = Skel, { add, sub, len, norm, dot } = Skel.v, DEG = 180 / Math.PI;

  const local = (p, face) => { const c = Math.cos(face), s = Math.sin(face); return (f, r, z) => [p.x + c * f - s * r, p.y + s * f + c * r, z]; };

  function standing(p) {
    const dip = p.dip || 0, off = p.off || { x: 0, y: 0, turn: 0 }, base = p.foot || p, sat = p.sat || 0, T = p.now || 0, jelly = p.jelly || 0, twist = p.twist || 0;
    const at = local(p, p.face), foot = local(base, p.face), rise = ((p.grow || 1) - 1) * 2.2, c = Math.cos(p.face), s = Math.sin(p.face);
    const low = Math.max(0, dip) * 0.7 + jelly * 0.12, box = p.kit === 'boxer' && !p.walking;
    let P = at(-0.26 - dip * 0.35, 0, (box ? 2.82 : 2.98) - low * 0.8 + rise); P[0] += (base.x - p.x) * 0.35; P[1] += (base.y - p.y) * 0.35;
    let C = at(-0.1 + dip * 0.7, 0, 4.42 - low * 1.1 + rise); C[0] += off.x * 0.35; C[1] += off.y * 0.35;
    if (sat) { P = [P[0], P[1], lerp(P[2], 1.72, sat)]; C = [C[0], C[1], lerp(C[2], 3.32, sat)]; }

    // Hands: how high, and does he have to go in after them?
    const hand = {}; let follow = 0;
    for (const h of p.hands) {
      const k = h.side < 0 ? 'L' : 'R', sh = [C[0] - s * h.side * BONE.shoulder, C[1] + c * h.side * BONE.shoulder], d = Math.hypot(h.x - sh[0], h.y - sh[1]);
      const lift = h.lift || 0, scoop = /Upper/.test(h.kind || ''), z = scoop ? 4.92 + Math.max(0, lift) * 0.62 + Math.min(0, lift) * 1.9 - (h.body ? 0.75 * h.e : 0) - low * 0.8 : (h.low ? 2.72 + clamp(d - 0.35, 0, 1.2) * 0.75 : 4.92 + Math.max(0, lift) * 0.62 + Math.min(0, lift) * 1.4) - low * (h.low ? 0.5 : 0.8) - sat * (h.low ? 0.75 : 0.9);
      hand[k] = { h, to: [h.x, h.y, z] }; follow = Math.max(follow, Math.hypot(d, z - C[2]) - 1.86);
    }
    let stretch = 1;
    if (follow > 0) { const g = Math.min(0.75, follow); C[0] += c * g; C[1] += s * g; C[2] -= g * 0.22; P[0] += c * g * 0.45; P[1] += s * g * 0.45; stretch = 1 + clamp((follow - g) * 0.5, 0, 0.16); }

    const dx = C[0] - P[0], dy = C[1] - P[1], dz = C[2] - P[2], fw = c * dx + s * dy, rt = -s * dx + c * dy, pitch = Math.atan2(fw, dz) * DEG, roll = Math.atan2(rt, dz) * DEG, tw = twist * DEG;
    const spec = { p: P, q: quat(p.face * DEG + tw * 0.4, pitch, roll), spine: quat(tw * 0.6, 5, 0), head: quat(-tw * 0.8 + (off.turn || 0) * DEG, clamp(-pitch * 0.85 + 4 + dip * 12 - (p.chin || 0) * 42, -50, 45), -roll * 0.6), arm: stretch };
    for (const k of ['L', 'R']) {
      const { h, to } = hand[k] || { h: {}, to: at(0.1, k === 'L' ? -0.7 : 0.7, 2.7) }; spec[k] = to;
      const swing = /Hook|overhand/.test(h.kind || '') ? h.e || 0 : 0, up = Math.max(0, h.lift || 0) > 0.8 && !h.kind;
      spec['e' + k] = up ? [0.2, 1, 0.1] : h.low && !h.kind ? [-0.8, 0.55, -0.1] : [-0.2 + swing * 0.2, 0.42 + swing * 0.9, -1 + swing * 0.95];
    }
    // Feet, as the flat painter placed them, but now they leave the floor.
    const st = Math.sin(p.step || 0) * (p.stride || 0), go = Math.cos(p.step || 0) * (p.stride || 0), lead = p.lead, bump = (v) => 0.17 + Math.max(0, v);
    const feet = p.walking ? [[0.04 + st * 0.62, -0.24, -0.1, bump(go * 0.34)], [0.04 - st * 0.62, 0.24, 0.1, bump(-go * 0.34)]]
      : [[0.42 + st * 0.3 + jelly * Math.sin(T * 5.1) * 0.2, lead * (0.26 + jelly * (0.26 + Math.sin(T * 3.3) * 0.3)), lead * (-0.12 - jelly * 0.5), bump(go * 0.14)], [-0.72 - st * 0.3 - jelly * Math.sin(T * 4.3) * 0.16, -lead * (0.36 + jelly * (0.28 + Math.cos(T * 2.7) * 0.28)), -lead * (0.75 - jelly * 0.9), bump(-go * 0.14)]];
    for (const [f, r, turn, z] of feet) {
      const k = r < 0 ? 'L' : 'R', a = p.face + turn, to = foot(lerp(f, 0.95, sat), lerp(r, Math.sign(r) * 0.5, sat), z);
      spec['F' + k] = to; spec['t' + k] = [Math.cos(a), Math.sin(a), z > 0.3 ? -0.3 : 0]; spec['k' + k] = [1, 0.16 - jelly * 0.35 + sat * 0.1, 0.05];
    }
    return spec;
  }

  function lying(p) {
    const { fall } = p, o = BX.Fall.at(fall), m = p.lead, yaw = p.face + fall.twist * o.go, at = local({ x: p.x + fall.push[0] * o.go, y: p.y + fall.push[1] * o.go }, yaw), J = (v) => at(v[0], v[1] * m, v[2]);
    const dx = o.C[0] - o.P[0], dy = (o.C[1] - o.P[1]) * m, dz = o.C[2] - o.P[2], flat = clamp((Math.abs(dx) - 0.5) / 0.8, 0, 1), way = dx < 0 ? -1 : 1, pitch = Math.atan2(dx, dz) * DEG;
    const q = qmul(quat((yaw + Math.atan2(dy * way, Math.abs(dx) + 1e-3) * flat) * DEG, pitch, 0), quat(o.roll * 78 * m * way, 0, 0)), F = frame(q), P = J(o.P), C = J(o.C), H = J(o.H), up = sub(H, C);
    P[2] = Math.max(0.42 + o.roll * 0.08, P[2]);
    const spec = { p: P, q, spine: quat(0, 0, 0), head: quat((fall.roll || 0) * 40 * flat, clamp(Math.atan2(dot(up, F.f), Math.max(0.2, dot(up, F.u))) * DEG, -40, 45), clamp(Math.atan2(dot(up, F.r), Math.max(0.2, dot(up, F.u))) * DEG, -35, 35)), world: {} };
    for (const [n, side] of [['a', m], ['b', -m]]) {
      const k = side < 0 ? 'L' : 'R', K = J(o['K' + n]), A = J(o['F' + n]), hip = [P[0], P[1], P[2]];
      spec['F' + k] = [A[0], A[1], Math.max(0.17, A[2])]; spec[k] = J(o['G' + n]); spec[k][2] = Math.max(0.16, spec[k][2]);
      spec.world['F' + k] = [K[0] - (hip[0] + A[0]) / 2, K[1] - (hip[1] + A[1]) / 2, K[2] - (hip[2] + A[2]) / 2 + 0.12];
      spec['e' + k] = flat > 0.5 ? [-0.1, 1, -0.5] : [-0.2, 0.6, -0.8];
    }
    return spec;
  }

  const JOINT = { L: ['SL', 'EL', 'WL'], R: ['SR', 'ER', 'WR'], FL: ['QL', 'KL', 'AL'], FR: ['QR', 'KR', 'AR'] };
  /* Which way an elbow or knee points: square to the line from shoulder to wrist (hip to ankle). */
  function points(j, k) {
    const [a, b, c] = JOINT[k], along = norm(sub(j[c], j[a])), d = sub(j[b], j[a]), v = sub(d, along.map((x) => x * dot(d, along)));
    return len(v) > 0.03 ? norm(v) : null;
  }
  /* A hand or foot goes to its new place, it does not appear there. mem remembers where it was, relative to him. */
  function body(p, mem, dt) {
    const s = p.floor ? lying(p) : standing(p), id = p.kit + p.main + (p.cell || 0), last = mem.get(id), flip = last && last.floor !== !!p.floor, was = flip ? null : last, now = { floor: !!p.floor, ease: last ? last.ease : 0, from: last && last.from }, foot = p.foot || p;
    for (const k of ['L', 'R', 'FL', 'FR']) {
      const leg = k[0] === 'F', o = leg && !p.floor ? foot : p, to = [s[k][0] - o.x, s[k][1] - o.y, s[k][2]], h = !leg && !p.floor && (p.hands || []).find((q) => (q.side < 0 ? 'L' : 'R') === k);
      const most = (p.floor ? 26 : leg ? 13 : h && h.kind ? 46 : p.kit === 'boxer' ? 17 : 9) * dt;
      if (was) { const d = sub(to, was[k]), l = len(d); if (l > most) { const q = l ? most / l : 0; for (let c = 0; c < 3; c++) to[c] = was[k][c] + d[c] * q; s[k] = [to[0] + o.x, to[1] + o.y, to[2]]; } }
      now[k] = to;
    }
    // Standing and falling are drawn from different data: slide from one into the other.
    const PARTS = ['p', 'L', 'R', 'FL', 'FR'];
    if (flip && dt > 0) { now.ease = 1; now.from = { q: last.s.q, head: last.s.head, spine: last.s.spine }; for (const k of PARTS) now.from[k] = sub(last.s[k], s[k]); }
    if (now.ease > 0) {
      const e = now.ease, k = e * e * (3 - 2 * e);
      for (const c of PARTS) if (len(now.from[c]) < 2.5) { const z = s[c][2]; s[c] = s[c].map((v, i) => v + now.from[c][i] * k); s[c][2] = Math.max(Math.min(z, 0.16), s[c][2]); }
      for (const c of ['q', 'head', 'spine']) if (s[c]) { const a = s[c], b = now.from[c], sg = a.reduce((t, v, i) => t + v * b[i], 0) < 0 ? -1 : 1, m = a.map((v, i) => v * (1 - k) + b[i] * sg * k), n = Math.hypot(...m) || 1; s[c] = m.map((v) => v / n); }
      now.ease = Math.max(0, e - dt / 0.25);
    }
    // Nobody covers half a foot in one frame: let the body catch up over a fifth of a second.
    now.at = [p.x, p.y]; now.slip = [0, 0, 0];
    if (last && dt > 0) {
      const v = [p.x - last.at[0], p.y - last.at[1], 0], l = len(v), most = 13 * dt, fade = Math.max(0, 1 - dt * 9);
      if (l < 1.3) { now.slip = last.slip.map((x, c) => x * fade - (l > most ? v[c] * (1 - most / l) : 0)); if (len(now.slip) > 0.002) for (const c of PARTS) s[c] = add(s[c], now.slip); }
    } else if (last) now.slip = last.slip;
    // Elbows and knees swing round, they never flip.
    let j = Skel.solve(s), again = false; const most = 17 * dt;
    if (was) for (const k in JOINT) {
      const to = points(j, k), old = was['p' + k];
      if (!to || !old) continue;
      const a = Math.acos(clamp(dot(old, to), -1, 1));
      if (a > most) {
        const side = sub(to, old.map((x) => x * dot(old, to))), sq = len(side) > 0.05 ? norm(side) : norm(Skel.v.cross(old, sub(j[JOINT[k][2]], j[JOINT[k][0]])));
        s.world = s.world || {}; s.world[k] = old.map((x, c) => x * Math.cos(most) + sq[c] * Math.sin(most)); again = true;
      }
    }
    if (again) j = Skel.solve(s);
    for (const k in JOINT) now['p' + k] = points(j, k) || (was && was['p' + k]);
    now.s = s; mem.set(id, now); return j;
  }

  const faceOf = new Map();
  /* Repaint a face when the damage on it has changed, and not more than about twice a second. */
  function face(solid, p, cell, now) {
    const f = p.f || p.plain || (p.plain = BX.freshFace({ look: p.look })), hurt = p.f ? [f.head / 5, f.en * 6, f.swell.L * 8, f.swell.R * 8, (f.noseBleed || 0) * 4, Object.keys(f.breaks).length, ...Object.values(f.marks || {}).map((v) => v * 6), ...f.cuts.map((c) => c.sev * 4 + ((c.shown ? c.shown.v : c.run) || 0) * 8), f.down ? 1 : 0].map((v) => Math.round(v)).join() : '';
    const name = `${p.look.skin}${p.look.hair}${p.look.beard}${p.look.hairColor}${p.look.eyes}`, old = faceOf.get(cell);
    if (old && old.name === name && (old.hurt === hurt || now - old.t < 450)) return;
    faceOf.set(cell, { name, hurt, t: now }); solid.face(cell, name + hurt + now, f, {});
  }

  function paint(g, people, cam, w, h, mem = new Map(), dt = 0) {
    const solid = BX.Solid && BX.Solid.get();
    if (!solid) return false;
    const shapes = [], now = root.performance.now();
    people.slice(0, 8).forEach((p, i) => {
      const cell = p.kit === 'boxer' ? (p.main === BX.CORNER[0] ? 0 : 1) : p.kit === 'ref' ? 2 : 3 + (p.cell || 0), j = body(p, mem, dt);
      face(solid, p, cell, now);
      const hands = p.hands || [], blood = {}; for (const [n, q] of hands.entries()) blood[(q.side ?? (n ? -p.lead : p.lead)) < 0 ? 'L' : 'R'] = q.blood || 0;
      const kg = p.f && p.f.scales ? p.f.scales.fight * 0.4536 : 84, m = p.f ? p.f.height / 100 : 1.8;
      Skel.flesh(j, { skin: p.skin, main: p.main, trim: p.trim, look: p.look, kit: p.kit, glove: p.glove, size: p.size, vest: p.vest, headgear: p.headgear, id: i + 1, cell, girth: clamp(0.97 + (kg / (m * m) - 25) * 0.014, 0.9, 1.13), blood, bruise: p.f ? clamp(p.f.bodyD / 80, 0, 1) : 0, open: p.kit === 'boxer' ? null : { L: 0.7, R: 0.7 } }, shapes);
    });
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(solid.draw(shapes, cam, w, h), 0, 0); g.restore();
    return true;
  }

  BX.Bodies = { paint, body, standing, lying };
})(globalThis);
