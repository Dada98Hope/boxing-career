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
/* Find the nth time want(ev, bout) happens in any seed, and show the frames round it: what does this move look like? */
function catchIt(title, preset, want, { lead = 0.3, frames = 8, gap = 0.1, zoom = 2.6, nth = 1, from = 1, size = 240 } = {}) {
  const make = (seed) => { const rng = new BX.RNG(seed), mk = () => BX.Fighter.generate(rng, { weight: 7, level: 72, temper: 'Dirty fighter' in BX.TEMPERS ? 'Dirty fighter' : undefined }); return new BX.Bout({ a: mk(), b: mk(), rules: { ...BX.Rules.PRESETS[preset] }, seed }); };
  let tick = 0, seed = from, n = 0;
  for (; seed < from + 80 && !tick; seed++) { const b = make(seed); let hit = false; b.on((ev) => { if (!hit && want(ev, b) && ++n >= nth) hit = true; }); while (!b.result && !hit) { b.step(); if (b.phase === 'rest') b.skipRest(); } if (hit) { tick = b.ticks; break; } }
  if (!tick) return `${title}: never happened`;
  const box = document.createElement('div'); box.className = 'ringwrap'; box.style.cssText = 'width:600px;min-width:0'; box.innerHTML = '<canvas style="width:100%;aspect-ratio:1.36;display:block"></canvas>'; document.getElementById('grid').append(box);
  const b = make(seed), cv = box.firstChild, ring = new BX.RingView(cv, b); ring.fast = true;
  while (b.ticks < tick - lead * 30) { b.step(); if (b.phase === 'rest') b.skipRest(); }
  ring.fast = false; ring.cut = true; ring.draw({ mode: 'live', dt: 1, alpha: 1 });
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:3px;grid-column:1/-1;position:relative'; row.innerHTML = `<b style="position:absolute;z-index:2;left:4px;top:2px;color:#ffd34a;font:700 13px sans-serif">${title}</b>`;
  for (let i = 0; i < frames; i++) {
    const c = document.createElement('canvas'), k = cv.width / cv.clientWidth; c.width = c.height = size; c.style.width = `${98 / frames}%`;
    // centre on the men
    const g = c.getContext('2d'), S = cv.height / k / (ring.half * 2 + 3.4) * ring.cam.z, [p, q] = ring.men, mx = ((p.x + q.x) / 2 - ring.cam.x) * S + cv.clientWidth / 2, my = ((p.y + q.y) / 2 - ring.cam.y) * S + cv.clientHeight / 2, w = size / zoom;
    g.imageSmoothingQuality = 'high'; g.drawImage(cv, (mx - w / 2) * k, (my - w / 2) * k, w * k, w * k, 0, 0, size, size); row.append(c);
    for (let t = 0; t < gap - 1e-6; t += BX.TICK) { if (b.phase === 'fight' || b.phase === 'count') b.step(); ring.draw({ mode: 'live', dt: BX.TICK, alpha: 1 }); }
  }
  box.replaceWith(row); return `${title}: seed ${seed}, tick ${tick}`;
}
