/* Everything that does not move: crowd, press tables, apron, canvas and ropes.
   Painted once per bout onto off-screen canvases. Units are feet. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { TAU, shade, blob, oval, dice } = BX.paint;
  const FONT = '"Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", sans-serif';

  /* Outline of the fighting area at distance r from the centre. */
  function outline(g, shape, r) {
    g.beginPath();
    if (shape === 'circle') g.arc(0, 0, r, 0, TAU);
    else if (shape === 'square') g.rect(-r, -r, r * 2, r * 2);
    else { for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4, d = r / Math.cos(Math.PI / 8); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); }
  }
  const surface = (w, h, k) => { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); g.translate(w / 2, h / 2); return [c, g]; };

  const MOOD = {
    ring:    { mat: '#c9d6de', mat2: '#8ea2b1', logo: 'rgba(26,58,110,.3)', floor: '#0d1118', trim: '#16335f' },
    small:   { mat: '#c6c4ba', mat2: '#8f8d83', logo: 'rgba(60,54,40,.22)', floor: '#14130f', trim: '#3a372e' },
    octagon: { mat: '#d3d2ce', mat2: '#96969a', logo: 'rgba(20,20,24,.34)', floor: '#0b0c0f', trim: '#1a1b20' },
    circle:  { mat: '#c9ae88', mat2: '#8d6c49', logo: 'rgba(70,34,16,.26)', floor: '#120c09', trim: '#33231a' },
  };

  function person(g, x, y, face, shirt, skin, hair, k = 1) {
    g.save(); g.translate(x, y); g.rotate(face); g.scale(k, k);
    oval(g, -0.05, 0, 0.36, 0.72, shirt); oval(g, 0.02, 0, 0.3, 0.3, skin); oval(g, -0.07, 0, 0.27, 0.29, hair);
    g.restore();
  }

  /* 76 x 52 ft of building around the ring. */
  function building(rules) {
    const W = 76, H = 52, [c, g] = surface(W, H, 20), m = MOOD[rules.venue], q = dice(rules.ring * 97 + rules.rounds), half = rules.ring / 2;
    g.fillStyle = m.floor; g.fillRect(-W / 2, -H / 2, W, H);
    const skins = BX.LOOKS.skin, hairs = BX.LOOKS.hairColor, shirts = ['#2a3140', '#3b2a2a', '#28352c', '#4a4238', '#1c2028', '#54343a', '#5b5f68', '#22304a', '#6e6a5e'];
    const front = half + 7;
    for (let row = 0; row < 12; row++) {
      const r = front + row * 1.7;
      for (let s = 0; s < 4; s++) for (let u = -40; u < 40; u += 1.25) {
        const v = u + (row % 2) * 0.6 + (q() - 0.5) * 0.3, x = s === 0 ? r : s === 1 ? -r : v, y = s === 2 ? r : s === 3 ? -r : v;
        if (Math.max(Math.abs(x), Math.abs(y)) > r + 0.1 || Math.abs(x) > W / 2 || Math.abs(y) > H / 2 || q() < 0.07) continue;
        if (Math.abs(Math.abs(x) - Math.abs(y)) < 1.3) continue;           // aisles to the corners
        person(g, x, y, Math.atan2(-y, -x), shirts[Math.floor(q() * shirts.length)], skins[Math.floor(q() * skins.length)], hairs[Math.floor(q() * 9)], 0.86);
      }
    }
    const dim = g.createRadialGradient(0, 0, half + 3, 0, 0, half + 24);  // the house lights are down
    dim.addColorStop(0, 'rgba(6,8,14,.3)'); dim.addColorStop(0.4, 'rgba(6,8,14,.68)'); dim.addColorStop(1, 'rgba(4,5,9,.94)');
    g.fillStyle = dim; g.fillRect(-W / 2, -H / 2, W, H);

    // press row: tables, laptops, the three judges
    for (let s = 0; s < 4; s++) {
      g.save(); g.rotate((s * Math.PI) / 2);
      const y = -(half + 4.1), w = half * 1.25;
      g.fillStyle = '#10141c'; g.fillRect(-w, y - 0.7, w * 2, 1.35); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(-w, y + 0.45, w * 2, 0.12);
      for (let u = -w + 1.4; u < w - 0.6; u += 2.6) {
        if (Math.abs(u) < 1.4 && s < 3) continue;
        g.fillStyle = '#2b3444'; g.fillRect(u - 0.45, y - 0.32, 0.9, 0.6); g.fillStyle = 'rgba(150,190,240,.5)'; g.fillRect(u - 0.4, y - 0.27, 0.8, 0.12);
        person(g, u, y - 1.35, Math.PI / 2, '#232a36', skins[Math.floor(q() * 12)], hairs[Math.floor(q() * 9)], 0.92);
      }
      if (s < 3 && rules.scoring === 'judges') { g.fillStyle = '#f3efe2'; g.fillRect(-0.3, y - 0.3, 0.6, 0.5); person(g, 0, y - 1.35, Math.PI / 2, '#e8e8ea', skins[Math.floor(q() * 12)], '#8d8d8b', 1); }
      g.restore();
    }
    return { canvas: c, W, H };
  }

  function mat(rules) {
    const size = rules.ring + 8, [c, g] = surface(size, size, 34), m = MOOD[rules.venue], half = rules.ring / 2, q = dice(half * 31), shape = rules.shape;
    // apron, with its shadow on the floor
    g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 40; g.fillStyle = m.trim; outline(g, shape, half + 1.9); g.fill(); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 0.08; outline(g, shape, half + 1.75); g.stroke();
    if (shape === 'square') {
      g.fillStyle = 'rgba(255,255,255,.62)'; g.font = `800 1.05px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let s = 0; s < 4; s++) { g.save(); g.rotate((s * Math.PI) / 2); g.fillText('FIGHT LAB   \u2022   FIGHT LAB   \u2022   FIGHT LAB', 0, half + 1.12); g.restore(); }
    }
    const light = g.createRadialGradient(0, 0, 1, 0, 0, half * 1.45);
    light.addColorStop(0, shade(m.mat, 0.32)); light.addColorStop(0.5, m.mat); light.addColorStop(1, m.mat2);
    g.save(); outline(g, shape, half + 0.35); g.clip();
    g.fillStyle = light; g.fillRect(-half - 1, -half - 1, half * 2 + 2, half * 2 + 2);
    // weave, seams, scuffs and old stains
    for (let i = 0; i < 5200; i++) { g.fillStyle = q() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(30,30,40,.05)'; g.fillRect((q() - 0.5) * rules.ring * 1.05, (q() - 0.5) * rules.ring * 1.05, 0.05 + q() * 0.2, 0.05); }
    g.strokeStyle = 'rgba(30,36,48,.13)'; g.lineWidth = 0.05;
    for (const x of [-half / 2, half / 2]) { g.beginPath(); g.moveTo(x, -half); g.lineTo(x, half); g.stroke(); }
    for (let i = 0; i < 34; i++) { g.strokeStyle = `rgba(20,20,26,${0.02 + q() * 0.045})`; g.lineWidth = 0.05 + q() * 0.1; const x = (q() - 0.5) * half * 1.7, y = (q() - 0.5) * half * 1.7, a = q() * 6; g.beginPath(); g.arc(x, y, 0.3 + q() * 0.9, a, a + 1 + q()); g.stroke(); }
    if (rules.bare) for (let i = 0; i < 34; i++) blob(g, (q() - 0.5) * half * 1.7, (q() - 0.5) * half * 1.7, 0.1 + q() * 0.55, 0.1 + q() * 0.4, [96, 34, 20], 0.12 + q() * 0.16, 'multiply');
    // centre mark
    g.strokeStyle = m.logo; g.lineWidth = 0.16; g.beginPath(); g.arc(0, 0, 3.3, 0, TAU); g.stroke(); g.lineWidth = 0.05; g.beginPath(); g.arc(0, 0, 3.02, 0, TAU); g.stroke();
    g.fillStyle = m.logo; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 1.9px ${FONT}`; g.fillText('FIGHT', 0, -0.75); g.fillText('LAB', 0, 0.95);
    if (shape === 'octagon') { g.strokeStyle = 'rgba(20,20,24,.42)'; g.lineWidth = 0.14; outline(g, shape, half - 3.4); g.stroke(); }
    if (shape === 'square') for (const [x, col] of [[-1, '#c9372c'], [1, '#2b62c4']]) { g.fillStyle = col; g.globalAlpha = 0.82; g.beginPath(); g.moveTo(x * half * 1.1, x * half * 1.1); g.lineTo(x * half * 1.1, x * (half - 3)); g.lineTo(x * (half - 3), x * half * 1.1); g.fill(); g.globalAlpha = 1; }
    g.restore();
    return { canvas: c, size };
  }

  /* Ropes or fence, drawn over the fighters. */
  function ropes(rules) {
    const size = rules.ring + 8, [c, g] = surface(size, size, 34), half = rules.ring / 2, shape = rules.shape;
    const tube = (r, color, w) => { for (const [k, dw] of [[-0.55, 1], [0, 0.72], [0.45, 0.26]]) { g.strokeStyle = shade(color, k); g.lineWidth = w * dw; outline(g, shape, r); g.stroke(); } };
    if (shape === 'octagon') {
      g.save(); outline(g, shape, half + 1.15); g.clip(); g.beginPath(); g.rect(-size, -size, size * 2, size * 2); outlineHole(g, shape, half + 0.12); g.clip('evenodd');
      g.strokeStyle = 'rgba(150,156,166,.42)'; g.lineWidth = 0.035;
      for (let i = -size; i < size; i += 0.26) { g.beginPath(); g.moveTo(i, -size); g.lineTo(i + size * 2, size); g.moveTo(i, -size); g.lineTo(i - size * 2, size); g.stroke(); }
      g.restore();
      tube(half + 0.12, '#1d1e23', 0.24); tube(half + 1.15, '#24252b', 0.34);
      for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4, d = (half + 0.65) / Math.cos(Math.PI / 8); g.save(); g.rotate(a); g.fillStyle = i === 0 || i === 7 ? '#2b62c4' : i === 3 || i === 4 ? '#c9372c' : '#17181c'; g.beginPath(); g.roundRect(d - 0.75, -0.3, 1.5, 0.6, 0.2); g.fill(); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(d - 0.7, -0.24, 1.4, 0.12); g.restore(); }
      return { canvas: c, size };
    }
    const cols = shape === 'circle' ? ['#8b7352', '#7a6347', '#8b7352', '#7a6347'] : ['#c43a31', '#e9ebea', '#e9ebea', '#2f63b8'];
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 10; g.shadowOffsetX = 5; g.shadowOffsetY = 8;
    cols.forEach((col, i) => tube(half + 0.08 + i * 0.25, col, 0.15)); g.restore();
    if (shape === 'square') {
      for (let s = 0; s < 4; s++) { g.save(); g.rotate((s * Math.PI) / 2); for (const u of [-half / 3, half / 3]) { g.fillStyle = '#d9dad6'; g.fillRect(u - 0.06, half - 0.02, 0.12, 0.96); } g.restore(); }
      for (const [x, y, col] of [[-1, -1, '#c9372c'], [1, 1, '#2b62c4'], [-1, 1, '#e4e6e4'], [1, -1, '#e4e6e4']]) {
        g.save(); g.translate(x * (half + 0.52), y * (half + 0.52)); g.rotate(Math.atan2(-y, -x));
        oval(g, -0.55, 0, 0.42, 0.42, '#2a2d33'); oval(g, -0.6, -0.08, 0.2, 0.16, 'rgba(255,255,255,.3)');
        g.fillStyle = shade(col, -0.35); g.beginPath(); g.roundRect(-0.24, -0.78, 0.66, 1.56, 0.22); g.fill();
        g.fillStyle = col; g.beginPath(); g.roundRect(-0.16, -0.7, 0.5, 1.4, 0.18); g.fill(); g.fillStyle = 'rgba(255,255,255,.26)'; g.fillRect(-0.08, -0.6, 0.1, 1.2);
        g.restore();
      }
    } else for (let i = 0; i < 12; i++) { g.save(); g.rotate((i * TAU) / 12); oval(g, half + 0.62, 0, 0.32, 0.32, '#3b2a1e'); oval(g, half + 0.56, -0.08, 0.15, 0.12, 'rgba(255,230,190,.3)'); g.restore(); }
    return { canvas: c, size };
  }
  function outlineHole(g, shape, r) { for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4, d = r / Math.cos(Math.PI / 8); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); }

  BX.Arena = { building, mat, ropes, outline, FONT };
})(globalThis);
