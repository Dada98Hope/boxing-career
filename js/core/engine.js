/* The bout engine. It knows nothing about the screen: it advances in fixed
   ticks and reports what happens as events. Top-down, text and instant modes
   all run this same code, so a seed gives the same fight in every mode.

     const bout = new BX.Bout({ a, b, rules, seed });
     bout.on(ev => ...);        // optional listener
     bout.step();               // one tick (1/30 s of fight time)
     bout.run();                // straight to the result
     bout.result                // null until it is over

   Distances are in feet, measured between the centres of the two heads. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { clamp, lerp, logistic, Injuries, Scoring } = BX;

  const TICK = 1 / 30;
  const MIN_GAP = 1.55;
  const hyp = (x, y) => Math.sqrt(x * x + y * y);              // far quicker than Math.hypot

  /* time: seconds to land at average speed; dmg: force; range: share of full reach */
  const PUNCH = {
    jab:       { name: 'jab',          hand: 0, time: 0.19, dmg: 0.95, range: 1.0,  acc: 0.10,  cost: 0.55 },
    cross:     { name: 'straight',     hand: 1, time: 0.25, dmg: 2.3,  range: 0.98, acc: -0.10, cost: 1.0 },
    leadHook:  { name: 'hook',         hand: 0, time: 0.25, dmg: 2.4,  range: 0.80, acc: -0.05, cost: 1.05 },
    overhand:  { name: 'overhand',     hand: 1, time: 0.31, dmg: 2.9,  range: 0.88, acc: -0.30, cost: 1.3 },
    leadUpper: { name: 'uppercut',     hand: 0, time: 0.27, dmg: 2.4,  range: 0.68, acc: -0.10, cost: 1.1 },
    rearUpper: { name: 'uppercut',     hand: 1, time: 0.29, dmg: 2.7,  range: 0.70, acc: -0.15, cost: 1.2 },
  };

  const newStats = () => ({ thrown: 0, landed: 0, jabT: 0, jabL: 0, powT: 0, powL: 0, bodyL: 0, force: 0, downs: 0, control: 0, late: 0, ded: 0 });
  const addStats = (t, r) => { for (const k in r) t[k] += r[k]; };

  class Corner {
    constructor(src, i, rng, rules) {
      this.i = i;
      this.src = src;
      this.name = src.name;
      this.last = src.name.split(' ').slice(-1)[0];
      this.southpaw = src.stance === 'Southpaw';
      // Everyone has good and bad nights.
      this.form = rng.gauss(0, 4);
      const a = (this.a = {});
      for (const k of BX.KEYS) a[k] = clamp(src.attr[k] + (k === 'aggression' ? 0 : this.form), 1, 99);

      const w = BX.WEIGHTS[src.weight];
      this.t = { ...BX.TEND, ...(BX.STYLES[src.style] || {}).t };
      // Fight-night weight: extra pounds are strength and ballast, at some cost in speed.
      this.m = BX.TEMPERS[src.temper] || BX.TEMPER0;        // temperament
      for (const k in this.m.a) a[k] = clamp(a[k] + this.m.a[k], 1, 99);
      this.t.early *= this.m.early; this.t.late *= this.m.late;
      this.mood = 1; this.warns = 0; this.points = 0;
      const sc = (this.scales = BX.Fighter.scales(src, rules.weighIn === 'same day')), big = sc.ratio - 1;
      const shift = (k, by) => (a[k] = clamp(a[k] + by, 1, 99));
      shift('strength', big * 130); shift('speed', big * -22); shift('footwork', big * -20); shift('stamina', big * -15);
      // A bad cut leaves the gas tank and the chin on the scales.
      shift('stamina', sc.drain * -17); shift('chin', sc.drain * -13); shift('body', sc.drain * -10); shift('recovery', sc.drain * -10); shift('speed', sc.drain * -4);
      this.height = src.height;
      const mass = sc.ratio ** 1.8;
      this.R = 3.45 * (1 + (src.reach / 185 - 1) * 0.6);   // full punching reach
      this.jabPow = Math.exp((a.strength * 0.35 + a.jab * 0.65 - 50) / 75) * w.power * mass;
      this.pow = Math.exp((a.strength * 0.55 + a.power * 0.45 - 50) / 62) * w.power * mass;
      this.chinCap = Math.exp((a.chin - 50) / 58) * mass;
      this.bodyCap = Math.exp((a.body - 50) / 55) * mass;
      this.grit = 1.45 - a.heart / 110;                    // heart: how little pain and fatigue take away
      this.gas = Math.exp((a.stamina - 50) / 75);

      // 0 = fights at the end of the jab, 1 = lives on the other man's chest
      this.press = clamp(0.5 + (a.aggression * 0.5 + a.inside * 0.35 + a.strength * 0.15 - a.jab * 0.4 - a.footwork * 0.45 - a.defense * 0.15) / 65 + this.t.press, 0, 1);

      this.x = this.y = this.px = this.py = this.vx = this.vy = 0;
      this.face = i ? Math.PI : 0;
      this.hands = [{ st: 'idle', t: 0, dur: 1 }, { st: 'idle', t: 0, dur: 1 }];
      this.queue = [];
      this.combo = 0;
      this.wait = 0;
      this.mode = 'out';
      this.modeT = rng.range(0.5, 2);
      this.circ = rng.chance(0.5) ? 1 : -1;

      this.en = 1; this.cap = 1;           // wind now, and the most he can get back to
      this.head = 0; this.bodyD = 0;       // accumulated punishment
      this.daze = 0; this.hurt = false;    // short-term: legs and senses
      this.heat = 0;                       // unanswered punishment, what the referee watches
      this.counterT = 0; this.counterEdge = 0;
      this.swell = { L: 0, R: 0 }; this.cuts = []; this.breaks = {};
      this.marks = {}; this.noseBleed = 0;
      this.vision = 1; this.bleed = 0;
      this.down = false; this.kdRound = 0; this.kdTotal = 0;
      this.urgency = 0;
      this.rd = newStats(); this.rounds = []; this.tot = newStats();
    }
    /* Which physical hand is the lead (0) or rear (1)? */
    handSide(h) { return (h === 0) !== this.southpaw ? 'handL' : 'handR'; }
    get busy() { return this.hands[0].st === 'out' || this.hands[1].st === 'out'; }
    /* A skill as it is right now. tired/hurt: how many points full fatigue or a full daze costs. */
    now(key, tired, hurt) { return this.a[key] - ((1 - this.en) * tired + Math.min(1, this.daze) * hurt) * this.grit; }
  }

  class Bout {
    constructor({ a, b, rules, seed }) {
      this.rng = new BX.RNG(seed ?? 1);
      rules = this.rules = BX.Rules.resolve(rules, a.weight);
      this.ref = BX.pickReferee(this.rng, rules.referee);
      this.f = [new Corner(a, 0, this.rng, rules), new Corner(b, 1, this.rng, rules)];
      // Size is relative: the shorter-armed man has to come in, the longer one wants to stay out.
      const [p, q] = this.f, arms = (p.src.reach - q.src.reach) * 0.007;
      p.press = clamp(p.press - arms, 0, 1); q.press = clamp(q.press + arms, 0, 1);
      this.panel = Scoring.makePanel(this.rng, rules, this.ref);
      this.refLimit = this.ref.fuse;
      this.docLimit = { strict: 0.75, normal: 1.0, lenient: 1.4 }[rules.doctor];
      this.half = rules.ring / 2 - 0.9;
      this.round = 0; this.t = 0; this.clock = 0; this.ticks = 0;
      this.phase = 'intro';
      this.clinch = null; this.count = null; this.result = null;
      this.listeners = [];
      this.resetPositions(true);
    }

    on(fn) { this.listeners.push(fn); return this; }
    emit(ev) {
      ev.round = this.round; ev.time = this.elapsed;
      for (const fn of this.listeners) fn(ev, this);
    }
    get square() { return this.rules.shape === 'square'; }
    get elapsed() { return Math.max(0, this.rules.roundTime - this.clock); }

    run() { while (!this.result) this.step(); return this.result; }

    step() {
      if (this.result) return;
      this.ticks++;
      for (const f of this.f) { f.px = f.x; f.py = f.y; }
      if (this.phase === 'intro') this.startRound();
      else if (this.phase === 'rest') { if ((this.restT -= TICK) <= 0) this.startRound(); }
      else if (this.phase === 'count') this.countTick();
      else this.fightTick();
    }

    /* The minute's rest uses no dice, so a viewer may cut it short safely. */
    skipRest() { if (this.phase === 'rest') this.restT = 0; }

    resetPositions(corners) {
      const d = corners ? this.half * (this.square ? 0.95 : 0.92) : 3;
      const k = corners && this.square ? 1 : 0;
      for (const f of this.f) {
        const s = f.i ? 1 : -1;
        f.x = f.px = s * d; f.y = f.py = s * d * k;
        f.vx = f.vy = 0;
        f.face = Math.atan2(-f.y, -f.x);
        f.hands.forEach((h) => (h.st = 'idle'));
        f.queue.length = 0;
      }
    }

    startRound() {
      this.round++;
      this.clock = this.rules.roundTime;
      this.phase = 'fight';
      this.clinch = null;
      this.resetPositions(true);
      const lead = this.round > 1 ? Scoring.margin(this.panel) : 0;
      const left = this.rules.rounds - this.round + 1;
      for (const f of this.f) {
        f.rd = newStats(); f.kdRound = 0; f.heat = 0; f.mode = 'out'; f.modeT = 0.5;
        // A smart fighter knows when he is behind and running out of rounds.
        const behind = f.i ? lead : -lead;
        f.urgency = behind > 0 ? clamp((behind / (left * 2)) * (f.a.iq / 70), 0, 1) : 0;
        f.mood = behind > 0.9 ? f.m.behind : behind < -0.9 ? f.m.ahead : 1;
      }
      this.emit({ type: 'roundStart' });
    }

    /* ---------------- fight ---------------- */

    fightTick() {
      this.clock -= TICK;
      this.t += TICK;
      const [a, b] = this.ticks % 2 ? this.f : [this.f[1], this.f[0]];
      if (this.ticks % 30 === 0) { this.character(a, b); this.character(b, a); if (this.phase !== 'fight') return; }
      for (const f of this.f) this.vitals(f);

      if (this.clinch) this.clinchTick(a, b);
      else {
        this.move(a, b); this.move(b, a);
        this.collide(a, b);
        this.think(a, b); this.think(b, a);
        this.maybeClinch(a, b);
      }
      this.updateHands(a, b);
      if (this.phase !== 'fight') return;
      this.updateHands(b, a);
      if (this.phase !== 'fight') return;
      if (this.clock <= 0) this.endRound();
    }

    vitals(f) {
      const rec = f.a.recovery / 100;
      f.en = Math.min(f.cap, f.en + TICK * (0.0045 + 0.006 * rec) * (f.breaks.nose ? 0.85 : 1) * (f.breaks.ribs ? 0.85 : 1));
      f.daze = Math.max(0, f.daze - TICK * (0.03 + 0.055 * rec + f.daze * 0.06));
      if (f.daze < 0.15) f.hurt = false;                   // announced once per crisis
      f.heat = Math.max(0, f.heat - TICK * 1.1);
      f.counterT = Math.max(0, f.counterT - TICK);
      f.wait = Math.max(0, f.wait - TICK);
      if (f.cuts.length) for (const c of f.cuts) {
        c.bleed = Math.max(0.04, c.bleed - TICK * (0.0045 - 0.001 * c.sev));
        c.run = Math.min(1, c.run + TICK * c.bleed * c.sev * 0.022);     // blood on the face, until it is wiped
      }
      f.noseBleed = Math.max(0, f.noseBleed - TICK * 0.003);
      if (this.ticks % 15 === 0) { f.vision = Injuries.vision(f); f.bleed = Injuries.bleeding(f); }
    }

    spend(f, cost) {
      const c = (cost * (1 + f.bodyD * 0.006)) / f.gas;
      f.en = Math.max(0.05, f.en - c);
      f.cap = Math.max(0.25, f.cap - c * 0.036);
    }

    gap() { return hyp(this.f[0].x - this.f[1].x, this.f[0].y - this.f[1].y); }

    /* How fast f is walking toward o, 0 to 1. */
    closing(f, o) {
      const dx = o.x - f.x, dy = o.y - f.y;
      return clamp((f.vx * dx + f.vy * dy) / (hyp(dx, dy) || 1) / 5, 0, 1);
    }

    /* How close to the ropes: 0 centre, 1 on them. */
    edge(f) {
      const x = Math.abs(f.x), y = Math.abs(f.y);
      if (this.square) return Math.max(x, y) / this.half;
      if (this.rules.shape === 'circle') return hyp(x, y) / this.half;
      return Math.max(x, y, (x + y) * Math.SQRT1_2) / this.half;                       // octagon
    }

    move(f, o) {
      const dx = o.x - f.x, dy = o.y - f.y, d = hyp(dx, dy) || 0.01;
      const ux = dx / d, uy = dy / d;
      const legs = (f.now('footwork', 25, 40) * 0.6 + f.now('speed', 25, 40) * 0.4) / 100;
      let speed = 2.6 + 5 * Math.max(0, legs) - f.bodyD * 0.008;

      let want, lateral = 0.55;
      if (f.mode === 'engage') want = lerp(f.R * 0.95, 1.9, f.press);
      else if (f.mode === 'finish') want = 2.2;
      else if (f.mode === 'survive') { want = o.R + 1.8; lateral = 0.8; }
      else { want = lerp(o.R + 0.75, o.R + 0.1, f.press); lateral = 0.75; }

      lateral *= f.t.lateral;
      let radial = clamp((d - want) * 2.2, -1, 1);
      if (radial < 0) speed *= 0.72 + f.a.footwork / 450;                       // slower going backwards
      if (f.busy) { lateral *= 0.3; radial = Math.max(radial, d > f.R * 0.9 ? 0.6 : -0.2); }

      if (this.rng.chance(TICK * 0.35)) f.circ = -f.circ;
      const edge = this.edge(f);
      let ix = 0, iy = 0;
      if (edge > 0.72) {                                   // slide off the ropes
        const r = hyp(f.x, f.y) || 1, out = (edge - 0.72) * 3.2 * (1 - f.t.rope * 0.75);
        ix = (-f.x / r) * out; iy = (-f.y / r) * out;
        const side = -uy * -f.x + ux * -f.y;               // circle toward open canvas
        if (Math.abs(side) > 0.5) f.circ = Math.sign(side);
        lateral = 1 - f.t.rope * 0.6;
      }
      let wx = ux * radial - uy * f.circ * lateral + ix;
      let wy = uy * radial + ux * f.circ * lateral + iy;
      const wl = hyp(wx, wy);
      if (wl > 1) { wx /= wl; wy /= wl; }
      const k = Math.min(1, TICK * 7);
      f.vx += (wx * speed - f.vx) * k;
      f.vy += (wy * speed - f.vy) * k;
      f.x += f.vx * TICK; f.y += f.vy * TICK;
      this.spend(f, hyp(f.vx, f.vy) * TICK * 0.00075 * (1.4 - f.a.footwork / 125));
      this.keepInside(f);

      let turn = Math.atan2(dy, dx) - f.face;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      f.face += turn * Math.min(1, TICK * (f.daze > 0.6 ? 5 : 14));
      if (edge < this.edge(o) - 0.12) f.rd.control += TICK; // ring generalship
    }

    keepInside(f) {
      if (!this.square) {
        const e = this.edge(f);
        if (e > 1) { f.x /= e; f.y /= e; }
      } else {
        f.x = clamp(f.x, -this.half, this.half);
        f.y = clamp(f.y, -this.half, this.half);
      }
    }

    collide(a, b) {
      const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 0.01;
      if (d >= MIN_GAP) return;
      // The stronger man gives less ground.
      const sa = a.a.strength / (a.a.strength + b.a.strength), push = MIN_GAP - d;
      a.x -= (dx / d) * push * (1 - sa); a.y -= (dy / d) * push * (1 - sa);
      b.x += (dx / d) * push * sa; b.y += (dy / d) * push * sa;
      this.keepInside(a); this.keepInside(b);
    }

    /* Once a second: does his temperament get the better of him? */
    character(f, o) {
      const { rng } = this, d = this.gap(), roll = rng.next(), kindRoll = rng.next(), sees = rng.next();
      if (d > 3.4 && f.daze < 0.15 && f.mood >= 0.88 && roll < f.m.taunt * 0.011) {
        this.emit({ type: 'taunt', by: f.i, style: Math.floor(kindRoll * 4) });
        if (sees < 0.5) { o.mode = 'engage'; o.modeT = 1.5; }          // it works half the time
        return;
      }
      if (d > 2.9 || f.down || o.down || roll > (0.03 + f.m.dirty) * (this.clinch ? 0.03 : 0.009)) return;
      const kind = kindRoll < 0.35 ? 'low blow' : kindRoll < 0.6 ? 'holding and hitting' : kindRoll < 0.8 ? 'rabbit punch' : 'headbutt';
      if (kind === 'low blow') { o.en = Math.max(0.05, o.en - 0.05); o.bodyD += 1.5; }
      else if (kind === 'rabbit punch') o.daze = Math.min(1.6, o.daze + 0.12);
      else if (kind === 'headbutt') Injuries.butt(this, o);
      let call = 'missed';
      if (sees < this.ref.eye) {
        call = ++f.warns > this.ref.patience ? 'point' : 'warning';
        if (call === 'point') { f.warns = 0; f.rd.ded++; f.points++; }
      }
      this.emit({ type: 'foul', by: f.i, kind, call });
      if (f.points >= 3) this.finish(o.i, 'DQ', 'Disqualified for repeated fouls');
    }

    /* ---------------- decisions ---------------- */

    think(f, o) {
      const { rng } = this;
      const drive = clamp(f.a.aggression / 100 + f.urgency * 0.4, 0, 1.2);
      if ((f.modeT -= TICK) <= 0) this.pickMode(f, o, drive);
      if (f.busy || f.wait > 0) return;
      const d = this.gap();

      if (f.counterT > 0 && d < f.R + 0.2) {               // punish the miss
        f.counterEdge = 1;
        f.counterT = 0;
        f.queue.length = 0;
        this.buildCombo(f, o, d, drive);
        this.startPunch(f, f.queue.shift());
        return;
      }
      if (f.queue.length) {
        if (d < f.R + 0.5) this.startPunch(f, f.queue.shift());
        else f.queue.length = 0;
        return;
      }
      if (d > f.R + 0.3) return;

      let rate = 0.23 * Math.exp((f.a.workRate - 50) / 58) * (0.35 + 0.65 * f.en);
      if (f.mode === 'out') rate *= 0.4;
      if (f.mode === 'finish') rate *= 1.9 * (f.m.finish || 1);
      if (f.mode === 'survive') rate *= 0.3;
      if (f.daze > 0.7) rate *= 0.4;
      // Clever fighters ration themselves; the rest just run out.
      if (f.en < 0.5) rate *= 1 - (f.a.iq / 100) * 0.35;
      const done = this.rules.rounds > 1 ? (this.round - 1) / (this.rules.rounds - 1) : 0;
      rate *= f.mood * f.t.pace * lerp(f.t.early, f.t.late, done) * (this.clock < 30 ? f.t.steal : 1);
      rate *= 1 + f.urgency * 0.4;
      if (rng.chance(rate * TICK)) {
        this.buildCombo(f, o, d, drive);
        this.startPunch(f, f.queue.shift());
      }
    }

    pickMode(f, o, drive) {
      const { rng } = this, iq = f.a.iq / 100;
      if (f.daze > 0.4) {
        const brawl = clamp(drive * 0.6 + f.a.heart / 250 - iq * 0.5 + f.m.hurt, 0.03, 0.85);
        f.mode = rng.chance(brawl) ? 'engage' : 'survive';
        f.modeT = 1;
      } else if (o.daze > 0.4 && rng.chance(0.35 + drive * 0.45 + iq * 0.2)) {
        f.mode = 'finish'; f.modeT = 1.2;
      } else if (f.mode === 'out') {
        f.mode = 'engage';
        f.modeT = rng.range(0.7, 1.6) + f.press * 2;
      } else {
        f.mode = 'out';
        const pace = Math.exp((f.a.workRate - 50) / 90) * (0.5 + 0.5 * f.en) * (0.75 + drive * 0.5);
        f.modeT = rng.range(0.4, 2.2) / pace;
      }
    }

    buildCombo(f, o, d, drive) {
      const { rng } = this, a = f.a, iq = a.iq / 100;
      const more = clamp(0.08 + a.workRate / 280 + a.speed / 700 + (f.mode === 'finish' ? 0.2 : 0) + f.t.combo - (1 - f.en) * 0.25, 0.05, 0.75);
      let n = 1;
      while (n < 6 && rng.chance(more)) n++;

      // Target choice: a smart fighter goes downstairs on a tight guard or a softened body.
      const soft = clamp(o.bodyD / 150 + (o.a.defense - 50) / 300, -0.2, 0.35);
      let bodyShare = clamp(0.2 + soft * iq + (f.press - 0.5) * 0.1 + f.t.body + clamp(o.height - f.height, -20, 20) * 0.004, 0.03, 0.72);
      if (o.daze > 0.4) bodyShare *= 0.5;

      const big = Math.exp((a.power - a.jab) / 55) * (0.6 + drive * 0.7) * (f.mode === 'finish' ? 1.8 : 1);
      const ok = (p) => (d <= f.R * PUNCH[p].range + 0.35 ? 1 : 0.04);
      for (let i = 0; i < n; i++) {
        const prev = i ? f.queue[i - 1].p : null;
        const w = [];
        for (const p in PUNCH) {
          const P = PUNCH[p];
          let v = p === 'jab' ? (i === 0 ? 2.6 : 0.7) * (d < 2.3 ? 0.35 : 1) * f.t.jab
            : p === 'cross' ? 0.85 * big * (d < 2.1 ? 0.5 : 1) * f.t.straight
            : p === 'leadHook' ? 0.8 * big * f.t.hook
            : p === 'overhand' ? 0.22 * big * (0.5 + drive) * f.t.over
            : 0.45 * big * f.t.upper;
          v *= ok(p);
          if (prev && PUNCH[prev].hand === P.hand) v *= 0.3;
          if (f.breaks[f.handSide(P.hand)]) v *= 0.2;
          w.push([p, v]);
        }
        const p = rng.weighted(w);
        f.queue.push({ p, body: p !== 'overhand' && rng.chance(bodyShare * (p === 'jab' ? 0.45 : 1)) });
      }
      f.combo = 0;
    }

    startPunch(f, q) {
      const P = PUNCH[q.p], h = f.hands[P.hand];
      h.st = 'out'; h.t = 0; h.p = q.p; h.body = q.body;
      h.dur = P.time * (1.32 - f.now('speed', 20, 30) / 155);
      h.counter = f.counterEdge; f.counterEdge = 0;
    }

    updateHands(f, o) {
      for (const h of f.hands) {
        if (h.st === 'idle') continue;
        h.t += TICK;
        if (h.t < h.dur) continue;
        if (h.st === 'out') {
          h.st = 'back'; h.t = 0; h.dur = 0.2;
          f.wait = 0.03 + (1 - f.a.speed / 100) * 0.09;
          this.land(f, o, h);
          if (this.phase !== 'fight') return;
        } else h.st = 'idle';
      }
    }

    /* ---------------- a punch arrives ---------------- */

    land(f, o, h) {
      const { rng, rules } = this, P = PUNCH[h.p], d = this.gap();
      const jab = h.p === 'jab', inside = clamp((3 - d) / 1, 0, 1);
      const ev = { type: 'punch', by: f.i, p: h.p, name: P.name, hand: P.hand, body: h.body, counter: !!h.counter, clinch: !!this.clinch, F: 0 };

      f.rd.thrown++; f.rd[jab ? 'jabT' : 'powT']++;
      this.spend(f, P.cost * 0.0165);
      const combo = f.combo++;

      if (d > f.R * P.range + 0.3) return this.missed(f, o, ev, 'short');

      const skill = jab
        ? f.now('jab', 14, 30) * 0.55 + f.now('speed', 14, 20) * 0.25 + f.a.iq * 0.2
        : f.now('power', 14, 30) * 0.45 + f.now('speed', 14, 20) * 0.3 + f.a.iq * 0.25;
      const att = lerp(skill, f.now('inside', 14, 30), inside * 0.55);
      const guard = o.now('defense', 18, 45) * 0.48 + o.now('reflexes', 18, 45) * 0.26 + o.now('footwork', 18, 45) * 0.12 + o.a.iq * 0.14;
      const def = lerp(guard, o.now('inside', 14, 35), inside * 0.45);

      // Height, per 10 cm: the taller man hits down the pipe at range and his head is far away.
      // Up close it turns round: the shorter man is under the punches, with the body in front of him.
      const tall = clamp((f.height - o.height) / 10, -2, 2);
      const lofty = h.body ? tall * -0.1 : tall * (0.1 - 0.17 * inside);
      const x = -1.0 + lofty + (att - def) / 33 + P.acc
        + Math.min(combo, 3) * 0.09
        + (h.counter ? 0.35 + f.a.counter / 170 : 0)
        + (o.busy ? 0.25 : 0)
        + this.closing(o, f) * 0.5                         // walking onto it
        + (o.press - 0.5) * 0.65                           // pressure fighters are there to be hit
        + (this.edge(o) > 0.93 ? 0.22 - o.t.rope * 0.4 : 0)
        + (1 - o.vision) * 1.6 - (1 - f.vision) * 0.9
        + rules.cover * 0.4;

      if (!rng.chance(logistic(x))) {
        const slip = clamp(0.2 + (o.now('reflexes', 25, 50) * 0.6 + o.now('footwork', 25, 50) * 0.4 - 50) / 130 + rules.cover * 0.5, 0.05, 0.75);
        if (rng.chance(slip)) return this.missed(f, o, ev, 'slip');
        // Blocked: something still gets through.
        const F = this.force(f, h, P, 0.7) * rules.chip;
        ev.F = F;
        if (h.body) o.bodyD += (F * 0.2) / o.bodyCap; else o.head += (F * 0.2) / o.chinCap;
        if (!h.body && !jab) Injuries.handStress(this, f, P.hand, F * 2.5);
        if (rng.chance(0.1 + o.a.counter / 500)) this.openCounter(o);
        ev.res = 'block';
        this.emit(ev);
        return;
      }

      // Landed. Most are partial; a few are flush.
      let q = 0.45 + 0.75 * rng.next() ** 1.5;
      const flush = 0.05 + (att - def) / 900 + (h.counter ? 0.06 + f.a.counter / 900 : 0) + (o.daze > 0.4 ? 0.05 : 0);
      if (rng.chance(flush)) q = rng.range(1.4, 2.2);
      if (h.counter) q *= 1.08 + f.a.counter / 450;
      const F = this.force(f, h, P, q);
      ev.F = F; ev.res = q >= 0.85 ? 'clean' : 'glance'; ev.flush = q >= 1.4;

      f.rd.landed++; f.rd[jab ? 'jabL' : 'powL']++; f.rd.force += F;
      if (this.clock < 30) f.rd.late++;
      if (h.body) f.rd.bodyL++;
      f.heat = Math.max(0, f.heat - 2.5);                  // he is fighting back
      this.emit(ev);

      if (h.body) this.bodyShot(f, o, F, ev);
      else this.headShot(f, o, F, ev, h);
    }

    force(f, h, P, q) {
      const base = P.dmg * (h.p === 'jab' ? f.jabPow : f.pow) * q * this.rules.dmg;
      return base * (0.58 + 0.42 * f.en) * (1 - Math.min(1, f.daze) * 0.25)
        * (f.breaks[f.handSide(P.hand)] ? 0.45 : 1) * (this.clinch ? 0.6 : 1);
    }

    missed(f, o, ev, res) {
      ev.res = res;
      this.spend(f, 0.003);
      this.emit(ev);
      if (res === 'slip' || this.rng.chance(0.3)) this.openCounter(o);
    }

    openCounter(o) {
      const p = 0.02 + ((o.a.counter * 0.65 + o.now('reflexes', 25, 60) * 0.35) / 100) ** 2 * 0.34 * o.t.counter;
      if (o.daze < 0.6 && this.rng.chance(p)) o.counterT = 0.35;
    }

    headShot(f, o, F, ev, h) {
      const { rng } = this;
      const side = (P => (f.handSide(P.hand) === 'handR' ? 'L' : 'R'))(PUNCH[h.p]);
      const x = (F / o.chinCap) * (o.breaks.jaw ? 1.25 : 1);
      Injuries.headHit(this, o, F, side, h.p);
      Injuries.handStress(this, f, PUNCH[h.p].hand, F);

      o.head += x * 0.26;
      o.heat += x * (o.daze > 0.35 ? 1.15 : 0.5);
      if (F > 3) o.queue.length = 0;
      // How hard it really hits him: worn, hurt or exhausted men feel more.
      const felt = x * (1 + o.head * 0.0075 + Math.min(1.2, o.daze) * 0.55 + (1 - o.en) * 0.35);
      o.daze = Math.min(1.6, o.daze + Math.max(0, felt - 2.1) * 0.115);

      const pDown = logistic((felt - 8.6) / 0.85);
      if (felt > 3.2 && rng.chance(pDown)) return this.knockdown(f, o, felt, false, ev);
      if (!o.hurt && o.daze >= 0.45) { o.hurt = true; this.emit({ type: 'hurt', who: o.i }); }
      this.refereeLook(f, o);
    }

    bodyShot(f, o, F, ev) {
      const { rng } = this;
      Injuries.bodyHit(this, o, F);
      const x = (F / o.bodyCap) * (o.breaks.ribs ? 1.4 : 1);
      o.bodyD += x * 0.42;
      o.heat += x * 0.3;
      o.en = Math.max(0.05, o.en - x * 0.007);
      o.cap = Math.max(0.25, o.cap - x * 0.0017);
      const felt = x * (1 + o.bodyD * 0.009 + (1 - o.en) * 0.4);
      if (felt > 4 && rng.chance(logistic((felt - 10.2) / 0.9))) return this.knockdown(f, o, felt, true, ev);
      this.refereeLook(f, o);
    }

    refereeLook(f, o) {
      if (o.daze > 0.6 && o.heat > this.refLimit) this.finish(f.i, 'TKO', 'Referee stoppage');
      else if (o.heat > 5 && this.rng.chance(0.03)) this.doctorLook(o, false);
    }

    /* ---------------- knockdowns and the count ---------------- */

    knockdown(f, o, felt, body, ev) {
      const { rng, rules } = this;
      o.rd.downs++; o.kdRound++; o.kdTotal++;
      o.down = true;
      const severity = (felt - 5) / 5 * rng.range(0.55, 1.35);
      const fresh = o.kdTotal === 1 && o.head < 32;
      this.phase = 'count';
      this.clinch = null;
      for (const c of this.f) { c.hands.forEach((h) => (h.st = 'idle')); c.queue.length = 0; c.vx = c.vy = 0; c.counterT = 0; }

      const riseAt = 3 + severity * 4.6 - (o.a.heart - 50) * 0.04 - (o.a.recovery - 50) * 0.025
        + o.head * 0.026 + (o.kdTotal - 1) * 0.5 + rng.gauss(0, 1.1);
      const out = !body && severity > 1.32;
      this.count = { who: o.i, by: f.i, t: -1.2, n: 0, severity, riseAt: Math.max(1.5, riseAt), out, body, fresh };
      this.emit({ type: 'knockdown', who: o.i, by: f.i, p: ev.p, name: ev.name, body, counter: ev.counter, severity, out, num: o.kdRound });
      if (rules.knockdownRule && o.kdRound >= rules.knockdownRule && !out) {
        this.finish(f.i, 'TKO', `${['', 'One', 'Two', 'Three', 'Four'][rules.knockdownRule]}-knockdown rule`);
      }
    }

    countTick() {
      const c = this.count, o = this.f[c.who], f = this.f[c.by];
      this.clock = Math.max(0, this.clock - TICK);
      this.t += TICK;
      // The other man goes to a neutral corner.
      const s = this.half * (this.square ? 0.93 : 0.9), cx = o.x > 0 ? -s : s, cy = !this.square ? 0 : o.y > 0 ? s : -s;
      const dx = cx - f.x, dy = cy - f.y, d = hyp(dx, dy);
      if (d > 0.2) { f.x += (dx / d) * 6 * TICK; f.y += (dy / d) * 6 * TICK; }
      f.en = Math.min(f.cap, f.en + TICK * 0.012);

      c.t += TICK;
      if (c.out && c.t > 0.6) {
        return this.finish(c.by, 'KO', c.fresh ? 'Flash knockout' : 'Out cold, no count needed');
      }
      const n = Math.floor(c.t);
      if (n <= c.n || n < 1) return;
      c.n = n;
      this.emit({ type: 'count', n, who: c.who });
      if (o.down && n >= c.riseAt) {
        if (n < 10) { o.down = false; this.emit({ type: 'rise', who: c.who, n }); }
      }
      if (n >= 10) return this.finish(c.by, 'KO', c.body ? 'Counted out from a body shot' : 'Counted out');
      if (o.down || n < 8) return;

      // Mandatory eight, then the referee looks into his eyes.
      o.daze = c.body ? 0.25 : clamp(0.25 + c.severity * 0.5 - (o.a.recovery - 50) * 0.003, 0.15, 1.3);
      if (c.body) { o.en *= 0.7; o.cap = Math.max(0.25, o.cap - 0.05); }
      o.heat = 0;
      const shape = o.daze + o.head * 0.004 + (o.kdRound - 1) * 0.2 - o.a.heart * 0.002 + this.rng.gauss(0, 0.08);
      const allow = 0.72 + ((this.ref.fuse - 7) / 7) * 0.43;
      const rng2 = this.rng.next();
      if (shape > allow) return this.finish(c.by, 'TKO', 'Referee waves it off after the count');
      this.count = null;
      this.phase = 'fight';
      if (rng2 < o.m.rage) { o.mode = 'engage'; o.modeT = 3; } else { o.mode = 'survive'; o.modeT = 1.5; }
      this.emit({ type: 'resume', who: c.who });
      if (this.clock <= 0) this.endRound();
    }

    /* ---------------- clinch ---------------- */

    maybeClinch(a, b) {
      const d = this.gap();
      if (d > 2.3) return;
      let rate = 0;
      for (const [f, o] of [[a, b], [b, a]]) {
        let r = 0.03 + Math.max(0, f.now('strength', 0, 0) * 0.5 - f.a.inside * 0.5) / 900 + Math.max(0, 0.45 - f.en) * 0.35;
        if (f.daze > 0.35) r += 0.35 + f.a.iq / 130;
        r += Math.max(0, o.a.inside - f.a.inside) / 500;
        r *= f.t.clinch;
        rate += r;
        f.holdW = r;
      }
      if (!this.rng.chance(rate * TICK)) return;
      const by = this.rng.chance(a.holdW / (a.holdW + b.holdW)) ? a : b;
      this.clinch = { t: this.rng.range(1.3, 3) * this.ref.hold * (this.rules.bare ? 1.5 : 1), by: by.i };
      for (const f of this.f) { f.queue.length = 0; f.vx = f.vy = 0; f.heat = Math.max(0, f.heat - 3); f.counterT = 0; }
      this.emit({ type: 'clinch', by: by.i });
    }

    clinchTick(a, b) {
      const c = this.clinch;
      const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 0.01, pull = (d - MIN_GAP) * 0.2;
      a.x += (dx / d) * pull; a.y += (dy / d) * pull;
      b.x -= (dx / d) * pull; b.y -= (dy / d) * pull;
      // Leaning on a man is work for him and rest for you.
      const edge = (a.a.strength + a.a.inside - b.a.strength - b.a.inside) / 100;
      a.en = clamp(a.en + TICK * (0.006 + edge * 0.01), 0.05, a.cap);
      b.en = clamp(b.en + TICK * (0.006 - edge * 0.01), 0.05, b.cap);
      const wa = a.a.inside * 0.7 + a.a.strength * 0.3, wb = b.a.inside * 0.7 + b.a.strength * 0.3;
      if (this.rng.chance(this.rules.clinchWork * TICK)) {
        const f = this.rng.chance(wa ** 2 / (wa ** 2 + wb ** 2)) ? a : b;
        if (!f.busy) this.startPunch(f, { p: this.rng.pick(['leadHook', 'rearUpper', 'leadUpper']), body: this.rng.chance(0.4) });
      }
      if ((c.t -= TICK) > 0 || a.busy || b.busy) return;
      this.clinch = null;
      for (const [f, s] of [[a, -1], [b, 1]]) {
        f.vx = (dx / d) * s * 9; f.vy = (dy / d) * s * 9;
        f.mode = 'out'; f.modeT = this.rng.range(0.6, 1.4); f.wait = 0.5;
      }
      this.emit({ type: 'break' });
    }

    /* ---------------- between rounds ---------------- */

    endRound() {
      const [a, b] = this.f;
      this.clock = 0;
      Scoring.scoreRound(this.rng, this.panel, a.rd, b.rd);
      for (const f of this.f) { f.rounds.push(f.rd); addStats(f.tot, f.rd); }
      this.emit({ type: 'roundEnd', stats: [a.rd, b.rd], cards: this.panel.map((j) => j.card[this.round - 1]) });
      if (this.round >= this.rules.rounds) {
        const r = Scoring.decide(this.panel);
        return this.finish(r.winner, r.method, r.detail);
      }
      for (const f of this.f) {
        f.en = Math.min(f.cap, f.en);
        const rec = f.a.recovery / 100, rest = this.rules.restTime / 60;
        f.cap = Math.min(1, f.cap + 0.018 * rec * rest);
        f.en += (f.cap - f.en) * clamp((0.55 + 0.4 * rec) * rest, 0, 1);
        f.daze = Math.max(0, f.daze - (0.35 + 0.6 * rec) * rest);
        f.head *= 1 - 0.04 * rec * rest;
        f.bodyD *= 1 - 0.07 * rec * rest;
        Injuries.cutman(f);
        f.down = false;
      }
      this.phase = 'rest';
      this.restT = this.rules.restTime;
      for (const f of this.f) for (const c of f.cuts) c.run = 0;     // face washed; the viewer fades it
      this.resetPositions(true);
      for (const f of this.f) {
        this.doctorLook(f, true);
        if (this.result) return;
        this.cornerLook(f);
        if (this.result) return;
      }
    }

    doctorLook(f, atRest) {
      const risk = Injuries.medicalRisk(f, this.rules.bare);
      if (risk < this.docLimit * 0.7) return;
      const stop = risk + this.rng.gauss(0, 0.09) > this.docLimit;
      if (!stop && !atRest) return;
      this.emit({ type: 'doctor', who: f.i, stop });
      if (stop) this.finish(1 - f.i, 'TKO', 'Doctor stoppage');
    }

    /* A good corner saves a beaten man from himself. */
    cornerLook(f) {
      if (this.round < 3) return;
      const m = Scoring.margin(this.panel) * (f.i ? 1 : -1);          // points behind
      const x = f.head * 0.03 + m * 0.18 + f.kdTotal * 0.25 + (1 - f.cap) * 1.2 - f.a.heart * 0.022;
      if (m > 2 && this.rng.chance(logistic((x - 3.6) * 2.5) * 0.3)) this.finish(1 - f.i, 'RTD', 'Corner retirement');
    }

    finish(winner, method, detail) {
      const open = this.f[0].rounds.length < this.round;               // stopped mid-round
      if (open) for (const f of this.f) { f.rounds.push(f.rd); addStats(f.tot, f.rd); }
      const early = ['KO', 'TKO', 'RTD', 'DQ'].includes(method);
      this.phase = 'over';
      this.result = {
        winner, method, detail, early,
        round: this.round, time: Math.round(this.elapsed),
        referee: this.ref.name,
        cards: this.panel.map((j) => ({ name: j.name, desc: j.desc, rounds: j.card, total: Scoring.totals(j) })),
        corners: this.f.map((f) => {
          const beaten = early && winner !== f.i;
          return {
            name: f.name, stats: f.tot, rounds: f.rounds, knockdowns: f.kdTotal, trauma: f.head, stopped: beaten,
            energy: f.en, injuries: Injuries.report(f, beaten && method === 'KO' && !detail.includes('body')),
          };
        }),
      };
      this.emit({ type: 'result', result: this.result });
    }
  }

  BX.PUNCH = PUNCH;
  BX.TICK = TICK;
  BX.Bout = Bout;
})(globalThis);
