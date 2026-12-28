/* Live bout screen. Steps the engine in real time; the ring view is a TV show, the text view a feed. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { $, esc, clamp } = BX;
  const SPEEDS = [1, 2, 4, 8, 16];
  let live = null, big = false, idle = 0;      // big: he likes his fights on the full screen

  /* highlights: true runs the fight silently and opens on the final bell. */
  function start({ a, b, rules, seed, view, highlights, onDone, onQuit }) {
    stop(); $('#quit').hidden = !onQuit;
    const bout = new BX.Bout({ a, b, rules, seed });
    const talk = new BX.Commentary(bout, seed), rec = new BX.Recorder(bout), ring = new BX.RingView($('#ring'), bout);
    const me = (live = { bout, talk, rec, ring, view, speed: view === 'text' ? 8 : 1, paused: false, acc: 0, wait: 0, prev: performance.now(), onDone, onQuit, hud: 0, held: [], shown: false });

    $('#feed').innerHTML = ''; $('#count').hidden = $('#caption').hidden = true;
    // The verdict stays off the page until the announcer has read it.
    me.reveal = () => { me.shown = true; me.held.splice(0).forEach(addLine); };
    talk.onLine((l) => { if (me.quiet) return; if (/\bhold\b/.test(l.cls) && !me.shown) me.held.push(l); else addLine(l); });
    me.show = new BX.Show(me);
    BX.Sound.start(bout); $('#volume').oninput = (e) => { BX.Sound.volume = e.target.value / 100; e.target.style.setProperty('--v', `${e.target.value}%`); };
    $('#volume').value = BX.Sound.volume * 100; $('#volume').style.setProperty('--v', `${BX.Sound.volume * 100}%`);
    for (const f of bout.f) $(`#man${f.i}`).innerHTML = `
      <canvas aria-hidden="true"></canvas>
      <div class="info"><h2>${esc(f.name)}</h2><p class="nick">"${esc(f.src.nick)}"</p><p class="nick">${esc(f.src.style)}, ${esc(f.src.temper.toLowerCase())}</p>
      ${['Stamina', 'Head', 'Body'].map((l) => `<div class="meter"><span>${l}</span><i><u></u><b></b></i></div>`).join('')}
      <p class="state"></p><p class="punches"></p><ul class="hurts"></ul></div>`;
    $('#bug').innerHTML = `<span class="red">${esc(bout.f[0].last)}</span><span class="blue">${esc(bout.f[1].last)}</span><b></b><i></i>`;
    $('#speeds').innerHTML = SPEEDS.map((s) => `<button type="button" data-s="${s}">${s}x</button>`).join('');
    $('#speeds').onclick = (e) => { if (e.target.dataset.s) { me.speed = +e.target.dataset.s; controls(); } };
    $('#views').onclick = (e) => {
      const v = e.target.dataset.view;
      if (!v || v === me.view) return;
      me.view = v; me.speed = v === 'text' ? Math.max(me.speed, 8) : Math.min(me.speed, 2);
      if (v === 'text' && me.show.on) endShow(me);
      controls();
    };
    $('#full').onclick = () => full(!big);
    $('#pause').onclick = () => { me.paused = !me.paused; controls(); };
    $('#skip').onclick = () => { fastForward(me); finish(); };
    $('#skipShow').onclick = () => skip(me);
    $('#quit').onclick = () => { stop(); onQuit(); };
    if (highlights) { me.quiet = true; fastForward(me); me.quiet = false; me.shown = true; talk.lines.forEach(addLine); open(me, 'post'); }
    else if (view === 'ring') open(me, 'intro');
    controls();
    if (big) full(true);
    requestAnimationFrame(frame);
  }

  /* ---- full screen ---- */
  const box = () => $('#bout'), native = () => document.fullscreenElement || document.webkitFullscreenElement;
  /* Where the browser has no full screen of its own, the fight at least fills the window. */
  function full(on) {
    big = on; dress(on);
    const el = box(), go = on ? el.requestFullscreen || el.webkitRequestFullscreen : document.exitFullscreen || document.webkitExitFullscreen;
    if (!go || on === !!native()) return;
    try { const p = go.call(on ? el : document); if (p && p.catch) p.catch(() => {}); } catch (err) { /* the window will do */ }
  }
  function dress(on) {
    box().classList.toggle('full', on); document.body.classList.toggle('locked', on);
    $('#full').textContent = on ? 'Exit full screen' : 'Full screen'; wake();
  }
  function wake() { clearTimeout(idle); box().classList.remove('idle'); if (big && live) idle = setTimeout(() => box().classList.add('idle'), 2600); }
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { if (live && big && !native()) { big = false; dress(false); } });      // left with Esc
  for (const ev of ['pointermove', 'pointerdown', 'keydown']) document.addEventListener(ev, () => { if (big && live) wake(); });

  function stop() { if (live) { const keep = big; live.show.clear(); live.show.clear(); BX.Sound.pause(false); BX.Sound.stop(); live = null; if (keep) { full(false); big = keep; } } live = null; $('#skipShow').hidden = true; }

  function fastForward(m) { m.ring.fast = true; while (!m.bout.result) { m.bout.step(); m.rec.tick(); } m.ring.fast = false; }

  /* ---- the show around the fight ---- */
  function open(m, kind) { m.show.on = true; m.show.over = false; m.acc = 0; m.show[kind](); }
  function endShow(m) { m.show.end(); m.show.on = false; }
  function skip(m) { if (!m.show.on) return; if (m.show.kind === 'rest') endRest(m); else m.show.skip(); }
  function endRest(m) { endShow(m); m.bout.skipRest(); m.bout.step(); m.rec.tick(); m.acc = 0; m.wait = 0; }

  function controls() {
    const m = live;
    if (!m) return;
    $('#bout').dataset.view = m.view; $('#bout').classList.toggle('paused', m.paused);
    $('#arena').className = `arena ${m.view}`;
    document.querySelectorAll('#speeds button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.s === m.speed));
    document.querySelectorAll('#views button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === m.view));
    BX.Sound.pause(m.paused);
    $('#pause').textContent = m.paused ? 'Resume' : 'Pause';
    const feed = $('#feed'); feed.scrollTop = feed.scrollHeight;
  }

  function addLine(l) {
    const feed = $('#feed'), stick = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 60;
    const li = document.createElement('li');
    li.className = l.cls;
    li.innerHTML = `<time>${l.cls === 'round' ? '' : l.clock}</time><span>${esc(l.text)}</span>`;
    feed.append(li);
    if (live && !live.quiet && !/count|hold/.test(l.cls)) { live.said = l; live.saidT = performance.now() + 2200 + l.text.length * 45; }
    if (stick) feed.scrollTop = feed.scrollHeight;
  }

  function finish() {
    const m = live;
    if (!m) return;
    stop();
    m.onDone(m.bout.result, m.talk.lines);
  }

  function frame(now) {
    const m = live;
    if (!m) return;
    const real = Math.min(0.25, (now - m.prev) / 1000), { bout, show } = m, tv = m.view === 'ring';
    m.prev = now;
    BX.Sound.update(real, { bout, show: show.on ? show : null, speed: m.speed, paused: m.paused });
    if (show.on) {
      show.update(real, m.paused);
      if (show.over) { const kind = show.kind; endShow(m); if (kind === 'post') return finish(); }
      else if (show.kind === 'rest' && bout.restT <= 0) endRest(m);
    } else if (bout.result) {
      if (tv && !m.wait) open(m, 'post');
      else if (!m.paused && (m.wait += real) > 1.6) { if (!m.shown) m.reveal(); if (m.wait > 5) return finish(); }
    } else if (bout.phase === 'rest') {
      if (tv && !m.wait) open(m, 'rest');
      else if (!m.paused && (m.wait += real) > 4.5 / Math.sqrt(m.speed)) endRest(m);
    } else {
      // A heavy shot holds the picture for a few frames, which is what makes it feel heavy.
      const held = tv && m.speed <= 2 && m.ring.freeze > 0; if (held && !m.paused) m.ring.freeze -= real;
      const dt = m.paused ? 0 : real * m.speed * (held ? 0.14 : 1);
      m.acc += dt;
      while (m.acc >= BX.TICK && !bout.result && bout.phase !== 'rest') { bout.step(); m.rec.tick(); m.acc -= BX.TICK; }
      if (bout.phase === 'rest' || bout.result) m.acc = 0;
      if (tv && bout.phase !== 'rest' && !bout.result) m.ring.draw({ mode: 'live', dt, alpha: m.acc / BX.TICK });
      else if (!tv) { m.ring.parts.length = 0; m.ring.rings.length = 0; }
    }
    if ((m.hud -= real) <= 0) { m.hud = 0.1; hud(m); }
    requestAnimationFrame(frame);
  }

  /* The referee's count, big over the ring, and the commentary where there is no room for the feed. */
  function counting(m, show) {
    const { bout } = m, c = bout.count, box = $('#count'), now = performance.now();
    if (c && !show.on) { m.counted = now + 1100; m.countOn = c; }
    // It stays up for a moment afterwards, so the ten, or the man getting up, is seen.
    if (m.countOn && m.counted > now) {
      const { who, n } = m.countOn, o = bout.f[who];
      const html = `<b>${n || ''}</b><span class="${who ? 'blue' : 'red'}">${esc(o.last)} ${n >= 10 ? 'is out' : o.down ? 'is down' : 'is up'}</span>`; if (html !== m.countHtml) box.innerHTML = m.countHtml = html;
    }
    box.hidden = !(c && !show.on) && !(m.counted > now && !m.paused);
    const cap = $('#caption'), l = m.said, on = big && m.view === 'ring' && !show.on && l && (m.saidT > now || m.paused);
    cap.hidden = !on; if (on && cap.textContent !== l.text) { cap.textContent = l.text; cap.className = l.cls; }
  }

  function hud(m) {
    const { bout, show } = m, rest = bout.phase === 'rest', time = BX.clock(Math.ceil(rest ? Math.max(0, bout.restT) : bout.clock));
    $('#roundNo').textContent = `Round ${Math.max(1, bout.round)} of ${bout.rules.rounds}`;
    $('#time').textContent = rest ? 'Rest' : time;
    $('#bug b').textContent = `R${Math.max(1, bout.round)}`; $('#bug i').textContent = time;
    $('#bug').hidden = (show.on && show.kind !== 'rest') || bout.phase === 'intro';
    $('#bug').classList.toggle('resting', rest);
    bout.f.forEach((f, i) => { const s = $('#bug').children[i]; s.classList.toggle('hurt', bout.phase === 'fight' && f.daze > 0.4); });
    $('#bout').classList.toggle('show', show.on);
    counting(m, show);
    const btn = $('#skipShow'); btn.hidden = !show.on; if (show.on) btn.textContent = show.skipLabel;
    for (const f of bout.f) {
      const el = $(`#man${f.i}`), cv = $('canvas', el), k = Math.min(2, root.devicePixelRatio || 1) * 0.9, g = cv.getContext('2d');
      if (cv.width !== Math.round(200 * k)) { cv.width = Math.round(200 * k); cv.height = Math.round(250 * k); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      BX.drawFace(g, f, { scale: k, headgear: bout.rules.headgear ? BX.CORNER[f.i] : null, vest: bout.rules.vest ? BX.CORNER[f.i] : null });
      const [en, hd, bd] = el.querySelectorAll('.meter i');
      en.firstChild.style.width = `${f.cap * 100}%`; en.lastChild.style.width = `${f.en * 100}%`;
      hd.lastChild.style.width = `${100 * clamp(1 - f.head / 75, 0.03, 1)}%`;
      bd.lastChild.style.width = `${100 * clamp(1 - f.bodyD / 75, 0.03, 1)}%`;
      const st = f.down ? 'Down' : f.daze > 0.75 ? 'Badly hurt' : f.daze > 0.4 ? 'Hurt' : f.en < 0.3 ? 'Exhausted' : '';
      const s = $('.state', el); s.textContent = st; s.className = `state ${f.down || f.daze > 0.4 ? 'alarm' : ''}`;
      const unfinished = f.rounds.length < bout.round;
      $('.punches', el).textContent = `Landed ${f.tot.landed + (unfinished ? f.rd.landed : 0)} of ${f.tot.thrown + (unfinished ? f.rd.thrown : 0)}${f.kdTotal ? `, down ${f.kdTotal}x` : ''}${f.points ? `, ${f.points} point${f.points > 1 ? 's' : ''} off` : ''}`;
      const list = BX.Injuries.report(f, false).map((i) => i.label).join('|');
      if (list !== f.shown) { f.shown = list; $('.hurts', el).innerHTML = list ? list.split('|').map((l) => `<li>${esc(l)}</li>`).join('') : ''; }
    }
  }

  document.addEventListener('keydown', (e) => {
    if (!live || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.code === 'KeyF') full(!big); else if (e.code === 'Escape' && big && !native()) full(false);
  });
  // Space skips whatever is on between the action, otherwise it pauses.
  document.addEventListener('keydown', (e) => {
    if (!live || e.code !== 'Space' || /^(INPUT|SELECT|BUTTON|SUMMARY)$/.test(e.target.tagName)) return;
    e.preventDefault();
    if (live.show.on && !live.paused) skip(live); else { live.paused = !live.paused; controls(); }
  });
  document.addEventListener('click', (e) => { if (live && e.detail > 0) e.target.closest('button')?.blur(); });

  BX.BoutScreen = { start, stop };
})(globalThis);
