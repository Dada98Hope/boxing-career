/* The bare-knuckle career: ten organisations, one ladder, and a body that will not last.
   Separate from the boxing career in every way, save included. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { clamp, logistic, WEIGHTS, KEYS } = BX, { overall } = BX.Fighter, YEAR = 52, START = 2026, PAST = 50;      // years of history before he turns up
  const TOP = 9, PER = 5;                          // the last rung, and men per weight class in each organisation

  /* std, contender and title: [rounds, seconds a round]. rep: the name you need before they ring you. */
  const ORGS = [
    { key: 'BARN', name: 'Barn Burners', lvl: 41, rep: 0, pay: 80, venues: ['barn'], std: [1, 300], contender: [1, 420], title: [1, 600], clinch: 'fight', elbows: true, rough: 2.2, blind: 0.3, doctor: 'lenient', scoring: 'referee', text: 'One long round on straw. Elbows, holding and hitting, and a farmer who says when it is over.' },
    { key: 'CPK', name: 'Car Park Kings', lvl: 45, rep: 5, pay: 150, venues: ['carpark'], std: [2, 180], contender: [2, 180], title: [3, 180], clinch: 'fight', elbows: true, rough: 2, blind: 0.35, doctor: 'lenient', scoring: 'referee', text: 'Three floors down, lit by headlights. Elbows are fine and nobody breaks a clinch.' },
    { key: 'SFC', name: 'Scrapyard Fight Club', lvl: 50, rep: 11, pay: 250, venues: ['scrapyard'], std: [3, 120], contender: [3, 120], title: [5, 120], clinch: 'fight', elbows: true, rough: 1.8, blind: 0.45, doctor: 'lenient', scoring: 'referee', text: 'Two-minute rounds between the wrecks. Elbows allowed.' },
    { key: 'DOCK', name: 'Dockers Rules', lvl: 55, rep: 18, pay: 400, venues: ['docks'], std: [3, 180], contender: [4, 180], title: [5, 180], clinch: 'fight', elbows: false, rough: 1.7, blind: 0.5, doctor: 'lenient', scoring: 'referee', text: 'Clinch fighting is the old dockside way. Keep the elbows down.' },
    { key: 'ABT', name: 'Abattoir Nights', lvl: 60, rep: 26, pay: 700, venues: ['slaughter'], std: [4, 120], contender: [4, 150], title: [6, 120], clinch: 'fight', elbows: true, rough: 1.5, blind: 0.55, doctor: 'lenient', scoring: 'judges', text: 'Tiled floor, a drain in the middle. The last place on the ladder that lets elbows go.' },
    { key: 'IQ', name: 'Iron Quarry', lvl: 65, rep: 35, pay: 1100, venues: ['quarry'], std: [5, 120], contender: [5, 120], title: [7, 120], clinch: 'fight', elbows: false, rough: 1.3, blind: 0.7, doctor: 'normal', scoring: 'judges', text: 'Fires, floodlights and a thousand people on the rocks. The clinch is still a fight.' },
    { key: 'WW', name: 'Warehouse Wars', lvl: 69, rep: 45, pay: 1800, venues: ['warehouse'], std: [3, 180], contender: [4, 180], title: [5, 180], clinch: 'break', elbows: false, rough: 1.2, blind: 0.8, doctor: 'normal', scoring: 'judges', text: 'The first real referees. They part you in the clinch.' },
    { key: 'RFL', name: 'Raw Fist League', lvl: 73, rep: 55, pay: 3000, venues: ['warehouse', 'tramshed'], std: [5, 120], contender: [5, 150], title: [5, 180], clinch: 'break', elbows: false, rough: 1.1, blind: 0.9, doctor: 'normal', scoring: 'judges', text: 'Streamed every month. Scouts from the top watch every card.' },
    { key: 'COK', name: 'Crown of Knuckles', lvl: 77, rep: 66, pay: 5000, venues: ['tramshed'], std: [5, 150], contender: [5, 180], title: [6, 180], clinch: 'break', elbows: false, rough: 1, blind: 1, doctor: 'normal', scoring: 'judges', text: 'The waiting room. Half of the BKC roster wore this crown first.' },
    { key: 'BKC', name: 'Broken Knuckle Championship', lvl: 82, rep: 77, pay: 12000, venues: ['bkcarena'], std: [5, 180], contender: [3, 300], title: [5, 300], clinch: 'break', elbows: false, rough: 1, blind: 1, doctor: 'normal', scoring: 'judges', text: 'The top of the sport. Five threes, contenders three fives, champions five fives.' },
  ];
  const DRILLS = {
    bag:    { name: 'Heavy bag, bare hands', text: 'No gloves, no wraps, just the bag.', load: 1.1, up: { power: 1.2, strength: 1, workRate: 0.4 } },
    craft:  { name: 'Hands and feet', text: 'Boxing school: the jab, moving, making them miss.', load: 0.7, up: { jab: 1, defense: 1, counter: 0.9, footwork: 0.9, reflexes: 0.5 } },
    road:   { name: 'Road and hills', text: 'Running until it hurts. The base of your fitness.', load: 1.1, cardio: 1, up: { stamina: 1.2, recovery: 0.9, speed: 0.6, workRate: 0.5 } },
    clinch: { name: 'Clinch and dirty work', text: 'Collar ties, short punches, your head in the right place.', load: 1, up: { inside: 1.5, strength: 0.6, body: 0.3 } },
    spar:   { name: 'Hard sparring', text: 'Real rounds with men who hit back. Teaches the most.', load: 1.4, cardio: 0.4, up: { iq: 1.3, defense: 0.6, counter: 0.6, reflexes: 0.5, heart: 0.5, jab: 0.4 } },
    tough:  { name: 'Conditioning', text: 'Neck, stomach and skin made harder to break.', load: 0.8, cardio: 0.3, up: { chin: 0.5, body: 1, cutRes: 0.5 } },
  };
  const PLAN = { bag: 1, craft: 2, road: 2, clinch: 1, spar: 1, tough: 0 };
  const CARE = {
    hands: { name: 'Hand surgery', text: 'Pins, plates and three months of nothing.', cost: 9000, weeks: 12, heals: 45 },
    skin: { name: 'Scar tissue removed', text: 'A surgeon cuts out the old scars so new skin can hold.', cost: 6000, weeks: 7, heals: 45 },
    teeth: { name: 'New teeth', text: 'Nobody has to know. It does not help you fight.', cost: 2500, weeks: 1, heals: 0 },
  };
  const HOW = { KO: 'by knockout', TKO: 'by stoppage', RTD: 'when the corner stopped it', DQ: 'by disqualification', UD: 'on points', SD: 'on a split decision', MD: 'on a majority decision', PTS: 'on points' };
  const FACE = ['left eyebrow', 'right eyebrow', 'left cheek', 'right cheek', 'forehead', 'nose', 'lip'];

  const book = (m) => m.t || (m.t = { b: {}, w: {}, d: {}, top: 0 });
  const worthy = (m) => BX.Hall.bare(m, TOP).points >= BX.Hall.MIN || !!(m.t && m.t.w[TOP]);      // remembered after he stops

  class Bare {
    get slot() { return 'bare'; }
    /* The world without him, fifty years back. Its clock runs up to week 0, the day he arrives. */
    static before(seed, div, hero) {
      const c = new Bare(); c.rng = new BX.RNG(seed);
      Object.assign(c, { seed, w: -PAST * YEAR, div, men: new Map(), next: 1, champs: ORGS.map(() => 0), line: ORGS.map(() => []), news: [], hero });
      c.fill(true); return c;
    }
    static create(seed, o, world) {
      const c = world || Bare.before(seed, o.weight, o.name), talent = { gifted: 91, good: 85, honest: 78 }[o.talent] || 85, rng = c.rng;
      while (c.w < 0) c.world(true);
      const f = BX.Fighter.generate(rng, { name: o.name, style: o.style, weight: o.weight, level: 46 + (talent - 85) * 0.4, age: 20, spread: 4, potential: Math.round(talent + rng.range(-2, 3)), temper: o.temper });
      Object.assign(f, { nick: o.nick || f.nick, stance: o.stance, height: o.height, reach: o.reach, look: { ...o.look, scars: [] } });
      const W = WEIGHTS[o.weight]; f.walk = Math.round(W.lb * (W.open ? 0.95 : 1.06));
      const m = { id: c.next++, name: o.name, nat: o.nat, style: o.style, div: o.weight, div0: o.weight, org: 0, lvl: overall(f), pot: f.potential, born: -20 * YEAR, cliff: f.cliffAge, wear: 0, W: 0, L: 0, D: 0, K: 0, run: 0, pts: 900, seed: 1, next: 1e9, st: 'bare', hist: [], titles: 0, you: f };
      c.men.set(m.id, m);
      Object.assign(c, { id: m.id, f, rep: 0, money: 300, fit: 58, tired: 8, plan: { ...PLAN }, eat: 0, hands: 0, skin: 0, head: 0, lost: 0, noses: 0, banned: 0, injuries: [], offers: [], fight: null, due: '', shot: false, invite: false, log: [], track: [], face: null, over: null, last: null, best: 0, belts: [], gains: {} });
      c.note(`${o.name} fights for the first time on a farm outside town. Somebody puts down straw.`); c.newOffers(); c.mark();
      return c;
    }
    pack() { const { rng, ...o } = this; return { ...o, state: rng.s }; }
    static unpack(o) { const c = Object.assign(new Bare(), o); delete c.state; c.rng = new BX.RNG(1); c.rng.s = o.state; c.f = c.rec.you; if (!c.line) c.addPast(); return c; }
    /* A career from before there was any history: it gets fifty years of it, and keeps its own men and champions. */
    addPast() {
      const old = Bare.before(this.seed ^ 0x51ed270b, this.div, this.hero), base = this.next; while (old.w < 0) old.world(true);
      this.line = old.line.map((l) => l.map(([name, id, nat, a, z, d, how]) => [name, id + base, nat, a, z ?? 0, d, how || 'gave it up']));
      for (const m of old.men.values()) { m.id += base; m.hist = m.hist.map(([w, id, ...r]) => [w, id + base, ...r]); if (m.st !== 'ret') { m.st = 'ret'; m.ret = 0; } if (worthy(m)) this.men.set(m.id, m); }
      this.next += old.next;
      for (const m of this.men.values()) if (!m.t && (m.you || m.st !== 'ret')) { const t = book(m); for (const h of m.hist) { const [key, title] = h[6].split(' '), o = ORGS.findIndex((x) => x.key === key); if (o === TOP && h[3] === 'W') t.top++; if (title) t.b[o] = (t.b[o] || 0) + 1; } }
      for (const m of this.men.values()) if (m.titles && m.st !== 'ret' && !m.you) book(m).w[m.org] = Math.max(book(m).w[m.org] || 0, 1);
      if (this.over) { this.rec.st = 'ret'; this.rec.ret = this.over.w; }
      const you = book(this.rec); for (const [, o] of this.belts) you.w[o] = (you.w[o] || 0) + 1;
      for (const h of this.rec.hist) if (h[3] === 'W' && / title$/.test(h[6])) { const o = ORGS.findIndex((x) => x.key === h[6].split(' ')[0]); you.d[o] = (you.d[o] || 0) + 1; }
      for (const o in you.d) you.d[o] = Math.max(0, you.d[o] - (you.w[o] || 0));
      this.champs.forEach((id, o) => { const m = this.get(id); if (m) this.line[o].push([m.name, m.id, m.nat, 0, null, 0, '']); });
    }
    brief() { const r = this.rec; return { name: r.name, look: this.f.look, age: Math.floor(this.age()), year: this.year, record: `${r.W}-${r.L}-${r.D}`, org: ORGS[r.org].name, over: !!this.over }; }

    /* ---------------- who and when ---------------- */
    get(id) { return this.men.get(id); }
    get rec() { return this.men.get(this.id); }
    get org() { return ORGS[this.rec.org]; }
    get year() { return START + Math.floor(this.w / YEAR); }
    age(m = this.rec) { return (this.w - m.born) / YEAR; }
    note(text, kind = 'you') { this.log.push([this.w, text, kind]); if (this.log.length > 300) this.log.shift(); }
    say(text, id) { if (this.news) { this.news.unshift([this.w, text, id]); this.news.length = Math.min(this.news.length, 40); } }
    roster(org) { return [...this.men.values()].filter((m) => m.org === org && m.st === 'bare'); }
    table(org) { const ch = this.champs[org]; return this.roster(org).sort((a, b) => (b.id === ch) - (a.id === ch) || b.pts - a.pts); }
    rank(m = this.rec) { const t = this.table(m.org), i = t.indexOf(m); return this.champs[m.org] === m.id ? 0 : i + (this.champs[m.org] ? 0 : 1); }
    /* His own class, the one below and the one above, all in one. */
    get classes() { return [this.div - 1, this.div, this.div + 1].filter((d) => d >= 0 && d < WEIGHTS.length); }
    get band() { const top = WEIGHTS[Math.max(...this.classes)]; return { ref: this.div, lb: top.open ? null : top.lb }; }
    bandText(wt = (lb) => `${lb} lb`) { const l = this.classes, lo = WEIGHTS[l[0]], hi = WEIGHTS[l[l.length - 1]], from = l[0] ? WEIGHTS[l[0] - 1].lb : 0; return `${lo.name} to ${hi.name.toLowerCase()}${hi.open ? `, over ${wt(from)}` : from ? `, ${wt(from)} to ${wt(hi.lb)}` : `, up to ${wt(hi.lb)}`}`; }

    /* ---------------- everybody else ---------------- */
    full(m) {
      if (m.you) return m.you;
      const f = BX.World.prototype.full.call(this, m), rng = new BX.RNG(m.seed ^ 0x2c1b3c6d); f.weight = m.div;
      const n = Math.min(7, Math.floor((m.W + m.L) * 0.14 + m.L * 0.3)); f.look = { ...f.look, scars: Array.from({ length: n }, () => ({ site: rng.pick(FACE), at: rng.range(-1, 1), sev: rng.range(0.6, 2.4) })) };
      if (m.W + m.L > 12 && rng.chance(0.6)) f.look.nose = 'Flattened';
      return f;
    }
    recruit(org, div, age = this.rng.range(20, 31)) {
      const { rng } = this, nat = rng.pick(Object.keys(BX.NATIONS)), N = BX.NATIONS[nat], O = ORGS[org]; let name; do name = `${rng.pick(N.first)} ${rng.pick(N.last)}`; while (name === this.hero || [...this.men.values()].some((x) => x.name === name));
      const n = Math.max(0, Math.round((age - 20) * rng.range(0.6, 2.2))), good = clamp(0.5 + org * 0.035 + rng.gauss(0, 0.08), 0.2, 0.95), W = Math.round(n * good), lvl = O.lvl - (org === TOP ? 2 : 0) + rng.gauss(0, 3.2);
      const m = { id: this.next++, name, nat, style: rng.pick(Object.keys(BX.STYLES)), div, div0: div, org, lvl, pot: Math.max(lvl, O.lvl + rng.range(0, 16)), born: Math.round(this.w - age * YEAR), cliff: rng.range(29, 34), wear: n * 3, W, L: n - W, D: 0, K: Math.round(W * rng.range(0.4, 0.8)), run: 0, pts: 1000 + (lvl - O.lvl) * 9 + rng.gauss(0, 20), seed: (rng.next() * 2 ** 32) >>> 0, next: this.w + rng.int(0, 9), st: 'bare', hist: [], titles: 0 };
      this.men.set(m.id, m); return m;
    }
    fill(first) {
      for (let o = 0; o <= TOP; o++) { for (const d of this.classes) { const n = this.roster(o).filter((m) => m.div === d && !m.you).length; for (let i = n; i < PER; i++) this.recruit(o, d); } if (first) { this.crown(o, this.table(o)[0]); } }
    }
    quick(a, b, rounds) {
      const { rng } = this, d = a.lvl - b.lvl, win = rng.chance(logistic(d / 5)) ? 0 : 1;
      if (rng.chance(0.62 + Math.abs(d) * 0.012)) return { win, m: rng.chance(0.4) ? 'KO' : 'TKO', rd: Math.max(1, Math.ceil(rng.next() * rounds)) };
      return { win, m: rng.chance(0.25) ? 'SD' : 'UD', rd: rounds };
    }
    /* A belt changes hands, or is left behind. line: [name, id, nation, from, to, defences, how it ended]. */
    crown(org, m) { this.champs[org] = m.id; m.titles++; const t = book(m); t.w[org] = (t.w[org] || 0) + 1; this.line[org].push([m.name, m.id, m.nat, this.w, null, 0, '']); }
    uncrown(org, how) { this.champs[org] = 0; const r = this.line[org][this.line[org].length - 1]; if (r && r[4] === null) { r[4] = this.w; r[6] = how; } }
    /* Books: records, points, belts. a and b in one organisation. */
    record(a, b, x, org, title) {
      const s = x.win === null ? 0.5 : x.win ? 0 : 1, e = logistic((a.pts - b.pts) / 70), k = title ? 70 : 52, how = [x.m, x.rd];
      a.pts += k * (s - e); b.pts -= k * (s - e);
      for (const [m, o, won] of [[a, b, x.win === null ? null : !x.win], [b, a, x.win === null ? null : !!x.win]]) {
        if (won === null) { m.D++; m.run = 0; } else if (won) { m.W++; if (x.m === 'KO' || x.m === 'TKO' || x.m === 'RTD') m.K++; m.run = Math.max(1, m.run + 1); } else { m.L++; m.run = Math.min(-1, m.run - 1); }
        if (title) { const t = book(m); t.b[org] = (t.b[org] || 0) + 1; } if (won && org === TOP) book(m).top++;
        m.hist.push([this.w, o.id, o.name, won === null ? 'D' : won ? 'W' : 'L', ...how, `${ORGS[org].key}${title ? ' title' : ''}`]); if (!m.you && m.hist.length > 14) m.hist.shift();
        if (!m.you) { m.wear += won ? 2.5 : 5; m.next = this.w + this.rng.int(won ? 8 : 12, won ? 18 : 28); }
      }
      if (title && x.win !== null) { const W = x.win ? b : a, L = x.win ? a : b, was = this.champs[org]; if (was === W.id) { const t = book(W), r = this.line[org][this.line[org].length - 1]; t.d[org] = (t.d[org] || 0) + 1; if (r) r[5]++; } else { if (was) this.uncrown(org, `lost to ${W.name}`); this.crown(org, W); if (!W.you && !L.you || org === TOP) this.say(`${W.name} beat ${L.name} for the ${ORGS[org].key} title.`, W.id); } }
    }
    world(early) {
      const { rng } = this; if (early) this.w++;
      for (let o = 0; o <= TOP; o++) {
        if (!rng.chance(0.6)) continue;
        const t = this.table(o).filter((m) => !m.you && !m.booked && m.next <= this.w), ch = this.get(this.champs[o]); if (t.length < 2) continue;
        if (!ch) { this.record(t[0], t[1], this.quick(t[0], t[1], ORGS[o].title[0]), o, true); continue; }
        if (ch === t[0]) { this.record(ch, t[1], this.quick(ch, t[1], ORGS[o].title[0]), o, true); continue; }
        const i = rng.int(0, t.length - 2); this.record(t[i], t[i + 1], this.quick(t[i], t[i + 1], ORGS[o].std[0]), o);
      }
      if (this.w % 26 === 0) this.season();
    }
    /* Twice a year men get better, get old, move up, or are never seen again. */
    season() {
      const { rng } = this;
      for (const m of this.men.values()) {
        if (m.you || m.st !== 'bare') continue; const a = this.age(m), cliff = m.cliff - m.wear / 45;
        m.lvl += a < cliff ? (m.pot - m.lvl) * 0.07 * rng.range(0.4, 1.6) : -rng.range(0.4, 1.7);
        if (!m.booked && (a > 39 || (a > cliff + 2 && rng.chance(0.3)) || m.run <= -5 || m.wear > 130 && rng.chance(0.3))) this.gone(m);
      }
      for (let o = TOP; o > 0; o--) for (const d of this.classes) {             // empty places are filled from the rung below
        const n = this.roster(o).filter((m) => m.div === d && !m.you).length;
        for (let i = n; i < PER; i++) { const up = this.table(o - 1).find((m) => m.div === d && !m.you && !m.booked && m.lvl > ORGS[o].lvl - 6); if (up) this.move(up, o); else break; }
        const mine = this.roster(o).filter((m) => m.div === d && !m.you && !m.booked), weak = mine.sort((a, b) => a.lvl - b.lvl)[0], best = this.table(o - 1).find((m) => m.div === d && !m.you && !m.booked);
        if (weak && best && best.lvl > weak.lvl + 3 && this.champs[o] !== weak.id) { this.move(weak, o - 1); this.move(best, o); }
      }
      this.fill();
    }
    move(m, org) { if (this.champs[m.org] === m.id) this.uncrown(m.org, `left for ${ORGS[org].key}`); m.org = org; m.pts = 960 + (m.lvl - ORGS[org].lvl) * 6; }
    gone(m) { if (this.champs[m.org] === m.id) { this.uncrown(m.org, 'retired'); if (m.org >= 7) this.say(`${m.name} has walked away with the ${ORGS[m.org].key} belt.`, m.id); } m.st = 'ret'; m.ret = this.w; const p = BX.Hall.bare(m, TOP).points; if (p >= BX.Hall.MIN) this.say(`${m.name} goes into the Hall of Fame with ${p} points.`, m.id);
      if (!worthy(m) && (!this.rec || !this.rec.hist.some((h) => h[1] === m.id))) this.men.delete(m.id); }

    /* ---------------- your body ---------------- */
    /* How he would fight tonight, as attribute changes. */
    condition() {
      const x = {}, add = (k, v) => (x[k] = (x[k] || 0) + v), { hands, skin, head, fit, tired } = this, bad = this.injuries.reduce((m, i) => Math.max(m, i.weeks), 0);
      add('stamina', (fit - 75) * 0.34 - tired * 0.12); add('recovery', (fit - 75) * 0.1); for (const k of ['speed', 'reflexes', 'footwork']) add(k, -tired * 0.06);
      add('power', -hands * 0.16); add('jab', -hands * 0.12); add('cutRes', -skin * 0.34); add('chin', -head * 0.09); add('reflexes', -Math.max(0, head - 40) * 0.11); add('speed', -Math.max(0, head - 50) * 0.08);
      if (bad) for (const k of ['strength', 'speed', 'power', 'defense']) add(k, -Math.min(10, 2 + bad));
      return x;
    }
    ready() { const g = BX.Fighter.clone(this.f), x = this.condition(); for (const k in x) g.attr[k] = clamp(g.attr[k] + x[k], 1, 99); g.age = this.age(); g.walk = Math.round(g.walk * 10) / 10; return g; }
    scale(walk = this.f.walk) { const g = BX.Fighter.clone(this.f); g.walk = walk; return BX.Fighter.scales(g, false, this.band); }
    load() { let n = 0, load = 0, cardio = 0; for (const k in this.plan) { n += this.plan[k]; load += this.plan[k] * DRILLS[k].load; cardio += this.plan[k] * (DRILLS[k].cardio || 0); } return { n, load, cardio }; }
    /* What the punishment looks like in words. */
    health() { const { head: h } = this; return h < 20 ? 'Sharp' : h < 40 ? 'A few headaches' : h < 60 ? 'Forgets names and loses his keys' : h < 80 ? 'Slurs when he is tired' : 'One bad night from the end'; }
    /* His face in the weeks after a fight. */
    mug(m, src) {
      const o = BX.freshFace(src), F = m.you ? this.face : null; if (!F) return o; const k = Math.max(0, 1 - (this.w - F.w) / 9);
      if (k <= 0) return o; const heal = (x) => Object.fromEntries(Object.entries(x).map(([a, b]) => [a, b * k * k]));
      return { ...o, swell: { L: F.swell.L * k * k, R: F.swell.R * k * k }, marks: heal(F.marks), cuts: k > 0.25 ? F.cuts.map((c) => ({ site: c.site, sev: c.sev * (0.5 + k * 0.5), bleed: 0, run: 0, stitched: true })) : [], breaks: k > 0.3 ? F.breaks : {} };
    }
    train() {
      const { f, rng, plan } = this, a = this.age(), l = this.load(), gains = {}, before = { ...f.attr }, hurt = this.injuries.some((i) => i.weeks > 2), rest = this.banned > this.w || hurt ? 0.45 : 1;
      this.tired = clamp(this.tired + l.load * 2.9 * rest - 13 - f.attr.recovery * 0.04 - this.tired * 0.16, 0, 100);
      const goal = clamp(34 + (l.cardio * 15 + l.load * 2.6) * rest, 20, 100); this.fit += (goal - this.fit) * (goal > this.fit ? 0.12 : 0.05);
      f.age = a; const past = a > BX.Fighter.effectiveCliff(f), young = a < 24 ? 1.25 : a < 28 ? 1 : 0.7, worn = clamp(1.25 - this.tired / 110, 0.25, 1);
      if (past) { const walk = f.walk; BX.Fighter.develop(f, rng, { years: 1 / YEAR, training: l.n > 3 ? 1.1 : 0.6 }); f.walk = walk; }
      const ovr = overall(f);
      for (const k in plan) for (const [s, r] of Object.entries(DRILLS[k].up)) { const top = clamp(Math.max(f.attr[s], f.potential + (f.attr[s] - ovr) * 0.7), 1, 99); f.attr[s] = clamp(f.attr[s] + (top - f.attr[s]) * 0.0043 * plan[k] * r * young * worn * rest * (past ? 0.4 : 1) * rng.range(0.6, 1.4), 1, 99); }
      if (rest === 1) { this.hands = clamp(this.hands + plan.bag * 0.06, 0, 100); this.head = clamp(this.head + plan.spar * 0.035, 0, 100); if (rng.chance(plan.spar * 0.006 + this.tired * 0.00012)) { const h = rng.pick([['Bruised ribs', 3], ['Sprained wrist', 4], ['Split eyebrow from sparring', 3], ['Pulled calf', 3]]); this.injuries.push({ label: h[0], weeks: h[1] }); this.note(`Hurt in training: ${h[0].toLowerCase()}.`, 'hurt'); } }
      f.walk = clamp(f.walk + this.eat * 0.55 + rng.range(-0.15, 0.15), WEIGHTS[this.classes[0]].lb * 0.94, this.band.lb ? this.band.lb * 1.2 : 330);
      for (const k of KEYS) gains[k] = f.attr[k] - before[k]; this.gains = gains;
      this.hands = Math.max(0, this.hands - 0.1); this.skin = Math.max(0, this.skin - 0.08);
      for (const i of this.injuries) i.weeks -= 1; this.injuries = this.injuries.filter((i) => i.weeks > 0);
      this.money += this.over ? 0 : 60;                    // working the doors at weekends
    }
    care(k) { const x = CARE[k]; if (!x || this.money < x.cost || this.fight || this.due || this.over || (k === 'teeth' ? !this.lost : this[k] < 8)) return false; this.money -= x.cost; if (k === 'teeth') this.lost = 0; else { this[k] = Math.max(0, this[k] - x.heals); this.injuries.push({ label: `After surgery: ${x.name.toLowerCase()}`, weeks: x.weeks }); this.banned = Math.max(this.banned, this.w + x.weeks); if (k === 'skin') this.f.look.scars = (this.f.look.scars || []).slice(-2); } this.note(`${x.name}.`, 'hurt'); this.offers = this.offers.filter((o) => o.w >= this.banned); return true; }

    /* ---------------- finding fights ---------------- */
    bout(org, kind) { return ORGS[org][kind === 'title' ? 'title' : kind === 'contender' ? 'contender' : 'std']; }
    offer(m, kind, weeks, more = {}) {
      const N = BX.NATIONS[this.rng.chance(0.7) || m.org === TOP ? this.rec.nat : m.nat], O = ORGS[m.org], city = this.rng.pick(N.cities), [rounds, time] = this.bout(m.org, kind), w = this.w + weeks;
      const v = BX.Rules.venueFor('bare', this.crowd(O, kind), city, `${this.seed}${m.id}${w}`, { only: O.venues });
      return { o: m.id, org: m.org, kind, w, rounds, time, city, v, purse: Math.round((O.pay * (kind === 'title' ? 3 : kind === 'contender' ? 1.6 : 1) * (0.8 + this.rep / 120)) / 10) * 10, until: this.w + 3, ...more };
    }
    /* How big a night it is, for the places this organisation uses. */
    crowd(O, kind) { const [lo, hi] = BX.Rules.VENUES[O.venues[0]].hype; return lo + (hi - lo) * (0.2 + this.rep / 300 + (kind === 'title' ? 0.4 : kind === 'contender' ? 0.18 : 0)); }
    get champ() { return this.champs[this.rec.org] === this.id; }
    newOffers() {
      this.offers = []; if (this.over || this.fight) return;
      const { rec, rng } = this, O = rec.org, soon = Math.max(0, this.banned - this.w), free = (m) => m && !m.you && m.st === 'bare' && !m.booked && m.next <= this.w + soon + 12, table = this.table(O), recent = new Set(rec.hist.slice(-2).map((h) => h[1]));
      const pool = table.filter((m) => free(m) && !recent.has(m.id)), me = table.indexOf(rec), used = new Set(), ch = this.get(this.champs[O]);
      const push = (m, kind, lo, hi, more) => { if (m && !used.has(m.id)) { used.add(m.id); this.offers.push(this.offer(m, kind, soon + rng.int(lo, hi), more)); } }, near = (d) => pool.filter((m) => !used.has(m.id) && m !== ch).sort((a, b) => Math.abs(table.indexOf(a) - me - d) - Math.abs(table.indexOf(b) - me - d))[0];
      if (this.champ) { for (const m of pool.slice(0, 2)) push(m, 'title', 6, 10); if (O < TOP) this.invite = true; }
      else {
        if (this.shot) push(ch ? (ch.booked ? null : ch) : pool[0], 'title', 7, 11);
        else if (this.rank() <= 5) push(pool.filter((m) => m !== ch && table.indexOf(m) <= 6)[0], 'contender', 6, 9);
        push(near(-3), 'std', 5, 9); push(near(3), 'std', 4, 7);
        if (O < TOP && this.rep >= ORGS[O + 1].rep) this.invite = true;
      }
      // Somebody above has lost an opponent and needs a man who will say yes.
      if (O < TOP && rec.W >= 2 && rec.run > 0) {
        const far = O >= 6 && O < TOP - 1 && rng.chance(0.02 + this.rep / 1400), up = far ? TOP : O + 1; if (far || rng.chance(this.rep >= ORGS[up].rep - 7 ? 0.2 : 0.04)) { const m = this.table(up).filter((x) => x.id !== this.champs[up] && free(x)); push(m[rng.int(Math.floor(m.length / 2), m.length - 1)], 'std', 1, 2, { callUp: true, until: this.w + 1 }); }
      }
    }
    blocked() { return this.over ? 'It is over.' : this.fight ? 'You already have a fight.' : ''; }
    accept(i) {
      const o = this.offers[i], m = o && this.get(o.o); if (this.blocked() || !m || m.booked || m.st !== 'bare' || o.w < this.banned) return false;
      this.fight = { ...o, seed: (this.rng.next() * 2 ** 32) >>> 0 }; m.booked = true; this.offers = [];
      this.note(`Agreed to fight ${m.name} for ${ORGS[o.org].name}${o.kind === 'title' ? ', for the title' : o.kind === 'contender' ? ', winner gets a title shot' : ''}.`); return true;
    }
    pullOut() { const m = this.get(this.fight.o); if (m) { m.booked = false; m.next = this.w + 3; } this.rep = Math.max(0, this.rep - 5); this.shot = false; this.note(`Pulled out against ${m ? m.name : 'his man'}. People remember that.`, 'hurt'); this.fight = null; this.newOffers(); }
    /* Up a rung. A belt is left behind. */
    sign() {
      if (!this.invite || this.fight || this.rec.org >= TOP) return false; const o = this.rec.org + 1; if (this.champ) this.say(`${this.rec.name} left the ${this.org.key} belt behind to move up.`, this.id);
      this.join(o); this.note(`Signed with ${ORGS[o].name}.`, 'belt'); this.newOffers(); return true;
    }
    join(o) { const m = this.rec; if (this.champ) this.uncrown(m.org, o > m.org ? `left for ${ORGS[o].key}` : 'released'); m.org = o; m.pts = 965; this.invite = false; this.shot = false; this.best = Math.max(this.best, o); }

    /* ---------------- time ---------------- */
    week() {
      if (this.over || this.due) return this.due; this.train(); this.w++; this.world(); this.rec.lvl = overall(this.f); this.rec.wear = this.f.wear; if (this.w % 4 === 0) this.mark(); this.rep = Math.max(0, this.rep - 0.03);
      if (this.fight) { const m = this.get(this.fight.o); if (!m || m.st !== 'bare') { this.fight = null; this.newOffers(); } else if (this.w >= this.fight.w) return (this.due = 'fight'); }
      this.offers = this.offers.filter((o) => { const m = this.get(o.o); return o.until > this.w && o.w > this.w && m && !m.booked && m.st === 'bare' && m.org === o.org; });
      if (!this.fight && (!this.offers.length || this.w % 3 === 0)) this.newOffers();
      if (this.age() >= 42) this.retire('Nobody will match a man of 42 without gloves.');
      return '';
    }
    mark() { this.track.push([this.w, +overall(this.f).toFixed(1), +this.rep.toFixed(1), +this.head.toFixed(1)]); }
    card() {
      const o = this.fight, O = ORGS[o.org], P = BX.Rules.PRESETS.Bareknuckle, big = o.org === TOP;
      return { a: this.ready(), b: BX.Fighter.clone(this.full(this.get(o.o))), seed: o.seed, rules: { ...P, judges: [...P.judges], rounds: o.rounds, roundTime: o.time, venue: o.v.k, place: o.v.n, fill: o.v.fill, clinch: O.clinch, elbows: O.elbows, rough: O.rough, blind: O.blind, doctor: O.doctor, scoring: O.scoring, band: this.band, gore: 1.9, brand: [O.key, '', big ? 'Broken Knuckle Championship' : O.name] } };
    }
    settle(r) {
      const { fight: o, rec, f, rng } = this, foe = this.get(o.o), me = r.corners[0], him = r.corners[1], out = { foe: foe.name, lines: [] }, title = o.kind === 'title', from = rec.org, O = ORGS[o.org], rep0 = this.rep;
      if (o.org !== rec.org) { this.join(o.org); out.lines.push(`You are now on the ${O.name} roster.`); }
      const rank0 = this.rank(), was = this.champ, won = r.winner === null ? null : r.winner === 0, n = r.round; out.won = won; this.due = ''; foe.booked = false;
      this.record(rec, foe, { win: r.winner, m: r.winner === null ? 'D' : r.method, rd: n }, o.org, title); rec.next = 1e9;
      // What it took out of him. Some of it never comes back.
      BX.Fighter.applyWear(f, { ...me, trauma: me.trauma * 0.35, knockdowns: me.knockdowns * 0.7 }); const F = me.face, cuts = F.cuts, ko = me.stopped && r.method === 'KO';
      const dh = me.trauma * 0.07 + me.knockdowns * 1.1 + (ko ? 5 : me.stopped ? 2.5 : 0); this.head = clamp(this.head + dh, 0, 100);
      const broke = ['handL', 'handR'].filter((k) => F.breaks[k]).length; this.hands = clamp(this.hands + 1.2 + broke * 15, 0, 100); this.skin = clamp(this.skin + cuts.reduce((s, c) => s + c.sev * 1.9, 0), 0, 100);
      this.lost += F.teeth; out.stitches = cuts.reduce((s, c) => s + Math.round(c.sev * 5 + 2), 0);
      if (F.breaks.nose && ++this.noses === 2) f.look.nose = 'Flattened';
      f.look.scars = [...(f.look.scars || []), ...cuts.filter((c) => c.sev > 0.9).map((c) => ({ site: c.site, at: rng.range(-1, 1), sev: c.sev }))].slice(-9); this.face = { w: this.w, ...F };
      for (const i of me.injuries) this.injuries.push({ label: i.label, weeks: Math.max(1, Math.round(i.weeks * 0.75)) });
      const long = me.injuries.reduce((m, i) => Math.max(m, i.weeks), 0); this.banned = this.w + 2 + (me.stopped ? 5 : 0) + Math.round(long * 0.35); this.tired = clamp(this.tired + 18 + me.trauma * 0.4, 0, 100);
      if (this.age() < 32) for (const k of ['iq', 'heart', 'defense', 'inside', 'counter', 'chin']) f.attr[k] = clamp(f.attr[k] + Math.max(0, f.potential + 4 - f.attr[k]) * 0.03, 1, 99);
      // The name is what he fights for.
      const war = me.trauma + him.trauma > 75 || me.knockdowns + him.knockdowns >= 3, gain = won ? 3.3 + o.org * 0.3 + clamp((foe.lvl - rec.lvl) * 0.16, -1.2, 2.5) + (r.early ? 1.1 : 0) + (title ? 4 : o.kind === 'contender' ? 1.6 : 0) + (o.callUp ? 1.5 : 0) : won === null ? 0.6 : -2.2 - (r.early && n === 1 ? 1.5 : 0); this.rep = clamp(this.rep + (gain + (war ? 1.2 : 0)) * (won ? 1 - this.rep / 190 : 1), 0, 100);
      if (war) out.lines.push(won ? 'They will talk about that one for years.' : 'You lost, but they stood up for you.');
      const pay = Math.round(o.purse * (won ? 1 : 0.6)); this.money += pay; out.purse = pay;
      if (title) { if (won && !was) { this.belts.push([this.w, o.org]); out.lines.push(o.org === TOP ? 'You are the Broken Knuckle champion. There is nothing above this.' : `You are the ${O.name} champion.`); } else if (won) out.lines.push(`You keep the ${O.key} belt.`); else if (won === false && was) out.lines.push(`The ${O.key} belt is gone.`); this.shot = false; }
      else if (o.kind === 'contender' && won) { this.shot = true; out.lines.push('You have earned a title shot.'); }
      if (won === false && !title) this.shot = false;
      if (out.stitches) out.lines.push(`${out.stitches} stitches.${F.teeth ? ` ${F.teeth === 1 ? 'One tooth' : `${F.teeth} teeth`} left on the canvas.` : ''}`); else if (F.teeth) out.lines.push(`${F.teeth === 1 ? 'One tooth' : `${F.teeth} teeth`} left on the canvas.`);
      this.note(`${won === null ? 'Drew with' : won ? 'Beat' : 'Lost to'} ${foe.name}${won === null ? '' : ` ${HOW[r.method] || ''}`}${r.early ? `, round ${n}` : ''} (${O.key}${title ? ' title' : ''}).`, title && won ? 'belt' : won ? 'win' : 'loss');
      if (won === false && rec.run <= -3 && rec.org > 0) { this.join(rec.org - 1); rec.run = 0; out.lines.push(`Three defeats in a row. ${O.name} has let you go, and you are back with ${this.org.name}.`); this.note(`Released by ${O.name}.`, 'loss'); }
      this.fight = null; rec.lvl = overall(f); out.rank = [rank0, this.rank()]; out.rep = [rep0, this.rep]; this.mark();
      if (this.head >= 100) { this.retire('The scans were clear. No doctor anywhere will pass you again.'); out.lines.push(this.over.why); } else { this.newOffers(); if (this.invite && rec.org < TOP) out.lines.push(`${ORGS[rec.org + 1].name} want to sign you.`); }
      return out;
    }
    score() { const r = this.rec, bkc = this.belts.filter((b) => b[1] === TOP).length, defs = r.hist.filter((h) => h[6] === 'BKC title' && h[3] === 'W').length; return Math.round(this.rep + r.W * 1.5 + r.K - r.L + this.best * 5 + this.belts.length * 8 + bkc * 60 + Math.max(0, defs - bkc) * 25); }
    standing() { const bkc = this.belts.some((b) => b[1] === TOP), s = this.score(); return bkc && s > 330 ? 'The hardest man who ever took off the gloves' : bkc ? 'BKC champion. Nobody can take that away' : this.best === TOP ? 'He made it to the BKC' : this.belts.length ? 'A champion of the small rooms' : this.rec.W > 8 ? 'A man the regulars still ask about' : 'He found out what he was made of'; }
    retire(why = '') { if (this.over) return; if (this.fight) { const m = this.get(this.fight.o); if (m) m.booked = false; } this.fight = null; this.due = ''; this.offers = []; this.over = { w: this.w, age: this.age(), why, score: this.score(), text: this.standing() }; this.rec.st = 'ret'; this.rec.ret = this.w; if (this.champ) this.uncrown(this.rec.org, 'retired'); this.note(`Finished at ${Math.floor(this.age())}. ${why}`, 'belt'); }
  }
  BX.Bare = Object.assign(Bare, { ORGS, DRILLS, CARE, TOP, PAST, YEAR, START });
})(globalThis);
