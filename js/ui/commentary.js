/* Turns engine events into lines of commentary. Used by all three modes. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'];

  const FLUSH = {
    head: ['{a} lands a huge {p}!', 'Flush! {a} catches {b} with the {p}.', "That {p} from {a} snapped {b}'s head back.", '{a} finds the chin with a {p}.'],
    body: ['{a} digs a {p} into the ribs. {b} felt that.', 'Thudding {p} downstairs from {a}.', '{a} buries a {p} to the body.'],
    counter: ['{b} misses and {a} makes him pay with a {p}!', 'Beautiful counter {p} from {a}.', '{a} slips it and comes back with a {p}.'],
    bare: ["You could hear that {p} from the back row. Bone on bone from {a}.", '{a} cracks {b} with a bare {p}. Blood on the canvas.', "Raw knuckles from {a}! The {p} lands flush."],
  };
  const EDGE = {
    jab: ['{a} is controlling this with the jab.', '{a} pumps the jab, {b} walking onto it.', 'The jab keeps finding a home for {a}.'],
    power: ['{a} is getting the better of the exchanges.', '{a} letting the heavy hands go.', '{a} landing the harder shots right now.'],
    body: ['{a} working the body.', '{a} keeps going downstairs, investing for later.'],
  };
  const EVEN = ['They trade on even terms.', 'Good back and forth in the middle of the ring.', 'Neither man giving an inch.'];
  const QUIET = ['Both men feeling each other out.', 'A lull. They circle.', 'Not much landing in this stretch.', '{a} and {b} looking for an opening.'];
  const TIRED = ['{a} is breathing through his mouth.', '{a} looks heavy on his feet.', "The snap has gone from {a}'s punches."];

  const TAUNT = ['{a} drops his hands and sticks out his chin.', '{a} shakes his head at {b}: nothing there.', '{a} waves {b} in.', '{a} winds up the bolo punch for the crowd.'];

  const PLAN = {
    box: '{a} comes out on his toes. The corner wants him to box.', pressure: '{a} walks straight out to the middle. He means to crowd him now.', body: 'New orders for {a}: go downstairs.',
    counter: '{a} stands off this time and waits for a mistake.', hunt: '{a} needs something big, and he knows it.', survive: '{a} looks like he only wants to get through this one.',
  };

  class Commentary {
    constructor(bout, seed = 1) {
      this.bout = bout;
      this.rng = new BX.RNG(seed ^ 0x5bd1);       // own dice, so words never change the fight
      this.lines = [];
      this.sinks = [];
      this.last = 0;
      this.lastText = '';
      this.reset();
      bout.on((ev, b) => this.handle(ev, b));
    }
    onLine(fn) { this.sinks.push(fn); }
    reset() { this.acc = [0, 1].map(() => ({ jab: 0, pow: 0, body: 0, n: 0 })); this.run = { by: -1, n: 0, t: 0 }; }
    say(ev, text, cls = '') {
      const line = { round: ev.round, time: ev.time, clock: clock(ev.time), text, cls };
      this.lines.push(line);
      this.last = ev.time;
      for (const fn of this.sinks) fn(line);
    }
    fill(list, a, b, p) {
      let t;
      for (let i = 0; i < 4; i++) { t = this.rng.pick(list); if (t !== this.lastText) break; }
      this.lastText = t;
      return t.replaceAll('{a}', a.last).replaceAll('{b}', b.last).replaceAll('{p}', p || '');
    }

    handle(ev, bout) {
      const F = bout.f, who = F[ev.who], other = F[1 - ev.who];
      switch (ev.type) {
        case 'roundStart':
          this.last = 0; this.reset();
          this.say(ev, `Round ${ev.round}${ev.round === bout.rules.rounds ? ', the last' : ''}`, 'round');
          if (ev.round === 1) this.tape(ev, bout.f);
          break;
        case 'punch': this.punch(ev, bout); break;
        case 'hurt': this.say(ev, this.rng.pick([`${who.last} is hurt!`, `${who.last}'s legs just dipped!`, `${who.last} is in trouble here.`]), `hot c${other.i}`); break;
        case 'injury': this.injury(ev, bout); break;
        case 'knockdown': {
          const by = F[ev.by];
          const how = ev.body ? `A ${ev.name} to the body folds him.` : ev.counter ? `He never saw the counter ${ev.name}.` : `The ${ev.name} did it.`;
          this.say(ev, ev.out ? `${who.last} IS OUT! ${how}` : `DOWN GOES ${who.last.toUpperCase()}! ${how}${ev.num > 1 ? ` That's the ${ORD[ev.num] || 'latest'} time this round.` : ''}`, `big c${by.i}`);
          break;
        }
        case 'count': if (bout.f[ev.who].down) this.say(ev, `${['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][ev.n]}...`, 'count'); break;
        case 'rise': this.say(ev, ev.n >= 9 ? `${who.last} just beats the count!` : `${who.last} is up at ${ev.n}.`, 'hot'); break;
        case 'resume': this.say(ev, `The referee has a look and waves them on.`); break;
        case 'clinch': if (this.rng.chance(0.3)) this.say(ev, this.rng.pick(ev.hold === 'smother' ? [`${F[ev.by].last} grabs on for dear life.`, `${F[ev.by].last} smothers him and hangs on.`] : ev.hold === 'collar' ? [`${F[ev.by].last} hooks a hand behind the neck.`, `${F[ev.by].last} gets a collar tie.`] : [`${F[ev.by].last} ties him up.`, `They lock up, heads on shoulders.`])); break;
        case 'grip': if (this.rng.chance(0.4)) this.say(ev, `${F[ev.by].last} wins the inside position.`, `c${ev.by}`); break;
        case 'break': if (ev.by !== null && this.rng.chance(0.4)) this.say(ev, `${F[ev.by].last} shoves him off.`); break;
        case 'halt': if (ev.call === 'point') this.say(ev, `The clock is stopped while the referee tells the judges.`); break;
        case 'feint': if (ev.bite && ev.time - this.last > 4 && this.rng.chance(0.3)) this.say(ev, this.rng.pick([`${F[ev.by].last} feints and he bites on it.`, `Lovely feint by ${F[ev.by].last}.`]), `c${ev.by}`); break;
        case 'plan': { const p = PLAN[ev.plan]; if (p) this.say(ev, p.replace('{a}', F[ev.by].last), `c${ev.by}`); break; }
        case 'doctor': this.say(ev, ev.stop ? `The doctor has seen enough of ${who.last}.` : `The doctor takes a look at ${who.last} and lets it go on.`, 'hot'); break;
        case 'roundEnd': this.roundEnd(ev, bout); break;
        case 'taunt': this.say(ev, this.fill(TAUNT, F[ev.by], F[1 - ev.by]), `c${ev.by}`); break;
        case 'foul': {
          const by = F[ev.by].last, ref = bout.ref.name.split(' ').slice(-1)[0];
          if (ev.call === 'missed') { if (this.rng.chance(0.5)) this.say(ev, `That looked like ${/^[aeiou]/.test(ev.kind) ? 'an' : 'a'} ${ev.kind} from ${by}. ${ref} did not see it.`); }
          else this.say(ev, ev.call === 'point' ? `${ref} has had enough. A point off ${by} for the ${ev.kind}!` : `${ref} warns ${by}: ${ev.kind}.`, ev.call === 'point' ? 'hot' : '');
          break;
        }
        case 'result':
          if (!ev.result.early) this.say(ev, 'The final bell! We go to the scorecards.', 'big');
          this.say(ev, Commentary.verdict(ev.result), ev.result.early ? 'big' : 'big hold');
          break;
      }
    }

    /* Size is worth mentioning only when it is one-sided. */
    tape(ev, [a, b]) {
      this.say(ev, `Your referee is ${this.bout.ref.name}.`);
      const out = [], gap = (v, min, say) => { const d = v(a) - v(b); if (Math.abs(d) >= min) { const f = d > 0 ? a : b; out.push([f, say(f, Math.round(Math.abs(d)))]); } };
      gap((f) => f.src.reach, 6, (f, d) => `${f.last} has ${BX.Units.sayLength(d)} of reach to work with.`);
      gap((f) => f.src.height, 7, (f, d) => `${f.last} stands ${BX.Units.sayLength(d)} taller.`);
      gap((f) => f.scales.fight, 6, (f, d) => `${f.last} has come in ${BX.Units.sayWeight(d)} heavier tonight.`);
      for (const f of [a, b]) if (f.scales.drain > 0.5) out.push([f, `${f.last} looks drawn. That was a hard weight cut.`]);
      for (const [f, text] of out) this.say(ev, text, `c${f.i}`);
    }

    punch(ev, bout) {
      const f = bout.f[ev.by], o = bout.f[1 - ev.by], landed = ev.res === 'clean' || ev.res === 'glance';
      if (landed) {
        const a = this.acc[ev.by];
        a.n++; ev.p === 'jab' ? a.jab++ : (a.pow += 1.5); if (ev.body) a.body++;
        if (this.run.by === ev.by && ev.time - this.run.t < 1.1) this.run.n++; else this.run = { by: ev.by, n: 1 };
        this.run.t = ev.time;
        if (ev.flush && ev.F > 2.3 && ev.time - this.last > 1.2) {
          const set = ev.counter ? FLUSH.counter : ev.body ? FLUSH.body : bout.rules.bare && this.rng.chance(0.6) ? FLUSH.bare : FLUSH.head;
          this.say(ev, this.fill(set, f, o, ev.name), `c${f.i}`);
        } else if (this.run.n === 3 && ev.time - this.last > 2) {
          this.say(ev, `${f.last} puts three together${ev.body ? ', finishing downstairs' : ''}.`, `c${f.i}`);
        }
      }
      if (ev.time - this.last > 13) this.flow(ev, bout);
    }

    /* A line about the stretch of action nobody has described yet. */
    flow(ev, bout) {
      const [x, y] = this.acc, vx = x.jab + x.pow, vy = y.jab + y.pow;
      const tired = bout.f.find((f) => f.en < 0.32);
      if (tired && this.rng.chance(0.3)) this.say(ev, this.fill(TIRED, tired, bout.f[1 - tired.i]));
      else if (vx + vy < 3) this.say(ev, this.fill(QUIET, bout.f[0], bout.f[1]));
      else if (Math.abs(vx - vy) / (vx + vy) < 0.25) this.say(ev, this.fill(EVEN, bout.f[0], bout.f[1]));
      else {
        const i = vx > vy ? 0 : 1, a = this.acc[i];
        this.say(ev, this.fill(a.body > a.n * 0.45 ? EDGE.body : a.jab > a.pow ? EDGE.jab : EDGE.power, bout.f[i], bout.f[1 - i]), `c${i}`);
      }
      this.reset();
    }

    injury(ev, bout) {
      const n = bout.f[ev.who].last, bare = bout.rules.bare;
      const text = {
        cut: () => `${n} is cut on the ${ev.site}${ev.sev > 1.6 ? ', and it looks nasty' : ''}.`,
        cutReopen: () => `The cut on ${n}'s ${ev.site} is open again. The corner's work is undone.`,
        cutWorse: () => bare && ev.sev > 2.2 ? `The gash on ${n}'s ${ev.site} is wide open. Blood everywhere.` : `The cut on ${n}'s ${ev.site} is getting worse.`,
        swelling: () => `${n}'s ${ev.side === 'L' ? 'left' : 'right'} eye is starting to swell.`,
        eyeShut: () => `${n}'s ${ev.side === 'L' ? 'left' : 'right'} eye has closed completely.`,
        nose: () => `${n}'s nose is broken${bare ? ', bent clean sideways' : ''}!`,
        jaw: () => `Something is wrong with ${n}'s jaw.`,
        orbital: () => `${n} is pawing at his eye. That could be the orbital bone.`,
        ribs: () => `${n} winces and drops his elbow. The ribs may have gone.`,
        tooth: () => `Something white just flew out of ${n}'s mouth. That was a tooth!`,
        handL: () => `${n} shakes out his left hand. He may have broken it.`,
        handR: () => `${n} shakes out his right hand. He may have broken it.`,
      }[ev.kind];
      this.say(ev, text(), 'blood');
    }

    roundEnd(ev, bout) {
      const [a, b] = ev.stats;
      this.say(ev, `Bell. Landed: ${bout.f[0].last} ${a.landed} of ${a.thrown}, ${bout.f[1].last} ${b.landed} of ${b.thrown}.`, 'bell');
    }

    static verdict(r) {
      if (r.winner === null) return `It's a draw. ${r.detail}.`;
      const name = r.corners[r.winner].name;
      return r.early ? `${name} wins by ${r.method} in round ${r.round}. ${r.detail}.` : `${name} wins. ${r.detail}.`;
    }
  }

  BX.Commentary = Commentary;
  BX.clock = clock;
})(globalThis);
