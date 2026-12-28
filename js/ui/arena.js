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

  /* How each place looks. floor: what is underfoot; rows: how deep the crowd; gap: how far back it starts;
     dark: how far down the house lights are; stand: they stand and jostle; open: sides without a crowd
     (0 right, 1 left, 2 bottom, 3 top); press: 2 full press row, 1 judges only; props: see PROPS. */
  const LOOK = {
    ring:      { rows: 12, gap: 7, dark: 1, press: 2, floor: ['plain', '#0d1118'] },
    small:     { rows: 0, dark: 0.35, press: 0, floor: ['mats', '#26262a'], props: ['bags', 'benches'], mat: '#c6c4ba', mat2: '#8f8d83', logo: 'rgba(60,54,40,.22)', trim: '#3a372e' },
    octagon:   { rows: 12, gap: 7, dark: 1, press: 2, floor: ['plain', '#0b0c0f'], mat: '#d3d2ce', mat2: '#96969a', logo: 'rgba(20,20,24,.34)', trim: '#1a1b20' },
    circle:    { rows: 12, gap: 5, dark: 1, press: 1, floor: ['concrete', '#1c1613'], stand: 1, mat: '#c9ae88', mat2: '#8d6c49', logo: 'rgba(70,34,16,.26)', trim: '#33231a' },
    boxclub:   { rows: 2, gap: 3.4, dark: 0.3, press: 1, floor: ['mats', '#2b2f36'], props: ['bags', 'benches'], open: [0], mat: '#b9c4c6', trim: '#7a1f1a' },
    school:    { rows: 4, gap: 5, dark: 0.18, press: 1, floor: ['wood', '#b5813f'], props: ['court'], bench: 1, mat: '#cfd8dc', trim: '#1c5a3a' },
    church:    { rows: 3, gap: 4.4, dark: 0.35, press: 1, floor: ['tiles', '#8a7a66'], props: ['windows'], bench: 1, mat: '#d6cfbd', trim: '#5b1f3a' },
    social:    { rows: 4, gap: 5, dark: 0.55, press: 1, floor: ['carpet', '#4a1f22'], props: ['tables', 'bar'], open: [0], mat: '#c9c2b0', trim: '#24344f' },
    barracks:  { rows: 5, gap: 4.6, dark: 0.35, press: 1, floor: ['concrete', '#59605a'], bench: 1, uniform: '#4a5a3a', props: ['crates'], open: [1], mat: '#bcc4b2', trim: '#3d4a2c' },
    fair:      { rows: 5, gap: 4.8, dark: 0.3, press: 1, floor: ['grass', '#3f6b34'], stand: 1, props: ['tents', 'bulbs'], open: [0, 1], mat: '#d9dccb', trim: '#b3322b' },
    market:    { rows: 6, gap: 4.6, dark: 0.34, press: 1, floor: ['cobbles', '#6a6863'], stand: 1, props: ['stalls', 'bulbs'], open: [1], mat: '#cfd2cf', trim: '#25527a' },
    sportscentre: { rows: 7, gap: 6, dark: 0.32, press: 1, floor: ['wood', '#c08a4a'], props: ['court'], mat: '#c6d6e2', trim: '#1f5fa0' },
    college:   { rows: 9, gap: 6, dark: 0.4, press: 1, floor: ['wood', '#a8753a'], props: ['court', 'banners'], bench: 1, mat: '#d5d4e2', trim: '#4b2378' },
    townhall:  { rows: 6, gap: 5.6, dark: 0.5, press: 1, floor: ['parquet', '#8b5a30'], props: ['pillars', 'windows'], mat: '#d3cfc0', trim: '#6a1f1f' },
    nightclub: { rows: 6, gap: 4, dark: 0.75, press: 1, floor: ['tiles', '#1a1426'], stand: 1, props: ['neon', 'bar'], open: [0], mat: '#b8b4cc', trim: '#5a1f8a' },
    ballroom:  { rows: 0, gap: 6, dark: 0.55, press: 1, floor: ['carpet', '#5a2130'], props: ['dinner', 'chandeliers'], mat: '#ddd6c4', trim: '#7d6128' },
    theatre:   { rows: 9, gap: 5.6, dark: 0.8, press: 1, floor: ['carpet', '#3a1016'], props: ['stage'], open: [3], mat: '#d2c8b8', trim: '#7a1620' },
    icerink:   { rows: 10, gap: 8, dark: 0.45, press: 1, floor: ['ice', '#c4dbe6'], props: ['rink'], mat: '#c9d9e2', trim: '#1b3e6e' },
    expo:      { rows: 9, gap: 7, dark: 0.6, press: 2, floor: ['concrete', '#6c7077'], props: ['banners', 'pillars'], mat: '#cdd5da', trim: '#0f6a6a' },
    palace:    { rows: 11, gap: 7, dark: 0.75, press: 2, floor: ['parquet', '#7d5a38'], props: ['banners'], mat: '#c9d3da', trim: '#8a1d24' },
    casino:    { rows: 11, gap: 7, dark: 0.85, press: 2, floor: ['carpet', '#4a1030'], props: ['neon', 'screens'], mat: '#d8d0bd', trim: '#8c6a1c' },
    bullring:  { rows: 11, gap: 8.5, dark: 0.12, press: 2, floor: ['sand', '#d0a766'], round: 1, props: ['barrera'], mat: '#d9d2c2', trim: '#8f2118' },
    beach:     { rows: 9, gap: 7, dark: 0.1, press: 2, floor: ['sand', '#e0c892'], props: ['sea', 'palms'], open: [0], mat: '#d6e2e4', trim: '#0f7f8f' },
    gamesarena: { rows: 12, gap: 8, dark: 0.55, press: 2, floor: ['plain', '#1d4f8f'], props: ['banners', 'screens'], mat: '#bfd4ea', trim: '#e9edf2', ink: '#1d4f8f' },
    bigarena:  { rows: 12, gap: 7, dark: 1, press: 2, floor: ['plain', '#0c0f16'], props: ['screens'], mat: '#c9d6de', trim: '#101317' },
    stadium:   { rows: 12, gap: 8, dark: 0.8, press: 2, floor: ['pitch', '#2c6a30'], props: ['floodlights', 'screens'], mat: '#d2dbe0', trim: '#14181f' },
    barn:      { rows: 3, gap: 3.4, dark: 0.6, press: 0, floor: ['straw', '#8c6a34'], stand: 1, props: ['hay', 'lanterns'], open: [1], mat: '#b99a68', mat2: '#7d5f38', trim: '#4a3018' },
    carpark:   { rows: 3, gap: 3.4, dark: 0.72, press: 0, floor: ['bays', '#4b4d50'], stand: 1, props: ['cars', 'pillars'], open: [0, 1], mat: '#8f908e', mat2: '#5d5e5e', trim: '#2a2b2d' },
    scrapyard: { rows: 4, gap: 3.6, dark: 0.55, press: 0, floor: ['dirt', '#5a4632'], stand: 1, props: ['scrap', 'fires'], open: [0], mat: '#a88a64', mat2: '#6d5236', trim: '#5b2f1a' },
    slaughter: { rows: 4, gap: 3.6, dark: 0.55, press: 0, floor: ['tiles', '#8f9a96'], stand: 1, props: ['hooks', 'drain'], open: [1], mat: '#aab0a8', mat2: '#6f7772', trim: '#4a1c18' },
    docks:     { rows: 5, gap: 4, dark: 0.6, press: 0, floor: ['concrete', '#5d6266'], stand: 1, props: ['containers', 'water'], open: [1], mat: '#a9aca4', mat2: '#70736c', trim: '#1f3a4a' },
    quarry:    { rows: 7, gap: 5, dark: 0.5, press: 1, floor: ['gravel', '#8b8478'], stand: 1, round: 1, props: ['fires', 'floodlights'], mat: '#bba888', mat2: '#80705a', trim: '#4d443a' },
    warehouse: { rows: 8, gap: 4.4, dark: 0.75, press: 1, floor: ['concrete', '#4a4643'], stand: 1, props: ['crates', 'pillars'], mat: '#c4a67e', mat2: '#866545', trim: '#2c2320' },
    tramshed:  { rows: 10, gap: 5, dark: 0.8, press: 1, floor: ['rails', '#4d4540'], stand: 1, props: ['pillars', 'banners'], mat: '#c8ad86', mat2: '#896a4a', trim: '#3d1512' },
    bkcarena:  { rows: 12, gap: 6.4, dark: 1, press: 2, floor: ['plain', '#120b0a'], props: ['screens', 'neon'], mat: '#cbb798', mat2: '#8a7152', trim: '#7a0f10', logo: 'rgba(110,14,12,.42)' },
  };
  for (const k in LOOK) LOOK[k] = { mat: '#c9d6de', logo: 'rgba(26,58,110,.3)', trim: '#16335f', props: [], open: [], gap: 5, ...LOOK[k] };
  for (const k in LOOK) LOOK[k].mat2 = LOOK[k].mat2 || shade(LOOK[k].mat, -0.3);
  const lookOf = (rules) => LOOK[rules.venue] || LOOK.ring;

  function person(g, x, y, face, shirt, skin, hair, k = 1) {
    g.save(); g.translate(x, y); g.rotate(face); g.scale(k, k);
    oval(g, -0.05, 0, 0.36, 0.72, shirt); oval(g, 0.02, 0, 0.3, 0.3, skin); oval(g, -0.07, 0, 0.27, 0.29, hair);
    g.restore();
  }

  /* What is underfoot. */
  function floor(g, [kind, c], W, H, q) {
    const X = W / 2, Y = H / 2, each = (n, f) => { for (let i = 0; i < n; i++) f((q() - 0.5) * W, (q() - 0.5) * H); }, line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    g.fillStyle = c; g.fillRect(-X, -Y, W, H);
    if (kind === 'wood' || kind === 'parquet') {
      const L = kind === 'wood' ? 7 : 1.6, w = kind === 'wood' ? 0.42 : 0.4;
      for (let y = -Y, r = 0; y < Y; y += w, r++) for (let x = -X - q() * L; x < X; x += L) { g.fillStyle = shade(c, (q() - 0.5) * 0.24); if (kind === 'parquet' && (r >> 2) % 2) g.fillRect(x + ((r % 4) * L) / 4, Math.floor(y / 1.6) * 1.6, w - 0.03, 1.57); else g.fillRect(x, y, L - 0.04, w - 0.03); }
    } else if (kind === 'tiles') { for (let x = -X; x < X; x += 1.5) for (let y = -Y; y < Y; y += 1.5) { g.fillStyle = shade(c, ((Math.round((x + y) / 1.5) % 2 ? 0.1 : -0.1) + (q() - 0.5) * 0.08)); g.fillRect(x, y, 1.45, 1.45); } }
    else if (kind === 'mats') { for (let x = -X; x < X; x += 4) for (let y = -Y; y < Y; y += 4) { g.fillStyle = shade(c, (q() - 0.5) * 0.16); g.fillRect(x, y, 3.95, 3.95); } }
    else if (kind === 'carpet') { for (let x = -X; x < X; x += 2) for (let y = -Y; y < Y; y += 2) { g.strokeStyle = shade(c, 0.22, 0.5); g.lineWidth = 0.09; g.beginPath(); g.arc(x + ((Math.round(y / 2) % 2) + 0.5), y + 1, 0.62, 0, TAU); g.stroke(); oval(g, x + ((Math.round(y / 2) % 2) + 0.5), y + 1, 0.16, 0.16, shade(c, 0.35)); } }
    else if (kind === 'grass' || kind === 'pitch') {
      if (kind === 'pitch') { for (let x = -X; x < X; x += 6) { g.fillStyle = shade(c, Math.round(x / 6) % 2 ? 0.08 : -0.06); g.fillRect(x, -Y, 6, H); } g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 0.3; line(0, -Y, 0, Y); g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.stroke(); }
      each(9000, (x, y) => { g.fillStyle = shade(c, (q() - 0.45) * 0.5, 0.55); g.fillRect(x, y, 0.06, 0.16 + q() * 0.25); });
      if (kind === 'grass') each(26, (x, y) => blob(g, x, y, 1 + q() * 2.4, 0.8 + q() * 1.6, [96, 74, 40], 0.35));
    } else if (kind === 'cobbles') { for (let y = -Y, r = 0; y < Y; y += 0.62, r++) for (let x = -X + (r % 2) * 0.42; x < X; x += 0.84) { g.fillStyle = shade(c, (q() - 0.5) * 0.34); g.beginPath(); g.roundRect(x, y, 0.78, 0.56, 0.18); g.fill(); } }
    else if (kind === 'ice') { each(300, (x, y) => { g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 0.03; g.beginPath(); g.arc(x, y, 1 + q() * 3, q() * 6, q() * 6 + 1); g.stroke(); }); }
    else if (kind === 'plain') { each(500, (x, y) => { g.fillStyle = 'rgba(255,255,255,.02)'; g.fillRect(x, y, 1, 0.1); }); }
    else {                                                 // sand, dirt, gravel, straw, concrete, parking bays, rails
      const rough = { sand: 7000, dirt: 6000, gravel: 9000, straw: 7000 }[kind] || 1600;
      each(rough, (x, y) => { g.fillStyle = shade(c, (q() - 0.5) * (kind === 'gravel' ? 0.7 : 0.4), 0.6); if (kind === 'straw') { g.save(); g.translate(x, y); g.rotate(q() * 3); g.fillRect(0, 0, 0.5 + q() * 0.5, 0.05); g.restore(); } else { g.beginPath(); g.arc(x, y, 0.04 + q() * (kind === 'gravel' ? 0.16 : 0.09), 0, TAU); g.fill(); } });
      each(24, (x, y) => blob(g, x, y, 1 + q() * 3, 0.8 + q() * 2, [20, 16, 14], 0.24));
      if (kind === 'concrete' || kind === 'bays' || kind === 'rails') { g.strokeStyle = shade(c, -0.4, 0.6); g.lineWidth = 0.06; for (let x = -X; x < X; x += 10) line(x, -Y, x, Y); for (let y = -Y; y < Y; y += 10) line(-X, y, X, y); }
      if (kind === 'bays') { g.strokeStyle = 'rgba(240,220,120,.65)'; g.lineWidth = 0.22; for (let y = -Y; y < Y; y += 8.4) { line(12, y, 28, y); line(-12, y, -28, y); } }
      if (kind === 'rails') for (const x of [-19, -14.3, 14.3, 19]) { g.strokeStyle = '#23201e'; g.lineWidth = 0.5; line(x, -Y, x, Y); g.strokeStyle = '#9a948c'; g.lineWidth = 0.16; line(x, -Y, x, Y); }
    }
  }

  /* Things standing about. R is how far out the first row is. */
  const box = (g, x, y, w, h, c, lid = 0.18) => { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + 0.3, y + 0.4, w, h); g.fillStyle = shade(c, -0.35); g.fillRect(x, y, w, h); g.fillStyle = c; g.fillRect(x + 0.1, y + 0.1, w - 0.2, h - 0.2); g.fillStyle = `rgba(255,255,255,${lid})`; g.fillRect(x + 0.1, y + 0.1, w - 0.2, 0.18); };
  const corners = (R, f) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => f(a * R, b * R, i));
  const PROPS = {
    bags(g, q, R) { for (const y of [-7, -2.4, 2.4, 7]) for (const s of [1, -1]) { const x = s * (R + 2.4); blob(g, x + 0.4, y + 0.6, 0.9, 0.8, [0, 0, 0], 0.5); oval(g, x, y, 0.62, 0.62, '#3a1512'); oval(g, x, y, 0.52, 0.52, y > 0 ? '#8e2a22' : '#22252c'); oval(g, x - 0.14, y - 0.16, 0.18, 0.14, 'rgba(255,255,255,.28)'); } },
    benches(g, q, R) { for (const s of [1, -1]) { box(g, -5, s * (R + 0.6) - 0.5, 10, 1, '#7a5a34'); for (let i = 0; i < 4; i++) { const x = -4 + i * 2.6; oval(g, x, s * (R + 0.6), 0.34, 0.26, ['#d8dde2', '#a33', '#2b4d86', '#333'][i], q()); } } },
    court(g, q, R) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.17; g.strokeRect(-33, -21, 66, 42); g.beginPath(); g.moveTo(0, -21); g.lineTo(0, 21); g.stroke(); for (const s of [-1, 1]) { g.fillStyle = 'rgba(30,70,140,.4)'; g.fillRect(s > 0 ? 14 : -33, -6, 19, 12); g.strokeRect(s > 0 ? 14 : -33, -6, 19, 12); g.beginPath(); g.arc(s * 14, 0, 6, 0, TAU); g.stroke(); } },
    windows(g, q, R) { for (let x = -30; x < 31; x += 9) { g.save(); g.transform(1, 0, 0.45, 1, x, 0); const l = g.createLinearGradient(0, -26, 0, 14); l.addColorStop(0, 'rgba(255,232,170,.34)'); l.addColorStop(1, 'rgba(255,232,170,0)'); g.fillStyle = l; g.fillRect(-1.6, -26, 3.2, 40); g.restore(); } },
    tables(g, q, R) { for (let i = 0; i < 8; i++) { const x = R + 1.6 + (i % 2) * 5, y = -10.5 + Math.floor(i / 2) * 7; for (let k = 0; k < 4; k++) { const a = (k * TAU) / 4 + 0.5; person(g, x + Math.cos(a) * 1.55, y + Math.sin(a) * 1.55, a + Math.PI, SHIRTS[(i * 3 + k) % 9], BX.LOOKS.skin[(i + k * 3) % 12], BX.LOOKS.hairColor[(i * k) % 9], 0.8); } oval(g, x, y, 1.1, 1.1, '#3a2316'); oval(g, x, y, 0.98, 0.98, '#6b4327'); for (let k = 0; k < 4; k++) oval(g, x + Math.cos(k * 1.7) * 0.55, y + Math.sin(k * 1.7) * 0.55, 0.15, 0.15, '#e6b84a'); } },
    dinner(g, q, R) { for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 14 + ring * 5; k++) { const a = (k / (14 + ring * 5)) * TAU + ring * 0.2, r = R + 1.6 + ring * 5.4, x = Math.cos(a) * r * 1.12, y = Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(y)) < R + 1) continue; for (let c = 0; c < 6; c++) { const b = (c * TAU) / 6 + k; if (q() < 0.12) continue; person(g, x + Math.cos(b) * 1.85, y + Math.sin(b) * 1.85, b + Math.PI, c % 2 ? '#15171c' : ['#7a1f3a', '#1f4a5a', '#e8e2d4'][k % 3], BX.LOOKS.skin[(c * 5 + k) % 12], BX.LOOKS.hairColor[(c + k) % 9], 0.8); } blob(g, x + 0.2, y + 0.3, 1.7, 1.7, [0, 0, 0], 0.4); oval(g, x, y, 1.35, 1.35, '#efe9dc'); oval(g, x, y, 0.3, 0.3, '#b9862a'); for (let c = 0; c < 6; c++) oval(g, x + Math.cos((c * TAU) / 6 + k) * 0.95, y + Math.sin((c * TAU) / 6 + k) * 0.95, 0.2, 0.2, '#ffffff'); } },
    chandeliers(g, q, R) { corners(R + 3, (x, y) => { blob(g, x, y, 6, 6, [255, 214, 140], 0.4, 'screen'); for (let i = 0; i < 12; i++) oval(g, x + Math.cos(i * 0.524) * 1.3, y + Math.sin(i * 0.524) * 1.3, 0.12, 0.12, '#fff3cf'); }); },
    bar(g, q, R) { const x = R + 11; box(g, x, -13, 2.2, 26, '#5a331c'); for (let y = -12; y < 13; y += 0.9) oval(g, x + 1.6, y, 0.16, 0.16, ['#7fbf6a', '#c98a2a', '#b33', '#ddd'][Math.floor(q() * 4)]); },
    crates(g, q, R) { corners(R + 2, (x, y, i) => { for (let k = 0; k < 4; k++) box(g, x + (k % 2) * 2.7 * Math.sign(x) - 1.3, y + (k >> 1) * 2.7 * Math.sign(y) - 1.3, 2.5, 2.5, ['#8a6536', '#6f7a4a', '#7b5a30', '#94713f'][(i + k) % 4]); }); },
    tents(g, q, R) { for (const s of [1, -1]) for (let k = -1; k < 2; k++) { const x = s * (R + 4.2), y = k * 8.6 + s * 1.4, c = ['#c8352c', '#2a6fb0', '#e0a628'][k + 1]; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 2.7, y - 2.4, 6.4, 6.6); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f4efe2' : c; g.beginPath(); g.moveTo(x, y); const p = (t) => { const a = (t / 16) * TAU, m = 3.1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [x + Math.cos(a) * m, y + Math.sin(a) * m]; }; g.lineTo(...p(i)); g.lineTo(...p(i + 1)); g.fill(); } oval(g, x, y, 0.3, 0.3, '#ffe08a'); } },
    bulbs(g, q, R) { corners(R + 0.5, (x, y, i) => { const n = [[1, -1], [1, 1], [-1, 1], [-1, -1]][i]; for (let k = 0; k <= 16; k++) { const u = k / 16, X = x + (n[0] * (R + 0.5) - x) * u, Y = y + (n[1] * (R + 0.5) - y) * u, sag = Math.sin(u * Math.PI) * 1.2, X2 = X + (Math.abs(n[0] * R - x) < 2 ? Math.sign(x) * sag : 0), Y2 = Y + (Math.abs(n[1] * R - y) < 2 ? Math.sign(y) * sag : 0); blob(g, X2, Y2, 0.8, 0.8, [255, 214, 120], 0.7, 'screen'); oval(g, X2, Y2, 0.13, 0.13, ['#ffd45a', '#ff8a5a', '#8fe08a', '#8fc8ff'][k % 4]); } }); },
    stalls(g, q, R) { for (let k = -1; k < 2; k++) { const x = -(R + 5.4), y = k * 7.6, c = ['#2f7f5a', '#b3322b', '#d08a22'][k + 1]; box(g, x, y - 2.4, 4.4, 5, '#6b4a2a'); for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#f2ecde' : c; g.fillRect(x - 0.3, y - 2.7 + i * 0.78, 3.4, 0.78); } for (let i = 0; i < 12; i++) oval(g, x + 3.6 + (i % 2) * 0.45, y - 2.1 + i * 0.36, 0.18, 0.18, ['#e2562c', '#e8c12e', '#5aa03a'][i % 3]); } },
    pillars(g, q, R) { corners(R + 1.3, (x, y) => { blob(g, x + 0.6, y + 0.8, 1.7, 1.6, [0, 0, 0], 0.5); box(g, x - 0.85, y - 0.85, 1.7, 1.7, '#8b867d'); }); },
    banners(g, q, R) { for (let i = -3; i < 4; i++) for (const s of [1, -1]) { g.fillStyle = ['#b3262a', '#1f4f9a', '#d9a520', '#2e7a4a'][(i + 3) % 4]; g.fillRect(i * 9 - 1, s * 23 - 2, 2, 4); } },
    neon(g, q, R) { [[255, 40, 140], [60, 120, 255], [150, 60, 255], [255, 70, 60]].forEach((c, i) => { const x = i % 2 ? 1 : -1, y = i > 1 ? 1 : -1; blob(g, x * (R + 2), y * (R - 3), 11, 9, c, 0.34, 'screen'); }); },
    stage(g, q, R) { g.fillStyle = '#4b2c18'; g.fillRect(-26, -26, 52, 26 - R + 0.4); for (let x = -26; x < 26; x += 0.9) { g.fillStyle = shade('#8f1420', Math.sin(x * 3) * 0.24); g.fillRect(x, -26, 0.9, 26 - R - 3.4); } for (let x = -18; x < 19; x += 3) { oval(g, x, -R - 0.2, 0.32, 0.26, '#ffe6a0'); blob(g, x, -R - 0.8, 1.5, 1.3, [255, 220, 150], 0.5, 'screen'); } },
    rink(g) { g.strokeStyle = 'rgba(190,40,50,.7)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(0, -26); g.lineTo(0, 26); g.stroke(); g.strokeStyle = 'rgba(40,80,190,.7)'; for (const x of [-22, 22]) { g.beginPath(); g.moveTo(x, -26); g.lineTo(x, 26); g.stroke(); } g.lineWidth = 0.18; g.beginPath(); g.arc(0, 0, 15, 0, TAU); g.stroke(); },
    screens(g, q, R) { corners(R + 2.4, (x, y) => { g.save(); g.translate(x, y); g.rotate(Math.atan2(y, x) + Math.PI / 2); g.fillStyle = '#05070b'; g.fillRect(-3.2, -0.8, 6.4, 1.6); const l = g.createLinearGradient(-3, 0, 3, 0); l.addColorStop(0, '#c9372c'); l.addColorStop(0.5, '#f3efe2'); l.addColorStop(1, '#2b62c4'); g.fillStyle = l; g.fillRect(-3, -0.6, 6, 1.2); g.restore(); blob(g, x, y, 5, 5, [190, 210, 255], 0.28, 'screen'); }); },
    floodlights(g, q, R) { corners(R + 5, (x, y) => { blob(g, x, y, 12, 12, [235, 244, 255], 0.42, 'screen'); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) oval(g, x + i * 0.7, y + j * 0.7, 0.28, 0.28, '#fbfdff'); }); },
    barrera(g, q, R) { g.lineWidth = 0.9; g.strokeStyle = '#7d1a14'; g.beginPath(); g.arc(0, 0, R + 0.5, 0, TAU); g.stroke(); g.lineWidth = 0.16; g.strokeStyle = '#f0e4c8'; g.beginPath(); g.arc(0, 0, R + 0.5, 0, TAU); g.stroke(); },
    sea(g, q, R) { const l = g.createLinearGradient(R + 3, 0, 38, 0); l.addColorStop(0, '#7fd0d4'); l.addColorStop(0.4, '#2fa0b4'); l.addColorStop(1, '#12607e'); g.fillStyle = l; g.beginPath(); g.moveTo(39, -27); for (let y = -27; y <= 27; y += 1) g.lineTo(R + 4 + Math.sin(y * 0.6) * 0.7, y); g.lineTo(39, 27); g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 4; k++) { g.lineWidth = 0.35 - k * 0.07; g.beginPath(); for (let y = -27; y <= 27; y += 1) g.lineTo(R + 4 + k * 2.6 + Math.sin(y * 0.6 + k) * 0.7, y); g.stroke(); } },
    palms(g, q, R) { corners(R + 1.4, (x, y) => { blob(g, x + 1, y + 1.3, 3, 2.7, [60, 40, 20], 0.4); for (let i = 0; i < 9; i++) { g.save(); g.translate(x, y); g.rotate((i / 9) * TAU + q()); oval(g, 1.5, 0, 1.6, 0.36, i % 2 ? '#3f7f3a' : '#56984a'); g.strokeStyle = '#2c5a2a'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(0, 0); g.lineTo(3, 0); g.stroke(); g.restore(); } oval(g, x, y, 0.32, 0.32, '#6a4a26'); }); },
    hay(g, q, R) { for (let k = 0; k < 9; k++) { const y = -13 + k * 3, x = -(R + 1.6 + (k % 2) * 0.4); box(g, x - 3, y, 3, 2.4, '#c79b45', 0.1); for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(90,60,16,.5)'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(x - 3 + q() * 3, y + q() * 2.4); g.lineTo(x - 3 + q() * 3, y + q() * 2.4); g.stroke(); } if (k % 3 !== 1) person(g, x - 1.2, y + 1.2, 0, SHIRTS[k], BX.LOOKS.skin[k], BX.LOOKS.hairColor[k % 9], 0.86); } },
    lanterns(g, q, R) { corners(R - 0.6, (x, y) => { blob(g, x, y, 5.5, 5.5, [255, 176, 80], 0.6, 'screen'); oval(g, x, y, 0.3, 0.3, '#ffe9b0'); }); },
    cars(g, q, R) { for (const s of [1, -1]) for (let k = -1; k < 2; k++) { const x = s * (R + 6), y = k * 8.4, c = ['#7a1f1c', '#2b3b52', '#c2c5c8', '#1c1e22'][(k + 1 + (s > 0 ? 1 : 0)) % 4]; for (const m of [-0.75, 0.75]) { const l = g.createLinearGradient(x - s * 2.8, 0, x - s * 14, 0); l.addColorStop(0, 'rgba(255,244,205,.5)'); l.addColorStop(1, 'rgba(255,244,205,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(x - s * 2.8, y + m - 0.2); g.lineTo(x - s * 14, y + m - 2.6); g.lineTo(x - s * 14, y + m + 2.6); g.lineTo(x - s * 2.8, y + m + 0.2); g.fill(); } g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.roundRect(x - 3 + 0.3, y - 1.3 + 0.4, 6.4, 2.9, 0.8); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(x - 3.1, y - 1.4, 6.2, 2.8, 0.8); g.fill(); g.fillStyle = '#0d1116'; g.beginPath(); g.roundRect(x - 1.5, y - 1.15, 3.2, 2.3, 0.5); g.fill(); g.fillStyle = shade(c, 0.12); g.beginPath(); g.roundRect(x - 0.9, y - 1.05, 2, 2.1, 0.3); g.fill(); for (const m of [-0.85, 0.85]) oval(g, x - s * 2.95, y + m, 0.17, 0.26, '#fffbe6'); } },
    scrap(g, q, R) { for (let i = 0; i < 46; i++) { g.save(); g.translate(R + 2 + q() * 10, (q() - 0.5) * 40); g.rotate(q() * 3); box(g, 0, 0, 1 + q() * 4, 0.8 + q() * 2, ['#7a4426', '#5b6066', '#8a5a34', '#3f5a6a', '#8d8a80', '#a33a24'][Math.floor(q() * 6)]); g.restore(); } for (let i = 0; i < 9; i++) { const x = R + 1.6 + q() * 8, y = (q() - 0.5) * 34; oval(g, x, y, 0.85, 0.85, '#141416'); oval(g, x, y, 0.42, 0.42, '#5a4632'); } },
    fires(g, q, R) { corners(R - 0.4, (x, y) => { blob(g, x, y, 6.5, 6.5, [255, 120, 40], 0.62, 'screen'); oval(g, x, y, 0.75, 0.75, '#2a1a12'); oval(g, x, y, 0.58, 0.58, '#ff8a2a'); oval(g, x + 0.1, y - 0.1, 0.3, 0.3, '#ffe48a'); }); },
    hooks(g, q, R) { for (let k = 0; k < 6; k++) { const y = -12.5 + k * 5, x = -(R + 2.6); blob(g, x + 0.5, y + 0.7, 1.4, 1.9, [0, 0, 0], 0.5); oval(g, x, y, 1.05, 1.7, '#6a1d1c', 0.2); oval(g, x - 0.1, y - 0.1, 0.8, 1.45, '#a34a42', 0.2); for (let i = 0; i < 4; i++) { g.strokeStyle = 'rgba(240,220,205,.7)'; g.lineWidth = 0.11; g.beginPath(); g.moveTo(x - 0.55, y - 0.8 + i * 0.5); g.lineTo(x + 0.55, y - 0.65 + i * 0.5); g.stroke(); } } g.strokeStyle = '#3a3d40'; g.lineWidth = 0.2; g.beginPath(); g.moveTo(-(R + 2.6), -20); g.lineTo(-(R + 2.6), 20); g.stroke(); },
    drain(g, q, R) { for (let i = 0; i < 16; i++) blob(g, (q() - 0.5) * 36, (q() - 0.5) * 30, 0.8 + q() * 2, 0.6 + q() * 1.4, [96, 20, 16], 0.34, 'multiply'); },
    containers(g, q, R) { for (let k = 0; k < 4; k++) { const y = -19 + k * 9.6, c = ['#b0432a', '#2a5f8a', '#3d7a52', '#c08a2a'][k]; box(g, -(R + 11), y, 9.5, 8.6, c); g.strokeStyle = shade(c, -0.3, 0.7); g.lineWidth = 0.1; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(-(R + 11) + i * 0.8, y + 0.2); g.lineTo(-(R + 11) + i * 0.8, y + 8.4); g.stroke(); } } },
    water(g, q, R) { g.fillStyle = '#0d2a38'; g.fillRect(-38, 21, 76, 6); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(160,210,230,.25)'; g.fillRect((q() - 0.5) * 76, 21 + q() * 5, 1 + q() * 2, 0.08); } },
  };
  const SHIRTS = ['#2a3140', '#3b2a2a', '#28352c', '#4a4238', '#1c2028', '#54343a', '#5b5f68', '#22304a', '#6e6a5e'];

  /* 76 x 52 ft of building around the ring. */
  function building(rules) {
    const W = 76, H = 52, [c, g] = surface(W, H, 20), m = lookOf(rules), q = dice(rules.ring * 97 + rules.rounds), half = rules.ring / 2;
    floor(g, m.floor, W, H, q);
    const skins = BX.LOOKS.skin, hairs = BX.LOOKS.hairColor, bright = m.dark < 0.5, tee = ['#c9d2da', '#b34a40', '#3f73a8', '#e4dccb', '#58805a', '#d29a3a', '#6a4a7a', '#2c3440', '#8f98a2'], shirts = m.uniform ? [m.uniform, shade(m.uniform, 0.12), shade(m.uniform, -0.15)] : bright ? [...SHIRTS, ...tee] : SHIRTS;
    const front = half + m.gap, full = rules.fill || 0.93, under = ['court', 'rink', 'barrera', 'sea', 'stage', 'windows', 'drain', 'water'];
    for (const p of m.props) if (under.includes(p)) PROPS[p](g, q, front);
    const chair = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = bright ? 'rgba(60,66,76,.75)' : 'rgba(70,78,92,.5)'; g.fillRect(-0.32, -0.36, 0.62, 0.72); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-0.34, -0.36, 0.14, 0.72); g.restore(); };
    const seat = (x, y, a) => { if (q() < full * (m.stand ? 0.96 : 0.97)) person(g, x, y, a + (m.stand ? (q() - 0.5) * 0.7 : 0), shirts[Math.floor(q() * shirts.length)], skins[Math.floor(q() * skins.length)], hairs[Math.floor(q() * 9)], 0.86); else if (!m.stand && !m.bench) chair(x, y, a); };
    for (let row = 0; row < m.rows; row++) {
      const r = front + row * (m.stand ? 1.35 : 1.7), loose = m.stand ? 0.8 : 0.3;
      if (m.round) { const n = Math.floor((r * TAU) / 1.25); for (let i = 0; i < n; i++) { const a = ((i + (row % 2) * 0.5) / n) * TAU, d = r + 1 + (q() - 0.5) * loose, x = Math.cos(a) * d, y = Math.sin(a) * d; if (Math.abs(x) > W / 2 || Math.abs(y) > H / 2 || Math.abs((a % (TAU / 4)) - TAU / 8) < 0.05) continue; seat(x, y, a + Math.PI); } continue; }
      for (let s = 0; s < 4; s++) {
        if (m.open.includes(s)) continue;
        if (m.bench) { g.fillStyle = 'rgba(110,74,38,.8)'; g.save(); g.rotate([0, Math.PI, Math.PI / 2, -Math.PI / 2][s]); g.fillRect(r - 0.3, -r + 1.4, 0.7, r * 2 - 2.8); g.restore(); }
        for (let u = -40; u < 40; u += m.stand ? 1.1 : 1.25) {
          const v = u + (row % 2) * 0.6 + (q() - 0.5) * loose, d = r + (m.stand ? (q() - 0.5) * 0.7 : 0), x = s === 0 ? d : s === 1 ? -d : v, y = s === 2 ? d : s === 3 ? -d : v;
          if (Math.max(Math.abs(x), Math.abs(y)) > d + 0.1 || Math.abs(x) > W / 2 || Math.abs(y) > H / 2) continue;
          if (Math.abs(Math.abs(x) - Math.abs(y)) < 1.3) continue;           // aisles to the corners
          seat(x, y, Math.atan2(-y, -x));
        }
      }
    }
    for (const p of m.props) if (!under.includes(p) && !GLOW.includes(p)) PROPS[p](g, q, front);
    const dim = g.createRadialGradient(0, 0, half + 3, 0, 0, half + 24), k = m.dark;      // how far down the house lights are
    dim.addColorStop(0, `rgba(6,8,14,${0.3 * k})`); dim.addColorStop(0.4, `rgba(6,8,14,${0.68 * k})`); dim.addColorStop(1, `rgba(4,5,9,${Math.min(0.94, 0.94 * k + 0.05)})`);
    g.fillStyle = dim; g.fillRect(-W / 2, -H / 2, W, H);
    for (const p of m.props) if (GLOW.includes(p)) PROPS[p](g, q, front);

    // press row: tables, laptops, the three judges
    for (let s = 0; s < 4 && m.press; s++) {
      const judge = s < 3 && rules.scoring === 'judges'; if (m.press < 2 && !judge) continue;
      g.save(); g.rotate((s * Math.PI) / 2);
      const y = -(half + (m.press < 2 ? 2.9 : 4.1)), w = m.press < 2 ? 1.1 : half * 1.25;
      g.fillStyle = m.press < 2 ? '#6b4a2c' : '#10141c'; g.fillRect(-w, y - 0.7, w * 2, 1.35); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(-w, y + 0.45, w * 2, 0.12);
      if (m.press > 1) for (let u = -w + 1.4; u < w - 0.6; u += 2.6) {
        if (Math.abs(u) < 1.4 && s < 3) continue;
        g.fillStyle = '#2b3444'; g.fillRect(u - 0.45, y - 0.32, 0.9, 0.6); g.fillStyle = 'rgba(150,190,240,.5)'; g.fillRect(u - 0.4, y - 0.27, 0.8, 0.12);
        person(g, u, y - 1.35, Math.PI / 2, '#232a36', skins[Math.floor(q() * 12)], hairs[Math.floor(q() * 9)], 0.92);
      }
      if (judge) { g.fillStyle = '#f3efe2'; g.fillRect(-0.3, y - 0.3, 0.6, 0.5); person(g, 0, y - 1.35, Math.PI / 2, '#e8e8ea', skins[Math.floor(q() * 12)], '#8d8d8b', 1); }
      g.restore();
    }
    return { canvas: c, W, H };
  }
  const GLOW = ['bulbs', 'neon', 'chandeliers', 'floodlights', 'lanterns', 'fires', 'screens', 'cars'];

  function mat(rules) {
    const size = rules.ring + 8, [c, g] = surface(size, size, 34), m = lookOf(rules), half = rules.ring / 2, q = dice(half * 31), shape = rules.shape, sign = rules.brand || ['FIGHT', 'LAB', rules.place || 'FIGHT LAB'];
    // apron, with its shadow on the floor
    g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 40; g.fillStyle = m.trim; outline(g, shape, half + 1.9); g.fill(); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 0.08; outline(g, shape, half + 1.75); g.stroke();
    if (shape === 'square') {
      g.fillStyle = m.ink || 'rgba(255,255,255,.62)'; g.font = `800 1.05px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const word = sign[2].toUpperCase(), n = Math.max(1, Math.min(3, Math.floor((half * 1.9) / (g.measureText(word).width + 1.6))));
      for (let s = 0; s < 4; s++) { g.save(); g.rotate((s * Math.PI) / 2); g.fillText(Array(n).fill(word).join('   \u2022   '), 0, half + 1.12, half * 2); g.restore(); }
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
    g.fillStyle = m.logo; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 1.9px ${FONT}`; if (sign[1]) { g.fillText(sign[0], 0, -0.75, 5); g.fillText(sign[1], 0, 0.95, 5); } else { g.font = `800 2.6px ${FONT}`; g.fillText(sign[0], 0, 0.1, 5.4); }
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

  BX.Arena = { LOOK, building, mat, ropes, outline, FONT };
})(globalThis);
