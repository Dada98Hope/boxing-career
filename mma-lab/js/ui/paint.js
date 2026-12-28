/* Small canvas helpers shared by the face, figure and arena painters. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const TAU = Math.PI * 2, cache = {};

  function rgb(hex) {
    if (!cache[hex]) { const n = parseInt(hex.slice(1), 16); cache[hex] = [n >> 16, (n >> 8) & 255, n & 255]; }
    return cache[hex];
  }
  /* k < 0 darkens (toward warm shadow), k > 0 lightens */
  const shades = {};
  function shade(hex, k, a = 1) {
    const key = hex + k + '|' + a;
    if (shades[key]) return shades[key];
    const c = rgb(hex), to = k < 0 ? [28, 8, 10] : [255, 244, 228], t = Math.abs(k);
    return (shades[key] = `rgba(${c.map((v, i) => Math.round(v + (to[i] - v) * t)).join(',')},${a})`);
  }
  /* Soft-edged ellipse. */
  function blob(g, x, y, rx, ry, color, alpha = 1, mode = 'source-over', rot = 0) {
    if (alpha <= 0.004) return;
    const [r, gr, b] = Array.isArray(color) ? color : rgb(color);
    g.save();
    g.globalCompositeOperation = mode;
    g.translate(x, y); g.rotate(rot); g.scale(rx, ry);
    const d = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    d.addColorStop(0, `rgba(${r},${gr},${b},${alpha})`); d.addColorStop(0.45, `rgba(${r},${gr},${b},${alpha * 0.72})`); d.addColorStop(1, `rgba(${r},${gr},${b},0)`);
    g.fillStyle = d; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill();
    g.restore();
  }
  function oval(g, x, y, rx, ry, fill, rot = 0) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); }
  function curve(g, pts) {                                 // smooth line through points
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    const l = pts[pts.length - 1]; g.lineTo(l[0], l[1]);
  }
  /* Repeatable noise: the same seed always draws the same pores, strands and blotches. */
  function dice(seed) { let s = seed >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

  BX.paint = { TAU, rgb, shade, blob, oval, curve, dice };
})(globalThis);
