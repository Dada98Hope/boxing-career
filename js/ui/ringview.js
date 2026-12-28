/* The top-down camera. Reads engine state (or a replay clip) and events and
   never changes them. Units are feet.
     view.draw({ mode, dt, alpha, player, t, winner })
   mode: live | replay | rest | after | lineup | raised */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { lerp, clamp, Figure } = BX, { TAU, blob, oval, dice } = BX.paint;
  const CORNER = ['#d8352a', '#2f6fd6'], TRIM = ['#f4e9d8', '#e9edf5'];
  const calm = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

  const step = (x) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
  /* A man's body as springs: b = torso, h = head on its neck, w = twist, f = folding over. */
  const freshBody = () => ({ slip: 0, side: 1, block: 0, taunt: 0, bx: 0, by: 0, bvx: 0, bvy: 0, hx: 0, hy: 0, hvx: 0, hvy: 0, w: 0, wv: 0, f: 0, fv: 0, out: [0, 0], arm: [{ e: 0, p: 'jab' }, { e: 0, p: 'jab' }], drive: 0, lean: 0, rise: 0, sink: 0, chin: 0, shove: 0, sorry: 0, pose: { high: 0, low: 0, slip: 0, roll: 0, parry: 0, step: 0, lock: 0, butt: 0, sore: 0, rest: 0, side: 1, sway: 0, push: 0 } });
  function springs(s, dt) {
    for (let left = Math.min(dt, 0.2); left > 1e-6; left -= 1 / 90) {
      const h = Math.min(left, 1 / 90);
      s.bvx += (-52 * s.bx - 11 * s.bvx) * h; s.bvy += (-52 * s.by - 11 * s.bvy) * h; s.bx += s.bvx * h; s.by += s.bvy * h;
      s.hvx += (-190 * s.hx - 15 * s.hvx) * h; s.hvy += (-190 * s.hy - 15 * s.hvy) * h; s.hx += s.hvx * h; s.hy += s.hvy * h;
      s.wv += (-95 * s.w - 12 * s.wv) * h; s.w += s.wv * h;
      s.fv += (-46 * s.f - 10 * s.fv) * h; s.f += s.fv * h;
    }
  }

  class RingView {
    constructor(canvas, bout) {
      this.cv = canvas; this.g = canvas.getContext('2d'); this.bout = bout; this.rules = bout.rules;
      this.half = bout.rules.ring / 2;
      this.building = BX.Arena.building(bout.rules); this.mat = BX.Arena.mat(bout.rules); this.rope = BX.Arena.ropes(bout.rules);
      this.stain = document.createElement('canvas');
      this.stain.width = this.stain.height = 1100;
      this.sg = this.stain.getContext('2d');
      const k = 1100 / (this.half * 2 + 1); this.sg.scale(k, k); this.sg.translate(this.half + 0.5, this.half + 0.5);
      // Every drop on the canvas is remembered with its time, so a replay shows the mat as it was then.
      this.drops = []; this.gloves = []; this.old = null; this.aged = 0; this.soak = 0; this.trod = [null, null];
      this.parts = []; this.rings = []; this.flashes = []; this.shake = 0; this.buzz = 0; this.now = 0;
      this.cam = { x: 0, y: 0, z: 1, a: 0 };
      this.ref = { x: 0, y: -4.5, vx: 0, vy: 0, face: Math.PI / 2, step: 0, stride: 0, ang: -Math.PI / 2, far: 5, wait: 0, moving: false, pose: 'hang', mx: 0, my: 0 };
      this.act = bout.f.map((f) => ({ x: f.x, y: f.y, face: f.face, step: 0, stride: 0, v: 0 }));
      this.fist = [[0, 0], [0, 0]];                        // blood on each glove
      this.fx = [0, 1].map(freshBody); this.fall = [null, null]; this.hit = [null, null];
      this.replayState = null; this.freeze = 0; this.modeT = 0;
      this.seconds = [0, 1].map((i) => ['#2b3040', i ? '#23407a' : '#7a2620'].map((shirt, k) => ({ shirt, look: BX.makeLook(new BX.RNG(77 + i * 9 + k * 31), 45) })));
      this.refLook = BX.makeLook(new BX.RNG(BX.RNG.hash(bout.ref.name)), 48);
      this.refLook.hair = ['Bald', 'Buzz cut', 'Receding', 'Slicked back', 'Crew cut'][bout.ref.name.length % 5]; this.refLook.hairColor = BX.LOOKS.hairColor[bout.ref.name.length % 2 ? 8 : 1]; this.refLook.tattoo = false;
      bout.on((ev) => this.onEvent(ev, this.bout.f));
    }

    /* ---------------- events and effects ---------------- */

    onEvent(ev, F, replay) {
      if (!replay) this.wear(ev.type === 'roundEnd' ? 2 : 0);
      if (BX.Sound && !this.fast) BX.Sound.event(ev, this.bout, replay);
      if (ev.type === 'knockdown') {
        this.buzz = 3; this.freeze = 0.13;
        const man = F[ev.who], c = replay ? this.frame.count : this.bout.count;
        this.fall[ev.who] = this.newFall(man, ev.who, c, F[ev.by]);
        if (this.fast) this.fall[ev.who].t = 60;
        if (!replay) this.pool(man.x, man.y, Math.min(9, man.bleed * 4));
        return;
      }
      if (ev.type === 'result' && this.fast) { this.act.forEach((q, i) => Object.assign(q, { x: F[i].x, y: F[i].y, face: F[i].face })); return; }     // skipped here: put everyone where it ended
      if (ev.type === 'hurt') { this.buzz = Math.max(this.buzz, 1.4); return; }
      if (ev.type === 'taunt') { this.fx[ev.by].taunt = 1.3; return; }
      if (ev.type === 'foul') return this.foul(ev, F, replay);
      if (ev.type === 'break') { if (ev.by !== null) this.fx[ev.by].shove = 1; else this.ref.part = 1; return; }
      if (ev.type === 'halt') { this.fx[ev.by].sorry = 2.4; return; }
      if (ev.type === 'injury' && ev.kind === 'tooth') { const f = F[ev.who], g = F[1 - ev.who], n = Math.hypot(f.x - g.x, f.y - g.y) || 1; this.spray(f.x, f.y, (f.x - g.x) / n, (f.y - g.y) / n, 2, '#f4efdf', 0.06, !replay); return; }
      if (ev.type !== 'punch') return;
      const a = F[ev.by], o = F[1 - ev.by], fx = this.fx[1 - ev.by];
      this.fx[ev.by].arm[ev.hand].stopped = ev.res === 'block';
      if (ev.res === 'slip') { if (fx.slip > 0 || ev.how) return; fx.slip = 1; fx.side = Math.random() < 0.5 ? -1 : 1; return; }
      if (ev.res === 'short') return;
      const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, bare = this.rules.bare, raw = bare || this.rules.gloveKey === 'mma';
      const side = a.handSide(ev.hand) === 'handL' ? -1 : 1, hook = /Hook|lbow/.test(ev.p) ? 1 : ev.p === 'overhand' || ev.p === 'club' ? 0.5 : 0, upper = /Upper/.test(ev.p);
      this.hit[1 - ev.by] = { p: ev.p, side, F: ev.F || 2, body: ev.body, ux, uy };
      if (!this.fast) {
        // Force goes in as speed, never as a jump: the head snaps, the body follows, the feet catch up.
        const blocked = ev.res === 'block', p = Math.min(8, blocked ? 1 + (ev.F || 1) : ev.F * (ev.flush ? 1.15 : 0.85)) * (blocked ? 0.5 : 1);
        const px = ux * (1 - hook * 0.55) + uy * side * hook * 0.8, py = uy * (1 - hook * 0.55) - ux * side * hook * 0.8;
        fx.bvx += px * p * (ev.body ? 1.1 : 1.55); fx.bvy += py * p * (ev.body ? 1.1 : 1.55);
        if (ev.body) { fx.fv += p * 1.15; fx.wv += side * p * 0.7; }
        else { fx.hvx += px * p * (upper ? 2.6 : 2.1); fx.hvy += py * p * (upper ? 2.6 : 2.1); fx.wv += side * p * (hook ? 2.3 : 0.9); if (upper) { fx.fv -= p * 1.1; if (!blocked) fx.chin = Math.min(1.25, 0.35 + ev.F * 0.16); } }
        if (blocked) fx.block = 1;
        if (ev.flush && ev.F > 3.6) this.freeze = Math.min(0.09, 0.02 + ev.F * 0.009);
      }
      if (ev.res === 'block') return;
      const pxh = o.x - ux * 0.36, pyh = o.y - uy * 0.36;
      if (ev.flush && !this.fast) this.rings.push({ x: pxh, y: pyh, t: 0 });
      if (ev.flush && ev.F > 4 && !calm) this.shake = Math.max(this.shake, 0.14);
      if (ev.body) return;
      const wet = 1 - o.en;
      this.spray(pxh, pyh, ux, uy, Math.round(ev.F * (0.6 + wet * 4)), 'rgba(232,244,250,.8)', 0.032, false);
      const gore = this.rules.gore || 1, blood = Math.min(46 * gore, Math.round((o.bleed * (raw ? 5 : 2.4) * Math.min(1, ev.F / 2.5) + (bare && ev.flush ? 7 : 0)) * gore));
      // Most of it is lost in the air. Only a hard shot on an open cut really marks the canvas.
      this.spray(pxh, pyh, ux, uy, Math.round(blood * 0.7), '#8f0f10', raw ? 0.06 : 0.045, replay ? 0 : this.room * (0.3 + 0.4 * Math.min(1, ev.F / 5) ** 2 * Math.min(1, o.bleed / 2)));
      if (!replay) this.redden(ev.by, ev.hand, blood * 0.012 + (bare ? ev.F * 0.006 : 0));
    }
    redden(i, k, by) {
      if (by <= 0) return;
      this.fist[i][k] = Math.min(1, this.fist[i][k] + by);
      if (!this.gloves.length || this.gloves[this.gloves.length - 1][0] !== this.bout.t) this.gloves.push([this.bout.t]);
      this.gloves[this.gloves.length - 1][1] = this.fist.map((x) => [...x]);
    }

    /* The dirty work: what it does to the man it is done to. */
    foul(ev, F, replay) {
      const a = F[ev.by], o = F[1 - ev.by], fx = this.fx[1 - ev.by], me = this.fx[ev.by], d = Math.hypot(o.x - a.x, o.y - a.y) || 1, ux = (o.x - a.x) / d, uy = (o.y - a.y) / d, x = o.x - ux * 0.36, y = o.y - uy * 0.36, bare = this.rules.bare;
      if (!this.fast) {
        this.freeze = 0.05;
        if (ev.kind === 'low blow') { fx.fv += 7; fx.bvx += ux * 2.4; fx.bvy += uy * 2.4; }
        else if (ev.kind === 'headbutt') { fx.hvx += ux * 11; fx.hvy += uy * 11; fx.bvx += ux * 4; fx.bvy += uy * 4; fx.fv -= 3; me.hvx -= ux * 5; me.hvy -= uy * 5; this.rings.push({ x, y, t: 0 }); }
        else if (ev.kind === 'elbow') { fx.hvx += ux * 5 - uy * 7; fx.hvy += uy * 5 + ux * 7; fx.wv += 7; this.rings.push({ x, y, t: 0 }); }
        else if (ev.kind === 'rabbit punch') { fx.fv += 4.5; fx.hvx -= ux * 5; fx.hvy -= uy * 5; }
        else { fx.fv -= 3; fx.hvx += ux * 6; fx.hvy += uy * 6; fx.chin = 0.8; }
      }
      if (ev.kind === 'headbutt' || ev.kind === 'elbow') this.spray(x, y, ux, uy, Math.round(((bare ? 16 : 7) + o.bleed * 5) * (this.rules.gore || 1)), '#8f0f10', bare ? 0.06 : 0.045, replay ? 0 : this.room * 0.5);
    }

    newFall(man, i, c, by) {
      const h = this.hit[i] || { p: 'cross', side: 1, F: 5, body: c && c.body, ux: Math.cos(by.face), uy: Math.sin(by.face) };
      const fall = BX.Fall.make(h, c || { severity: 0.5, riseAt: 20, out: true }, clamp(man.head / 85, 0, 1)), far = h.body ? 0.15 : 0.35 + Math.min(1.1, h.F * 0.11);
      fall.push = [h.ux * far, h.uy * far]; fall.roll = (Math.random() - 0.5) * 0.7;
      BX.Fall.fit(fall, { x: man.x, y: man.y, face: man.face, lead: man.southpaw ? 1 : -1 }, this.half, this.rules.shape);
      return fall;
    }

    /* Keep the falls in step with the count, and thump when they land. */
    falls(F, o, dt) {
      const live = o.mode === 'live', count = live ? this.bout.count : o.mode === 'replay' ? this.frame.count : null;
      for (const i of [0, 1]) {
        if ((live || o.mode === 'replay') && F[i].down && !this.fall[i]) { this.fall[i] = this.newFall(F[i], i, count, F[1 - i]); this.fall[i].landed = true; }
        const fall = this.fall[i];
        if (!fall) continue;
        if (count && count.who === i) fall.t = count.t + 1.2 + (live ? o.alpha * BX.TICK : 0); else fall.t += dt;
        if (!fall.landed && fall.t >= fall.land) { fall.landed = true; if (!calm) this.shake = 0.3; if (BX.Sound) BX.Sound.land(fall.kind, o.mode === 'replay'); }
        if ((live || o.mode === 'replay') ? !F[i].down : fall.up && fall.t > fall.up) this.fall[i] = null;
      }
    }

    /* stains: how many of the drops mark the canvas, 0 to 1. */
    spray(x, y, ux, uy, n, color, r, stains) {
      if (this.fast) {                                     // skipping ahead: only the stains matter
        if (stains) for (let i = 0; i < n; i++) if (Math.random() < stains) { const d = 0.6 + Math.random() * 2, w = (Math.random() - 0.5) * 1.6, px = x + ux * d - uy * w, py = y + uy * d + ux * w; if (this.inside(px, py)) this.splat(px, py, r * (0.5 + Math.random()), 'rgba(104,12,12,.78)'); }
        return;
      }
      for (let i = 0; i < n; i++) {
        const an = Math.atan2(uy, ux) + (Math.random() - 0.5) * 1.5, v = 2 + Math.random() ** 2 * 10;
        this.parts.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, t: 0, life: 0.14 + Math.random() * 0.34, color, r: r * (0.4 + Math.random() * 1.1), stains: Math.random() < stains });
      }
    }

    /* The more blood already lies there, the less a new spray adds. */
    get room() { return 1 / (1 + (this.soak / 700) ** 2); }
    splat(x, y, r, color, dir) { this.soak++; this.mark({ x, y, r, color, dir, s: Math.floor(Math.random() * 1e6) }); }
    mark(drop) {
      drop.t = this.bout.t; if (drop.dry) this.soak *= 0.965;
      if (this.drops.length < 12000) this.drops.push(drop);
      this.drip(this.sg, drop);
    }
    /* Blood gathers under a man who stays in one place. */
    pool(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = Math.random() * 0.4; this.splat(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.03 + Math.random() * 0.07, 'rgba(110,12,12,.74)'); } }
    /* Old blood dries and soaks in, and feet rub it away. Kept among the drops, so replays agree. */
    wear(extra = 0) {
      const { bout } = this;
      if (!this.drops.length) { this.aged = bout.t; return; }
      for (; bout.t - this.aged > 20; this.aged += 20) this.mark({ dry: 1 });
      for (; extra > 0; extra--) this.mark({ dry: 1 });
      if (bout.phase !== 'fight') return;
      bout.f.forEach((f, i) => {
        const was = this.trod[i];
        if (was && bout.t - was.t < 1.2) return;
        this.trod[i] = { x: f.x, y: f.y, t: bout.t };
        const d = was ? Math.hypot(f.x - was.x, f.y - was.y) : 0;
        if (d < 0.25 || d > 3) return;
        const wet = this.drops.slice(-30).some((q) => q.r && bout.t - q.t < 8 && Math.hypot(q.x - was.x, q.y - was.y) < 0.4);
        this.mark({ rub: [was.x, was.y, f.x, f.y], wet });
      });
    }
    drip(g, { x, y, r, color, dir, s, dry, rub, wet }) {
      if (dry) {
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.035)'; g.fillRect(0, 0, 1100, 1100);
        g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(58,16,12,.07)'; g.fillRect(0, 0, 1100, 1100);
        g.restore(); return;
      }
      if (rub) {
        const [ax, ay, bx, by] = rub, d = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / d * 0.16, ny = (bx - ax) / d * 0.16;
        const line = (k, w, c, to) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(ax + nx * k, ay + ny * k); g.lineTo(ax + nx * k + (bx - ax) * to, ay + ny * k + (by - ay) * to); g.stroke(); };
        g.save(); g.lineCap = 'round'; g.globalCompositeOperation = 'destination-out';
        for (const k of [-1, 1]) line(k, 0.2, 'rgba(0,0,0,.12)', 1);
        g.globalCompositeOperation = 'source-over';
        if (wet) for (const k of [-1.2, -0.8, 1]) line(k, 0.07, 'rgba(96,16,13,.16)', Math.min(1, 0.7 / d));
        g.restore(); return;
      }
      const q = dice(s); g.fillStyle = color;
      g.beginPath(); g.ellipse(x, y, r * (dir === undefined ? 1 : 1.7), r * 0.8, dir ?? q() * 3, 0, TAU); g.fill();
      if (r > 0.06) for (let i = 0; i < 3; i++) { const a = q() * TAU, d = r * (1.3 + q() * 1.6); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.22, 0, TAU); g.fill(); }
    }
    /* The canvas at a moment of the past: drops are added as the clip runs on. */
    matAt(t, fresh) {
      let m = this.old;
      if (!m) { const c = document.createElement('canvas'); c.width = c.height = 1100; m = this.old = { c, g: c.getContext('2d'), n: 0 }; m.g.setTransform(this.sg.getTransform()); }
      if (fresh) { m.g.save(); m.g.setTransform(1, 0, 0, 1, 0, 0); m.g.clearRect(0, 0, 1100, 1100); m.g.restore(); m.n = 0; }
      while (m.n < this.drops.length && this.drops[m.n].t <= t) this.drip(m.g, this.drops[m.n++]);
      return m.c;
    }
    glovesAt(t) { let g = [[0, 0], [0, 0]]; for (const [at, v] of this.gloves) { if (at > t) break; g = v; } return g; }

    effects(g, dt, quiet) {
      for (const r of this.rings) {
        r.t += dt * 5;
        blob(g, r.x, r.y, 0.3 + r.t * 0.5, 0.3 + r.t * 0.5, [255, 244, 214], 0.7 * (1 - r.t), 'screen');
      }
      this.rings = this.rings.filter((r) => r.t < 1);
      for (const p of this.parts) {
        p.t += dt; const ox = p.x, oy = p.y;
        p.x += p.vx * dt; p.y += p.vy * dt;
        g.strokeStyle = p.color; g.lineWidth = p.r * 1.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(ox - p.vx * 0.012, oy - p.vy * 0.012); g.lineTo(p.x, p.y); g.stroke();
        if (p.t >= p.life && p.stains && this.inside(p.x, p.y)) this.splat(p.x, p.y, p.r * 1.2, p.color === '#8f0f10' ? 'rgba(104,12,12,.78)' : p.color, Math.atan2(p.vy, p.vx));
      }
      this.parts = this.parts.filter((p) => p.t < p.life);
      const { bout } = this;
      if (!quiet) this.wear();
      const still = this.mode !== 'replay' && bout.phase === 'rest' && this.seated, drops = quiet ? (still ? 0.3 : 0) : bout.phase === 'fight' ? 0.6 : bout.phase === 'count' ? 0.9 : 0;
      if (drops) bout.f.forEach((f, i) => { if (f.bleed > 0.7 && (bout.phase !== 'count' || f.down) && Math.random() < dt * f.bleed * drops * (0.3 + 0.7 * this.room)) { const at = still ? this.act[i] : f; this.pool(at.x, at.y, 1); } });
    }

    inside(x, y) { return this.rules.shape === 'circle' ? Math.hypot(x, y) < this.half : Math.max(Math.abs(x), Math.abs(y)) < this.half; }

    /* ---------------- drawing ---------------- */

    draw(o) {
      const { cv, g, bout } = this, dt = o.dt || 0, dpr = Math.min(2, root.devicePixelRatio || 1);
      const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (!w || !h) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      this.now += dt;
      if (o.mode !== this.mode) this.switchMode(o.mode);
      this.modeT += dt;
      const S = Math.min(h / (this.half * 2 + 3.4), w / (this.half * 2 + 3.4)) , still = o.mode !== 'live' && o.mode !== 'replay';
      const F = o.mode === 'replay' ? this.replayMen(o) : bout.f;
      if (o.mode === 'replay') for (const ev of o.player.events()) this.onEvent(ev, F, true);
      const then = o.mode === 'replay' ? this.frame.t : null, mat = then === null ? this.stain : this.matAt(then, this.oldClip !== o.player), fists = this.fist;
      this.oldClip = then === null ? null : o.player; if (then !== null) this.fist = this.glovesAt(then);
      this.falls(F, o, dt);
      const men = F.map((f, i) => (still ? this.stageMan(f, i, o, dt) : this.fightMan(f, F[1 - i], i, o, dt)));

      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#05070b'; g.fillRect(0, 0, w, h);
      g.setTransform(S, 0, 0, S, w / 2, h / 2);
      this.camera(g, men, o, dt, w / S, h / S);
      if (this.shake > 0) { this.shake -= dt; g.translate((Math.random() - 0.5) * this.shake * 0.5, (Math.random() - 0.5) * this.shake * 0.5); }

      const B = this.building, M = this.mat, R = this.rope, st = this.half + 0.5;
      g.drawImage(B.canvas, -B.W / 2, -B.H / 2, B.W, B.H);
      this.crowdLights(g, dt);
      g.drawImage(M.canvas, -M.size / 2, -M.size / 2, M.size, M.size);
      g.save(); BX.Arena.outline(g, this.rules.shape, this.half + 0.3); g.clip(); g.drawImage(mat, -st, -st, st * 2, st * 2); g.restore();

      const people = [...this.staff(men, F, o, dt), ...men];
      const up = people.filter((p) => !p.floor), low = people.filter((p) => p.floor);
      for (const p of low) BX.Fall.draw(g, p, p.fall);
      for (const p of up) Figure.shadow(g, p);
      for (const p of up) if (p.stool) { oval(g, p.x - Math.cos(p.face) * 0.2, p.y - Math.sin(p.face) * 0.2, 0.52, 0.52, '#23262e'); oval(g, p.x - Math.cos(p.face) * 0.2, p.y - Math.sin(p.face) * 0.2, 0.44, 0.44, '#4b5260'); }
      for (const p of up) Figure.legs(g, p);
      for (const p of up) Figure.torso(g, p);
      for (const p of up) Figure.arms(g, p);
      for (const p of up) for (const m of p.hands) if (m.low) Figure.glove(g, p, m);
      for (const p of up) Figure.head(g, p);
      up.flatMap((p) => p.hands.filter((m) => !m.low).map((m) => [p, m])).sort((a, b) => (a[1].lift || 0) - (b[1].lift || 0)).forEach(([p, m]) => Figure.glove(g, p, m));     // a rising fist passes over everything
      this.effects(g, dt, still || o.mode === 'replay');
      g.drawImage(R.canvas, -R.size / 2, -R.size / 2, R.size, R.size);

      g.setTransform(1, 0, 0, 1, 0, 0);                    // lens: warm centre, dark corners
      const v = g.createRadialGradient(w / 2, h * 0.48, h * 0.32, w / 2, h / 2, Math.hypot(w, h) * 0.56);
      v.addColorStop(0, 'rgba(255,246,226,.05)'); v.addColorStop(0.55, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,4,10,.72)');
      g.fillStyle = v; g.fillRect(0, 0, w, h);
      this.men = men; this.fist = fists;
    }

    /* A replay borrows the actors, so everyone's place and bruised balance is put back afterwards. */
    switchMode(mode) {
      const keep = ['act', 'fx', 'fall', 'hit'];
      if (mode === 'replay') { this.replayState = Object.fromEntries(keep.map((k) => [k, this[k]])); this.newClip(); }
      else if (this.mode === 'replay' && this.replayState) { Object.assign(this, this.replayState); this.replayState = null; }
      this.mode = mode; this.modeT = 0;
    }
    newClip() { this.act = this.act.map((a) => ({ ...a })); this.fx = [0, 1].map(freshBody); this.fall = [null, null]; this.hit = [null, null]; this.refCut = true; }
    corner(i) { const m = i ? 1 : -1, sq = this.rules.shape === 'square', d = (this.half - 0.9) * (sq ? 0.95 : 0.92); return { x: m * d, y: sq ? m * d : 0 }; }
    get seated() { return this.act.every((a, i) => { const c = this.corner(i); return Math.hypot(a.x - c.x, a.y - c.y) < 0.4; }); }
    /* Time has passed off camera: they are already in their corners. */
    seat() { for (const set of [this.act, this.replayState && this.replayState.act]) if (set) set.forEach((a, i) => { const c = this.corner(i); Object.assign(a, c, { face: Math.atan2(-c.y, -c.x), v: 0, sat: 1, team: 1 }); }); }

    camera(g, men, o, dt, vw, vh) {
      const { cam, bout, half } = this, [a, b] = men, live = o.mode === 'live' && bout.phase !== 'intro';
      const gap = Math.min(9, Math.hypot(a.x - b.x, a.y - b.y)), fit = clamp(vh / (gap + 9), 1.15, 2.4);
      let x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, z = live ? fit : 1, ang = 0, k = Math.min(1, Math.min(dt, 0.15) * 2);
      if (o.mode === 'replay') { z = 2.7; ang = o.player.clip.angle; k = this.cut ? 1 : Math.min(1, dt * 7); }
      else if (o.mode === 'rest' || (o.mode === 'live' && !live)) { x = y = 0; z = o.intro ? 0.8 : 0.9; }
      else if (o.mode === 'after') { const lies = men.find((q) => q.floor), m = lies && this.modeT < 3.2 ? BX.Fall.centre(lies.fall, lies) : o.winner == null ? null : men[o.winner]; if (m) { x = lerp(x, m.x, 0.6); y = lerp(y, m.y, 0.6); } z = 1.7; }
      else if (o.mode === 'lineup' || o.mode === 'raised') { x = 0; y = o.mode === 'raised' ? 0.7 : 1.7; z = o.mode === 'raised' ? 3.3 : 2.9; }
      if (o.mode === 'live' && men.some((q) => q.floor)) { const c = BX.Fall.centre(a.floor ? a.fall : b.fall, a.floor ? a : b); x = c.x; y = c.y; z = Math.min(2.3, fit * 1.15); }     // stay with the man on the floor
      if (this.cut) k = 1;
      this.cut = false;
      cam.z += (z - cam.z) * k; cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * k; cam.a += (ang - cam.a) * k;
      const rx = Math.max(0, half + 5 - vw / cam.z / 2), ry = Math.max(0, half + 2 - vh / cam.z / 2);
      cam.x = clamp(cam.x, -rx, rx); cam.y = clamp(cam.y, -ry, ry);
      g.scale(cam.z, cam.z); g.rotate(cam.a); g.translate(-cam.x, -cam.y);
    }

    crowdLights(g, dt) {
      this.buzz = Math.max(0, this.buzz - dt);
      if (Math.random() < dt * (this.buzz > 0 ? 26 : 0.5)) { const a = Math.random() * TAU, d = this.half + 8 + Math.random() * 13; this.flashes.push({ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.85, t: 0 }); }
      for (const f of this.flashes) { f.t += dt * 6; blob(g, f.x, f.y, 1.5, 1.5, [225, 236, 255], Math.max(0, 1 - f.t) * 0.95, 'screen'); }
      this.flashes = this.flashes.filter((f) => f.t < 1);
    }

    /* After a cut the men are already on their way to the middle. */
    toCentre() { this.switchMode('lineup'); this.fall = [null, null]; this.act.forEach((a, i) => { a.x = i ? 3.6 : -3.6; a.y = 0.6; a.face = Math.PI / 2; a.v = 0; }); Object.assign(this.ref, { x: 0, y: 1.2, face: Math.PI / 2 }); }

    /* The parts of a man that do not depend on what he is doing. */
    dress(f, i) {
      const r = this.rules, look = f.src.look;
      return { f, look, skin: look.skin, main: CORNER[i], trim: TRIM[i], kit: 'boxer', glove: r.gloveKey, size: r.size, headgear: r.headgear, vest: r.vest, lead: f.southpaw ? 1 : -1 };
    }

    walkPhase(a, x, y, dt) {
      const d = Math.hypot(x - a.x, y - a.y), v = dt > 0 ? d / dt : 0;
      if (d > 2) { a.x = x; a.y = y; return; }             // a cut, not a step
      const before = Math.floor(a.step / Math.PI);
      a.step += d * 2.5; a.stride += (clamp(v / 3, 0, 1) - a.stride) * Math.min(1, dt * 9);
      if (BX.Sound && Math.floor(a.step / Math.PI) !== before && this.mode !== 'replay') BX.Sound.foot(v);
      a.x = x; a.y = y;
    }

    /* Replay: put the recorded state on top of the real men. */
    replayMen(o) {
      const { clip, pos } = o.player, i = Math.floor(pos), k = pos - i, A = clip.frames[i], B = clip.frames[i + 1] || A;
      this.frame = A;
      return this.bout.f.map((c, n) => {
        const a = A.f[n], b = B.f[n], v = Object.create(c, {}), jump = Math.hypot(a.x - b.x, a.y - b.y) > 2;
        Object.assign(v, (clip.before && i < clip.first ? clip.before : clip.wounds)[n], { px: a.x, py: a.y, x: jump ? a.x : lerp(a.x, b.x, k), y: jump ? a.y : lerp(a.y, b.y, k), face: turn(a.face, b.face, k), down: a.down, daze: a.daze, en: a.en, mode: a.mode, act: a.act, butt: a.butt, sore: a.sore, gl: a.gl, replay: true });
        v.hands = a.hands.map((h) => ({ ...h, t: h.t + k * BX.TICK }));
        return v;
      });
    }

    fightMan(f, foe, i, o, dt) {
      const fx = this.fx[i], a = this.act[i], live = o.mode === 'live', alpha = live ? o.alpha : 1, T = this.now + i * 2.3;
      const x = live ? lerp(f.px, f.x, alpha) : f.x, y = live ? lerp(f.py, f.y, alpha) : f.y;
      springs(fx, dt);
      this.walkPhase(a, x, y, dt);
      a.face = f.face; a.sat = a.team = 0;
      const p = { ...this.dress(f, i), x, y, face: f.face, step: a.step, stride: a.stride, dip: 0, now: T, foot: { x, y } };
      if (f.down && this.fall[i]) return this.lying(p, f, i);
      const sx = -Math.sin(f.face), sy = Math.cos(f.face), cx = Math.cos(f.face), cy = Math.sin(f.face);
      if (fx.slip > 0) { const k = Math.sin(fx.slip * Math.PI) * 0.4 * fx.side; p.x += sx * k; p.y += sy * k; fx.slip -= dt * 4; }
      if (fx.block > 0) fx.block -= dt * 4;
      if (fx.taunt > 0) fx.taunt -= dt;
      const state = live ? this.bout : this.frame, clinch = state.clinch, halt = state.halt, P = fx.pose, act = f.act, ease = (k, v, rate = 17) => { P[k] += (v - P[k]) * Math.min(1, dt * rate); return P[k]; };
      if (act && act.side) P.side += (act.side - P.side) * Math.min(1, dt * (P.slip + P.roll < 0.05 ? 60 : 13));      // swaying across, never a jump to the other side
      for (const k of ['high', 'low', 'slip', 'roll', 'parry', 'step']) ease(k, act && act.k === k ? 1 : 0, act ? 19 : 9);
      const lock = ease('lock', clinch ? 1 : 0, clinch ? 9 : 7), sore = ease('sore', f.sore > 0 ? 1 : 0, 10), relax = ease('rest', halt ? 1 : 0, 7), butt = ease('butt', f.butt ? step(f.butt.t / f.butt.dur * 1.15) : 0, f.butt ? 30 : 9), dig = f.butt ? Math.sin(Math.min(1, f.butt.t / f.butt.dur * 2) * Math.PI) : 0;
      fx.shove = Math.max(0, fx.shove - dt * 2.6); fx.sorry = Math.max(0, fx.sorry - dt);
      const top = clinch ? clinch.top === i : fx.wasTop, holder = clinch ? clinch.by === i : fx.wasBy, hold = clinch ? clinch.hold : fx.wasHold; Object.assign(fx, { wasTop: top, wasBy: holder, wasHold: hold });

      // Hurt: the legs stop listening. He sways over feet that arrive late, and his head rolls.
      const hurt = step((f.daze - 0.28) / 0.6), shell = f.mode === 'survive' ? hurt : 0, loose = hurt - shell;
      const lurch = Math.max(0, Math.sin(T * 2.1)) ** 6;   // now and then a knee gives way altogether
      const wx = (Math.sin(T * 1.9) + 0.6 * Math.sin(T * 3.1 + 1)) * 0.36, wy = (Math.cos(T * 1.5) + 0.5 * Math.sin(T * 2.6)) * 0.24;
      p.jelly = hurt; p.legs = hurt;
      p.x += fx.bx + (sx * wx + cx * wy) * hurt - cx * lurch * hurt * 0.3; p.y += fx.by + (sy * wx + cy * wy) * hurt - cy * lurch * hurt * 0.3;
      p.off = { x: fx.hx + (sx * Math.sin(T * 2.7) + cx * Math.cos(T * 2.3)) * 0.19 * hurt, y: fx.hy + (sy * Math.sin(T * 2.7) + cy * Math.cos(T * 2.3)) * 0.19 * hurt, turn: fx.w * 0.5 + Math.sin(T * 1.7) * 0.45 * hurt };
      // Defence is done with the whole body: off the line, under it, away from it.
      const roll = P.roll, glide = (k, to) => (P[k] += clamp(to - P[k], -dt * 8.5, dt * 8.5)), sway = glide('sway', P.side * (P.slip * 0.42 + Math.sin(roll * Math.PI) * 0.3 + roll * 0.16)), push = glide('push', butt * 0.34 - dig * 0.12 - P.step * 0.42);
      p.x += sx * sway + cx * push; p.y += sy * sway + cy * push;
      p.off.x += sx * P.side * P.slip * 0.2 - cx * P.step * 0.16 + cx * butt * 0.2; p.off.y += sy * P.side * P.slip * 0.2 - cy * P.step * 0.16 + cy * butt * 0.2; p.off.turn -= P.side * P.slip * 0.3;
      if (lock > 0.01) {                                   // chest to chest, each man's head over the other's shoulder
        const rock = Math.sin(this.now * 2.3) * 0.06 * (top ? 1 : -1), side = 0.24 * lock;
        p.x += sx * side * 0.55 + cx * rock * lock; p.y += sy * side * 0.55 + cy * rock * lock; p.off.x += sx * side + cx * 0.1 * lock; p.off.y += sy * side + cy * 0.1 * lock;
      }
      if (sore > 0.01) { const hop = Math.abs(Math.sin(this.now * 9)) * 0.05 * sore; p.x -= cx * hop; p.y -= cy * hop; }
      const n = Math.hypot(p.off.x, p.off.y); if (n > 0.42) { p.off.x *= 0.42 / n; p.off.y *= 0.42 / n; }
      p.dip = clamp(fx.f, -0.25, 0.42) + shell * 0.17 + lurch * hurt * 0.2 + P.low * 0.1 + roll * 0.24 + P.slip * 0.08 - P.step * 0.1 + lock * 0.14 + sore * 0.26 + butt * 0.34 - dig * 0.2;

      const hx = lerp(foe.px, foe.x, alpha), hy = lerp(foe.py, foe.y, alpha), dx = hx - p.x, dy = hy - p.y, d = Math.hypot(dx, dy) || 1;
      const block = Math.max(0, fx.block), tired = 1 - f.en, bob = Math.sin(this.now * 7 + i * 2) * 0.025 * (1 - hurt);
      p.twist = -p.lead * 0.3 * (1 - hurt * 0.6) + fx.w + Math.sin(T * 1.4) * 0.34 * loose;
      let drive = 0, lean = 0, rise = 0, sink = 0;
      p.hands = f.hands.map((h, k) => {
        const side = f.handSide(k) === 'handL' ? -1 : 1, big = h.p === 'jab' ? 0.45 : 1;
        const t = h.st === 'idle' ? 0 : clamp((h.t + (live ? alpha * BX.TICK : 0)) / h.dur, 0, 1);
        if (h.st === 'out' && fx.out[k] !== 1 && BX.Sound) BX.Sound.throwing(i, big, f.en, !live);
        fx.out[k] = h.st === 'out' ? 1 : 0;
        // Load, whip, then dig in for a moment before the hand comes home.
        const arm = fx.arm[k], aim = (h.st === 'out' ? t ** 2.1 : h.st === 'feint' ? step(t) : h.st === 'back' ? 1 - step((t - 0.16) / 0.84) : 0) * (h.fake ? 0.42 : 1);
        const e = aim < arm.e ? Math.max(aim, arm.e - dt * 7) : Math.min(aim, arm.e + dt * 16);     // an interrupted punch is drawn back, not deleted
        arm.e = e; if (h.st !== 'idle') arm.p = h.p;
        const up = /Upper/.test(arm.p);
        if (up) {                                          // sink over that hip, then the legs drive it
          const dig = h.st === 'out' ? Math.sin(Math.min(1, t / 0.62) * Math.PI) : 0, drv = h.st === 'out' ? step((t - 0.42) / 0.58) : e;
          rise += drv * 0.09 - dig * 0.07; p.dip += drv * -0.13 + dig * 0.12; sink += side * dig * 0.2; lean -= side * (drv * 0.62 - dig * 0.62); drive += drv * 0.36 - dig * 0.05;
          return { k, side, e, load: 0, h, kind: arm.p, t };
        }
        const load = h.st === 'out' ? Math.sin(Math.min(1, t * 2.2) * Math.PI) * 0.24 * big : 0;
        lean -= side * (e * 0.72 * big - load * 1.3); p.dip += e * 0.12 * big; drive += (e * 0.3 - load * 0.4) * big;
        return { k, side, e, load, h, kind: arm.p };
      });
      fx.drive += (drive - fx.drive) * Math.min(1, dt * 26); fx.lean += (lean - fx.lean) * Math.min(1, dt * 26); drive = fx.drive; p.twist += fx.lean;
      fx.rise += (rise - fx.rise) * Math.min(1, dt * 24); fx.sink += (sink - fx.sink) * Math.min(1, dt * 24); fx.chin = Math.max(0, fx.chin - dt * 2.6);
      if (P.slip > 0.02) p.twist += P.side * P.slip * 0.35;
      p.grow = 1 - roll * 0.07 - sore * 0.04 + fx.rise + Math.sin(Math.min(1, fx.chin) * Math.PI * 0.5) * 0.05; p.chin = step(fx.chin); p.x += sx * fx.sink; p.y += sy * fx.sink;
      p.x += (dx / d) * drive; p.y += (dy / d) * drive;     // his weight goes in with the punch
      p.hands = p.hands.map(({ k, side, e, load, h, kind, t }) => {
        const wide = fx.taunt > 0 ? 0.62 : 0, droop = clamp(fx.f, 0, 0.4);
        let fw = (k ? 0.5 : 0.78) - tired * 0.12 - block * 0.16 - load - wide * 0.6 + bob, lat = side * (0.3 + tired * 0.15 - block * 0.12 + wide);
        fw = lerp(lerp(fw, 0.42, shell), 0.3 + Math.sin(T * 2.2 + k * 2) * 0.18, loose * 0.8) - droop * 0.5; lat = lerp(lerp(lat, side * 0.17, shell), side * (0.66 + Math.sin(T * 1.8 + k) * 0.14), loose * 0.8) * (1 - droop * 0.9);
        const arm = fx.arm[k], gl = f.gl || 0;
        fw -= gl * 0.1; lat *= 1 - Math.max(0, gl) * 0.25;
        const mixTo = (w, a, b) => { fw = lerp(fw, a, w); lat = lerp(lat, b, w); };
        mixTo(P.high, 0.44, side * 0.16); mixTo(P.low, 0.3, side * 0.3); mixTo(roll, 0.4, side * 0.2); mixTo(P.step * 0.7, 0.4, side * 0.3);
        if (k === (act && act.vs === 'jab' ? 1 : 0) || !act) mixTo(P.parry * (act ? 1 : 0.4), 0.92, -side * 0.02);
        mixTo(relax, 0.16, side * 0.74); if (fx.sorry > 0) mixTo(Math.min(1, fx.sorry) * relax, 0.42, side * 0.98);
        mixTo(sore, 0.24, side * 0.1);
        let [rx, ry] = Figure.world(p, fw, lat), held = 0;
        if (lock > 0.02) {                                 // where his hands hold on
          const at = (a, b) => [hx + (dx / d) * a + sx * b, hy + (dy / d) * a + sy * b];
          const grip = hold === 'smother' ? (holder ? at(0.18, side * 0.3) : Figure.world(p, 0.62, side * 0.56))
            : hold === 'collar' && top ? (k === 0 ? at(0.3, 0.14) : at(-0.28, side * 0.6))
            : hold === 'collar' ? at(-0.22, side * 0.5) : (k === 0 ? at(-0.02, side * 0.66) : at(-0.2, side * 0.52));
          rx = lerp(rx, grip[0], lock); ry = lerp(ry, grip[1], lock); held = hold === 'collar' && top && k === 0 ? 0.4 : 0;
        }
        if (fx.shove > 0) { const u = Math.sin(fx.shove * Math.PI), q = Figure.world(p, 1.25, side * 0.3); rx = lerp(rx, q[0], u); ry = lerp(ry, q[1], u); }
        const out = { side, low: (h.st !== 'idle' && !!h.body) || (h.st === 'idle' && (loose > 0.5 || droop > 0.2 || gl < -0.45 || P.low > 0.5 || sore > 0.4 || relax > 0.5)), blood: this.fist[i][k], broken: !!f.breaks[f.handSide(k)], lift: P.high * 0.12 + held * lock };
        if (/lbow/.test(kind) && e > 0.01) {               // folded arm, the point of the elbow leads
          const u = h.st === 'out' ? e : 1, w = h.st === 'out' ? 1 : e, reach = Math.max(0.5, d - 0.42), pt = Figure.world(p, lerp(-0.15, reach, u), side * lerp(1.0, h.st === 'out' ? 0.02 : -0.2, u)), fist = Figure.world(p, 0.34 + u * 0.12, side * lerp(0.42, -0.3, u)), rest = [(rx + p.x) / 2 + sx * side * 0.5, (ry + p.y) / 2 + sy * side * 0.5];
          return { ...out, x: lerp(rx, fist[0], w), y: lerp(ry, fist[1], w), elbow: [lerp(rest[0], pt[0], w), lerp(rest[1], pt[1], w)], lift: 0.3 * w, low: false };
        }
        if (/Upper/.test(kind)) {
          // Local path of the fist: drop beside the hip, scoop to the middle, straight up under the chin,
          // carry on past the head, then fall back into the guard.
          const top = Math.max(0.75, Math.min(d - drive - 0.12 - this.rules.size * 0.5, f.R * BX.PUNCH[kind].range)), body = !!h.body && h.st !== 'idle', t0 = h.st === 'back' ? t : 1, groin = h.foul === 'low blow';
          const KEYS = [[0, fw, lat, 0], [0.42, 0.06, side * 0.6, -0.75], [0.7, top * 0.6, side * 0.24, -0.4], [1, top, side * 0.03, groin ? -0.6 : body ? -0.15 : 0.75], h.st !== 'out' && arm.stopped ? [1.3, top * 0.84, side * 0.06, 0.25] : [1.36, top * (body ? 1.02 : 1.12), -side * 0.14, body ? 0 : 1.6], [2, fw, lat, 0]];
          const want = h.st === 'out' ? t : h.st === 'back' ? 1 + t : 2; let n = 0;
          while (n < KEYS.length - 2 && KEYS[n + 1][0] < want) n++;
          const A = KEYS[n], B = KEYS[n + 1], u = clamp((want - A[0]) / (B[0] - A[0]), 0, 1), q = n === 2 ? u ** 1.5 : n === 0 || n === 4 ? step(u) : u, goal = [1, 2, 3].map((c) => lerp(A[c], B[c], q));
          if (!arm.at) arm.at = [fw, lat, 0];
          const g = Math.min(1, dt * (h.st === 'idle' ? 11 : 60)); arm.at = arm.at.map((v, c) => v + (goal[c] - v) * g);
          if (h.st !== 'idle' || Math.hypot(arm.at[0] - fw, arm.at[1] - lat) > 0.04) {
            let [x, y] = Figure.world(p, arm.at[0], arm.at[1]); if (lock > 0.02 && h.st !== 'out') { const u = lock * (h.st === 'back' ? t0 : 1); x = lerp(x, rx, u); y = lerp(y, ry, u); }
            return { ...out, x, y, lift: arm.at[2], low: arm.at[2] < 0.1, bend: 0.2 + Math.max(0, -arm.at[2]) * 0.3, palm: clamp(0.5 + arm.at[2], 0, 1) };
          }
        }
        arm.at = null;
        if (e < 0.01) return { ...out, x: rx, y: ry };
        const reach = kind === 'club' ? d - drive + 0.12 : Math.min(d - drive - 0.32 - this.rules.size * 0.7, f.R * BX.PUNCH[kind].range - 0.15), tx = p.x + (dx / d) * reach, ty = p.y + (dy / d) * reach;
        const arc = Math.sin(e * Math.PI) * side * (/Hook/.test(kind) ? 0.78 : kind === 'overhand' ? 0.52 : kind === 'club' ? 0.7 : 0.05);
        const past = h.st !== 'out' && !h.fake && /Hook|overhand|club/.test(kind) ? Math.sin(e * Math.PI) * -side * 0.3 : 0;     // hooks swing through
        if (kind === 'club') out.lift = e * 0.8;
        return { ...out, x: lerp(rx, tx, e) + sx * (h.st === 'out' ? arc : past), y: lerp(ry, ty, e) + sy * (h.st === 'out' ? arc : past) };
      });
      return p;
    }

    lying(p, f, i) {
      p.floor = true; p.fall = this.fall[i];
      p.hands = [0, 1].map((h) => ({ blood: this.fist[i][h], broken: !!f.breaks[f.handSide(h)] }));
      return p;
    }

    /* Walk like a person: get going, go round people, slow down on arrival. Returns distance left. */
    stroll(a, to, speed, dt, others = []) {
      let dx = to.x - a.x, dy = to.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.05 || !dt) { a.v = 0; this.walkPhase(a, a.x, a.y, dt || 0.016); return d; }
      dx /= d; dy /= d;
      for (const q of others) {
        const ox = a.x - q.x, oy = a.y - q.y, r = Math.hypot(ox, oy) || 0.01;
        if (r > 2.1 || d < 1.2 || ox * dx + oy * dy > 0.2) continue;
        const k = (2.1 - r) * 1.1, s = dx * oy - dy * ox >= 0 ? 1 : -1;
        dx += -dy * s * k + (ox / r) * k * 0.5; dy += dx * s * k + (oy / r) * k * 0.5;
      }
      const n = Math.hypot(dx, dy) || 1, want = Math.min(speed, 0.5 + d * 2.2);
      a.v = (a.v || 0) + (want - (a.v || 0)) * Math.min(1, dt * 4.5);
      const mv = Math.min(d, a.v * dt);
      this.walkPhase(a, a.x + (dx / n) * mv, a.y + (dy / n) * mv, dt);
      if (d > 0.35) a.face = turn(a.face, Math.atan2(dy, dx), Math.min(1, dt * 6));
      return d;
    }

    /* Between rounds and after the fight: actors hitting their marks. */
    stageMan(f, i, o, dt) {
      const a = this.act[i], other = this.act[1 - i], m = i ? 1 : -1, corner = this.corner(i), won = o.winner === i, draw = o.winner === null;
      springs(this.fx[i], dt);
      const p = { ...this.dress(f, i), x: a.x, y: a.y, face: a.face, twist: 0, dip: 0 };
      if (o.mode === 'after' && this.fall[i]) return this.lying({ ...p, x: a.x, y: a.y }, f, i);
      let to = corner, look = Math.atan2(-a.y, -a.x), speed = 2.7 + f.en * 1.5;
      const up = o.intro || (o.mode === 'rest' && this.bout.restT < 8), rest = o.mode === 'rest';
      if (rest && this.modeT < 0.7) to = a;                // hears the bell, drops his hands, then turns away
      if (o.mode === 'after') {
        if (this.modeT < 0.6) to = a;
        else if (won || draw) { const c = this.now * 0.5 + i * 2.4; to = { x: Math.cos(c) * 2.8, y: Math.sin(c) * 2.4 }; speed = 3.2; }
        else { to = { x: corner.x * 0.55, y: corner.y * 0.55 }; speed = 1.8; }
      } else if (o.mode === 'lineup' || o.mode === 'raised') { to = { x: m * (o.mode === 'raised' && !won && !draw ? 1.95 : 1.42), y: o.mode === 'raised' && !won && !draw ? 1.35 : 1.7 }; look = Math.PI / 2; speed = 3; }
      const left = this.stroll(a, to, speed, dt, o.mode === 'rest' || o.mode === 'after' ? [other, this.ref] : []), there = left < 0.35;
      if (there) a.face = turn(a.face, look, Math.min(1, dt * 5));
      Object.assign(p, { x: a.x, y: a.y, face: a.face, step: a.step, stride: a.stride, walking: true });
      const swing = Math.sin(a.step) * a.stride * 0.22;
      const hand = (n, fw, lat, lift = 0, low = false, bend) => { const side = f.handSide(n) === 'handL' ? -1 : 1, [x, y] = Figure.world(p, fw, side * lat); return { x, y, side, low, lift, bend, blood: this.fist[i][n], broken: !!f.breaks[f.handSide(n)] }; };
      const hang = [0, 1].map((n) => hand(n, 0.14 + swing * (n ? -1 : 1), 0.74, 0, true, 0.12));
      if (rest) {
        a.sat = there && !up ? Math.min(1, (a.sat || 0) + dt * 2.2) : Math.max(0, (a.sat || 0) - dt * 2);
        p.stool = (a.sat > 0 || there) && !o.intro; p.sat = a.sat; p.there = there && !o.intro; p.dip = a.sat * Math.sin(this.now * (3.4 - f.en * 1.4)) * 0.045 * (2 - f.en);
        const k = a.sat, bounce = up && there ? Math.sin(this.now * 8 + i) * 0.06 : 0;
        p.hands = hang.map((h, n) => { const s = hand(n, lerp(up && there ? 0.6 + bounce : 0.14, -0.1, k), lerp(up && there ? 0.34 : 0.74, 1.12, k), 0, !(up && there), up && there ? 0.6 : 0.2 + k * 0.4); return there ? s : h; });
        if (there && (k > 0 || up)) p.walking = false;
      } else if (o.mode === 'after') p.hands = (won || draw) && this.modeT > 0.6 ? [0, 1].map((n) => hand(n, 0.55 + Math.sin(this.now * 6 + n) * 0.12, 0.82, 1)) : hang;
      else {
        const lifted = o.mode === 'raised' && (won || draw) ? step(o.t * 1.4) : 0, set = left < 0.5;
        p.hands = [0, 1].map((n) => { const side = f.handSide(n) === 'handL' ? -1 : 1, inner = side === (i ? 1 : -1); return !set ? hang[n] : inner ? hand(n, lerp(0.12, 0.66, lifted), lerp(0.66, 0.6, lifted), lifted * 1.2, !lifted, 0.25) : hand(n, lerp(0.1, 0.35, lifted), lerp(0.7, 0.9, lifted), lifted, !lifted, 0.25); });
        p.inner = set && p.hands.find((h) => h.side === (i ? 1 : -1));
        if (o.mode === 'raised' && !won && !draw) p.dip = 0.1;
      }
      return p;
    }

    /* The referee. In a clinch he steps in beside them. Otherwise he looks a moment ahead: of all the
       ways he could step, which keeps him clear of both men and the space between them, off the ropes,
       and side-on so he sees everything? If where he stands is fine, he stands there. */
    officiate(men, o, dt, fast) {
      const { ref, half } = this, [a, b] = men, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, clinch = o.mode === 'replay' ? this.frame.clinch : this.bout.clinch;
      const lim = half - 0.75, axis = Math.atan2(b.y - a.y, b.x - a.x), keep = (x, y) => { if (this.rules.shape === 'square') return [clamp(x, -lim, lim), clamp(y, -lim, lim)]; const d = Math.hypot(x, y); return d > lim ? [(x * lim) / d, (y * lim) / d] : [x, y]; };
      if (fast) {                                          // placed by a camera cut: the side with more room
        const at = (s) => keep(mx + Math.cos(axis + (s * Math.PI) / 2) * 4.8, my + Math.sin(axis + (s * Math.PI) / 2) * 4.8), p = at(1), q = at(-1), best = Math.hypot(p[0] - mx, p[1] - my) >= Math.hypot(q[0] - mx, q[1] - my) ? p : q;
        Object.assign(ref, { x: best[0], y: best[1], vx: 0, vy: 0, face: Math.atan2(my - best[1], mx - best[0]), seen: null, wait: 0 }); return;
      }
      ref.look = Math.atan2(my - ref.y, mx - ref.x);
      // How fast each man is travelling, smoothed.
      const now = men.map((m) => [m.foot ? m.foot.x : m.x, m.foot ? m.foot.y : m.y]);
      if (!ref.seen) { ref.seen = now; ref.mv = [[0, 0], [0, 0]]; }
      if (dt > 0) now.forEach((q, i) => { for (const c of [0, 1]) ref.mv[i][c] += (clamp((q[c] - ref.seen[i][c]) / dt, -9, 9) - ref.mv[i][c]) * Math.min(1, dt * 9); });
      ref.seen = now;
      if (clinch) {
        const s = Math.sin(ref.look + Math.PI - axis) >= 0 ? 1 : -1, an = axis + (s * Math.PI) / 2, side = keep(mx + Math.cos(an) * 1.75, my + Math.sin(an) * 1.75);
        ref.calm = (ref.calm || 0) + dt;
        this.refWalk(ref.calm < 0.45 ? ref : { x: side[0], y: side[1] }, 4.2, dt, []); ref.wait = 0;
        return;
      }
      ref.calm = 0;
      const clear = (x, y, t) => {                         // distance to the line between the two men, t seconds from now
        const ax = now[0][0] + ref.mv[0][0] * t, ay = now[0][1] + ref.mv[0][1] * t, dx = now[1][0] + ref.mv[1][0] * t - ax, dy = now[1][1] + ref.mv[1][1] * t - ay, u = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        return Math.hypot(x - ax - dx * u, y - ay - dy * u);
      };
      const here = clear(ref.x, ref.y, 0), soon = clear(ref.x, ref.y, 0.45), danger = Math.min(here, soon) < 2.4;
      if ((ref.wait -= dt) <= 0 || (danger && ref.wait < 0.44)) {
        if (!danger && Math.random() < 0.16) { ref.drift = (Math.random() - 0.5) * 2.2; ref.pose = ['hang', 'hang', 'ready', 'behind'][Math.floor(Math.random() * 4)]; } else if (Math.random() < 0.3) ref.drift = 0;
        let best = [0, 0], low = Infinity;
        for (let i = 0; i < 65; i++) {
          const sp = i ? [1.6, 3.2, 5.5, 8.5][(i - 1) >> 4] : 0, an = ((i - 1) % 16) * (TAU / 16), vx = Math.cos(an) * sp, vy = Math.sin(an) * sp;
          let cost = sp ? (Math.hypot(ref.vx, ref.vy) > 0.6 ? 1.9 : 4.2) + sp * sp * 0.035 + Math.hypot(vx - ref.vx, vy - ref.vy) * 0.07 : 0;
          for (const [t, w] of [[0.2, 1], [0.5, 1], [0.95, 0.6]]) {
            const [x, y] = keep(ref.x + vx * t, ref.y + vy * t), c = clear(x, y, t), cx = x - mx, cy = y - my, sq = Math.abs(Math.sin(Math.atan2(cy, cx) - axis)), room = lim - Math.max(Math.abs(x), Math.abs(y));
            cost += w * (9 * Math.max(0, 2.7 - c) ** 2 + 60 * Math.max(0, 1.9 - c) + 1.1 * Math.max(0, c - 6.3) ** 2 + 3.5 * Math.max(0, 0.38 - sq) + 0.35 * Math.max(0, 1.6 - room));
          }
          if (ref.drift && sp) cost -= 0.55 * (ref.drift * (-Math.sin(ref.look) * vx + Math.cos(ref.look) * vy)) / 1.6;
          if (cost < low) { low = cost; best = [vx, vy]; }
        }
        ref.go = best; ref.wait = danger ? 0.5 : 0.3 + Math.random() * 0.45;     // in danger he thinks again every 0.06 s
      }
      const go = ref.go || [0, 0], k = Math.min(1, dt * (danger ? 11 : 5));
      ref.vx += (go[0] - ref.vx) * k; ref.vy += (go[1] - ref.vy) * k;
      const [nx, ny] = keep(ref.x + ref.vx * dt, ref.y + ref.vy * dt);
      if (danger) ref.pose = 'ready';
      this.walkPhase(ref, nx, ny, dt);
    }
    /* Side-steps and back-pedals: his feet go where they must, his eyes stay on the fight. */
    refWalk(to, pace, dt, others) {
      const { ref } = this, dx = to.x - ref.x, dy = to.y - ref.y, d = Math.hypot(dx, dy), want = d < 0.12 ? 0 : Math.min(pace, d * 1.9);
      let wx = d ? (dx / d) * want : 0, wy = d ? (dy / d) * want : 0;
      for (const q of others) { const ox = ref.x - q.x, oy = ref.y - q.y, r = Math.hypot(ox, oy) || 0.01; if (r < 2) { wx += (ox / r) * (2 - r) * 3; wy += (oy / r) * (2 - r) * 3; } }
      const k = Math.min(1, dt * 5); ref.vx += (wx - ref.vx) * k; ref.vy += (wy - ref.vy) * k;
      const lim = this.half - 0.6, nx = clamp(ref.x + ref.vx * dt, -lim, lim), ny = clamp(ref.y + ref.vy * dt, -lim, lim);
      this.walkPhase(ref, nx, ny, dt);
    }

    /* Referee, and the corner teams during the break. */
    staff(men, F, o, dt) {
      const out = [], { ref, bout, half } = this, [a, b] = men, count = o.mode === 'replay' ? this.frame.count : o.mode === 'live' ? bout.count : null;
      const lies = men.find((q) => q.floor), who = count ? men[count.who] : lies, clinch = o.mode === 'replay' ? this.frame.clinch : bout.clinch, halt = o.mode === 'replay' ? this.frame.halt : o.mode === 'live' ? bout.halt : null;
      const line = o.mode === 'lineup' || o.mode === 'raised', loser = o.mode === 'after' && o.winner != null ? men[1 - o.winner] : null;
      let pose = ref.pose;
      if (this.refCut || (this.cut && o.mode === 'live')) { this.officiate(men, o, dt, true); this.refCut = false; }
      else if (who || loser) {
        const c = (who || loser).floor ? BX.Fall.centre((who || loser).fall, who || loser) : who || loser, dx = ref.x - c.x, dy = ref.y - c.y, d = Math.hypot(dx, dy) || 1, r = (who || loser).floor ? 1.75 : 1.35;
        let gx = c.x + (dx / d) * r, gy = c.y + (dy / d) * r;
        if (c.flat > 0.5) {                                // beside him, level with his chest, on whichever side has room
          const nx = -Math.sin(c.axis), ny = Math.cos(c.axis), s = dx * nx + dy * ny >= 0 ? 1 : -1, lim = half - 0.7, ok = (k) => this.rules.shape === 'square' ? Math.max(Math.abs(c.x + nx * k * 1.9), Math.abs(c.y + ny * k * 1.9)) < lim : Math.hypot(c.x + nx * k * 1.9, c.y + ny * k * 1.9) < lim;
          const side = ok(s) || !ok(-s) ? s : -s; gx = c.x + nx * side * 1.9; gy = c.y + ny * side * 1.9;
        }
        this.refWalk({ x: gx, y: gy }, 4.8, dt, men.filter((q) => !q.floor && q !== loser));
        ref.look = Math.atan2(c.y - ref.y, c.x - ref.x);
        pose = count ? (count.t < -0.1 ? 'point' : 'count') : this.modeT < 2.6 ? 'wave' : 'ready';
      } else if (halt) {                                   // time out: he steps between them and has a word
        const bad = men[halt.by], good = men[1 - halt.by], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, ax = bad.x - good.x, ay = bad.y - good.y, an = Math.hypot(ax, ay) || 1;
        this.refWalk({ x: mx - (ay / an) * 0.5 - (ax / an) * 0.25, y: my + (ax / an) * 0.5 - (ay / an) * 0.25 }, 6, dt, []);
        ref.look = halt.call === 'point' && halt.t < 1.9 ? Math.PI / 2 : Math.atan2(bad.y - ref.y, bad.x - ref.x); pose = halt.call === 'point' && halt.t < 1.9 ? 'deduct' : 'warn';
      } else if (o.mode === 'rest') { this.refWalk(this.modeT < 1.2 ? ref : { x: 0, y: -half * 0.55 }, 2.4, dt, men); ref.look = this.modeT < 3 ? Math.atan2(-ref.y, -ref.x) : Math.PI / 2 + Math.sin(this.now * 0.5) * 0.7; pose = 'behind'; }
      else if (line) { this.refWalk({ x: o.mode === 'raised' && o.winner !== null ? (o.winner ? 0.12 : -0.12) : 0, y: 1.55 }, 3, dt, []); ref.look = Math.PI / 2; pose = 'hang'; }
      else if (o.mode === 'after') { this.refWalk({ x: 0, y: -2.6 }, 2.4, dt, men); ref.look = Math.PI / 2; pose = 'behind'; }
      else this.officiate(men, o, dt);
      ref.face = turn(ref.face, ref.look ?? 0, Math.min(1, dt * 4.5));
      const p = { x: ref.x, y: ref.y, face: ref.face, step: ref.step, stride: ref.stride, twist: Math.sin(this.now * 0.8) * 0.05, look: this.refLook, skin: this.refLook.skin, main: '#dfe8f0', trim: '#111', kit: 'ref', glove: 'bare', size: 0.14, lead: -1, walking: true, off: { x: 0, y: 0, turn: Math.sin(this.now * 1.1) * 0.12 } };
      const hand = (side, fw, lat, lift = 0, bend = 0.14, low = true) => { const [x, y] = Figure.world(p, fw, side * lat); return { x, y, side, lift, bend, low }; };
      const swing = Math.sin(ref.step) * ref.stride * 0.2;
      if (a.inner && b.inner && line && Math.hypot(a.x - ref.x, a.y - ref.y) < 2.4 && Math.hypot(b.x - ref.x, b.y - ref.y) < 2.4) p.hands = [{ ...b.inner, side: -1 }, { ...a.inner, side: 1 }].map((h) => ({ x: h.x * 0.86, y: h.y - 0.03, side: h.side, lift: h.lift, bend: 0.3 }));
      else if (pose === 'count') { const beat = Math.max(0, Math.sin(count.t * TAU)) ** 2; p.dip = 0.1; p.hands = [hand(-1, 0.3, 0.62), hand(1, 0.55 + beat * 0.6, 0.4, beat, 0.4, false)]; }
      else if (pose === 'point') { const foe = men[1 - count.who], an = Math.atan2(foe.y - ref.y, foe.x - ref.x) - ref.face; p.hands = [hand(-1, 0.14, 0.72), { x: ref.x + Math.cos(ref.face + an) * 1.5, y: ref.y + Math.sin(ref.face + an) * 1.5, side: 1, lift: 0, bend: 0.1 }]; }
      else if (pose === 'warn') { const wag = Math.sin(this.now * 9) * 0.16, good = men[1 - halt.by], g = Math.hypot(good.x - ref.x, good.y - ref.y) || 1; p.hands = [{ x: ref.x + ((good.x - ref.x) / g) * 0.95, y: ref.y + ((good.y - ref.y) / g) * 0.95, side: -1, lift: 0, bend: 0.2 }, hand(1, 1.05, 0.1 + wag, 0.7, 0.3, false)]; }
      else if (pose === 'deduct') { const up = Math.sin(this.now * 5) * 0.08; p.hands = [hand(-1, 0.12, 0.72), hand(1, 0.9 + up, 0.5, 1.4, 0.2, false)]; }      // one finger to the judges
      else if (ref.part > 0 && !clinch) { const ax = Math.atan2(b.y - a.y, b.x - a.x), u = Math.sin(Math.min(1, ref.part) * Math.PI) * 0.5 + 0.75, L = Math.sin(ax - ref.face) < 0 ? 1 : -1; p.hands = [-1, 1].map((s) => ({ x: ref.x + Math.cos(ax) * s * L * u + Math.cos(ref.face) * 0.35, y: ref.y + Math.sin(ax) * s * L * u + Math.sin(ref.face) * 0.35, side: s, lift: 0.2, bend: 0.12 })); ref.part -= dt * 1.3; }      // "Break!"
      else if (pose === 'wave') { const w = Math.sin(this.modeT * 8); p.hands = [hand(-1, 0.85, 0.35 + w * 0.5, 0.6, 0.3, false), hand(1, 0.85, 0.35 + w * 0.5, 0.6, 0.3, false)]; }     // it's over
      else if (clinch && (o.mode === 'live' || o.mode === 'replay')) p.hands = Math.hypot(ref.x - (a.x + b.x) / 2, ref.y - (a.y + b.y) / 2) < 2.6 ? [hand(-1, 0.95, 0.5, 0, 0.3, false), hand(1, 0.95, 0.5, 0, 0.3, false)] : [hand(-1, 0.4, 0.55), hand(1, 0.4, 0.55)];
      else if (pose === 'behind' && ref.stride < 0.4) p.hands = [hand(-1, -0.5, 0.1, 0, 0.45), hand(1, -0.46, 0.12, 0, 0.45)];
      else if (pose === 'ready') p.hands = [hand(-1, 0.36, 0.52, 0, 0.22), hand(1, 0.36, 0.52, 0, 0.22)];
      else p.hands = [hand(-1, 0.12 + swing, 0.72), hand(1, 0.12 - swing, 0.72)];
      out.push(p);

      if (o.mode === 'rest' && !o.intro) men.forEach((man, i) => {
        // In through the ropes once he is close, out again when the whistle goes.
        const c = this.corner(i), face = Math.atan2(-c.y, -c.x), leave = bout.restT < 7, near = Math.hypot(man.x - c.x, man.y - c.y) < 4, q0 = this.act[i];
        q0.team = clamp((q0.team || 0) + (leave ? -dt * 0.6 : near ? dt * 0.75 : 0), 0, 1);
        const k = step(q0.team);
        if (k <= 0) return;
        this.seconds[i].forEach((s, n) => {
          const an = face + (n ? 0.62 : -0.5), r = n ? 1.35 : 1.15, ox = c.x - Math.cos(face - (n ? -0.5 : 0.5)) * 3, oy = c.y - Math.sin(face - (n ? -0.5 : 0.5)) * 3;
          const side = face + (n ? 1.5 : -1.5), via = Math.sin(k * Math.PI) * 1.1, x = lerp(ox, c.x + Math.cos(an) * r, k) + Math.cos(side) * via, y = lerp(oy, c.y + Math.sin(an) * r, k) + Math.sin(side) * via;
          const back = Math.atan2(man.y - y, man.x - x), work = k > 0.98 && man.sat ? Math.sin(this.now * (n ? 3 : 5) + i) * 0.08 : 0, moving = k < 0.98 ? 1 : 0;
          const q = { x, y, face: back, step: k * 14, stride: moving * 0.8, twist: 0, look: s.look, skin: s.look.skin, main: s.shirt, trim: '#111', kit: 'second', glove: 'bare', size: 0.14, lead: -1, walking: true };
          q.hands = [-1, 1].map((side2) => { const [hx, hy] = Figure.world(q, moving ? 0.4 : 0.62 + work * side2, side2 * (moving ? 0.5 : n ? 0.4 : 0.2)); return { x: hx, y: hy, side: side2, bend: 0.3 }; });
          out.push(q);
        });
      });
      return out;
    }
  }

  BX.RingView = RingView;
  BX.CORNER = CORNER;
})(globalThis);
