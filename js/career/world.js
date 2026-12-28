/* The boxing world: every fighter, every belt, week by week. It runs a century of history
   before the player arrives and keeps running round him afterwards. No screen code in here.

     const w = new BX.World(seed);
     while (w.year < 2026) w.step();      // one week
   A man is a small record (rec) with one number for how good he is; world.full(rec) grows
   that into a complete fighter for the bout engine, always the same one for the same man. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { clamp, logistic, WEIGHTS } = BX;
  const START = 1926, YEAR = 52, PROS = 240, AMS = 110, DIVS = WEIGHTS.length;

  /* World bodies split over time, the way sports politics goes. All invented. */
  const BELTS = {
    CBA: { name: 'Crown Boxing Association', tier: 'world', from: 1926, color: '#d9a520' },
    WRC: { name: 'World Ring Council', tier: 'world', from: 1963, color: '#2e9e5b' },
    IGF: { name: 'International Glove Federation', tier: 'world', from: 1983, color: '#c9382c' },
    GPO: { name: 'Global Prizefighting Organisation', tier: 'world', from: 1988, color: '#7a4fc4' },
    NA: { name: 'North American title', tier: 'regional', from: 1931, region: 'North America', color: '#5c84a8' },
    SA: { name: 'South American title', tier: 'regional', from: 1938, region: 'South America', color: '#5c84a8' },
    EU: { name: 'European title', tier: 'regional', from: 1928, region: 'Europe', color: '#5c84a8' },
    AP: { name: 'Asia-Pacific title', tier: 'regional', from: 1954, region: 'Asia-Pacific', color: '#5c84a8' },
    AF: { name: 'African title', tier: 'regional', from: 1961, region: 'Africa', color: '#5c84a8' },
    YTH: { name: 'World youth title', tier: 'youth', from: 1996, color: '#8b93a0' },
  };
  const WORLD = Object.keys(BELTS).filter((k) => BELTS[k].tier === 'world');
  const TIER = { world: 3, regional: 2, youth: 1 };

  const NAT = Object.values(BX.NATIONS), NAT_SUM = NAT.reduce((s, n) => s + n.share, 0);
  const noise = (id, k) => { const h = BX.RNG.hash(`${id}${k}`); return ((h % 1000) / 1000 - 0.5) * 60; };      // each body ranks men a little differently
  const roundsFor = (n) => (n < 4 ? 4 : n < 8 ? 6 : n < 14 ? 8 : 10);

  class World {
    constructor(seed = 1) {
      this.seed = seed; this.rng = new BX.RNG(seed); this.w = 0; this.nextId = 1;
      this.men = new Map();
      this.div = Array.from({ length: DIVS }, () => ({ pro: [], am: [], rank: [], rankAt: -99 }));
      this.belts = Array.from({ length: DIVS }, () => ({}));
      this.games = []; this.records = {}; this.live = false; this.news = []; this.tapes = [];
      for (let d = 0; d < DIVS; d++) {
        for (let i = 0; i < PROS; i++) { const m = this.make(d, 18 + Math.floor(this.rng.next() ** 1.4 * 17)); this.grown(m); this.turnPro(m); m.next = this.rng.int(0, 14); }
        for (let i = 0; i < AMS; i++) this.grown(this.make(d, this.rng.int(16, 23)));
      }
    }
    get year() { return START + Math.floor(this.w / YEAR); }
    age(m) { return (this.w - m.born) / YEAR; }
    get(id) { return this.men.get(id); }

    /* ---------------- people ---------------- */

    make(d, age, o = {}) {
      const { rng } = this;
      let nat = o.nat;
      if (!nat) { let r = rng.next() * NAT_SUM; for (const n of NAT) if ((r -= n.share) <= 0) { nat = n.name; break; } nat = nat || NAT[0].name; }
      const N = BX.NATIONS[nat], pot = o.pot ?? Math.round(clamp(rng.gauss(66, 10.5), 38, 97));
      let name = o.name;
      for (let i = 0; !name && i < 6; i++) { const t = `${rng.pick(N.first)} ${rng.pick(N.last).replace(/-/g, (x) => x)}`; if (i === 5 || !this.taken || !this.taken.has(t)) name = t; }
      (this.taken = this.taken || new Set()).add(name);
      const m = {
        id: this.nextId++, seed: (rng.next() * 2 ** 32) >>> 0, name, nat, div: d, div0: d, born: this.w - Math.round(age * YEAR) - rng.int(0, 51),
        style: o.style || rng.pick(World.styles || (World.styles = Object.keys(BX.STYLES))), pot, lvl: o.lvl ?? clamp(pot * rng.range(0.46, 0.66) + (age - 16) * 0.4, 18, 80), cliff: clamp(rng.gauss(33.5, 2), 28, 40), wear: 0,
        st: 'am', W: 0, L: 0, D: 0, K: 0, aW: 0, aL: 0, pts: 1000, ap: 1000, run: 0, next: this.w + rng.int(0, 10), last: 0, reigns: 0, defs: 0, belt: 0, hist: [], hon: [],
      };
      this.men.set(m.id, m); this.div[d].am.push(m.id);
      return m;
    }
    /* Skip the childhood of the very first generation. */
    grown(m) { const a = this.age(m); for (let y = 16; y < a; y += 0.25) this.develop(m, y); m.aW = this.rng.int(4, 50); m.aL = this.rng.int(2, 18); }

    develop(m, age = this.age(m)) {                        // a quarter of a year
      const past = age - (m.cliff - Math.min(5, m.wear / 40)), r = this.rng.range(0.5, 1.5);
      if (past <= 0) m.lvl += Math.max(0, m.pot - m.lvl) * (age < 21 ? 0.2 : age < 26 ? 0.17 : age < 30 ? 0.1 : 0.04) * 0.24 * r;
      else m.lvl = Math.max(15, m.lvl - 0.36 * (1 + past * 0.45) * r);
    }

    /* The complete fighter, for the engine and the profile page. */
    full(m) {
      if (m.you) return m.you;
      const f = BX.Fighter.generate(new BX.RNG(m.seed), { name: m.name, style: m.style, level: m.lvl, weight: m.div0, age: 24, potential: m.pot }), [lo, hi] = BX.NATIONS[m.nat].tone;
      const rng = new BX.RNG(m.seed ^ 0x5bd1e995);
      f.look = BX.makeLook(rng, 24);
      for (let i = 0; i < 40; i++) { const s = BX.LOOKS.skin.indexOf(f.look.skin); if (s >= lo && s <= hi) break; f.look = BX.makeLook(rng, 24); }
      f.age = m.st === 'ret' && m.ret !== undefined ? (m.ret - m.born) / YEAR : this.age(m); if (f.age > 37 && m.seed % 2) f.look.hairColor = BX.LOOKS.hairColor[8]; if (f.age < 19) f.look.beard = 'Clean shaven';
      if (m.div !== m.div0) { f.weight = m.div; const w = WEIGHTS[m.div]; f.walk = Math.round(w.lb * (w.open ? 0.93 : 1.07)); }
      f.cliffAge = m.cliff; f.wear = m.wear; f.id = m.id;
      return f;
    }
    fame(m) { return clamp((m.pts - 1080) / 7.5 + m.reigns * 6 + Math.min(12, m.defs), 0, 100); }

    turnPro(m) {
      const d = this.div[m.div]; d.am = d.am.filter((i) => i !== m.id); d.pro.push(m.id);
      m.st = 'pro'; m.pro = this.w; m.pts = 1000 + clamp((m.ap - 1000) * 0.35, 0, 110) + m.hon.filter((h) => h[2] === 'gold').length * 10; m.next = this.w + 2; d.rankAt = -99;
    }
    retire(m) {
      const d = this.div[m.div];
      if (m.st === 'pro') d.pro = d.pro.filter((i) => i !== m.id); else d.am = d.am.filter((i) => i !== m.id);
      for (const k in this.belts[m.div]) if (this.belts[m.div][k].champ === m.id) this.vacate(m.div, k);
      m.st = 'ret'; m.ret = this.w; d.rankAt = -99;
      if (this.live && m.reigns) this.say(`${m.name}, a former world champion, has retired at ${m.W}-${m.L}-${m.D}${this.inHall(m)}.`, 'retire', m.id);
      if (!m.reigns && !m.you && !m.keep) this.men.delete(m.id);
      if (this.taken && m.name !== this.hero) this.taken.delete(m.name);
    }
    inHall(m) { const p = BX.Hall ? BX.Hall.boxing(this, m).points : 0; return p >= 100 ? ` and goes into the Hall of Fame with ${p} points` : ''; }
    /* Moving up or down: the skills come with him, the ranking mostly does. */
    move(m, d) {
      const from = this.div[m.div], list = m.st === 'pro' ? 'pro' : 'am';
      for (const k in this.belts[m.div]) if (this.belts[m.div][k].champ === m.id) this.vacate(m.div, k);
      from[list] = from[list].filter((i) => i !== m.id); from.rankAt = -99;
      m.div = d; this.div[d][list].push(m.id); this.div[d].rankAt = -99;
      m.pts = 1000 + (m.pts - 1000) * 0.88; m.ap = 1000 + (m.ap - 1000) * 0.85;
    }

    /* Keep every division full, let old men go, let boys grow up. */
    housekeeping(d) {
      const { rng } = this, D = this.div[d];
      for (const id of [...D.pro]) {
        const m = this.men.get(id); if (m.you) continue;
        this.develop(m);
        const age = this.age(m), n = m.W + m.L + m.D, champ = m.belt > 0;
        let p = age > 41 ? 0.6 : age > 37 ? 0.2 : age > 34 ? 0.09 : age > 30 ? 0.025 : 0.004;
        if (m.run <= -3) p += 0.05 * -m.run; if (m.lvl < 45 && n > 8) p += 0.06; if (n > 45) p += 0.05;
        if (m.booked) continue;                              // he has signed: no retiring, no new division
        if (rng.chance(champ ? p * 0.25 : p)) this.retire(m);
        else if (!champ && age < 32 && n > 12 && rng.chance(0.012)) { const to = d + (rng.chance(0.85) ? 1 : -1); if (to >= 0 && to < DIVS) this.move(m, to); }
        else if (champ && m.defs > 3 && rng.chance(0.03) && d < DIVS - 1) this.move(m, d + 1);
      }
      for (const id of [...D.am]) {
        const m = this.men.get(id); if (m.you) continue;
        this.develop(m); if (m.booked) continue; if (this.age(m) > 26 || (this.age(m) > 20 && m.lvl < 48 && rng.chance(0.2))) this.retire(m);
      }
      const short = PROS - D.pro.length;
      if (short > 0) {
        const ripe = D.am.map((i) => this.men.get(i)).filter((m) => !m.you && !m.booked && this.age(m) >= 18.5).sort((a, b) => b.lvl * 0.5 + this.age(b) * 5 - a.lvl * 0.5 - this.age(a) * 5);      // the best stay for the big tournaments
        for (const m of ripe.slice(0, short)) this.turnPro(m);
        while (D.pro.length < PROS - 20) { const m = this.make(d, 19 + rng.next() * 4); this.grown(m); this.turnPro(m); }
      }
      while (D.am.length < AMS) this.make(d, 16 + rng.next() * 1.5);
    }

    /* ---------------- rankings ---------------- */

    /* World champions stand above the list, most belts first; the contenders follow on points. */
    ranking(d) {
      const D = this.div[d];
      if (this.w - D.rankAt >= (this.live ? 1 : 4)) {
        D.rankAt = this.w;
        const s = (m) => m.pts - Math.max(0, this.w - Math.max(m.last, m.pro) - 40) * 1.5;      // idle men slide
        D.rank = D.pro.map((i) => this.men.get(i)).map((m) => [s(m), m.id, this.worldBelts(m).length]).sort((a, b) => b[2] - a[2] || b[0] - a[0]).map((x) => x[1]);
      }
      return D.rank;
    }
    /* 0 for a world champion, otherwise his number among the contenders. */
    place(m) {
      if (m.belt === 3) return 0;
      const r = this.ranking(m.div), i = r.indexOf(m.id);
      return i < 0 ? 999 : i + 1 - r.slice(0, i).filter((id) => this.men.get(id).belt === 3).length;
    }
    amRanking(d, youth = false) { return this.div[d].am.map((i) => this.men.get(i)).filter((m) => !youth || this.age(m) < 19).sort((a, b) => b.ap - a.ap); }
    /* Who may fight for this belt, best first; the champion himself is left out. */
    contenders(d, key, n = 15) {
      const B = BELTS[key], belt = this.belts[d][key], out = [];
      const pool = this.ranking(d);
      for (let i = 0; i < pool.length && out.length < n * 1.6; i++) {
        const m = this.men.get(pool[i]);
        if (!m || (belt && belt.champ === m.id) || m.W < (B.tier === 'youth' ? 5 : 8)) continue;
        if (B.region && (BX.NATIONS[m.nat].region !== B.region || this.worldBelts(m).length)) continue;
        if (B.tier === 'youth' && (this.age(m) >= 24 || m.belt >= 2)) continue;
        if (B.tier === 'world' && this.worldBelts(m).length) continue;      // other champions meet in unifications
        out.push([m.pts + (B.tier === 'world' ? noise(m.id, key) : 0), m]);
      }
      return out.sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]);
    }
    beltsOf(m) { return Object.keys(this.belts[m.div]).filter((k) => this.belts[m.div][k].champ === m.id); }
    worldBelts(m) { return m.belt === 3 ? this.beltsOf(m).filter((k) => BELTS[k].tier === 'world') : []; }

    /* ---------------- fights ---------------- */

    /* Same odds as the bout engine: 4 points better wins about 7 in 10, 14 better almost always. */
    quick(a, b, rounds) {
      const { rng } = this, d = a.lvl - b.lvl, S = BX.STYLES, w = WEIGHTS[a.div].power;
      if (rng.chance(rounds <= 4 ? 0.08 : 0.025) && Math.abs(d) < 9) return { win: null, m: 'D', rd: rounds };
      const win = rng.chance(logistic(d / 4.5)) ? 0 : 1, W = win ? b : a, L = win ? a : b, edge = W.lvl - L.lvl;
      const pw = S[W.style].a, ch = S[L.style].a, hit = ((pw.power || 0) + (pw.strength || 0) - (ch.chin || 0) * 0.8) / 55;
      const p = clamp(({ 3: 0.05, 4: 0.16, 6: 0.26, 8: 0.37, 10: 0.47, 12: 0.56 }[rounds] || 0.5) * w * (1 + hit) + edge * 0.016, 0.02, 0.96);
      if (rng.chance(p)) { const r = rng.next(); return { win, m: r < 0.36 ? 'KO' : r < 0.95 ? 'TKO' : 'RTD', rd: Math.max(1, Math.ceil(rng.next() ** (edge > 10 ? 1.4 : 0.85) * rounds)) }; }
      const r = rng.next(), close = Math.abs(d) < 5 ? 0.3 : 0.1;
      return { win, m: r < close ? 'SD' : r < close * 1.4 ? 'MD' : 'UD', rd: rounds };
    }

    /* Write a finished fight into both men's books. keys = belts at stake. */
    record(a, b, r, { keys = [], am = false, rounds = 10, stake = [0, 1], event } = {}) {
      const stop = ['KO', 'TKO', 'RTD', 'DQ'].includes(r.m), label = keys.length ? keys.join('/') : event || '';
      for (const [i, m, o] of [[0, a, b], [1, b, a]]) {
        const won = r.win === i, res = r.win === null ? 'D' : won ? 'W' : 'L', f = am ? 'ap' : 'pts';
        m[`_${f}`] = m[f];
        const exp = 1 / (1 + 10 ** ((o[f] - m[f]) / 400)), n = m.W + m.L + m.D, k = (am ? 34 : n < 12 ? 46 : 32) * (won && stop ? 1.15 : 1);
        m._new = m[f] + k * ((r.win === null ? 0.5 : won ? 1 : 0) - exp);
        if (am) { if (won) m.aW++; else m.aL++; }
        else {
          m[res]++; if (won && stop) m.K++;
          m.run = r.win === null ? 0 : won ? Math.max(1, m.run + 1) : Math.min(-1, m.run - 1);
          m.last = this.w; if (!m.you) m.wear += 1.5 + (won ? 0 : stop ? 7 : 1.5);
          const busy = n < 8 ? [6, 13] : n < 20 ? [10, 19] : [15, 29];
          m.next = this.w + this.rng.int(...busy) + (!won && stop ? 10 : 0) + (this.rng.chance(0.07) ? this.rng.int(8, 26) : 0);
        }
        if (!am || m.you || o.you) m.hist.push([this.w, o.id, o.name, res, r.m, r.rd, label + (am && !label ? 'Amateur' : '')]);
      }
      for (const m of [a, b]) { m[am ? 'ap' : 'pts'] = m._new; delete m._new; delete m._ap; delete m._pts; }
      if (am || !keys.length) return;
      const holder = [a, b].find((m) => keys.some((k) => BELTS[k].tier === 'world' && this.belts[a.div][k].champ === m.id));
      if (holder && (r.win === null || (r.win ? b : a) === holder)) holder.defs++;
      if (r.win !== null && keys.some((k) => BELTS[k].tier === 'world')) { const W = r.win ? b : a; W.pts += W === holder ? 12 : 24; }      // titles count for more than an ordinary win
      for (const key of keys) this.decideBelt(a.div, key, a, b, r);
    }

    /* ---------------- belts ---------------- */

    decideBelt(d, key, a, b, r) {
      const belt = this.belts[d][key], W = r.win === null ? null : r.win ? b : a, L = W === a ? b : a;
      belt.last = this.w;
      if (!W) { if (belt.champ) { belt.defs++; } return; }      // a draw keeps the belt where it is
      if (belt.champ === W.id) { belt.defs++; this.best('Most defences of one belt', belt.defs, W, `${belt.defs} of the ${key} ${WEIGHTS[d].name.toLowerCase()} title`); return; }
      if (belt.champ) this.closeReign(d, key, `lost to ${W.name}`);
      Object.assign(belt, { champ: W.id, name: W.name, nat: W.nat, since: this.w, defs: 0, over: L.name });
      const t = BELTS[key].tier;
      if (t === 'world') {
        W.reigns++; W.divs = [...new Set([...(W.divs || []), d])];
        for (const k of this.beltsOf(W)) if (BELTS[k].tier !== 'world') this.vacate(d, k);
        const a2 = this.age(W); this.best('Youngest world champion', -a2, W, `${a2.toFixed(1)} years`); this.best('Oldest to win a world title', a2, W, `${a2.toFixed(1)} years`); this.best('World titles in most divisions', W.divs.length, W, `${W.divs.length} divisions`);
      }
      this.badge(W); this.badge(L);
    }
    badge(m) { m.belt = 0; if (this.live) this.div[m.div].rankAt = -99; for (const k of this.beltsOf(m)) m.belt = Math.max(m.belt, TIER[BELTS[k].tier]); }
    closeReign(d, key, how) { const b = this.belts[d][key]; b.log.push([b.name, b.champ, b.nat, b.since, this.w, b.defs, how]); if (BELTS[key].tier !== 'world' && b.log.length > 40) b.log.shift(); }
    vacate(d, key, how = 'vacated') {
      const b = this.belts[d][key], m = this.men.get(b.champ);
      this.closeReign(d, key, how); Object.assign(b, { champ: 0, name: '', defs: 0, last: this.w });
      if (m) { this.badge(m); if (this.live && BELTS[key].tier === 'world') this.say(`The ${key} ${WEIGHTS[d].name.toLowerCase()} title is vacant: ${m.name} ${how === 'vacated' ? 'has given it up' : 'was stripped'}.`, 'belt', m.id); }
    }
    best(what, v, m, text) { const r = this.records[what]; if (!r || v > r.v) this.records[what] = { v, id: m.id, name: m.name, year: this.year, text }; }
    say(text, kind = 'news', id) { this.news.push([this.w, text, kind, id]); if (this.news.length > 160) this.news.splice(0, 40); }

    titleFight(a, b, keys, vacant) {
      const d = a.div, world = keys.some((k) => BELTS[k].tier === 'world'), rounds = keys[0] === 'YTH' ? 10 : 12;
      let r;
      if (this.live && world) {                            // now that somebody is watching, big fights are really fought
        const card = { a: BX.Fighter.clone(this.full(a)), b: BX.Fighter.clone(this.full(b)), rules: { ...BX.Rules.PRESETS['Title fight'] }, seed: (this.rng.next() * 2 ** 32) >>> 0 };
        const x = new BX.Bout(card).run(); r = { win: x.winner, m: x.winner === null ? 'D' : x.method, rd: x.round };
        this.tapes.unshift({ w: this.w, card, title: `${keys.join('/')} ${WEIGHTS[d].name.toLowerCase()} title`, names: [a.name, b.name] }); this.tapes.length = Math.min(this.tapes.length, 14);
      } else r = this.quick(a, b, rounds);
      const was = keys.map((k) => this.belts[d][k].champ);
      this.record(a, b, r, { keys, rounds });
      if (this.live && world) {
        const W = r.win === null ? null : r.win ? b : a, L = W === a ? b : a, t = `${keys.join('/')} ${WEIGHTS[d].name.toLowerCase()} title`, how = { UD: 'on points', SD: 'on a split decision', MD: 'on a majority decision', DQ: 'by disqualification' }[r.m] || `in round ${r.rd}`;
        this.say(!W ? `${a.name} and ${b.name} drew for the ${t}.` : was.includes(W.id) ? `${W.name} beat ${L.name} ${how} to keep the ${t}.` : `New champion: ${W.name} beat ${L.name} ${how} for the ${vacant ? 'vacant ' : ''}${t}.`, 'title', W ? W.id : a.id);
      }
      return r;
    }

    titles(d) {
      const { rng, w } = this, free = (m, by = 5) => m && !m.you && m.st === 'pro' && m.next - w <= by && !m.booked;
      for (const key in BELTS) {
        const B = BELTS[key]; if (this.year < B.from) continue;
        const belt = this.belts[d][key] || (this.belts[d][key] = { champ: 0, name: '', since: w, last: w - 20, defs: 0, log: [] });
        const c = belt.champ && this.men.get(belt.champ);
        if (!c) {
          if (w - belt.last < 5) continue;
          const [a, b] = this.contenders(d, key, 9).filter((m) => free(m, 7));
          if (a && b) this.titleFight(a, b, [key], true);
          continue;
        }
        if (B.tier === 'youth' && this.age(c) >= 24) { this.vacate(d, key); continue; }
        if (w - belt.last > (c.you ? 60 : 85)) { this.vacate(d, key, 'stripped'); if (c.you) this.say(`The ${key} has stripped you of the title for not defending it.`, 'you'); continue; }
        if (!free(c, 0)) continue;
        const mine = this.worldBelts(c);
        if (B.tier === 'world' && this.year > 1965 && rng.chance(0.13)) {      // champion against champion
          const rival = WORLD.map((k) => this.belts[d][k]).filter((x) => x && x.champ && x.champ !== c.id).map((x) => this.men.get(x.champ)).find((m) => free(m, 10));
          if (rival) { this.titleFight(c, rival, [...mine, ...this.worldBelts(rival)]); continue; }
        }
        const pool = this.contenders(d, key, 12).filter((m) => free(m, 7) && m.hist.slice(-1).every((h) => h[1] !== c.id));
        if (!pool.length) { c.next = w + 2; continue; }
        // Now and then the best man gets his turn; otherwise the champion's people choose, and they choose with care.
        const o = rng.chance(0.3) ? pool[0] : [0, 1, 2].map(() => rng.pick(pool)).sort((x, y) => x.lvl - y.lvl)[0];
        this.titleFight(c, o, B.tier === 'world' ? (rng.chance(0.8) ? mine : [key]) : [key]);
      }
    }

    /* Everyone else. The house fighter picks an opponent, usually somewhat beneath him. */
    cards(d) {
      const { rng, w } = this, rank = this.ranking(d), pool = [];
      for (let i = 0; i < rank.length; i++) { const m = this.men.get(rank[i]); if (m && !m.you && !m.booked && m.st === 'pro' && m.next - w <= 6) pool.push(m); }
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      for (const a of pool) {
        if (a.next > w || a.belt === 3) continue;
        const top = a.pts > 1330, hot = a.run >= 4 || a.pot > 78, want = a.pts - rng.gauss(top ? 85 : hot ? 120 : 15, top ? 70 : 80), prev = a.hist.length ? a.hist[a.hist.length - 1][1] : 0, groomed = a.pot > 72 && a.W + a.L < 30;      // promoters protect a prospect
        let b = null, gap = 1e9;
        for (const o of pool) { if (o === a || o.next - w > 6 || o.id === prev || o.belt === 3) continue; const g = Math.abs(o.pts - want) + (groomed ? Math.max(0, o.lvl - a.lvl + 9) * 24 : 0); if (g < gap) { gap = g; b = o; } }
        if (!b || gap > 300) continue;
        const rounds = roundsFor(Math.max(a.W + a.L, b.W + b.L) * (Math.min(a.W + a.L, b.W + b.L) < 4 ? 0.3 : 1));
        this.record(a, b, this.quick(a, b, rounds), { rounds });
      }
      // The amateurs box most weekends.
      const am = this.div[d].am;
      for (let n = 0; n < 9; n++) { const a = this.men.get(rng.pick(am)); let b = null, gap = 1e9; for (let i = 0; i < 6; i++) { const o = this.men.get(rng.pick(am)); if (o === a || o.you) continue; const g = Math.abs(o.ap - a.ap); if (g < gap) { gap = g; b = o; } } if (b && !a.you) this.record(a, b, this.quick(a, b, 3), { am: true }); }
    }

    /* ---------------- amateur tournaments ---------------- */

    /* Draw a bracket: the best kept apart. Returns ids in bout order. */
    draw(list) { const n = list.length, order = [0]; while (order.length < n) { const s = order.length * 2; for (let i = order.length - 1; i >= 0; i--) order.splice(i + 1, 0, s - 1 - order[i]); } return order.map((i) => list[i].id); }
    medal(m, event, medal) { m.hon.push([this.year, event, medal]); m.ap += { gold: 45, silver: 22, bronze: 10 }[medal]; }
    tournament(d, event, entrants) {
      let left = this.draw(entrants);
      while (left.length > 1) {
        const next = [];
        for (let i = 0; i < left.length; i += 2) {
          const a = this.men.get(left[i]), b = this.men.get(left[i + 1]); let r = this.quick(a, b, 3); if (r.win === null) r = { win: this.rng.chance(0.5) ? 0 : 1, m: 'SD', rd: 3 };
          this.record(a, b, r, { am: true, event }); const W = r.win ? b : a, L = W === a ? b : a;
          if (left.length === 2) { this.medal(W, event, 'gold'); this.medal(L, event, 'silver'); } else if (left.length === 4) this.medal(L, event, 'bronze');
          next.push(W.id);
        }
        left = next;
      }
      const g = this.men.get(left[0]); this.honour(event, d, g); return g;
    }
    honour(event, d, g) { this.games.push([this.year, event, d, g.name, g.nat, g.id]); }
    /* The big amateur weeks. skip = the division the player is competing in. */
    amateurEvents(skip = {}) {
      const wk = this.w % YEAR, y = this.year;
      for (const [week, event, on, youth] of World.CALENDAR) {
        if (wk !== week || !on(y)) continue;
        for (let d = 0; d < DIVS; d++) { if (skip.event === event && skip.div === d) continue; const list = this.amRanking(d, youth).filter((m) => !m.you && (youth || this.age(m) >= 18)); if (list.length >= 16) this.tournament(d, event, list.slice(0, 16)); }
      }
    }

    /* ---------------- time ---------------- */

    step(skip) {
      this.w++;
      for (let d = 0; d < DIVS; d++) {
        if ((this.w + d) % 13 === 0) this.housekeeping(d);
        this.titles(d); this.cards(d);
      }
      this.amateurEvents(skip);
    }

    /* Saving: plain data in, plain data out. */
    pack() { const { rng, taken, ...o } = this; return { ...o, rngState: rng.s, taken: [...(taken || [])] }; }
    static unpack(o) { const w = Object.create(World.prototype); Object.assign(w, o); w.rng = new BX.RNG(1); w.rng.s = o.rngState; w.taken = new Set(o.taken); return w; }
  }

  /* week, name, which years, juniors only */
  World.CALENDAR = [
    [22, 'World Youth Championships', () => true, true],
    [30, 'World Games', (y) => y % 4 === 0, false],
    [40, 'World Amateur Championships', (y) => y % 2 === 1, false],
  ];
  Object.assign(World, { START, YEAR, PROS, AMS, BELTS, WORLD, TIER, roundsFor });
  BX.World = World;
})(globalThis);
