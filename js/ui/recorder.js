/* Keeps the last few seconds of the fight and saves a clip when something
   happens. Replays show these frames, so they are exactly what took place. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const BEFORE = 66, AFTER = 40, AFTER_KD = 78;

  class Recorder {
    constructor(bout) {
      this.bout = bout; this.buf = []; this.evs = []; this.open = null; this.clips = [];
      bout.on((ev) => this.event(ev));
    }

    /* Call after every engine step. */
    tick() {
      const b = this.bout;
      if (b.phase === 'rest' || b.phase === 'intro') { this.close(); this.buf.length = 0; this.evs = []; return; }
      const frame = {
        clock: b.clock, round: b.round, t: b.t, phase: b.phase, clinch: b.clinch ? { ...b.clinch } : null, halt: b.halt ? { ...b.halt } : null, evs: this.evs,
        count: b.count ? { ...b.count } : null,
        f: b.f.map((f) => ({ x: f.x, y: f.y, face: f.face, down: f.down, daze: f.daze, en: f.en, mode: f.mode, act: f.act ? { ...f.act } : null, butt: f.butt ? { ...f.butt } : null, sore: f.sore, gl: f.gl, hands: f.hands.map((h) => ({ st: h.st, t: h.t, dur: h.dur, p: h.p, body: h.body, foul: h.foul, fake: h.fake })) })),
      };
      this.evs = [];
      this.buf.push(frame);
      if (this.buf.length > BEFORE) this.buf.shift();
      if (this.open) { this.open.frames.push(frame); if (--this.open.left <= 0) this.close(); }
      if (b.result) this.close();
    }

    event(ev) {
      if (['punch', 'taunt', 'knockdown', 'hurt', 'foul', 'clinch', 'break', 'halt'].includes(ev.type) || ev.kind === 'tooth') this.evs.push(ev);
      const F = this.bout.f, n = (i) => F[i].last;
      let score = 0, label = '';
      if (ev.type === 'punch' && ev.flush) { score = ev.F * 6 + (ev.counter ? 8 : 0); label = `${n(ev.by)}: ${ev.counter ? 'counter ' : ''}${ev.name}${ev.body ? ' to the body' : ''}`; }
      else if (ev.type === 'punch' && ev.res === 'clean') { score = ev.F * 3; label = `${n(ev.by)}: ${ev.name}${ev.body ? ' to the body' : ''}`; }     // so a quiet round has something to show
      else if (ev.type === 'hurt') { score = 48; label = `${n(ev.who)} is hurt`; }
      else if (ev.type === 'knockdown') { score = ev.out ? 150 : 100; label = `${n(ev.by)} ${ev.out ? 'ends it' : `drops ${n(ev.who)}`} with a ${ev.counter ? 'counter ' : ''}${ev.name}${ev.body ? ' to the body' : ''}`; }
      else if (ev.type === 'injury' && ['cut', 'cutReopen', 'nose', 'jaw', 'eyeShut', 'tooth'].includes(ev.kind)) { score = 34; label = ev.label; }
      else if (ev.type === 'foul') { score = ev.call === 'point' ? 44 : ev.call === 'warning' ? 30 : 24; label = ev.call === 'point' ? `Point off ${n(ev.by)} for the ${ev.kind}` : ev.call === 'missed' ? `The referee missed this: ${ev.kind} by ${n(ev.by)}` : `${n(ev.by)}: ${ev.kind}`; }
      else if (ev.type === 'result' && ev.result.early && this.bout.count === null) { score = 125; label = 'The finish'; }
      if (score < 3 || !this.buf.length) return;
      if (this.open) {                                     // part of the same passage
        if (score > this.open.score) Object.assign(this.open, { score, label, key: this.open.frames.length, left: Math.max(this.open.left, score >= 100 ? AFTER_KD : AFTER) });
        return;
      }
      this.open = { before: this.wounds(), first: this.buf.length, frames: this.buf.slice(), key: this.buf.length, score, label, round: this.bout.round, time: this.bout.elapsed, left: score >= 100 ? AFTER_KD : AFTER };
    }

    /* How the men look right now, not how they look at the end. */
    wounds() {
      return this.bout.f.map((f) => ({ cuts: f.cuts.map((x) => ({ ...x, shown: null })), swell: { ...f.swell }, breaks: { ...f.breaks }, marks: { ...f.marks }, noseBleed: f.noseBleed, head: f.head, bodyD: f.bodyD, bleed: f.bleed, gore: f.gore }));
    }

    close() {
      const c = this.open;
      if (!c) return;
      this.open = null;
      c.wounds = this.wounds();
      c.angle = ((this.clips.length * 0.37 + c.round * 0.21) % 1 - 0.5) * 0.9;
      this.clips.push(c);
      const same = this.clips.filter((x) => x.round === c.round).sort((p, q) => q.score - p.score);
      if (same.length > 4) this.clips.splice(this.clips.indexOf(same[4]), 1);
    }

    best(n, round) {
      return this.clips.filter((c) => !round || c.round === round).sort((a, b) => b.score - a.score).slice(0, n).sort((a, b) => a.round - b.round || a.time - b.time);
    }
  }

  /* Plays one clip: real speed, slow through the punch, then on. */
  class Player {
    constructor(clip) { this.clip = clip; this.pos = Math.max(0, clip.key - 52); this.fired = Math.floor(this.pos) - 1; }
    get done() { return this.pos >= this.clip.frames.length - 1.01; }
    get slow() { return Math.abs(this.pos - this.clip.key) < 11; }
    /* Returns the fight time that passed, in seconds. */
    advance(real) {
      const rate = this.slow ? 0.24 : 1, from = this.pos;
      this.pos = Math.min(this.clip.frames.length - 1.01, this.pos + (real * rate) / BX.TICK);
      return (this.pos - from) * BX.TICK;
    }
    events() {
      const out = [], upto = Math.floor(this.pos);
      while (this.fired < upto) out.push(...this.clip.frames[++this.fired].evs);
      return out;
    }
  }

  BX.Recorder = Recorder;
  BX.ClipPlayer = Player;
})(globalThis);
