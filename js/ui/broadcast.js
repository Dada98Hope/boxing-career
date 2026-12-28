/* The TV director: tale of the tape, the minute's rest, replays and the decision.
   It works through a list of segments and tells the camera what to show. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { $, esc, clamp } = BX, { blob, oval, shade } = BX.paint;

  /* What a trainer says depends on what he has been watching. */
  function advice(f, o, bout) {
    const L = [], r = f.rounds[f.rounds.length - 1] || f.rd, q = o.rounds[o.rounds.length - 1] || o.rd, n = o.last;
    if (r.downs) L.push('Look at me. How many fingers? Good. Hands up and stay off the ropes.', 'You got caught, that is all. Tie him up if you feel it again.');
    if (q.downs) L.push(`He is hurt. Do not rush it. The jab first, then take ${n} out.`, 'Same punch. He still has not seen it.');
    if (f.cuts.some((c) => c.sev > 1.4)) L.push('Do not touch it. The eye is fine. Keep that glove up and let me work.', 'It is dry now. If he opens it again they will stop this, so move your head.');
    if (f.swell.L > 0.7 || f.swell.R > 0.7) L.push(`Turn him. Do not let ${n} get to your blind side.`);
    if (f.breaks.handL || f.breaks.handR) L.push('I know it hurts. Use it to show him, hit him with the other one.');
    if (f.breaks.nose) L.push('Breathe through your mouth. Do not blow it.');
    if (f.en < 0.42) L.push('Deep breaths. In, out. Take the first minute off, just move.', 'Sit down. Breathe. You are working too hard for nothing.');
    if (o.en < 0.42) L.push(`${n} has nothing left. Hear him breathing? Go to the body.`);
    if (q.landed > r.landed + 4) L.push('You are giving him the round. Hands first, then feet.', 'Stop admiring your work. He is outpunching you.');
    if (r.landed > q.landed + 4) L.push('Beautiful. Do not change a thing.', 'That is your round. Same again, nice and boring.');
    if (r.jabT < r.thrown * 0.28) L.push('Where is the jab? Everything starts with the jab.');
    if (f.points || f.warns > 1) L.push('Keep it clean. One more and he takes a point.');
    if (bout.round === bout.rules.rounds - 1) L.push('Last one. Three minutes. Leave nothing in there.', 'You will think about this round for the rest of your life.');
    if (!L.length) L.push('Good work. Double the jab and move your head.', 'Stay patient. The openings are coming.', 'Feet, feet, feet. Then punch.');
    return L[(bout.round * 7 + f.i * 3) % L.length];
  }

  /* Television's own card, from what the viewers can see. */
  function tvCard(bout) {
    const t = [0, 0];
    bout.f[0].rounds.forEach((a, i) => {
      const b = bout.f[1].rounds[i], v = (x) => x.jabL + x.powL * 1.5 + x.force * 0.4, d = v(a) - v(b) + (b.downs - a.downs) * 8;
      const s = [d >= 0 ? 10 : 9, d >= 0 ? 9 : 10]; s[0] -= a.downs + a.ded; s[1] -= b.downs + b.ded; t[0] += s[0]; t[1] += s[1];
    });
    return t;
  }

  class Show {
    constructor(m) { this.m = m; this.ui = { tag: $('#tag'), lower: $('#lower'), board: $('#board'), wipe: $('#wipe') }; this.list = []; this.clear(); }

    /* ---- running order ---- */
    intro() { this.kind = 'intro'; this.play([{ k: 'tape', d: 8 }, { k: 'officials', d: 5 }]); }
    rest() {
      const { m } = this;
      this.kind = 'rest';
      const clips = m.rec.best(3, m.bout.round).map((clip) => ({ k: 'clip', clip }));
      this.play([{ k: 'walk', d: 9 }, { k: 'stats', d: 7 }, ...clips, { k: 'corner', d: 20 }, { k: 'wide', d: 1e9 }]);
    }
    post() {
      const { m } = this, r = m.bout.result, clips = m.rec.best(5).map((clip) => ({ k: 'clip', clip, match: true }));
      this.kind = 'post';
      const judges = r.early ? [] : r.cards.map((card, i) => ({ k: 'judge', d: 3.8, card, i }));
      this.play([{ k: 'after', d: r.early ? 7 : 5 }, ...(clips.length ? [{ k: 'title', d: 2.4 }] : []), ...clips, { k: 'lineup', d: 6 }, ...judges, { k: 'raised', d: 6.5 }, { k: 'quote', d: 5, who: r.winner ?? 0, won: true }, ...(r.winner === null ? [] : [{ k: 'quote', d: 4.5, who: 1 - r.winner }])]);
    }
    play(list) { this.list = list; this.at = -1; this.next(); }

    next() {
      this.at++; this.t = 0; this.clear();
      if (this.kind === 'rest' && this.m.speed >= 8) while (['clip', 'corner'].includes(this.list[this.at]?.k)) this.at++;     // too fast to follow
      const s = (this.seg = this.list[this.at]);
      if (!s) { this.over = true; return; }
      if (s.clip) { this.player = new BX.ClipPlayer(s.clip); this.cut(); if (this.m.ring.mode === 'replay') this.m.ring.newClip(); } else if (this.player) { this.player = null; this.cut(); }
      if (['corner', 'tape', 'lineup'].includes(s.k)) this.cut();
      if (this.kind === 'rest' && (s.clip || s.k === 'corner' || (s.k === 'wide' && this.at > 2 && this.list[this.at - 1].k !== 'stats'))) this.m.ring.seat();
      if (s.k === 'lineup') this.m.ring.toCentre();
      this.caption(s);
    }
    cut() { this.m.ring.cut = true; this.m.ring.parts.length = 0; const w = this.ui.wipe; w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); }

    /* One press jumps past the part you are watching, not past the whole show. */
    skip() {
      if (this.kind === 'rest') { this.m.bout.skipRest(); return; }
      if (this.kind === 'intro') { this.end(); return; }
      const order = ['lineup', 'raised'], now = ['after', 'title', 'clip'].includes(this.seg.k) ? 0 : ['lineup', 'judge'].includes(this.seg.k) ? 1 : 2;
      if (now === 2) return this.end();
      this.at = this.list.findIndex((s) => s.k === order[now]) - 1; this.next();
    }
    get skipLabel() { return this.kind === 'rest' ? 'Skip break' : this.kind === 'intro' ? 'Skip intro' : ['after', 'title', 'clip'].includes(this.seg?.k) ? 'Skip to decision' : 'Skip'; }
    end() { this.over = true; this.clear(); this.player = null; this.m.ring.cut = true; }

    /* real: seconds on the wall. Returns nothing; draws the frame. */
    update(real, paused) {
      const { m } = this, { bout } = m, s = this.seg;
      if (!s) return;
      const rate = s.clip ? 1 : this.kind === 'rest' ? m.speed : 1, dt = paused ? 0 : real;
      this.t += dt * Math.min(rate, 4);
      if (this.kind === 'rest' && !paused) {
        bout.restT = Math.max(0, bout.restT - dt * rate);
        if (bout.restT < 9 && s.k !== 'wide') { this.at = this.list.length - 2; return this.next(); }     // back to the ring in time
      }
      if (s.clip) { const ft = this.player.advance(dt); m.ring.draw({ mode: 'replay', dt: ft, player: this.player }); if (this.player.done && !paused) this.next(); return; }
      if (s.k === 'corner' || s.k === 'tape') this.faces(s, dt);
      else {
        const r = bout.result, base = { dt, t: this.t + (s.k === 'quote' ? 9 : 0), winner: r ? r.winner : undefined };
        const mode = this.kind === 'post' ? (s.k === 'after' || s.k === 'title' ? 'after' : s.k === 'raised' || s.k === 'quote' ? 'raised' : 'lineup') : 'rest';
        // Until the decision is read, nobody in the ring knows who won.
        m.ring.draw({ ...base, mode, winner: r && !r.early && mode !== 'raised' ? null : base.winner, intro: this.kind === 'intro' });
        if (s.k === 'walk' && m.ring.seated && this.t > 2.5) this.t = 1e6;
      }
      if (this.t >= s.d && !paused) this.next();
    }

    /* ---- captions ---- */
    clear() { const u = this.ui; u.tag.hidden = u.lower.hidden = u.board.hidden = true; u.board.className = 'board'; }
    tag(text, cls = '') { this.ui.tag.hidden = false; this.ui.tag.textContent = text; this.ui.tag.className = `tag ${cls}`; }
    lower(title, sub = '', side = '') { const l = this.ui.lower; l.hidden = false; l.className = `lower ${side}`; l.innerHTML = `<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; }
    board(html, cls = '') { this.ui.board.hidden = false; this.ui.board.className = `board ${cls}`; this.ui.board.innerHTML = html; }

    caption(s) {
      const { bout } = this.m, [a, b] = bout.f, r = bout.result, side = (i) => (i ? 'blue' : 'red');
      if (s.k === 'tape') {
        const ft = (cm) => { const t = Math.round(cm / 2.54); return `${Math.floor(t / 12)}'${t % 12}"`; };
        const row = (l, f) => `<tr><td>${esc(f(a))}</td><th>${l}</th><td>${esc(f(b))}</td></tr>`;
        this.board(`<b>${bout.rules.rounds} rounds, ${esc(BX.WEIGHTS[a.src.weight].name.toLowerCase())}</b><table>${row('Age', (f) => Math.floor(f.src.age))}${row('Height', (f) => `${f.src.height} cm / ${ft(f.src.height)}`)}${row('Reach', (f) => `${f.src.reach} cm / ${ft(f.src.reach)}`)}${row('Weighed in', (f) => `${Math.round(f.scales.weighIn)} lb`)}${row('Tonight', (f) => `${Math.round(f.scales.fight)} lb`)}${row('Stance', (f) => f.src.stance)}</table>`, 'tape');
        this.tag('Tale of the tape');
      } else if (s.k === 'officials') {
        this.lower(`Referee: ${bout.ref.name}`, bout.ref.desc);
        if (bout.panel.length > 1) this.board(`<b>Judges</b>${bout.panel.map((j) => `<p><strong>${esc(j.name)}</strong> ${esc(j.desc)}</p>`).join('')}`, 'list');
      } else if (s.k === 'walk') this.lower(`End of round ${bout.round}`, `${BX.WEIGHTS[a.src.weight].name}, ${bout.rules.rounds} rounds`);
      else if (s.k === 'stats') {
        const [x, y] = [a, b].map((f) => f.rounds[f.rounds.length - 1]), t = tvCard(bout), row = (l, k) => { const v = Math.max(1, x[k] + y[k]); return `<tr><td>${x[k]}</td><th>${l}<i><u style="width:${(100 * x[k]) / v}%"></u></i></th><td>${y[k]}</td></tr>`; };
        this.board(`<b>Round ${bout.round}</b><div class="names"><span class="red">${esc(a.last)}</span><span class="blue">${esc(b.last)}</span></div><table class="bars">${row('Thrown', 'thrown')}${row('Landed', 'landed')}${row('Power landed', 'powL')}${row('To the body', 'bodyL')}</table><p>Our unofficial card: ${t[0]}-${t[1]}${t[0] === t[1] ? ', even' : `, ${esc((t[0] > t[1] ? a : b).last)} ahead`}</p>`, 'stats');
      } else if (s.clip) { this.tag('Replay', 'replay'); this.lower(s.clip.label, `Round ${s.clip.round}, ${BX.clock(s.clip.time)}`); }
      else if (s.k === 'corner') {
        this.tag('Corner cam');
        this.board([a, b].map((f) => `<p class="${side(f.i)}"><strong>${esc(f.last)}'s corner</strong>${esc(advice(f, bout.f[1 - f.i], bout))}</p>`).join(''), 'advice');
      } else if (s.k === 'wide') this.lower(`Round ${bout.round + 1} coming up`, 'Seconds out');
      else if (s.k === 'after') r.early ? this.lower(r.detail, `Round ${r.round}, ${BX.clock(r.time)}`, side(r.winner)) : this.lower('The final bell', 'Now it is up to the judges');
      else if (s.k === 'title') this.board('<b>Match highlights</b>', 'big');
      else if (s.k === 'lineup') this.lower('Ladies and gentlemen', r.early ? `The official time: ${BX.clock(r.time)} of round ${r.round}` : `After ${r.round} rounds we go to the scorecards`);
      else if (s.k === 'judge') { const [x, y] = s.card.total; this.lower(`${s.card.name} scores it ${Math.max(x, y)}-${Math.min(x, y)}`, x === y ? 'Even' : s.i === r.cards.length - 1 ? 'And the winner...' : 'The crowd holds its breath'); }
      else if (s.k === 'raised') {
        this.m.reveal();
        const w = r.winner === null ? null : bout.f[r.winner];
        this.board(`<b>${w ? esc(w.name) : 'A draw'}</b><span>${esc(r.early ? `${r.method}, round ${r.round}` : r.detail)}</span>${r.early ? '' : `<em>${r.cards.map((c) => (r.winner ? [...c.total].reverse() : c.total).join('-')).join('&ensp;')}</em>`}`, `winner ${w ? side(w.i) : ''}`);
      } else if (s.k === 'quote') { const f = bout.f[s.who], t = f.m; this.lower(r.winner === null ? 'I thought I did enough. Do it again.' : (s.won ? t.win : t.lose) || 'No comment.', `${f.name}, ${r.winner === null ? 'a draw' : s.won ? 'winner' : 'beaten tonight'}`, side(s.who)); }
    }

    /* ---- close-ups: two men, split screen ---- */
    faces(s, dt) {
      const { ring, bout } = this.m, { cv, g } = ring, dpr = Math.min(2, root.devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr), t = this.t;
      if (!w) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      for (const f of bout.f) {
        const x0 = f.i ? w / 2 : 0, sit = s.k === 'corner', k = Math.min((h * (sit ? 1 : 0.62)) / 262, w / 2 / 205), base = h * (sit ? 1 : 0.62), bob = sit ? Math.sin(t * 2.6 + f.i) * 2.2 * (2 - f.en) : Math.sin(t * 1.1 + f.i) * 0.8;
        g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.beginPath(); g.rect(x0, 0, w / 2, h); g.clip();
        const c = g.createRadialGradient(x0 + w / 4, h * 0.4, 10, x0 + w / 4, h * 0.45, w * 0.42); c.addColorStop(0, shade(BX.CORNER[f.i], -0.35)); c.addColorStop(0.5, shade(BX.CORNER[f.i], -0.78)); c.addColorStop(1, '#07080c'); g.fillStyle = c; g.fillRect(x0, 0, w / 2, h);
        for (let i = 0; i < 16; i++) blob(g, x0 + ((i * 97) % 100) / 100 * w / 2, h * (0.05 + ((i * 53) % 60) / 100), h * 0.05, h * 0.05, [255, 236, 200], 0.1, 'screen');
        g.translate(x0 + w / 4 - 100 * k, base - 250 * k + bob * k);
        BX.drawFace(g, f, { scale: k, headgear: bout.rules.headgear ? BX.CORNER[f.i] : null, vest: bout.rules.vest ? BX.CORNER[f.i] : null });
        if (sit) this.hands(g, f, k, t);
        g.restore();
      }
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(w / 2 - dpr, 0, dpr * 2, h);
    }

    /* The cutman: swab on a cut, cold steel on a swelling, otherwise a sponge. */
    hands(g, f, k, t) {
      const cut = [...f.cuts].sort((a, b) => b.sev - a.sev)[0], eye = f.swell.L > f.swell.R ? 'L' : 'R', bad = f.swell[eye];
      const at = cut ? BX.cutPoint(cut) : bad > 0.3 ? [eye === 'L' ? 138 : 62, 119] : f.src && this.m.bout.rules.headgear ? [66, 142] : [100, 60], away = clamp((t - 15) / 3, 0, 1), m = at[0] < 100 ? -1 : 1;
      const wob = Math.sin(t * 9) * (cut ? 2.4 : 1), x = at[0] + wob + m * away * 120, y = at[1] + Math.cos(t * 7) * (cut ? 1.6 : 1) + away * 60;
      g.save(); g.scale(k, k); g.lineCap = g.lineJoin = 'round';
      const tool = cut || bad > 0.3, X = x + m * (cut ? 34 : 24), Y = y + (cut ? 26 : tool ? 14 : 12);
      g.strokeStyle = '#1c2230'; g.lineWidth = 36; g.beginPath(); g.moveTo(X + m * 26, Y + 20); g.lineTo(X + m * 110, Y + 84); g.stroke();
      blob(g, X + 4, Y + 9, 28, 20, [0, 0, 0], 0.4);
      if (cut) { g.strokeStyle = '#e8dcc0'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); oval(g, x, y, 5, 3.6, '#f3ece2', m * 0.6); blob(g, x - m, y, 5, 4, [170, 16, 18], cut.shown ? clamp(cut.shown.stain, 0.2, 0.9) : 0.5); }
      else if (bad > 0.3) { g.fillStyle = '#aab3bd'; g.beginPath(); g.roundRect(x - 13, y - 9, 26, 17, 5); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x - 9, y - 6, 17, 3); }
      else { g.fillStyle = '#d9b94c'; g.beginPath(); g.roundRect(x - 17, y - 11, 34, 21, 7); g.fill(); for (let i = 0; i < 7; i++) oval(g, x - 12 + i * 4, y - 5 + ((i * 5) % 11), 1.3, 1.1, 'rgba(90,66,10,.4)'); }
      const glove = '#20242c'; oval(g, X, Y, 20, 15, shade(glove, 0.05), m * 0.6);
      for (let i = 0; i < 4; i++) { g.strokeStyle = shade(glove, 0.12 - i * 0.03); g.lineWidth = 8.4; g.beginPath(); g.moveTo(X + m * (2 + i * 3), Y - 6 + i * 7); g.quadraticCurveTo(X - m * 12, Y - 13 + i * 6, X - m * (17 - i * 2), Y - 6 + i * 5); g.stroke(); }
      g.restore();
    }
  }

  BX.Show = Show;
})(globalThis);
