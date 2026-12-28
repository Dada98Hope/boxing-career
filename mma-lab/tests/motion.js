/* Load in tests/stage.html: plays fights with the real camera code and reports anyone who jumps. */
function motion(preset, seed, maxRounds = 3) {
  document.getElementById('grid').innerHTML = '<div class="ringwrap" style="width:500px"><canvas id="ring" style="width:100%;aspect-ratio:1.36;display:block"></canvas><div id="wipe"></div><div id="tag"></div><div id="board"></div><div id="lower"></div></div>';
  const rng = new BX.RNG(seed), mk = () => BX.Fighter.generate(rng, { weight: 7, level: 72 }), bout = new BX.Bout({ a: mk(), b: mk(), rules: BX.Rules.PRESETS[preset], seed });
  const rec = new BX.Recorder(bout), ring = new BX.RingView(document.querySelector('#ring'), bout), m = { bout, rec, ring, speed: 1, reveal() {} }, show = new BX.Show(m);
  let on = false, prev = null, prevKey = '', kinds = {}, seated = 0; const jumps = [], ref = { still: 0, n: 0, top: 0 }, dt = 1 / 60; let acc = 0, t = 0;
  bout.on((ev) => { if (ev.type === 'knockdown') setTimeout(() => 0); });
  while (t < 2400 && !(on && show.over) && bout.round <= maxRounds) {
    t += dt;
    if (on) { show.update(dt); if (!show.over && show.kind === 'rest' && bout.restT <= 0) { show.end(); on = false; bout.skipRest(); bout.step(); rec.tick(); prev = null; } if (on && show.over) break; }
    else if (bout.result || bout.phase === 'rest') { on = true; show.over = false; show[bout.result ? 'post' : 'rest'](); }
    else { if (ring.freeze > 0) ring.freeze -= dt; acc += ring.freeze > 0 ? dt * 0.14 : dt; while (acc >= BX.TICK && !bout.result && bout.phase !== 'rest') { bout.step(); rec.tick(); acc -= BX.TICK; } if (bout.phase === 'rest' || bout.result) { acc = 0; continue; } ring.draw({ mode: 'live', dt, alpha: acc / BX.TICK }); }
    ring.fall.forEach((f) => f && (kinds[f.kind] = 1));
    const seg = on && show.seg ? show.seg.k : 'fight', key = seg === 'clip' || seg === 'corner' ? '' : 'stage', now = ring.men && ring.men.map((p) => [p.x, p.y]).concat([[ring.ref.x, ring.ref.y]]);
    if (seg === 'stats' && ring.seated) seated++;
    if (key && prevKey && prev && now && !(on && show.t < 0.05)) now.forEach((p, i) => { const d = Math.hypot(p[0] - prev[i][0], p[1] - prev[i][1]); if (d > 0.32) jumps.push([i === 2 ? 'ref' : 'man' + i, seg, bout.round, +bout.clock.toFixed(1), +d.toFixed(2)]); });
    if (seg === 'fight') { const v = Math.hypot(ring.ref.vx, ring.ref.vy); ref.n++; if (v < 0.25) ref.still++; ref.top = Math.max(ref.top, v); }
    prev = now; prevKey = key;
  }
  return { preset, seed, rounds: bout.round, how: bout.result && bout.result.method, jumps: jumps.length, sample: jumps.slice(0, 5), falls: Object.keys(kinds).join(), seatedForStats: seated > 0, refStill: +(ref.still / ref.n).toFixed(2), refTop: +ref.top.toFixed(1) };
}
/* A strip of frames, 1/6 s apart, starting when want(ev) first happens. */
function strip(preset, seed, want, frames = 8, gap = 0.16, tweak) {
  const box = document.createElement('div'); box.className = 'ringwrap'; box.style.cssText = 'width:600px;min-width:0'; box.innerHTML = '<canvas style="width:100%;aspect-ratio:1.36;display:block"></canvas>'; document.getElementById('grid').append(box);
  const rng = new BX.RNG(seed), mk = () => BX.Fighter.generate(rng, { weight: 7, level: 72 }), bout = new BX.Bout({ a: mk(), b: mk(), rules: BX.Rules.PRESETS[preset], seed }), cv = box.firstChild, ring = new BX.RingView(cv, bout);
  let hit = false; bout.on((ev) => { if (want(ev, bout)) hit = true; });
  while (!hit && !bout.result) { bout.step(); if (bout.phase === 'rest') bout.skipRest(); else ring.draw({ mode: 'live', dt: BX.TICK, alpha: 1 }); }
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:3px;grid-column:1/-1';
  for (let i = 0; i < frames; i++) {
    if (tweak) tweak(bout);
    const c = document.createElement('canvas'), z = 2.4, W = cv.clientWidth; c.width = 290; c.height = 290; c.style.width = `${97 / frames}%`; const q = c.getContext('2d'), k = cv.width / cv.clientWidth, h = cv.clientHeight; q.drawImage(cv, (W / 2 - 290 / z / 2) * k, (h / 2 - 290 / z / 2) * k, (290 / z) * k, (290 / z) * k, 0, 0, 290, 290); row.append(c);
    for (let t = 0; t < gap && !bout.result; t += BX.TICK) { bout.step(); ring.draw({ mode: 'live', dt: BX.TICK, alpha: 1 }); }
  }
  box.replaceWith(row); return bout.round + ' ' + bout.phase;
}
/* Plays fights and follows every joint of every body: who moves faster than a body can? Feet per frame at 60 a second. */
function joints(preset, seed, maxRounds = 3, limit = 0.9) {
  const real = BX.Bodies.paint , last = new Map(), out = [], KEYS = ['P', 'C', 'H', 'EL', 'ER', 'WL', 'WR', 'KL', 'KR', 'AL', 'AR']; let frame = 0, bad = 0, sunk = 0, n = 0;
  BX.Bodies.paint = (g, people, cam, w, h, mem, dt) => {
    frame++; const cut = people.some((p) => { const w = last.get(p.kit + p.main + (p.cell || 0)); return w && Math.hypot(p.x - w.x, p.y - w.y) > 1.2; });      // the broadcast cut to something else
    for (const p of people) {
      const id = p.kit + p.main + (p.cell || 0), j = BX.Bodies.body(p, mem, dt), was = last.get(id); n++;
      for (const k of KEYS) {
        if (j[k].some((v) => !Number.isFinite(v))) bad++;
        if (j[k][2] < 0.02) sunk++;
        if (was && !cut && was.frame === frame - 1) { const d = Math.hypot(j[k][0] - was.j[k][0], j[k][1] - was.j[k][1], j[k][2] - was.j[k][2]); if (d > limit) out.push({ frame, id, k, d: +d.toFixed(2), floor: +!!was.floor + '>' + +!!p.floor, kind: p.fall ? p.fall.kind + ' ' + p.fall.t.toFixed(2) : (p.hands || []).map((h) => h.kind || '-').join(), sat: +(p.sat || 0).toFixed(2) }); }
      }
      last.set(id, { j, frame, floor: p.floor, x: p.x, y: p.y });
    }
    return true;
  };
  const m = motion(preset, seed, maxRounds); BX.Bodies.paint = real;
  out.sort((a, b) => b.d - a.d); const frames = new Set(out.map((o) => o.frame + o.id));
  return { preset, seed, bodies: n, notNumbers: bad, underFloor: sunk, fastFrames: frames.size, jumps: m.sample, worst: out.filter((o, i) => out.findIndex((q) => q.frame === o.frame && q.id === o.id) === i).slice(0, 14).map((o) => Object.values(o).join(' ')) };
}
/* How long one frame takes, picture finished, at a given width. people: 'live' (3) or 'rest' (7). */
function speed(width, mode = 'live', n = 90, flat = false) {
  const box = document.createElement('div'); box.style.cssText = `width:${width}px`; box.innerHTML = '<canvas style="width:100%;aspect-ratio:1.36;display:block"></canvas>'; document.getElementById('grid').replaceChildren(box);
  const rng = new BX.RNG(4), mk = () => BX.Fighter.generate(rng, { weight: 7, level: 72 }), bout = new BX.Bout({ a: mk(), b: mk(), rules: BX.Rules.PRESETS.Contender, seed: 4 }), cv = box.firstChild, ring = new BX.RingView(cv, bout), keep = BX.Bodies, ms = [];
  if (flat) BX.Bodies = null;
  while (!bout.result && bout.phase !== 'rest' && (mode === 'rest' || bout.clock > 60 * 2)) bout.step();
  for (let i = 0; i < n + 200; i++) {
    if (mode === 'live') bout.step();
    const t = performance.now(); ring.draw({ mode, dt: 1 / 30, alpha: 1 }); if (i < 200) continue;
    if (!flat) { const gl = BX.Solid.get().canvas.getContext('webgl2'); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }      // wait until it is really drawn
    ms.push(performance.now() - t);
  }
  BX.Bodies = keep; ms.sort((a, b) => a - b);
  return { width, pixels: cv.width + 'x' + cv.height, mode, flat, typical: +ms[n >> 1].toFixed(1), slowest5pc: +ms[Math.floor(n * 0.95)].toFixed(1) };
}
