/* All sound, made from scratch: no audio files. The first half builds waveforms as plain arrays
   (testable without a browser), the second half plays them. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { clamp } = BX, SR = 32000, PI2 = Math.PI * 2;
  const rnd = (a = 0, b = 1) => a + Math.random() * (b - a), noise = () => Math.random() * 2 - 1;
  const buf = (sec) => new Float32Array(Math.ceil(sec * SR));

  /* Two-pole filters. kind: 'low' | 'high' | 'band' */
  class Filter {
    constructor(kind, freq, q = 0.7) { this.kind = kind; this.q = q; this.x1 = this.x2 = this.y1 = this.y2 = 0; this.set(freq); }
    set(freq) {
      const w = (PI2 * clamp(freq, 20, SR * 0.45)) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * this.q), a0 = 1 + al;
      const [b0, b1, b2] = this.kind === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : this.kind === 'high' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al];
      this.c = [b0 / a0, b1 / a0, b2 / a0, (-2 * c) / a0, (1 - al) / a0];
    }
    run(x) { const [b0, b1, b2, a1, a2] = this.c, y = b0 * x + b1 * this.x1 + b2 * this.x2 - a1 * this.y1 - a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
  }
  function level(b, peak = 0.9) { let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < b.length; i++) b[i] *= peak / m; return b; }
  /* Add a burst of filtered noise. */
  function burst(b, at, { kind = 'band', freq, q = 0.8, attack = 0.0008, decay, gain = 1, sweep = 0 }) {
    const f = new Filter(kind, freq, q), n0 = Math.floor(at * SR), n = Math.min(b.length - n0, Math.ceil(decay * 7 * SR));
    for (let i = 0; i < n; i++) { const t = i / SR; if (sweep && i % 32 === 0) f.set(freq * Math.exp(-t * sweep)); b[n0 + i] += f.run(noise()) * gain * Math.min(1, t / attack) * Math.exp(-t / decay); }
  }
  /* Add a falling thud, like a struck body or drum skin. */
  function thump(b, at, { from, to, fall = 0.02, decay, gain = 1 }) {
    const n0 = Math.floor(at * SR); let ph = 0;
    for (let i = n0; i < b.length; i++) { const t = (i - n0) / SR; ph += (PI2 * (to + (from - to) * Math.exp(-t / fall))) / SR; b[i] += Math.sin(ph) * gain * Math.min(1, t / 0.0015) * Math.exp(-t / decay); }
  }
  const crush = (b, k) => { for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * k) / Math.tanh(k); return b; };

  /* ---- impacts ---- */
  const S = {
    // Leather on a face: a short smack, the slap of the padding, and the head's weight behind it.
    head() { const b = buf(0.34), v = rnd(0.88, 1.14); burst(b, 0, { kind: 'high', freq: 2600 * v, decay: 0.005, gain: 0.5 }); burst(b, 0.001, { freq: 950 * v, q: 0.9, decay: 0.02, gain: 2.2, sweep: 9 }); burst(b, 0.003, { freq: 330 * v, q: 1, decay: 0.036, gain: 2.4 }); thump(b, 0, { from: 250 * v, to: 105 * v, fall: 0.012, decay: 0.032, gain: 0.24 }); if (Math.random() < 0.6) burst(b, rnd(0.011, 0.019), { freq: 1500 * v, decay: 0.008, gain: 0.8 }); return level(crush(b, 1.7)); },
    // Into the ribs: almost no smack, all depth, and the air going out of him.
    body() { const b = buf(0.42), v = rnd(0.88, 1.12); burst(b, 0, { freq: 520 * v, decay: 0.016, gain: 1.5 }); burst(b, 0.002, { kind: 'low', freq: 260 * v, decay: 0.05, gain: 2.4 }); thump(b, 0, { from: 175 * v, to: 78 * v, fall: 0.02, decay: 0.055, gain: 0.32 }); return level(crush(b, 1.5)); },
    // Glove on glove and forearm: dull and papery.
    block() { const b = buf(0.2), v = rnd(0.85, 1.2); burst(b, 0, { freq: 780 * v, q: 0.6, attack: 0.002, decay: 0.018, gain: 1.8 }); burst(b, rnd(0.008, 0.014), { freq: 1250 * v, q: 0.7, decay: 0.009, gain: 0.9 }); thump(b, 0, { from: 150 * v, to: 90 * v, decay: 0.026, gain: 0.35 }); return level(b); },
    // Knuckles on skin: a hard slap, a click of bone, a little wet.
    bare() { const b = buf(0.3), v = rnd(0.88, 1.15); burst(b, 0, { kind: 'high', freq: 1900 * v, decay: 0.009, gain: 1.1 }); burst(b, 0.0005, { freq: 1700 * v, q: 1.1, decay: 0.013, gain: 2.2 }); thump(b, 0, { from: 420 * v, to: 170 * v, fall: 0.006, decay: 0.014, gain: 0.35 }); burst(b, 0.002, { freq: 420 * v, decay: 0.026, gain: 1.7 }); thump(b, 0, { from: 190, to: 105, decay: 0.028, gain: 0.16 }); for (let i = 0; i < 4; i++) burst(b, rnd(0.02, 0.07), { freq: rnd(2200, 4200), q: 2, decay: 0.004, gain: 0.35 }); return level(crush(b, 1.8)); },
    whiff() { const b = buf(0.24), f = new Filter('band', 700, 1.1); for (let i = 0; i < b.length; i++) { const t = i / SR, e = Math.sin(Math.min(1, t / 0.2) * Math.PI) ** 2; if (i % 32 === 0) f.set(500 + 1300 * e); b[i] = f.run(noise()) * e; } return level(b, 0.6); },
    // A man landing on a sprung wooden floor.
    fall() { const b = buf(0.95), v = rnd(0.9, 1.1); for (const [at, g] of [[0, 1], [rnd(0.07, 0.11), 0.6], [rnd(0.17, 0.24), 0.32]]) { burst(b, at, { kind: 'low', freq: 420 * v, decay: 0.05, gain: 2.2 * g }); burst(b, at, { freq: 900, decay: 0.022, gain: 0.7 * g }); thump(b, at, { from: 140 * v, to: 62 * v, fall: 0.03, decay: 0.12, gain: 0.42 * g }); thump(b, at, { from: 210, to: 178, decay: 0.05, gain: 0.25 * g }); } return level(crush(b, 1.5)); },
    step() { const b = buf(0.12), v = rnd(0.8, 1.25); thump(b, 0, { from: 130 * v, to: 74 * v, decay: 0.022, gain: 0.8 }); burst(b, 0, { freq: 480 * v, attack: 0.003, decay: 0.014, gain: 0.9 }); return level(b, 0.7); },
    squeak() { const b = buf(0.13), f0 = rnd(900, 1500), up = rnd(-0.25, 0.4), f = new Filter('band', f0 * 2, 2); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / b.length; ph += (f0 * (1 + up * t) * (1 + 0.03 * noise())) / SR; b[i] = f.run((ph % 1) * 2 - 1 + noise() * 0.5) * Math.sin(Math.PI * t) ** 1.5; } return level(b, 0.6); },
    // Struck bronze: partials that do not line up, the high ones dying first.
    bell() { const b = buf(2.8), f0 = 640; for (const [r, g, d] of [[0.5, 0.35, 1.5], [1, 1, 1.1], [1.19, 0.4, 0.8], [1.51, 0.6, 0.7], [2.02, 0.75, 0.6], [2.74, 0.5, 0.35], [3.36, 0.35, 0.22], [4.6, 0.3, 0.12], [6.1, 0.2, 0.06]]) { const w = (PI2 * f0 * r) / SR, beat = rnd(0.6, 2.2); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] += Math.sin(w * i) * g * Math.exp(-t / d) * (1 + 0.12 * Math.sin(PI2 * beat * t)); } } burst(b, 0, { freq: 3200, decay: 0.004, gain: 2 }); return level(b); },
    clap() { const b = buf(0.12); thump(b, 0, { from: 1150, to: 880, fall: 0.004, decay: 0.012, gain: 1 }); burst(b, 0, { freq: 1700, q: 1.4, decay: 0.008, gain: 1.6 }); return level(b); },      // ten-second warning blocks
  };

  /* ---- voices ---- */
  const VOWEL = { ah: [[760, 1], [1230, 0.6], [2600, 0.28]], oh: [[470, 1], [860, 0.55], [2450, 0.14]], oo: [[340, 1], [780, 0.35], [2250, 0.07]], eh: [[560, 1], [1750, 0.5], [2550, 0.28]], uh: [[620, 1], [1180, 0.5], [2400, 0.18]] };
  /* A throat: buzzing cords plus breath, shaped by the mouth. env, pitch, rough and air are functions of 0..1. */
  function voice(out, at, dur, { vowel, tract = 1, pitch, env, rough = 0.02, air = 0.1, gain = 1 }) {
    const fs = VOWEL[vowel].map(([f, g]) => [new Filter('band', f * tract, 5 + f / 500), g]), n0 = Math.floor(at * SR), n = Math.floor(dur * SR);
    let ph = Math.random(), jit = 1, last = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n; ph += (pitch(u) * jit) / SR;
      if (ph >= 1) { ph -= 1; jit = 1 + noise() * rough; }
      const cords = ph < 0.62 ? Math.sin((Math.PI * ph) / 0.62) ** 2 : 0, d = (cords - last) * 7; last = cords;
      const src = d * (1 - air) + noise() * air, e = env(u); let y = 0;
      for (const [f, g] of fs) y += f.run(src) * g;
      const k = n0 + i; if (k < out.length) out[k] += y * e * gain;
    }
  }
  const hump = (a, r) => (u) => Math.min(1, u / a) * Math.min(1, (1 - u) / r);
  Object.assign(S, {
    // "Tss": teeth together, sharp start. The other kind is "hah", straight from the belly.
    hiss() { const b = buf(0.17), v = rnd(0.85, 1.15), lo = new Filter('band', 1500 * v, 0.8), hi = new Filter('band', 4300 * v, 1.2); for (let i = 0; i < b.length; i++) { const t = i / SR, e = Math.min(1, t / 0.006) * Math.exp(-t / 0.045), n = noise(); b[i] = (hi.run(n) * 1.3 + lo.run(n) * 0.6) * e; } return level(b, 0.6); },
    huff() { const b = buf(0.24), k = rnd(0.9, 1.12); voice(b, 0, 0.2, { vowel: 'uh', tract: k, pitch: (u) => 118 * k * (1 - 0.25 * u), env: (u) => Math.min(1, u / 0.05) * Math.exp(-u * 4), air: 0.86, rough: 0.08 }); return level(b, 0.7); },
    grunt() { const b = buf(0.34), k = rnd(0.88, 1.12); voice(b, 0, 0.3, { vowel: 'uh', tract: k, pitch: (u) => (150 - 55 * u) * k, env: (u) => Math.min(1, u / 0.06) * Math.exp(-u * 3.4), air: 0.42, rough: 0.09 }); return level(b, 0.8); },
    // Winded: a cough of voice, then nothing but air.
    winded() { const b = buf(0.75), k = rnd(0.9, 1.1); voice(b, 0.03, 0.2, { vowel: 'oh', tract: k, pitch: (u) => (165 - 70 * u) * k, env: hump(0.1, 0.5), air: 0.5, rough: 0.12 }); voice(b, 0.17, 0.5, { vowel: 'uh', tract: k, pitch: () => 90, env: (u) => Math.min(1, u / 0.1) * (1 - u) ** 2 * 0.55, air: 0.99 }); return level(b, 0.8); },
    // One tired breath on the stool: in through the mouth, out with the shoulders.
    breath() { const b = buf(1.7), k = rnd(0.92, 1.1), inn = new Filter('band', 1700 * k, 1.1), in2 = new Filter('band', 3300 * k, 1.5), o1 = new Filter('band', 620 * k, 1.2), o2 = new Filter('band', 1350 * k, 1.4); let rough = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, n = noise(); rough += (noise() - rough) * 0.004; const a = t < 0.62 ? Math.sin((Math.PI * t) / 0.62) ** 1.4 : 0, z = t > 0.7 && t < 1.6 ? Math.min(1, (t - 0.7) / 0.07) * Math.exp(-(t - 0.7) / 0.26) : 0; b[i] = ((inn.run(n) * 0.75 + in2.run(n) * 0.35) * a + (o1.run(n) + o2.run(n) * 0.8) * z * 1.3) * (1 + rough * 6); } return level(b, 0.6); },
  });

  /* ---- the crowd: dozens of separate voices, not hiss ---- */
  function loop(b, fade) {                                 // blend the tail into the start
    const n = Math.floor(fade * SR), out = b.slice(0, b.length - n);
    for (let i = 0; i < n; i++) { const k = i / n; out[i] = b[i] * Math.sqrt(k) + b[b.length - n + i] * Math.sqrt(1 - k); }
    return out;
  }
  Object.assign(S, {
    murmur() {
      const b = buf(9), all = Object.keys(VOWEL);
      for (let v = 0; v < 26; v++) { const f0 = Math.random() < 0.6 ? rnd(90, 150) : rnd(170, 240), near = rnd(0.15, 1) ** 2, k = f0 > 165 ? 1.14 : 1; let t = rnd(0, 1.5); while (t < 8.8) { const words = 2 + Math.floor(rnd(0, 8)); for (let s = 0; s < words && t < 8.8; s++) { const d = rnd(0.09, 0.24), p = f0 * rnd(0.88, 1.2); voice(b, t, d, { vowel: all[Math.floor(rnd(0, 5))], tract: k * rnd(0.94, 1.06), pitch: (u) => p * (1 - 0.12 * u), env: hump(0.25, 0.35), air: 0.25, rough: 0.04, gain: near }); t += d * rnd(0.85, 1.2); } t += rnd(0.3, 2.4); } }
      const lo = new Filter('band', 420, 0.5); for (let i = 0; i < b.length; i++) b[i] += lo.run(noise()) * 0.5;      // the room itself
      return level(loop(b, 1), 0.7);
    },
    roar() {
      const b = buf(4.2);
      for (let v = 0; v < 46; v++) { const f0 = Math.random() < 0.65 ? rnd(170, 290) : rnd(300, 470), d = rnd(0.7, 2.8), vib = rnd(4, 7), top = rnd(1.1, 1.5); voice(b, rnd(0, 0.45) + (Math.random() < 0.3 ? rnd(0.3, 1.2) : 0), d, { vowel: ['ah', 'ah', 'eh', 'oh'][Math.floor(rnd(0, 4))], tract: rnd(0.95, 1.2), pitch: (u) => f0 * (1 + (top - 1) * Math.sin(Math.min(1, u * 2) * 1.57) - 0.3 * u) * (1 + 0.015 * Math.sin(u * d * vib * PI2)), env: hump(0.12, 0.55), air: 0.3, rough: 0.07, gain: rnd(0.2, 1) }); }
      const f = new Filter('band', 750, 0.5); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] += f.run(noise()) * 1.5 * Math.min(1, t / 0.25) * Math.exp(-Math.max(0, t - 0.6) / 1.1); }
      return level(crush(b, 0.25), 0.9);
    },
    ooh() { const b = buf(1.7); for (let v = 0; v < 40; v++) { const f0 = Math.random() < 0.65 ? rnd(140, 220) : rnd(240, 340); voice(b, rnd(0, 0.16), rnd(0.6, 1.3), { vowel: Math.random() < 0.7 ? 'oh' : 'oo', tract: rnd(0.94, 1.16), pitch: (u) => f0 * (1.28 - 0.42 * u), env: (u) => Math.min(1, u / 0.1) * (1 - u) ** 1.3, air: 0.26, rough: 0.05, gain: rnd(0.25, 1) }); } return level(b, 0.85); },
    boo() { const b = buf(2.8); for (let v = 0; v < 30; v++) { const f0 = rnd(110, 210); voice(b, rnd(0, 0.7), rnd(1.1, 2), { vowel: 'oo', tract: rnd(0.95, 1.12), pitch: (u) => f0 * (1.06 - 0.16 * u), env: hump(0.15, 0.4), air: 0.12, rough: 0.05, gain: rnd(0.25, 1) }); } return level(b, 0.8); },
    applause() { const b = buf(5); const people = 70; for (let p = 0; p < people; p++) { const rate = rnd(3.4, 5.6), f = rnd(850, 2100), g = rnd(0.12, 1) ** 1.5, end = rnd(2.4, 4.8); for (let t = rnd(0, 0.7); t < end; t += (1 / rate) * rnd(0.88, 1.12)) burst(b, t, { freq: f * rnd(0.92, 1.08), q: 1.5, attack: 0.0006, decay: 0.006, gain: g * Math.min(1, (end - t) * 1.5) }); } return level(crush(b, 0.4), 0.8); },
    whistle() { const b = buf(0.9); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR, f = t < 0.32 ? 1500 + 1500 * (t / 0.32) : 2500 - 900 * ((t - 0.32) / 0.58) ** 0.7; ph += (PI2 * f * (1 + 0.004 * noise())) / SR; b[i] = (Math.sin(ph) + noise() * 0.05) * Math.min(1, t / 0.03) * Math.min(1, (0.9 - t) / 0.12) * (Math.abs(t - 0.32) < 0.03 ? 0.4 : 1); } return level(b, 0.4); },
  });
  BX.Synth = { S, SR };

  /* ---------------- playing ---------------- */
  const NEED = { head: 6, body: 4, block: 4, bare: 5, whiff: 3, fall: 2, step: 5, squeak: 4, clap: 1, bell: 1, hiss: 4, huff: 5, grunt: 4, winded: 2, breath: 4, murmur: 2, ooh: 2, applause: 1, roar: 2, whistle: 1, boo: 1 };
  let ctx = null, main, dry, wet, crowdBus, beds = [], bufs = {}, waves = {}, vol = 0.7, on = false, fight = null, excite = 0, last = {}, warmed = false;
  try { vol = clamp(+(localStorage.getItem('fightlab.volume') ?? 0.7), 0, 1); } catch { /* storage may be blocked */ }

  /* Build the waveforms a few at a time while the setup screen is up. */
  function warm() {
    if (warmed || !root.setTimeout) return; warmed = true;
    const jobs = Object.entries(NEED).flatMap(([k, n]) => Array.from({ length: n }, () => k));
    (function next() { const t = performance.now(); while (jobs.length && performance.now() - t < 12) { const k = jobs.shift(); (waves[k] = waves[k] || []).push(S[k]()); } if (jobs.length) setTimeout(next, 8); })();
  }
  function open() {
    if (ctx || !(root.AudioContext || root.webkitAudioContext)) return;
    ctx = new (root.AudioContext || root.webkitAudioContext)();
    main = ctx.createGain(); main.gain.value = vol ** 1.6;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.16;
    dry = ctx.createGain(); crowdBus = ctx.createGain(); crowdBus.gain.value = 0;
    // The hall: a second and a half of dark echo.
    const n = Math.floor(ctx.sampleRate * 1.5), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate; lp += (noise() - lp) * (0.5 * Math.exp(-t * 1.6) + 0.06); d[i] = t < 0.012 ? 0 : lp * Math.exp(-t * 4.2); } }
    const rev = ctx.createConvolver(); rev.buffer = ir; wet = ctx.createGain(); wet.gain.value = 0.3;
    dry.connect(comp); wet.connect(rev).connect(comp); crowdBus.connect(comp); comp.connect(main).connect(ctx.destination);
  }
  function sample(kind) {
    const list = waves[kind]; if (!list || !list.length) return null;
    const i = Math.floor(Math.random() * list.length), key = kind + i;
    if (!bufs[key]) { const b = (bufs[key] = ctx.createBuffer(1, list[i].length, SR)); b.getChannelData(0).set(list[i]); }
    return bufs[key];
  }
  function play(kind, { gain = 1, rate = 1, pan = 0, when = 0, cut = 0, bus, echo = 0.5 } = {}) {
    if (!on || !ctx || ctx.state !== 'running' || vol === 0 || gain < 0.004) return;
    const b = sample(kind); if (!b) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); let node = s;
    s.buffer = b; s.playbackRate.value = rate * rnd(0.95, 1.05); g.gain.value = gain; p.pan.value = clamp(pan, -0.8, 0.8);
    if (cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; node = s.connect(f); }
    node.connect(g).connect(p); p.connect(bus || dry); if (echo && !bus) { const e = ctx.createGain(); e.gain.value = echo; p.connect(e).connect(wet); }
    s.start(ctx.currentTime + when);
  }
  const often = (key, gap) => { const t = performance.now(); if (t - (last[key] || 0) < gap * 1000) return false; last[key] = t; return true; };
  const crowd = (kind, gain, opt = {}) => play(kind, { gain: gain * fight.hall, bus: crowdBus2(), rate: rnd(0.94, 1.06), pan: rnd(-0.4, 0.4), ...opt });
  let shout = null; const crowdBus2 = () => { if (!shout) { shout = ctx.createGain(); shout.gain.value = 0.9; shout.connect(dry); shout.connect(wet); } return shout; };

  const Sound = {
    warm,
    get volume() { return vol; },
    set volume(v) { vol = clamp(v, 0, 1); try { localStorage.setItem('fightlab.volume', vol); } catch { /* fine */ } if (ctx) main.gain.setTargetAtTime(vol ** 1.6, ctx.currentTime, 0.03); },
    start(bout) {
      warm(); open(); if (!ctx) return;
      ctx.resume(); on = true; excite = 0.35; last = {};
      const r = bout.rules, sparring = r.venue === 'small', hall = (r.hall || 0.8) * (0.55 + 0.45 * (r.fill || 1));
      fight = { hall, sparring, quiet: 0, speed: 1, breath: [0, 0], warned: 0, raw: r.bare || r.gloveKey === 'mma' };
      this.bed();
    },
    bed() {                                                // two loops of different length never repeat the same way
      if (beds.length || !ctx || !waves.murmur || waves.murmur.length < 2) return;
      waves.murmur.forEach((w, i) => { const s = ctx.createBufferSource(), p = ctx.createStereoPanner(); const b = ctx.createBuffer(1, w.length, SR); b.getChannelData(0).set(w); s.buffer = b; s.loop = true; s.playbackRate.value = i ? 0.93 : 1.04; p.pan.value = i ? 0.55 : -0.55; s.connect(p).connect(crowdBus); s.start(0, i * 3.1); beds.push(s); });
    },
    stop() { on = false; if (!ctx) return; crowdBus.gain.cancelScheduledValues(ctx.currentTime); crowdBus.gain.setTargetAtTime(0, ctx.currentTime, 0.5); const old = beds; beds = []; setTimeout(() => old.forEach((s) => s.stop()), 2500); },
    pause(p) { if (ctx) p ? ctx.suspend() : on && ctx.resume(); },

    /* Called every frame with wall-clock time. */
    update(dt, { bout, show, speed, paused }) {
      if (!on || !ctx || paused) return;
      fight.speed = show ? 1 : speed; this.bed();
      excite = Math.max(0, excite - dt * (0.05 + excite * 0.11)); fight.quiet += dt * fight.speed;
      const seg = show && show.seg ? show.seg.k : '', hush = seg === 'judge' ? 0.35 : 1, base = seg === 'raised' ? 0.8 : 0.3;
      crowdBus.gain.setTargetAtTime((base + excite * 0.75) * hush * fight.hall * 0.62, ctx.currentTime, seg === 'judge' ? 0.5 : 0.25);
      if (seg !== fight.seg) {
        fight.seg = seg;
        if (seg === 'officials') crowd('applause', 0.35);
        if (seg === 'title' || seg === 'lineup') crowd('applause', 0.45);
        if (seg === 'raised') { excite = 1; crowd('roar', 0.9); crowd('applause', 0.7, { when: 0.5 }); crowd('whistle', 0.12, { when: 1.1 }); }
      }
      if (fight.quiet > 38 && bout.phase === 'fight' && !show) { fight.quiet = 12; if (!fight.sparring) crowd(Math.random() < 0.6 ? 'boo' : 'whistle', 0.16); }
      if (bout.phase === 'fight' && fight.speed <= 2 && bout.clock < 10 && fight.warned !== bout.round) { fight.warned = bout.round; for (let i = 0; i < 3; i++) play('clap', { gain: 0.3, when: i * 0.17 }); }
      // Breathing: loud on the corner cam, and under the action when a man is tired.
      const close = seg === 'corner', resting = bout.phase === 'rest';
      for (const f of bout.f) if ((fight.breath[f.i] -= dt) <= 0) {
        const tired = 1 - f.en, g = close ? 0.16 + tired * 0.34 : resting && !show.seg?.clip ? 0.05 + tired * 0.12 : bout.phase === 'fight' && fight.speed <= 2 ? Math.max(0, tired - 0.3) * 0.16 : 0;
        const rate = 0.92 + tired * 0.3 + f.i * 0.06; fight.breath[f.i] = (1.72 / rate) * rnd(0.96, 1.12);
        if (g > 0.02) play('breath', { gain: g, rate, pan: f.i ? 0.35 : -0.35, echo: 0.1 });
      }
    },

    event(ev, bout, replay) {
      if (!on || !ctx) return;
      const fast = fight.speed >= 8 && !replay, slow = replay ? 0.72 : 1, x = bout.f[0].x / 14;
      if (ev.type === 'punch') {
        if (fast || !often('punch', 0.035)) return;
        const F = clamp((ev.F || 0.5) / 6.5, 0, 1.2), k = 0.16 + F ** 0.75 * 0.95;
        if (ev.res === 'slip' || ev.res === 'short') return play('whiff', { gain: 0.1, rate: slow * 1.1, pan: x });
        if (ev.res === 'block') return play('block', { gain: 0.18 + F * 0.45, rate: slow, pan: x, cut: 3800 });
        const kind = ev.body ? 'body' : fight.raw ? 'bare' : 'head';
        // Harder is not only louder: it is lower and brighter at once.
        play(kind, { gain: k * (ev.body ? 1.05 : 0.95), rate: slow * (1.16 - F * 0.26), pan: x, cut: 2600 + F * 11000 });
        if (ev.F > 4) play('body', { gain: k * 0.5, rate: slow * 0.8, pan: x });
        if (ev.body && ev.F > 3.2 && often('winded', 0.9)) play('winded', { gain: 0.1 + F * 0.22, when: 0.07, rate: slow, pan: x, echo: 0.2 });
        if (ev.flush) { fight.quiet = 0; excite = Math.min(1.1, excite + ev.F * 0.045); if (ev.F > 3.4 && !replay && often('ooh', 1.6)) crowd('ooh', clamp(ev.F * 0.075, 0.15, 0.6), { when: rnd(0.1, 0.2) }); }
      } else if (ev.type === 'foul' && !fast) {
        if (ev.kind === 'low blow') { play('body', { gain: 0.5, rate: slow * 0.85, pan: x, cut: 1800 }); play('winded', { gain: 0.3, when: 0.05, rate: slow, pan: x }); if (!replay) crowd('ooh', 0.5, { when: 0.12 }); }
        else if (ev.kind === 'headbutt') { play('bare', { gain: 0.65, rate: slow * 0.7, pan: x }); play('block', { gain: 0.4, rate: slow * 0.7, pan: x }); }
        else play('bare', { gain: 0.5, rate: slow * (ev.kind === 'elbow' ? 1.15 : 0.9), pan: x });
        if (!replay) crowd('boo', ev.call === 'missed' ? 0.3 : 0.2, { when: 0.4 });
      } else if (replay) return;
      else if (ev.type === 'hurt') { excite = Math.min(1.2, excite + 0.4); fight.quiet = 0; if (often('roar', 2.5)) crowd('roar', 0.42, { when: 0.15 }); }
      else if (ev.type === 'knockdown') { excite = 1.3; fight.quiet = 0; last.roar = performance.now(); crowd('ooh', 0.6, { when: 0.05 }); crowd('roar', 0.95, { when: 0.22 }); crowd('roar', 0.6, { when: 1.7 }); crowd('whistle', 0.1, { when: 1.5 }); }
      else if (ev.type === 'roundStart') { play('bell', { gain: 0.4 }); if (ev.round === bout.rules.rounds && ev.round > 1) crowd('roar', 0.35, { when: 0.3 }); }
      else if (ev.type === 'roundEnd') { for (let i = 0; i < 3; i++) play('bell', { gain: 0.42, when: i * 0.32 }); crowd('applause', 0.4 + excite * 0.3, { when: 0.7 }); }
      else if (ev.type === 'result' && ev.result.early) { excite = 1.3; for (let i = 0; i < 4; i++) play('bell', { gain: 0.36, when: 0.25 + i * 0.28 }); crowd('roar', 1, { when: 0.3 }); crowd('applause', 0.7, { when: 1.6 }); }
      else if (ev.type === 'clinch' || ev.type === 'break') { if (fight.speed <= 2 && often('grapple', 0.6)) { play('grunt', { gain: 0.08, pan: x }); play('step', { gain: 0.09, pan: x }); } }
      else if (ev.type === 'taunt') crowd('ooh', 0.16);
      else if (ev.type === 'rise') crowd('applause', 0.35);
    },
    /* A punch leaves the shoulder: each man has his own habit, hiss or huff. */
    throwing(i, big, en, replay) {
      if (!on || replay || fight.speed > 2 || !often('exhale' + i, 0.13)) return;
      const tired = 1 - en, kind = big > 0.9 && Math.random() < 0.16 + tired * 0.35 ? 'grunt' : i ? 'huff' : Math.random() < 0.75 ? 'hiss' : 'huff';
      play(kind, { gain: (big > 0.9 ? 0.15 : 0.08) * (1 + tired * 0.7) * rnd(0.7, 1.15), rate: i ? 0.94 : 1.05, pan: i ? 0.2 : -0.2, when: 0.03, echo: 0.2 });
    },
    foot(v) { if (!on || fight.speed > 2 || !often('foot', 0.09)) return; play('step', { gain: clamp(0.03 + v * 0.009, 0, 0.11), echo: 0.25 }); if (!fight.raw && v > 3.4 && Math.random() < 0.1) play('squeak', { gain: rnd(0.015, 0.045) }); },
    land(kind, replay) { if (!on) return; play('fall', { gain: ['seat', 'fours', 'knee', 'curl'].includes(kind) ? 0.55 : 0.95, rate: replay ? 0.72 : 1, echo: 0.7 }); },
  };
  BX.Sound = Sound;
  if (root.document && root.document.addEventListener) root.document.addEventListener('visibilitychange', () => Sound.pause(root.document.hidden));
})(globalThis);
