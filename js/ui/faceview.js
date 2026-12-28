/* A fighter's face from the front, in a 200 x 250 box. Shows who he is and
   everything that has happened to him. His left is on our right.
     BX.drawFace(g, f, { x, y, scale, gear, calm })
   f needs: src.look, swell, cuts, breaks, marks, noseBleed, daze, down, head, en */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { clamp } = BX, { TAU, shade, blob, oval, curve, dice, rgb } = BX.paint;

  const BUILD = { 'Lean face': [57, 41, 208], 'Square jaw': [61, 53, 205], 'Round face': [65, 49, 202], 'Long face': [57, 43, 216], 'Heavy brow': [62, 49, 206] };
  const NOSE = { Straight: [13, 0], Broad: [18, 0], Narrow: [10.5, 0], Flattened: [18, 2.5], Hooked: [12.5, 1] };

  /* Sites and the path blood takes from them, for his right side (our left). Mirrored for the left. */
  const SITE = {
    eyebrow: { at: [66, 96], len: 17, rot: -0.12, runs: [[[62, 98], [53, 108], [49, 124], [52, 146], [57, 170], [66, 194], [70, 214]], [[70, 98], [77, 106], [82, 116], [84, 138], [80, 158], [84, 178]]] },
    eyelid: { at: [67, 107], len: 12, rot: 0.1, runs: [[[66, 110], [62, 122], [61, 142], [65, 164], [71, 188]], [[72, 110], [79, 122], [78, 146]]] },
    cheek: { at: [56, 143], len: 15, rot: 0.35, runs: [[[55, 145], [56, 160], [62, 178], [70, 196], [73, 214]], [[60, 146], [64, 158], [66, 172]]] },
    nose: { at: [100, 116], len: 11, rot: 0.1, runs: [[[97, 118], [87, 130], [82, 148], [85, 164], [88, 184]], [[103, 118], [110, 132], [117, 150]]] },
    lip: { at: [111, 178], len: 9, rot: 1.3, runs: [[[111, 180], [112, 190], [110, 202], [111, 216]], [[108, 181], [105, 190]]] },
    forehead: { at: [93, 70], len: 19, rot: 0.15, runs: [[[92, 72], [90, 86], [94, 100], [87, 116], [81, 138], [83, 160], [88, 184]], [[98, 72], [102, 88], [106, 102], [115, 122], [119, 146]], [[84, 72], [72, 84], [58, 95], [50, 118], [52, 146]]] },
  };
  const siteOf = (s) => {
    const k = s.includes('eyebrow') ? 'eyebrow' : s.includes('eyelid') ? 'eyelid' : s.includes('cheek') ? 'cheek' : s.includes('nose') ? 'nose' : s;
    return { ...SITE[k], flip: s.includes('left') };
  };

  /* Blood on the skin fades as the cutman wipes, instead of vanishing. */
  const wet = new WeakMap();
  function shownRun(c, now) {
    let w = wet.get(c);
    if (!w) wet.set(c, (w = { v: c.run || 0, t: now, stain: 0 }));
    const dt = Math.min(0.2, Math.max(0, (now - w.t) / 1000)), to = c.run || 0;
    w.t = now;
    w.v = to >= w.v ? to : Math.max(to, w.v - dt * 0.09);
    w.stain = Math.max(w.stain * (1 - dt * 0.012), w.v);
    return w;
  }

  function facePath(g, B) {
    const [w, jaw, chin] = B;
    g.beginPath();
    g.moveTo(100, 34);
    g.bezierCurveTo(100 + w * 0.8, 33, 100 + w * 1.04, 66, 100 + w, 104);
    g.bezierCurveTo(100 + w * 0.99, 138, 100 + jaw * 1.1, 164, 100 + jaw * 0.84, 182);
    g.bezierCurveTo(100 + jaw * 0.6, chin - 6, 100 + 17, chin, 100, chin);
    g.bezierCurveTo(100 - 17, chin, 100 - jaw * 0.6, chin - 6, 100 - jaw * 0.84, 182);
    g.bezierCurveTo(100 - jaw * 1.1, 164, 100 - w * 0.99, 138, 100 - w, 104);
    g.bezierCurveTo(100 - w * 1.04, 66, 100 - w * 0.8, 33, 100, 34);
    g.closePath();
  }

  function eye(g, L, f, side, x, fear) {
    const s = f.swell[side], m = side === 'L' ? 1 : -1, r = dice(x);
    const open = clamp(1 - s * 1.02, 0, 1) * (f.down ? 0.12 : 1 - Math.min(0.5, f.daze * 0.45)) * (1 - (1 - f.en) * 0.18);
    blob(g, x, 101, 23, 15, [70, 34, 30], 0.34, 'multiply');
    const h = 7.6 * open;
    if (h > 0.9) {
      g.save();
      const lid = () => { g.beginPath(); g.moveTo(x - 15 * m, 110.5); g.bezierCurveTo(x - 7 * m, 110 - h * 1.25, x + 7 * m, 109 - h * 1.3, x + 15 * m, 108); g.bezierCurveTo(x + 7 * m, 110 + h * 0.75, x - 7 * m, 111 + h * 0.75, x - 15 * m, 110.5); };
      lid(); g.clip();
      const red = clamp(f.head / 90 + (f.breaks.orbital ? 0.4 : 0) + (f.marks['brow' + side] || 0) * 0.3, 0, 0.75);
      g.fillStyle = `rgb(${236 - red * 14},${231 - red * 95},${224 - red * 100})`; g.fillRect(x - 18, 92, 36, 32);
      if (f.breaks.orbital || s > 0.6) blob(g, x + 8 * m, 110, 9, 6, [170, 12, 18], 0.8);   // burst vessel
      const dx = fear ? 0 : Math.sin(f.daze * 9) * f.daze * 3, ix = x + dx, iy = 108.6 + (f.daze > 0.6 ? -1.5 : 0);
      const ir = g.createRadialGradient(ix, iy, 1, ix, iy, 6.4);
      ir.addColorStop(0, shade(L.eyes, 0.18)); ir.addColorStop(0.7, L.eyes); ir.addColorStop(1, shade(L.eyes, -0.7));
      oval(g, ix, iy, 6.4, 6.4, ir); oval(g, ix, iy, 2.7 + f.daze * 1.2, 2.7 + f.daze * 1.2, '#070505');
      oval(g, ix - 2, iy - 2.4, 1.5, 1.2, 'rgba(255,255,255,.9)');
      blob(g, x, 101.5, 17, 6, [20, 8, 8], 0.55, 'multiply');
      g.restore();
      g.strokeStyle = 'rgba(24,10,8,.9)'; g.lineWidth = 1.9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - 15 * m, 110.5); g.bezierCurveTo(x - 7 * m, 110 - h * 1.25, x + 7 * m, 109 - h * 1.3, x + 16 * m, 107.6); g.stroke();
      g.strokeStyle = shade(L.skin, -0.45, 0.55); g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(x - 13 * m, 104); g.bezierCurveTo(x - 6 * m, 105 - h * 1.5, x + 7 * m, 103 - h * 1.35, x + 16 * m, 103); g.stroke();
      g.beginPath(); g.moveTo(x - 12 * m, 115); g.quadraticCurveTo(x, 119 + s * 3, x + 13 * m, 114); g.stroke();
    }
    if (s > 0.08) {                                        // the lids fill with blood and push together
      const p = Math.min(1, s);
      blob(g, x + 4 * m, 122, 25 + p * 6, 8 + p * 6, [40, 14, 20], p * 0.5, 'multiply');                      // shadow under the mound
      blob(g, x + 2 * m, 107, 20 + p * 7, 10 + p * 11, rgb(L.skin), p * 0.8);                                // the mound itself
      blob(g, x + 2 * m, 109, 21 + p * 9, 12 + p * 14, [150, 62, 86], p * 0.62, 'multiply');
      blob(g, x + 3 * m, 113, 17 + p * 8, 8 + p * 9, [82, 32, 84], p * 0.8, 'multiply');
      for (let i = 0; i < 7; i++) blob(g, x + (r() - 0.5) * 34, 110 + (r() - 0.4) * 24, 4 + r() * 6, 3 + r() * 5, r() < 0.5 ? [120, 20, 50] : [60, 26, 74], p * 0.4, 'multiply');
      blob(g, x + 1 * m, 101 - p * 2, 12 + p * 3, 3.2 + p * 3, [255, 214, 200], p * 0.5, 'screen');     // tight, shiny skin
      blob(g, x + 4 * m, 119 + p * 2, 10, 2.6 + p * 2, [255, 200, 190], p * 0.22, 'screen');
      if (s > 0.72) {
        g.strokeStyle = 'rgba(28,6,14,.92)'; g.lineWidth = 2.4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - 15 * m, 111); g.quadraticCurveTo(x, 113.5 + s * 2, x + 16 * m, 109); g.stroke();
      }
    }
  }

  function strandy(g, r, n, color, wid, fn) {
    g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const p = fn(r, i / n);
      g.strokeStyle = shade(color, (r() - 0.45) * 0.36, 0.9); g.lineWidth = wid * (0.6 + r() * 0.8);
      g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke();
    }
  }

  function hairBehind(g, L, w) {
    const c = L.hairColor, r = dice(5);
    if (L.hair === 'Afro') { for (let i = 0; i < 90; i++) { const a = Math.PI * (0.92 + r() * 1.16), d = 56 + r() * 30; oval(g, 100 + Math.cos(a) * d * 1.08, 82 + Math.sin(a) * d, 12, 12, shade(c, (r() - 0.4) * 0.2)); } }
    if (L.hair === 'Dreadlocks') strandy(g, r, 34, c, 7, (q, t) => { const x = 100 + (t - 0.5) * 2 * (w + 12); return [100 + (t - 0.5) * 90, 44, x * 1.02 - 2, 90, x + (q() - 0.5) * 8, 168 + q() * 34]; });
    if (L.hair === 'Mullet') strandy(g, r, 60, c, 4, (q, t) => { const x = 100 + (t - 0.5) * 2 * (w + 8); return [x, 80, x, 150, x + (q() - 0.5) * 12, 196 + q() * 18]; });
    if (L.hair === 'Top knot') { oval(g, 100, 22, 17, 15, c); strandy(g, r, 26, c, 1.4, (q) => [88 + q() * 24, 32, 90 + q() * 20, 18, 86 + q() * 28, 12 + q() * 12]); }
    if (L.hair === 'High top') { g.fillStyle = c; g.beginPath(); g.roundRect(100 - w * 0.88, -2, w * 1.76, 70, 14); g.fill(); for (let i = 0; i < 160; i++) oval(g, 100 + (r() - 0.5) * w * 1.7, r() * 60, 2.6, 2.6, shade(c, (r() - 0.35) * 0.24)); }
  }

  function hairFront(g, L, w) {
    const c = L.hairColor, r = dice(11), st = L.hair;
    if (st === 'Bald') { blob(g, 84, 52, 24, 14, [255, 246, 232], 0.32, 'screen'); return; }
    const line = st === 'Receding' ? 50 : 63;
    const cap = (y, alpha, side = 100) => {                // scalp cover down to a hairline
      g.beginPath(); g.moveTo(100 - w - 2, side); g.bezierCurveTo(100 - w - 5, 38, 100 - w * 0.72, 25, 100, 25); g.bezierCurveTo(100 + w * 0.72, 25, 100 + w + 5, 40, 100 + w + 2, side);
      g.lineTo(100 + w - 7, side - 6); g.bezierCurveTo(100 + w - 7, y + 12, 100 + w * 0.7, y, 100 + w * 0.35, y - 1);
      if (st === 'Receding') { g.lineTo(100 + 20, y + 11); g.quadraticCurveTo(100, y + 15, 80, y + 11); }
      g.lineTo(100 - w * 0.35, y - 1); g.bezierCurveTo(100 - w * 0.7, y, 100 - w + 7, y + 12, 100 - w + 7, side - 6); g.closePath();
      g.fillStyle = shade(c, 0, alpha); g.fill();
    };
    const dots = (n, size, y, a) => { g.save(); cap(y, 0); g.clip(); for (let i = 0; i < n; i++) { g.fillStyle = shade(c, (r() - 0.4) * 0.3, a); g.fillRect(100 + (r() - 0.5) * 2 * w * 1.05, 28 + r() * 72, size, size); } g.restore(); };
    if (st === 'Mohawk') { dots(500, 1.1, line, 0.35); g.fillStyle = c; g.beginPath(); g.moveTo(86, 66); g.quadraticCurveTo(80, 12, 100, 4); g.quadraticCurveTo(120, 12, 114, 66); g.fill(); strandy(g, r, 60, c, 1.8, (q) => { const x = 88 + q() * 24; return [x, 64, x, 34, 90 + q() * 20, 4 + q() * 18]; }); return; }
    if (st === 'Buzz cut' || st === 'Receding') { cap(line, 0.55); dots(1100, 1.1, line, 0.65); return; }
    if (st === 'Fade') { cap(line, 0.32, 104); g.save(); cap(line, 0, 78); g.clip(); blob(g, 100, 42, w * 1.15, 34, c, 1); blob(g, 100, 38, w * 0.95, 26, c, 1); g.restore(); dots(900, 1.3, line, 0.6); return; }
    if (st === 'Cornrows') { cap(line, 0.5); for (let i = -4; i <= 4; i++) { const x = 100 + i * 13; for (let k = 0; k < 9; k++) { const t = k / 9, px = 100 + (x - 100) * (0.62 + (1 - t) * 0.42), py = line - 2 - t * 36 + Math.abs(i) * (1 - t) * 3.4; oval(g, px, py, 3.9, 2.7, shade(c, k % 2 ? 0.12 : -0.1), i * 0.12); } } return; }
    if (st === 'Afro' || st === 'High top') { cap(line, 1); for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 2, y = 28 + r() * (line - 24); oval(g, 100 + x * w * (0.72 + (60 - y) * 0.004), y, 3.4, 3.2, shade(c, (r() - 0.35) * 0.24)); } return; }
    if (st === 'Curls') { cap(line, 1); for (let i = 0; i < 95; i++) { const t = r(), a = Math.PI * (1.02 + t * 0.96), d = 46 + r() * 22, x = 100 + Math.cos(a) * d * 1.02, y = 86 + Math.sin(a) * d; g.strokeStyle = shade(c, (r() - 0.35) * 0.4); g.lineWidth = 3; g.beginPath(); g.arc(x, y, 5.4, r() * 6, r() * 6 + 4.6); g.stroke(); } return; }
    if (st === 'Dreadlocks') { cap(line, 1); strandy(g, r, 26, c, 6, (q, t) => { const x = 100 + (t - 0.5) * 2 * w; return [100 + (t - 0.5) * 60, 29 + Math.abs(t - 0.5) * 22, x, 40, x * 1.03 - 3, 74 + Math.abs(t - 0.5) * 60]; }); return; }
    if (st === 'Slicked back' || st === 'Top knot') { cap(line, 1); strandy(g, r, 110, c, 1.5, (q, t) => { const x = 100 + (t - 0.5) * 2 * (w - 4), y = line - 3 + (Math.abs(t - 0.5) * 2) ** 3 * 28; return [x, y, 100 + (x - 100) * 0.95, 46, 100 + (x - 100) * 0.7, 27 + (Math.abs(t - 0.5) * 2) ** 2 * 15]; }); blob(g, 82, 42, 24, 7, [255, 250, 240], 0.2, 'screen'); return; }
    if (st === 'Fringe') { cap(line, 1); strandy(g, r, 120, c, 2.4, (q, t) => { const x = 100 + (t - 0.5) * 2 * (w - 3); return [100 + (x - 100) * 0.72, 28 + (Math.abs(t - 0.5) * 2) ** 2 * 15, x + 4, 52, x - 6 + q() * 8, 78 + q() * 10 + Math.abs(t - 0.5) * 14]; }); return; }
    cap(line, 1);                                           // crew cut, mullet top
    strandy(g, r, 190, c, 1.5, (q) => { const t = (q() - 0.5) * 2, x = 100 + t * (w - 3), y = 34 + q() * (line - 36) + Math.abs(t) ** 3 * 22; return [x, y, x + t * 2, y - 7, x + t * 4 + (q() - 0.5) * 5, y - 12]; });
  }

  let layer = null;
  function beard(out, L, B) {
    const st = L.beard, c = L.hairColor, r = dice(23), [w, jaw, chin] = B;
    if (st === 'Clean shaven') return;
    // Painted solid on its own layer, then laid over the skin, so overlapping parts leave no seams.
    layer = layer || document.createElement('canvas');
    layer.width = 600; layer.height = 780;
    const g = layer.getContext('2d'); g.scale(3, 3);
    const area = (parts) => {
      if (parts.jaw) { g.beginPath(); g.moveTo(100 - w * 0.97, 124); g.bezierCurveTo(100 - w * 0.96, 152, 100 - jaw * 1.12, 170, 100 - jaw * 0.86, 185); g.bezierCurveTo(100 - jaw * 0.6, chin + parts.drop, 100 + jaw * 0.6, chin + parts.drop, 100 + jaw * 0.86, 185); g.bezierCurveTo(100 + jaw * 1.12, 170, 100 + w * 0.96, 152, 100 + w * 0.97, 124);
        const t = parts.thin; g.bezierCurveTo(100 + w * 0.86, 146, 100 + jaw * (t ? 0.98 : 0.8), 160, 100 + jaw * (t ? 0.76 : 0.52), t ? 182 : 164); g.bezierCurveTo(100 + 26, t ? chin - 8 : 184, 100 - 26, t ? chin - 8 : 184, 100 - jaw * (t ? 0.76 : 0.52), t ? 182 : 164); g.bezierCurveTo(100 - jaw * (t ? 0.98 : 0.8), 160, 100 - w * 0.86, 146, 100 - w * 0.97, 124); g.fill(); }
      if (parts.chin) { g.beginPath(); g.moveTo(82, 188); g.quadraticCurveTo(100, 183, 118, 188); g.quadraticCurveTo(119, chin + parts.drop, 100, chin + parts.drop + 3); g.quadraticCurveTo(81, chin + parts.drop, 82, 188); g.fill(); }
      if (parts.lip) { g.beginPath(); g.moveTo(100, 159); g.bezierCurveTo(112, 157, 124, 164, 128, 175); g.bezierCurveTo(118, 170, 108, 169, 100, 169.5); g.bezierCurveTo(92, 169, 82, 170, 72, 175); g.bezierCurveTo(76, 164, 88, 157, 100, 159); g.fill(); }
      if (parts.link) for (const m of [-1, 1]) { g.beginPath(); g.moveTo(100 + m * 27, 171); g.quadraticCurveTo(100 + m * 32, 184, 100 + m * 20, 196); g.lineTo(100 + m * 12, 192); g.quadraticCurveTo(100 + m * 22, 184, 100 + m * 21, 172); g.fill(); }
      if (parts.chops) for (const m of [-1, 1]) { g.beginPath(); g.moveTo(100 + m * w, 112); g.lineTo(100 + m * w * 0.8, 116); g.lineTo(100 + m * w * 0.6, 162); g.lineTo(100 + m * jaw * 0.98, 172); g.closePath(); g.fill(); }
    };
    const P = { Stubble: { jaw: 1, lip: 1, chin: 1, drop: 0, a: 0.17, hairs: 0 }, Moustache: { lip: 1, drop: 0, a: 0.85, hairs: 90 }, Goatee: { chin: 1, drop: 4, a: 0.8, hairs: 90 }, 'Van Dyke': { chin: 1, lip: 1, link: 1, drop: 7, a: 0.85, hairs: 150 }, 'Chin strap': { jaw: 1, thin: 1, drop: 1, a: 0.8, hairs: 160 }, 'Short beard': { jaw: 1, lip: 1, chin: 1, link: 1, drop: 2, a: 0.62, hairs: 260 }, 'Full beard': { jaw: 1, lip: 1, chin: 1, link: 1, drop: 13, a: 0.92, hairs: 420 }, 'Long beard': { jaw: 1, lip: 1, chin: 1, link: 1, drop: 36, a: 0.95, hairs: 560 }, 'Mutton chops': { chops: 1, lip: 1, drop: 0, a: 0.85, hairs: 180 } }[st];
    g.fillStyle = shade(c, 0); area(P);
    g.globalCompositeOperation = 'source-atop';
    const n = st === 'Stubble' ? 650 : 200;
    for (let i = 0; i < n; i++) { g.fillStyle = shade(c, (r() - 0.4) * 0.3, st === 'Stubble' ? 0.42 : 0.5); g.fillRect(100 + (r() - 0.5) * 2 * w, 112 + r() * (chin - 100), 1.1, 1.5); }
    strandy(g, r, P.hairs, c, 1.2, (q) => { const x = 100 + (q() - 0.5) * 2 * w, y = 118 + q() * (chin + P.drop - 112), d = (x - 100) * 0.03; return [x, y, x + d, y + 5, x + d * 2 + (q() - 0.5) * 3, y + 9]; });
    out.save(); out.globalAlpha = P.a; out.drawImage(layer, 0, 0, 200, 260); out.restore();
  }

  function headgear(g, w, color) {
    const pad = (fn) => { g.beginPath(); fn(); const d = g.createLinearGradient(30, 30, 170, 150); d.addColorStop(0, shade(color, 0.28)); d.addColorStop(0.45, color); d.addColorStop(1, shade(color, -0.45)); g.fillStyle = d; g.fill(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1.4; g.stroke(); };
    pad(() => { g.moveTo(100 - w - 14, 96); g.bezierCurveTo(100 - w - 16, 20, 60, 14, 100, 14); g.bezierCurveTo(140, 14, 100 + w + 16, 20, 100 + w + 14, 96); g.lineTo(100 + w - 6, 90); g.bezierCurveTo(100 + w - 14, 74, 120, 73, 100, 73); g.bezierCurveTo(80, 73, 100 - w + 14, 74, 100 - w + 6, 90); g.closePath(); });
    for (const m of [-1, 1]) pad(() => { g.moveTo(100 + m * (w + 14), 92); g.bezierCurveTo(100 + m * (w + 19), 130, 100 + m * (w + 8), 168, 100 + m * (w - 12), 186); g.bezierCurveTo(100 + m * (w - 22), 176, 100 + m * (w - 24), 146, 100 + m * (w - 13), 124); g.lineTo(100 + m * (w - 5), 90); g.closePath(); });
    g.strokeStyle = 'rgba(10,10,12,.85)'; g.lineWidth = 5; g.beginPath(); g.moveTo(100 - w + 10, 184); g.quadraticCurveTo(100, 226, 100 + w - 10, 184); g.stroke();
    blob(g, 78, 36, 34, 12, [255, 255, 255], 0.3, 'screen');
    g.fillStyle = 'rgba(255,255,255,.88)'; g.font = '800 15px "Avenir Next Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.fillText('FIGHT LAB', 100, 58);
  }

  /* Blood running down skin: thin and uneven, pooling where it slows, tapering to a bead. */
  function stream(g, pts, amount, width, alpha, seed = 9) {
    if (amount < 0.03 || alpha < 0.02) return;
    const q = dice(seed), path = [];
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 7; k++) { const t = k / 7; path.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t + (q() - 0.5) * 1.7, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, 0.55 + q() * 0.6]); }
    const n = Math.max(2, Math.floor(path.length * amount));
    const pass = (k, color, dx) => {
      g.fillStyle = color; g.beginPath();
      const L = [], R = [];
      for (let i = 0; i < n; i++) { const w = width * k * path[i][2] * (1 - (i / path.length) * 0.5) * (i > n - 3 ? 0.75 : 1) * 0.5; L.push([path[i][0] - w + dx, path[i][1]]); R.push([path[i][0] + w + dx, path[i][1]]); }
      curve(g, L); for (const p of R.reverse()) g.lineTo(p[0], p[1]); g.closePath(); g.fill();
    };
    pass(1.9, `rgba(120,16,16,${alpha * 0.28})`, 0);
    pass(1.05, `rgba(98,5,8,${alpha * 0.94})`, 0);
    pass(0.55, `rgba(142,14,15,${alpha * 0.85})`, -width * 0.08);
    const e = path[n - 1];
    oval(g, e[0], e[1] + width * 0.2, width * 0.42, width * 0.66, `rgba(104,6,9,${alpha})`);
    for (let i = 3; i < n; i += 5) if (q() < 0.6) oval(g, path[i][0] - width * 0.16, path[i][1], width * 0.09, width * 0.3, `rgba(255,205,198,${alpha * 0.42})`);
  }

  /* What old cuts leave behind: pale, shiny, and hairless through an eyebrow. */
  function scars(g, f) {
    for (const c of (f.src.look && f.src.look.scars) || []) {
      const s = siteOf(c.site), x = (s.flip ? 200 - s.at[0] : s.at[0]) + c.at * 7, y = s.at[1] + Math.sin(c.at * 9) * 6, len = s.len * (0.55 + c.sev * 0.16);
      g.save(); g.translate(x, y); g.rotate((s.flip ? -s.rot : s.rot) + c.at * 0.5); g.lineCap = 'round';
      const line = (w, col, dy) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-len / 2, dy); g.quadraticCurveTo(0, dy - 2.4 * c.at, len / 2, dy); g.stroke(); };
      line(2.6 + c.sev * 0.4, 'rgba(120,52,48,.34)', 0.7); line(1.5 + c.sev * 0.3, 'rgba(244,206,194,.62)', 0); g.restore();
    }
  }

  function wounds(g, f, now, B) {
    const mir = (p, flip) => (flip ? [200 - p[0], p[1]] : p);
    g.save(); facePath(g, B); g.rect(60, 196, 80, 60); g.clip();
    for (const c of f.cuts) {                              // stains first, so wounds sit on top
      const s = siteOf(c.site), w = shownRun(c, now), r = dice(c.site.length * 31);
      c.shown = w;
      if (w.stain > 0.12) for (let i = 0; i < 9; i++) { const p = mir(s.runs[0][Math.min(s.runs[0].length - 1, Math.floor(r() * 5 * w.stain))], s.flip); blob(g, p[0] + (r() - 0.5) * 20, p[1] + (r() - 0.5) * 18, 5 + r() * 9, 6 + r() * 11, [168, 40, 36], Math.min(0.42, w.stain * 0.3), 'multiply'); }
    }
    g.restore();
    for (const c of f.cuts) {
      const s = siteOf(c.site), w = c.shown, k = 0.6 + c.sev * 0.24;
      s.runs.forEach((run, i) => { if (c.sev > i * 1.5) stream(g, run.map((p) => mir(p, s.flip)), clamp(w.v * (1.2 - i * 0.42), 0, 1), (2 + c.sev * 0.9) * (1 - i * 0.28), Math.min(1, 0.45 + w.v), 17 + i * 5 + c.site.length); });
      const [x, y] = mir(s.at, s.flip), len = s.len * k, open = 1.1 + c.sev * (0.75 + c.bleed * 0.75);
      blob(g, x, y, len * 0.95, 6 + c.sev * 2.4, [186, 70, 78], 0.55, 'multiply');
      g.save(); g.translate(x, y); g.rotate(s.flip ? -s.rot : s.rot);
      const lens = (h) => { g.beginPath(); g.moveTo(-len / 2, 0); g.quadraticCurveTo(-len * 0.12, -h * 1.15, len / 2, -h * 0.1); g.quadraticCurveTo(len * 0.1, h, -len / 2, 0); g.fill(); };
      g.fillStyle = 'rgba(216,128,120,.75)'; lens(open + 1.5);
      g.fillStyle = 'rgb(74,6,9)'; lens(open);
      if (c.stitched) { g.strokeStyle = '#17120f'; g.lineWidth = 1; const n = Math.max(3, Math.round(len / 3.4)); for (let i = 0; i < n; i++) { const u = -len * 0.42 + (i / (n - 1)) * len * 0.84; g.beginPath(); g.moveTo(u - 0.5, -open - 2.4); g.lineTo(u + 0.5, open + 2.4); g.stroke(); } }
      else if (c.bleed > 0.2) { g.fillStyle = `rgba(172,20,22,${0.5 + c.bleed * 0.4})`; lens(open * 0.62); g.fillStyle = 'rgba(255,196,190,.65)'; g.fillRect(-len * 0.16, -open * 0.35, len * 0.2, 0.7); }
      else { g.strokeStyle = 'rgba(255,250,235,.17)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-len * 0.42, -open - 2.2); g.quadraticCurveTo(0, -open - 3.6, len * 0.42, -open - 2); g.stroke(); }   // Vaseline over a closed cut
      g.restore();
    }
    const nb = Math.max(f.noseBleed || 0, f.breaks.nose ? 0.16 : 0);
    if (nb > 0.05) {
      const a = clamp(nb * 1.4, 0, 1);
      blob(g, 100, 163, 17, 11, [150, 24, 24], a * 0.5, 'multiply');
      stream(g, [[93, 153], [91, 161], [90, 170], [87, 180], [88, 194], [91, B[2] + 2]], a, 3.8, a);
      stream(g, [[107, 153], [109, 161], [108, 170], [112, 184], [111, 200]], a * 0.8, 3.1, a);
    }
  }

  BX.drawFace = function (g, f, o = {}) {
    const L = f.src.look, B = BUILD[L.build], [w, jaw, chin] = B, [nw, flat] = NOSE[L.nose], now = o.now ?? performance.now();
    const sk = L.skin, r = dice(77), M = f.marks || {}, hurt = clamp(f.head / 70, 0, 1), tired = 1 - f.en;
    g.save();
    g.translate(o.x || 0, o.y || 0); g.scale(o.scale || 1, o.scale || 1);

    hairBehind(g, L, w);
    // neck and shoulders
    const neck = g.createLinearGradient(40, 0, 165, 0);
    neck.addColorStop(0, shade(sk, -0.14)); neck.addColorStop(0.35, shade(sk, 0.03)); neck.addColorStop(1, shade(sk, -0.42));
    g.fillStyle = neck; g.beginPath(); g.moveTo(63, 172); g.bezierCurveTo(64, 212, 44, 220, 8, 230); g.lineTo(-4, 250); g.lineTo(204, 250); g.lineTo(192, 230); g.bezierCurveTo(156, 220, 136, 212, 137, 172); g.fill();
    blob(g, 100, 206, 52, 22, [40, 14, 12], 0.62, 'multiply');
    if (L.tattoo) { g.save(); g.globalAlpha = 0.5; g.strokeStyle = '#16232c'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(137 + i * 4, 206 + i * 5); g.quadraticCurveTo(150 + i * 4, 212 + i * 6, 158 + i * 7, 226 + i * 6); } g.stroke(); g.restore(); }
    if (o.vest) { g.fillStyle = o.vest; g.beginPath(); g.moveTo(24, 226); g.quadraticCurveTo(46, 234, 50, 250); g.lineTo(6, 250); g.closePath(); g.moveTo(176, 226); g.quadraticCurveTo(154, 234, 150, 250); g.lineTo(194, 250); g.closePath(); g.fill(); }
    // ears
    for (const m of [-1, 1]) { const x = 100 + m * (w + 3); oval(g, x, 117, 8, 16, shade(sk, m < 0 ? -0.08 : -0.3), m * 0.12); blob(g, x - m, 116, 5, 11, [70, 24, 20], 0.5, 'multiply'); }

    facePath(g, B);
    const base = g.createRadialGradient(78, 80, 12, 104, 122, 116);
    base.addColorStop(0, shade(sk, 0.17)); base.addColorStop(0.38, sk); base.addColorStop(0.8, shade(sk, -0.2)); base.addColorStop(1, shade(sk, -0.42));
    g.fillStyle = base; g.fill();
    g.save(); facePath(g, B); g.clip();
    // form: temples, cheekbones, brow ridge, jaw
    for (const m of [-1, 1]) {
      blob(g, 100 + m * (w - 2), 78, 16, 28, [60, 26, 22], 0.3, 'multiply');
      blob(g, 100 + m * (w - 15), 158, 15, 28, [70, 30, 26], L.build === 'Round face' ? 0.16 : 0.36, 'multiply', m * 0.45);
      blob(g, 100 + m * 38, 133, 19, 9, [255, 226, 200], m < 0 ? 0.24 : 0.12, 'screen', m * 0.28);
      blob(g, 100 + m * 33, 90, 24, 6, [255, 226, 200], L.build === 'Heavy brow' ? 0.24 : 0.12, 'screen');
    }
    if (L.build === 'Heavy brow') blob(g, 100, 101, 52, 8, [50, 20, 18], 0.36, 'multiply');
    blob(g, 92, 62, 32, 17, [255, 232, 208], 0.2, 'screen');
    for (let i = 0; i < 420; i++) { g.fillStyle = r() < 0.5 ? 'rgba(60,20,14,.07)' : 'rgba(255,235,215,.06)'; g.fillRect(36 + r() * 128, 36 + r() * 172, 1.3, 1.3); }

    // blood under the skin: flush, then bruises that darken as they take more
    const bruise = (x, y, s, k, seed) => {
      if (k < 0.06) return;
      const q = dice(seed), old = clamp(k * 1.25 - 0.25, 0, 1);
      blob(g, x, y, s * (0.85 + k * 0.4), s * (0.7 + k * 0.35), [206, 84, 78], k * 0.62, 'multiply');
      for (let i = 0; i < 10; i++) blob(g, x + (q() - 0.5) * s * 1.5, y + (q() - 0.5) * s * 1.2, s * (0.14 + q() * 0.3), s * (0.12 + q() * 0.26), q() < 0.55 ? [132, 34, 62] : [84, 40, 96], old * 0.42, 'multiply');
      if (k > 0.45) blob(g, x - s * 0.15, y - s * 0.3, s * 0.5, s * 0.22, [255, 214, 200], (k - 0.4) * 0.28, 'screen');
    };
    blob(g, 62, 138, 26, 22, [214, 92, 84], hurt * 0.32 + tired * 0.18, 'multiply'); blob(g, 138, 138, 26, 22, [214, 92, 84], hurt * 0.32 + tired * 0.18, 'multiply');
    blob(g, 100, 66, 36, 16, [214, 92, 84], hurt * 0.28, 'multiply');
    bruise(60, 137, 24, M.cheekR || 0, 3); bruise(140, 137, 24, M.cheekL || 0, 4);
    bruise(63, 88, 20, M.browR || 0, 5); bruise(137, 88, 20, M.browL || 0, 6);
    bruise(100, 140, 15, (M.nose || 0) * 0.8 + (f.breaks.nose ? 0.45 : 0), 7); bruise(102, 194, 20, (M.chin || 0) + (f.breaks.jaw ? 0.4 : 0), 8);
    if (f.breaks.nose) { blob(g, 84, 118, 11, 8, [92, 36, 88], 0.6, 'multiply'); blob(g, 116, 118, 11, 8, [92, 36, 88], 0.6, 'multiply'); }
    if (f.breaks.jaw) { blob(g, 138, 176, 22, 18, [186, 80, 84], 0.6, 'multiply'); blob(g, 134, 170, 12, 7, [255, 214, 200], 0.24, 'screen'); }
    g.restore();

    eye(g, L, f, 'R', 68); eye(g, L, f, 'L', 132);
    for (const m of [-1, 1]) {                             // brows
      const q = dice(40 + m), lift = (f.swell[m < 0 ? 'R' : 'L'] || 0) * 3, thick = L.build === 'Heavy brow' ? 1.35 : 1;
      strandy(g, q, 46, L.hairColor, 1.5, (z, t) => { const x = 100 + m * (15 + t * 36), y = 96 - Math.sin(t * 2.3) * 5.5 - lift + (z() - 0.5) * 5 * thick * (1 - t * 0.5); return [x, y, x + m * 3, y - 1.6, x + m * 6.5, y - 0.6 + t * 2]; });
    }

    // nose
    const bent = f.breaks.nose ? 6 : 0, ny = 150 + (L.nose === 'Hooked' ? 3 : 0);
    g.lineCap = 'round';
    blob(g, 89 + bent * 0.4, 126, 7, 26, [70, 28, 24], 0.32, 'multiply', 0.1); blob(g, 114 + bent * 0.6, 128, 8, 26, [60, 22, 20], 0.42, 'multiply', -0.1);
    g.strokeStyle = shade(sk, 0.42, 0.42); g.lineWidth = 4 + flat; g.beginPath(); g.moveTo(98, 106); g.quadraticCurveTo(99 + bent * 1.5, 124, 99 + bent * 0.6, 140); g.stroke();
    blob(g, 99 + bent * 0.5, ny - 5, nw * 0.72, 8, [255, 230, 210], 0.28, 'screen');
    g.strokeStyle = shade(sk, -0.55, 0.7); g.lineWidth = 1.7;
    for (const m of [-1, 1]) { g.beginPath(); g.moveTo(100 + bent * 0.5 + m * nw * 0.86, ny - 9); g.quadraticCurveTo(100 + bent * 0.5 + m * (nw + 4), ny - 1, 100 + bent * 0.5 + m * nw * 0.66, ny + 2.5); g.stroke(); oval(g, 100 + bent * 0.5 + m * nw * 0.45, ny + 1.6, nw * 0.24, 2, 'rgba(26,8,8,.85)', m * -0.2); }
    blob(g, 100, ny + 8, 14, 6, [60, 24, 22], 0.36, 'multiply');

    beard(g, L, B);

    // mouth: gumshield shows when he is gasping
    const jx = f.breaks.jaw ? 5 : 0, gasp = clamp((tired - 0.35) * 1.5, 0, 0.8) + (f.down ? 0.7 : 0), lipC = shade(sk, -0.24), split = M.chin || 0;
    if (gasp > 0.12) {
      oval(g, 100 + jx, 177, 17, 3 + gasp * 7, '#1c0708');
      g.fillStyle = 'rgba(240,240,236,.92)'; g.beginPath(); g.roundRect(87 + jx, 173 - gasp * 3, 26, 3.5 + gasp * 2.6, 2); g.fill();
    }
    const gp = gasp * 7;
    g.fillStyle = lipC; g.beginPath(); g.moveTo(79 + jx, 177); g.bezierCurveTo(90 + jx, 170 - gp * 0.6, 97 + jx, 169 - gp * 0.6, 100 + jx, 171.5 - gp * 0.6); g.bezierCurveTo(103 + jx, 169 - gp * 0.6, 110 + jx, 170 - gp * 0.6, 121 + jx, 177 + jx * 0.4); g.bezierCurveTo(110 + jx, 175.5 - gp * 0.5, 90 + jx, 175.5 - gp * 0.5, 79 + jx, 177); g.fill();
    g.fillStyle = shade(sk, -0.12); g.beginPath(); g.moveTo(80 + jx, 178); g.bezierCurveTo(90 + jx, 178.5 + gp, 110 + jx, 178.5 + gp, 120 + jx, 178 + jx * 0.4); g.bezierCurveTo(112 + jx, 187 + gp + split * 3, 88 + jx, 187 + gp + split * 3, 80 + jx, 178); g.fill();
    blob(g, 100 + jx, 179 + gp, 20, 7, [178, 62, 62], 0.4 + split * 0.4, 'multiply'); blob(g, 97 + jx, 182 + gp, 9, 2.4, [255, 226, 214], 0.4, 'screen');
    if (gasp <= 0.12) { g.strokeStyle = 'rgba(48,14,14,.85)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(79 + jx, 177.4); g.quadraticCurveTo(100 + jx, 176, 121 + jx, 177.6 + jx * 0.4); g.stroke(); }
    blob(g, 100, 192, 18, 5, [50, 20, 18], 0.3, 'multiply');

    hairFront(g, L, w);
    if (o.headgear) headgear(g, w, o.headgear);
    scars(g, f); wounds(g, f, now, B);
    // sweat
    const wetness = clamp(tired * 1.3 + (f.head > 5 ? 0.12 : 0), 0, 0.9);
    if (wetness > 0.1) {
      const q = dice(91);
      for (let i = 0; i < wetness * 80; i++) { const a = q() * TAU, d = Math.sqrt(q()), x = 100 + Math.cos(a) * d * (w - 9), y = 118 + Math.sin(a) * d * 74, s = 0.7 + q() * 1.2; g.fillStyle = 'rgba(40,16,12,.22)'; g.beginPath(); g.ellipse(x + 0.3, y + 0.5, s * 0.66, s * 0.9, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.ellipse(x - 0.2, y - 0.3, s * 0.3, s * 0.4, 0, 0, TAU); g.fill(); }
      blob(g, 82, 62, 24, 11, [255, 255, 255], wetness * 0.24, 'screen'); blob(g, 62, 131, 12, 6, [255, 255, 255], wetness * 0.24, 'screen');
    }
    g.restore();
  };

  BX.cutPoint = (c) => { const s = siteOf(c.site); return s.flip ? [200 - s.at[0], s.at[1]] : s.at; };

  /* An undamaged stand-in, for the setup screen. */
  BX.freshFace = (src) => ({ src, swell: { L: 0, R: 0 }, cuts: [], breaks: {}, marks: {}, noseBleed: 0, daze: 0, down: false, head: 0, en: 1 });
})(globalThis);
