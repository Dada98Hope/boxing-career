/* Look test: five MMA moves on the new bodies, from straight above and from a tilted camera. */
(function (root) {
  const BX = root.BX, { clamp } = BX, { blob } = BX.paint;
  const rules = BX.Rules.resolve({ ...BX.Rules.PRESETS['Cage boxing'] }, 5), half = rules.ring / 2, FENCE = 5.6;

  class Stage {
    constructor(canvas) { this.cv = canvas; this.g = canvas.getContext('2d'); }
    /* cam: x, y, z it looks at, a turn, tilt, zoom in screen heights per 10 ft */
    draw(men, joints, cam) {
      const { cv, g } = this, dpr = Math.min(2, root.devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (!w || !h) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const S = (h / 10) * cam.zoom, st = Math.sin(cam.tilt), ct = Math.cos(cam.tilt), A = Stage.art || (Stage.art = { b: BX.Arena.building(rules), m: BX.Arena.mat(rules), r: BX.Arena.ropes(rules) });
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#05070b'; g.fillRect(0, 0, w, h);
      g.setTransform(S, 0, 0, S, w / 2, h / 2); g.translate(0, cam.z * st); g.scale(1, ct); g.rotate(cam.a); g.translate(-cam.x, -cam.y);
      g.drawImage(A.b.canvas, -A.b.W / 2, -A.b.H / 2, A.b.W, A.b.H); g.drawImage(A.m.canvas, -A.m.size / 2, -A.m.size / 2, A.m.size, A.m.size);
      const fence = (front) => { g.setTransform(S, 0, 0, S, w / 2, h / 2); this.fence(cam, st, ct, front); };
      if (cam.tilt > 0.05) fence(false);
      const shapes = [], solid = BX.Solid.get();
      men.forEach((m, i) => { solid.face(i, m.key, m.f, {}); BX.Skel.flesh(joints[i], { ...m, id: i + 1, cell: i }, shapes); });
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(solid.draw(shapes, { ...cam, scale: S }, w, h), 0, 0);
      if (cam.tilt > 0.05) fence(true); else { g.setTransform(S, 0, 0, S, w / 2, h / 2); g.rotate(cam.a); g.translate(-cam.x, -cam.y); g.drawImage(A.r.canvas, -A.r.size / 2, -A.r.size / 2, A.r.size, A.r.size); }
      g.setTransform(1, 0, 0, 1, 0, 0); const v = g.createRadialGradient(w / 2, h * 0.48, h * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.56); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,4,10,.6)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    }
    fence(cam, st, ct, front) {
      const { g } = this, c = Math.cos(cam.a), s = Math.sin(cam.a), at = (x, y, z) => { const dx = x - cam.x, dy = y - cam.y; return [c * dx - s * dy, (s * dx + c * dy) * ct - (z - cam.z) * st]; };
      const V = [...Array(8)].map((_, i) => { const a = Math.PI / 8 + (i * Math.PI) / 4, d = (half + 0.4) / Math.cos(Math.PI / 8); return [Math.cos(a) * d, Math.sin(a) * d]; });
      for (let i = 0; i < 8; i++) {
        const p = V[i], q = V[(i + 1) % 8], near = s * (p[0] + q[0]) + c * (p[1] + q[1]) > 0;
        if (near !== front) continue;
        const e = (u, z) => at(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, z), line = (a, b, col, wd) => { g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
        g.globalAlpha = front ? 0.35 : 1;
        for (let k = -14; k < 42; k += 1) for (const d of [1, -1]) { const L = 14, u0 = k / L * 0.5, u1 = u0 + d * 0.27; const clip = (u, z, uo, zo) => { if (u < 0 || u > 1) { const t = ((u < 0 ? 0 : 1) - uo) / (u - uo); return [u < 0 ? 0 : 1, zo + (z - zo) * t]; } return [u, z]; }; if ((u0 < 0 && u1 < 0) || (u0 > 1 && u1 > 1)) continue; const a = clip(u0, 0, u1, FENCE), b = clip(u1, FENCE, u0, 0); line(e(...a), e(...b), 'rgba(120,128,140,.4)', 0.03); }
        line(e(0, 0), e(1, 0), '#24252b', 0.2); line(e(0, FENCE), e(1, FENCE), '#17181c', 0.36); line(e(0, FENCE + 0.06), e(1, FENCE + 0.06), 'rgba(255,255,255,.12)', 0.08); line(e(0, 0), e(0, FENCE + 0.1), i % 4 < 2 ? '#25262c' : '#8d2a22', 0.42); line(e(1, 0), e(1, FENCE + 0.1), '#25262c', 0.42);
        g.globalAlpha = 1;
      }
    }
  }

  const COL = [['#d8352a', '#f4e9d8'], ['#2f6fd6', '#e9edf5']];
  function men(seed) {
    const rng = new BX.RNG(seed);
    return [0, 1].map((i) => { const src = BX.Fighter.generate(rng, { weight: 5, level: 75 }), f = BX.freshFace(src); f.en = 0.8; f.head = 10; return { src, f, key: seed + '-' + i, skin: src.look.skin, look: src.look, main: COL[i][0], trim: COL[i][1], kit: 'boxer', glove: 'mma', size: 0.2, girth: 1 }; });
  }
  /* Hands open to grab and close to hit. */
  function hands(name, t, i) {
    if (name === 'Head kick') return { L: 0, R: 0 };
    if (name === 'Ground and pound') return i ? { L: 0.5, R: 0.5 } : { L: t > 2.5 && t < 3.6 ? 1 : 0, R: t > 2.5 && t < 4.2 ? 1 : 0 };
    return { L: 1, R: 1 };
  }
  BX.LookTest = { Stage, men, hands };
})(globalThis);
