/* People from above. Three passes, so punches overlap bodies properly:
     legs(p) -> torso(p) -> arms(p) -> head(p) -> gloves(p)
   p: { x, y, face, twist, step, stride, skin, look, main, trim, hands: [{x,y,low,lift}], lead,
        kit: 'boxer'|'ref'|'second', glove, size, headgear, vest, f, pose } */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { clamp } = BX, { TAU, shade, blob, oval, dice } = BX.paint;
  const HEAD = 0.42, SHOULDER = 0.64;

  const enter = (g, p, twist = 0) => { g.save(); g.translate(p.x, p.y); g.rotate(p.face + twist); if (p.grow) g.scale(p.grow, p.grow); };
  const world = (p, fw, lat, twist = 0) => { const a = p.face + twist, c = Math.cos(a), s = Math.sin(a); return [p.x + c * fw - s * lat, p.y + s * fw + c * lat]; };

  function shoe(g, x, y, rot, color, sole) {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.fillStyle = sole; g.beginPath(); g.roundRect(-0.27, -0.145, 0.62, 0.29, 0.14); g.fill();
    g.fillStyle = color; g.beginPath(); g.roundRect(-0.24, -0.115, 0.55, 0.23, 0.11); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 0.028; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-0.04 + i * 0.08, -0.06); g.lineTo(0 + i * 0.08, 0.06); g.stroke(); }
    g.restore();
  }

  function shadow(g, p) { blob(g, p.x + 0.28, p.y + 0.42, 1.25, 1.1, [10, 14, 24], 0.62); }

  /* The feet stay planted while the body is knocked over them (p.foot is where they stand). */
  function legs(g, p) {
    const base = p.foot || p, c = Math.cos(p.face), s = Math.sin(p.face), wx = p.x - base.x, wy = p.y - base.y, ox = c * wx + s * wy, oy = -s * wx + c * wy;
    g.save(); g.translate(base.x, base.y); g.rotate(p.face);
    const lead = p.lead, st = Math.sin(p.step) * p.stride, barefoot = p.glove === 'mma', j = p.jelly || 0, T = p.now || 0;
    const feet = p.walking ? [[0.04 + st * 0.52, -0.21, -0.1], [0.04 - st * 0.52, 0.21, 0.1]]
      : [[0.36 + st * 0.3 + j * Math.sin(T * 5.1) * 0.2, lead * (0.24 + j * (0.26 + Math.sin(T * 3.3) * 0.3)), lead * (-0.12 - j * 0.5)], [-0.62 - st * 0.3 - j * Math.sin(T * 4.3) * 0.16, -lead * (0.34 + j * (0.28 + Math.cos(T * 2.7) * 0.28)), -lead * (0.75 - j * 0.9)]];
    for (const [x, y, rot] of feet) {
      const skin = p.kit === 'boxer' ? p.skin : '#15171c', hx = -0.22 + ox, hy = y * 0.62 + oy, kx = (hx + x) / 2 + 0.1 + j * 0.16, ky = (hy + y) / 2 - Math.sign(y) * j * 0.12;
      g.lineCap = g.lineJoin = 'round';
      for (const [w, col] of [[0.34, shade(skin, -0.35)], [0.25, skin]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(hx, hy); g.lineTo(kx, ky); g.lineTo(x - 0.06, y); g.stroke(); }
      if (barefoot && p.kit === 'boxer') { oval(g, x + 0.05, y, 0.25, 0.11, shade(p.skin, -0.2), rot); oval(g, x + 0.05, y, 0.21, 0.085, p.skin, rot); }
      else shoe(g, x, y, rot, p.kit === 'boxer' ? p.trim : '#0f1013', p.kit === 'boxer' ? shade(p.trim, -0.6) : '#000');
    }
    g.translate(ox, oy);
    if (p.kit === 'boxer') {                               // trunks
      g.rotate(p.twist * 0.4);
      oval(g, -0.24, 0, 0.42, 0.55, shade(p.main, -0.5)); oval(g, -0.24, 0, 0.38, 0.51, p.main);
      g.strokeStyle = p.trim; g.lineWidth = 0.07; g.beginPath(); g.ellipse(-0.24, 0, 0.36, 0.49, 0, 2.1, 4.2); g.stroke();
    }
    g.restore();
  }

  function torso(g, p) {
    enter(g, p, p.twist);
    const cloth = p.kit === 'ref' ? '#dfe8f0' : p.kit === 'second' ? p.main : null, body = cloth || (p.vest ? p.main : p.skin), X = -0.17;
    g.fillStyle = shade(cloth || p.skin, -0.62); g.beginPath(); g.ellipse(X, 0, 0.375, SHOULDER + 0.115, 0, 0, TAU); g.fill();
    const lit = g.createLinearGradient(X - 0.34, -0.5, X + 0.34, 0.4);
    lit.addColorStop(0, shade(body, 0.16)); lit.addColorStop(0.5, body); lit.addColorStop(1, shade(body, -0.34));
    g.fillStyle = lit; g.beginPath(); g.ellipse(X, 0, 0.335, SHOULDER + 0.07, 0, 0, TAU); g.fill();
    if (!cloth) {
      for (const m of [-1, 1]) {                           // deltoids, traps, shoulder blades
        oval(g, X + 0.02, m * SHOULDER * 0.93, 0.215, 0.2, shade(p.skin, m < 0 ? 0.1 : -0.16));
        blob(g, X - 0.04, m * SHOULDER * 0.93 - 0.05, 0.14, 0.12, [255, 238, 215], 0.34, 'screen');
        if (!p.vest) { blob(g, X - 0.12, m * 0.27, 0.13, 0.2, [60, 22, 18], 0.36, 'multiply', m * 0.5); blob(g, X + 0.05, m * 0.3, 0.2, 0.09, [255, 230, 205], 0.16, 'screen', m * 0.6); }
      }
      if (!p.vest) { g.strokeStyle = shade(p.skin, -0.5, 0.5); g.lineWidth = 0.03; g.beginPath(); g.moveTo(X - 0.31, 0); g.lineTo(X + 0.05, 0); g.stroke(); }
      else { g.strokeStyle = p.trim; g.lineWidth = 0.045; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(X - 0.27, m * 0.36); g.lineTo(X + 0.25, m * 0.33); g.stroke(); } }
      if (p.look.tattoo && !p.vest) { g.strokeStyle = 'rgba(16,24,32,.5)'; g.lineWidth = 0.035; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(X, 0.46, 0.05 + i * 0.045, 0.4, 5); g.stroke(); } }
      if (p.f && p.f.gore > 0.04) {                        // what has run down from his face
        const n = Math.ceil(p.f.gore * 14), q = dice(p.f.i * 7 + 5); g.save(); g.beginPath(); g.ellipse(X, 0, 0.335, SHOULDER + 0.07, 0, 0, TAU); g.clip();
        for (let i = 0; i < n; i++) { const y = (q() - 0.5) * 1.05, r = 0.04 + q() * 0.09; g.fillStyle = `rgba(128,10,12,${0.35 + q() * 0.4})`; g.beginPath(); g.ellipse(X + 0.33 - q() * 0.36 * p.f.gore - r, y, r * (1.3 + q()), r * 0.6, (q() - 0.5) * 0.6, 0, TAU); g.fill(); }
        g.restore();
      }
      if (p.f) { const b = clamp(p.f.bodyD / 80, 0, 0.6); blob(g, X + 0.2, -0.3, 0.17, 0.2, [190, 52, 60], b, 'multiply'); blob(g, X + 0.2, 0.32, 0.17, 0.2, [190, 52, 60], b, 'multiply'); if (p.f.en < 0.85) blob(g, X - 0.08, -0.2, 0.2, 0.3, [255, 255, 255], (0.9 - p.f.en) * 0.36, 'screen'); }
    } else {
      g.strokeStyle = shade(cloth, -0.4, 0.5); g.lineWidth = 0.03; g.beginPath(); g.moveTo(X - 0.3, 0); g.lineTo(X + 0.2, 0); g.stroke();
      if (p.kit === 'ref') { g.fillStyle = '#121318'; g.beginPath(); g.moveTo(0.18, 0); g.lineTo(0.27, -0.11); g.lineTo(0.27, 0.11); g.fill(); }
      else { g.fillStyle = 'rgba(255,255,255,.85)'; g.save(); g.translate(X - 0.12, 0); g.rotate(Math.PI / 2); g.font = `800 0.17px ${BX.Arena.FONT}`; g.textAlign = 'center'; g.fillText('CORNER', 0, 0); g.restore(); }
    }
    g.restore();
  }

  /* Shoulder to elbow to wrist. The elbow falls outward by however much arm is left over. */
  function arms(g, p) {
    const cloth = p.kit === 'ref' ? '#dfe8f0' : p.kit === 'second' ? p.main : p.skin;
    p.hands.forEach((h, i) => {
      const side = h.side, [sx, sy] = world(p, -0.12, side * SHOULDER * 0.96, p.twist), dx = h.x - sx, dy = h.y - sy, d = Math.hypot(dx, dy) || 0.01;
      const len = Math.max(0.78, d * 0.515), bend = Math.sqrt(Math.max(0, len * len - (d * d) / 4)), nx = -dy / d, ny = dx / d;
      const out = nx * -Math.sin(p.face) + ny * Math.cos(p.face) > 0 ? 1 : -1, k = Math.min(h.bend ?? 0.62, bend) * out * side;
      const ex = h.elbow ? h.elbow[0] : (sx + h.x) / 2 + nx * k, ey = h.elbow ? h.elbow[1] : (sy + h.y) / 2 + ny * k, wx = h.x - (h.x - ex) * 0.12, wy = h.y - (h.y - ey) * 0.12;
      g.lineCap = g.lineJoin = 'round';
      const seg = (w, c, off = 0) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(sx - off, sy - off); g.lineTo(ex - off, ey - off); g.stroke(); g.lineWidth = w * 0.82; g.beginPath(); g.moveTo(ex - off, ey - off); g.lineTo(wx - off, wy - off); g.stroke(); };
      seg(0.335, shade(cloth, -0.6)); seg(0.275, shade(cloth, -0.08)); seg(0.1, shade(cloth, 0.24, 0.5), 0.045);
      if (p.kit === 'second' || p.kit === 'ref') { g.strokeStyle = shade(p.skin, -0.06); g.lineWidth = 0.19; g.beginPath(); g.moveTo(ex + (wx - ex) * 0.35, ey + (wy - ey) * 0.35); g.lineTo(wx, wy); g.stroke(); }
      if (p.look.tattoo && i === 0 && p.kit === 'boxer') { g.strokeStyle = 'rgba(16,24,32,.45)'; g.lineWidth = 0.2; g.setLineDash([0.05, 0.07]); g.beginPath(); g.moveTo(sx + (ex - sx) * 0.3, sy + (ey - sy) * 0.3); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]); }
      h.ang = Math.atan2(h.y - ey, h.x - ex);
    });
  }

  function hairTop(g, L) {
    const c = L.hairColor, q = dice(61), st = L.hair;
    const mass = (r, x = -0.07, a = 1) => { const d = g.createRadialGradient(x - 0.12, -0.14, 0.03, x, 0, r); d.addColorStop(0, shade(c, 0.26, a)); d.addColorStop(0.5, shade(c, 0, a)); d.addColorStop(1, shade(c, -0.4, a)); g.fillStyle = d; g.beginPath(); g.ellipse(x, 0, r, r * 0.96, 0, 0, TAU); g.fill(); };
    const tex = (n, r, s) => { for (let i = 0; i < n; i++) { const a = q() * TAU, d = Math.sqrt(q()) * r; oval(g, -0.07 + Math.cos(a) * d, Math.sin(a) * d, s, s, shade(c, (q() - 0.35) * 0.4)); } };
    if (st === 'Bald') { blob(g, -0.1, -0.13, 0.17, 0.12, [255, 250, 240], 0.55, 'screen'); return; }
    if (st === 'Buzz cut') { mass(0.37, -0.08, 0.55); return; }
    if (st === 'Fade') { mass(0.375, -0.08, 0.42); mass(0.27, -0.04); return; }
    if (st === 'Receding') { g.save(); g.beginPath(); g.rect(-0.6, -0.6, 0.62, 1.2); g.clip(); mass(0.38, -0.08, 0.8); g.restore(); return; }
    if (st === 'Afro') { mass(0.53, -0.1); tex(90, 0.5, 0.045); return; }
    if (st === 'High top') { g.fillStyle = shade(c, -0.3); g.beginPath(); g.roundRect(-0.44, -0.35, 0.68, 0.7, 0.13); g.fill(); g.fillStyle = shade(c, 0.12); g.beginPath(); g.roundRect(-0.38, -0.29, 0.56, 0.58, 0.1); g.fill(); tex(40, 0.26, 0.03); return; }
    if (st === 'Curls') { mass(0.4); tex(56, 0.37, 0.055); return; }
    if (st === 'Mohawk') { g.fillStyle = c; g.beginPath(); g.ellipse(-0.08, 0, 0.42, 0.085, 0, 0, TAU); g.fill(); g.strokeStyle = shade(c, 0.35); g.lineWidth = 0.025; g.beginPath(); g.moveTo(-0.42, 0); g.lineTo(0.28, 0); g.stroke(); return; }
    mass(0.385);
    g.lineCap = 'round';
    if (st === 'Cornrows') { for (let i = -3; i <= 3; i++) { g.strokeStyle = shade(c, 0.4); g.lineWidth = 0.022; g.beginPath(); g.moveTo(0.22 - Math.abs(i) * 0.035, i * 0.095); g.quadraticCurveTo(-0.15, i * 0.115, -0.42 + Math.abs(i) * 0.05, i * 0.07); g.stroke(); } return; }
    const n = st === 'Dreadlocks' ? 17 : 26, long = st === 'Dreadlocks' ? 0.62 : st === 'Mullet' ? 0.56 : 0.39;
    for (let i = 0; i < n; i++) { const a = st === 'Slicked back' || st === 'Top knot' ? Math.PI + (i / n - 0.5) * 2.4 : (st === 'Mullet' ? Math.PI + (i / n - 0.5) * 2.2 : (i / n) * TAU), r = long * (0.86 + q() * 0.2); g.strokeStyle = shade(c, (q() - 0.4) * 0.5); g.lineWidth = st === 'Dreadlocks' ? 0.075 : 0.026; g.beginPath(); g.moveTo(st === 'Slicked back' ? 0.2 : -0.06, Math.sin(a) * 0.07); g.quadraticCurveTo(-0.06 + Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.75, -0.07 + Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
    if (st === 'Top knot') { oval(g, -0.17, 0, 0.13, 0.13, shade(c, -0.3)); oval(g, -0.19, -0.02, 0.09, 0.09, shade(c, 0.2)); }
  }

  function head(g, p) {
    const L = p.look, sk = p.skin, f = p.f;
    enter(g, p, p.twist * 0.25);
    if (p.off) { const a = p.face + p.twist * 0.25, c = Math.cos(a), s = Math.sin(a); g.translate(c * p.off.x + s * p.off.y, -s * p.off.x + c * p.off.y); g.rotate(p.off.turn || 0); }     // the head moves on its own neck
    g.translate(0.07 + (p.dip || 0), 0);
    blob(g, 0.05, 0.08, 0.56, 0.54, [10, 6, 10], 0.5);     // shadow on the shoulders
    for (const m of [-1, 1]) oval(g, -0.02, m * 0.4, 0.1, 0.065, shade(sk, m < 0 ? -0.06 : -0.34));
    if (/beard|Beard|Goatee|Van/.test(L.beard)) oval(g, L.beard === 'Long beard' ? 0.42 : 0.35, 0, L.beard === 'Long beard' ? 0.2 : 0.13, 0.17, L.hairColor);
    g.beginPath(); g.moveTo(0.35, -0.075); g.quadraticCurveTo(0.53, -0.05, 0.53, f && f.breaks.nose ? 0.06 : 0); g.quadraticCurveTo(0.53, 0.05, 0.35, 0.075); g.fillStyle = shade(sk, -0.14); g.fill();
    const lit = g.createRadialGradient(-0.1, -0.16, 0.04, 0, 0, HEAD * 1.04);
    lit.addColorStop(0, shade(sk, 0.26)); lit.addColorStop(0.55, sk); lit.addColorStop(1, shade(sk, -0.45));
    g.fillStyle = shade(sk, -0.68); g.beginPath(); g.ellipse(0, 0, HEAD + 0.025, HEAD * 0.94 + 0.025, 0, 0, TAU); g.fill();
    g.fillStyle = lit; g.beginPath(); g.ellipse(0, 0, HEAD, HEAD * 0.94, 0, 0, TAU); g.fill();
    g.strokeStyle = L.hairColor; g.lineWidth = 0.05; g.lineCap = 'round';
    for (const m of [-1, 1]) { g.beginPath(); g.moveTo(0.355, m * 0.08); g.quadraticCurveTo(0.35, m * 0.18, 0.28, m * 0.265); g.stroke(); }
    if (f) {
      g.save(); g.beginPath(); g.ellipse(0, 0, HEAD, HEAD * 0.94, 0, 0, TAU); g.clip();
      blob(g, 0.32, 0, 0.25, 0.36, [200, 60, 56], clamp(f.head / 110, 0, 0.5), 'multiply');
      for (const [k, s] of [['L', -1], ['R', 1]]) if (f.swell[k] > 0.2) { blob(g, 0.35, s * 0.18, 0.12 + f.swell[k] * 0.06, 0.13, [92, 28, 86], clamp(f.swell[k], 0, 0.9), 'multiply'); blob(g, 0.33, s * 0.16, 0.06, 0.05, [255, 210, 205], f.swell[k] * 0.3, 'screen'); }
      for (const c of f.cuts) { const s = c.site.includes('left') ? -0.19 : c.site.includes('right') ? 0.19 : 0.02, run = (c.shown ? c.shown.v : c.run) || 0; oval(g, 0.33, s, 0.045 + c.sev * 0.022, 0.03 + c.sev * 0.02, '#5e0709'); if (run > 0.1) { g.fillStyle = `rgba(140,12,14,${Math.min(0.9, run + 0.2)})`; g.beginPath(); g.ellipse(0.38, s * 1.15, 0.09 * run + 0.03, 0.07 + run * 0.06, 0, 0, TAU); g.fill(); } }
      if (f.noseBleed > 0.1) oval(g, 0.42, 0, 0.07, 0.09, `rgba(140,12,14,${Math.min(0.9, f.noseBleed + 0.2)})`);
      g.restore();
    }
    const tip = p.chin || 0;
    if (tip > 0.02) {                                      // chin up: the hair slides back and his face looks at the lights
      g.save(); g.beginPath(); g.ellipse(0, 0, HEAD + 0.02, HEAD * 0.94 + 0.02, 0, 0, TAU); g.clip();
      g.save(); g.translate(-0.34 * tip, 0); hairTop(g, L); g.restore();
      const X = (x) => x - tip * 0.3;
      for (const m of [-1, 1]) { oval(g, X(0.36), m * 0.15, 0.035, 0.07, '#efe9e0'); oval(g, X(0.36), m * 0.15, 0.028, 0.032, '#1a120d'); g.strokeStyle = L.hairColor; g.lineWidth = 0.045; g.beginPath(); g.moveTo(X(0.27), m * 0.07); g.quadraticCurveTo(X(0.24), m * 0.17, X(0.29), m * 0.25); g.stroke(); }
      oval(g, X(0.5), 0, 0.11, 0.055, shade(sk, 0.14)); oval(g, X(0.59), 0, 0.03, 0.075, shade(sk, -0.4));
      if (tip > 0.4) { oval(g, X(0.68), 0, 0.045, 0.12, '#4a1416'); oval(g, X(0.68), 0, 0.016, 0.08, '#efe9df'); }
      g.restore();
    } else hairTop(g, L);
    if (p.headgear) {
      const c = p.main; g.lineWidth = 0.17; g.strokeStyle = shade(c, -0.5); g.beginPath(); g.ellipse(-0.02, 0, 0.45, 0.44, 0, 0, TAU); g.stroke();
      g.lineWidth = 0.13; g.strokeStyle = c; g.beginPath(); g.ellipse(-0.02, 0, 0.45, 0.44, 0, 0, TAU); g.stroke();
      g.lineWidth = 0.11; g.beginPath(); g.moveTo(-0.43, 0); g.lineTo(0.4, 0); g.moveTo(-0.02, -0.43); g.lineTo(-0.02, 0.43); g.stroke();
      g.lineWidth = 0.035; g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-0.02, 0, 0.46, 0.45, 0, 3.4, 4.9); g.stroke();
    }
    g.restore();
  }

  function glove(g, p, h) {
    const lift = h.lift || 0, k = (h.low ? 0.92 : 1) * (1 + lift * (lift < 0 ? 0.2 : 0.35)), s = p.size * k, sk = p.skin, side = h.side;
    g.save(); g.translate(h.x, h.y); g.rotate(h.ang ?? p.face);
    { const up = Math.max(0, lift), a = -(h.ang ?? p.face), x = 0.07 + up * 0.2, y = 0.11 + up * 0.28; blob(g, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), s * (1.5 + up * 0.3), s * (1.4 + up * 0.3), [8, 8, 14], 0.42 - up * 0.1); }
    if (p.glove === 'bare' || p.kit !== 'boxer') {         // a fist, wrapped at the wrist
      const c = p.kit === 'ref' ? '#1a1d24' : sk;
      if (p.kit === 'boxer') { g.fillStyle = '#e4dfd0'; g.beginPath(); g.roundRect(-s * 1.7, -s * 0.72, s * 1.25, s * 1.44, 0.04); g.fill(); g.strokeStyle = 'rgba(90,80,60,.5)'; g.lineWidth = 0.02; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-s * (1.5 - i * 0.35), -s * 0.7); g.lineTo(-s * (1.4 - i * 0.35), s * 0.7); g.stroke(); } }
      g.fillStyle = shade(c, -0.55); g.beginPath(); g.roundRect(-s * 0.75, -s * 0.93, s * 1.72, s * 1.86, s * 0.6); g.fill();
      g.fillStyle = c; g.beginPath(); g.roundRect(-s * 0.68, -s * 0.84, s * 1.55, s * 1.68, s * 0.5); g.fill();
      for (let i = 0; i < 4; i++) { oval(g, s * 0.62, s * (-0.6 + i * 0.4), s * 0.23, s * 0.18, shade(c, 0.14)); }
      oval(g, s * 0.1, -side * s * 0.82, s * 0.5, s * 0.25, shade(c, -0.1), side * 0.3);
      if (h.blood > 0.05) { blob(g, s * 0.6, 0, s * 0.75, s * 0.95, [140, 10, 12], Math.min(0.95, h.blood), 'multiply'); for (let i = 0; i < 4; i++) if (h.blood > i * 0.2) oval(g, s * 0.68, s * (-0.6 + i * 0.4), s * 0.13, s * 0.1, 'rgba(120,8,10,.85)'); }
    } else if (p.glove === 'mma') {                        // padded knuckles, open fingers
      g.fillStyle = '#141519'; g.beginPath(); g.roundRect(-s * 1.7, -s * 0.72, s * 1.5, s * 1.44, 0.05); g.fill(); g.fillStyle = p.main; g.fillRect(-s * 1.45, -s * 0.72, s * 0.42, s * 1.44);
      for (let i = 0; i < 4; i++) oval(g, s * 0.62, s * (-0.62 + i * 0.41), s * 0.36, s * 0.21, shade(sk, i % 2 ? -0.05 : 0.05));
      oval(g, s * 0.15, -side * s * 0.85, s * 0.48, s * 0.24, sk, side * 0.35);
      g.fillStyle = '#0c0d10'; g.beginPath(); g.roundRect(-s * 0.72, -s * 0.94, s * 1.36, s * 1.88, s * 0.42); g.fill();
      g.fillStyle = '#2b2d34'; g.beginPath(); g.roundRect(-s * 0.02, -s * 0.8, s * 0.55, s * 1.6, s * 0.25); g.fill(); blob(g, 0, -s * 0.4, s * 0.5, s * 0.3, [255, 255, 255], 0.25, 'screen');
      if (h.blood > 0.05) blob(g, s * 0.5, 0, s * 0.7, s * 0.9, [150, 10, 12], Math.min(0.9, h.blood));
    } else {                                               // boxing glove: cuff, thumb, padded fist
      const c = p.main;
      g.fillStyle = shade(p.trim, -0.12); g.beginPath(); g.roundRect(-s * 1.72, -s * 0.66, s * 1.15, s * 1.32, s * 0.2); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-s * 1.4, -s * 0.66, s * 0.14, s * 1.32);
      oval(g, s * 0.1, -side * s * 0.84, s * 0.6, s * 0.34, shade(c, -0.45), side * 0.28); oval(g, s * 0.08, -side * s * 0.82, s * 0.52, s * 0.27, shade(c, -0.1), side * 0.28);
      g.fillStyle = shade(c, -0.6); g.beginPath(); g.ellipse(0, 0, s * 1.1, s * 0.97, 0, 0, TAU); g.fill();
      const d = g.createRadialGradient(-s * 0.2, -s * 0.38, s * 0.08, 0, 0, s * 1.1); d.addColorStop(0, shade(c, 0.5)); d.addColorStop(0.35, c); d.addColorStop(1, shade(c, -0.45));
      g.fillStyle = d; g.beginPath(); g.ellipse(0, 0, s * 1.03, s * 0.9, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 0.022; g.beginPath(); g.arc(-s * 0.85, 0, s * 1.25, -0.6, 0.6); g.stroke();
      if (h.palm > 0.3) {                                  // turned palm up: laces, wrist tape and curled fingers show
        g.save(); g.globalAlpha = clamp((h.palm - 0.3) * 2, 0, 1); oval(g, s * 0.3, 0, s * 0.52, s * 0.66, shade(c, -0.28)); oval(g, s * 0.2, 0, s * 0.42, s * 0.54, shade(c, -0.08));
        g.fillStyle = shade(p.trim, -0.05); g.beginPath(); g.roundRect(-s * 1.35, -s * 0.26, s * 1.2, s * 0.52, s * 0.16); g.fill(); g.strokeStyle = 'rgba(20,20,24,.6)'; g.lineWidth = 0.018;
        for (let i = 0; i < 4; i++) { const x = -s * (1.15 - i * 0.27); g.beginPath(); g.moveTo(x, -s * 0.18); g.lineTo(x + s * 0.16, s * 0.18); g.moveTo(x, s * 0.18); g.lineTo(x + s * 0.16, -s * 0.18); g.stroke(); }
        g.restore();
      }
      if (h.blood > 0.05) blob(g, s * 0.55, 0, s * 0.6, s * 0.7, [100, 4, 8], Math.min(0.8, h.blood), 'multiply');
    }
    if (h.broken) { g.strokeStyle = '#f2c230'; g.lineWidth = 0.05; g.setLineDash([0.1, 0.07]); g.beginPath(); g.arc(0, 0, s * 1.35, 0, TAU); g.stroke(); g.setLineDash([]); }
    g.restore();
  }

  BX.Figure = { shadow, legs, torso, arms, head, glove, world };
})(globalThis);
