/* The Hall of Fame, one for each sport. A career is turned into points, the same way for every
   man and for you; whoever retires with 100 or more goes in. Nothing here is stored: the points
   are counted from the record books, so careers saved before the hall existed have one too. */
(function (root) {
  const BX = (root.BX = root.BX || {}), MIN = 100;
  const sum = (o) => Object.values(o).reduce((s, n) => s + n, 0);
  const total = (V, count) => {
    const parts = Object.keys(V).filter((k) => count[k]).map((k) => [V[k][0], count[k], count[k] * V[k][1]]);
    return { parts, points: Math.max(0, Math.round(parts.reduce((s, p) => s + p[2], 0))) };
  };

  /* What one of each is worth. The screens print this, so the explanation is always the real thing. */
  const BOXING = {
    fight: ['Professional fights', 0.2], win: ['Wins', 0.8], stop: ['Wins by stoppage', 0.4], loss: ['Defeats', -0.8], bout: ['World title fights', 2], belt: ['World belts won', 5],
    defence: ['Title defences', 3], division: ['Extra weight classes won', 10], champion: ['Wins over world champions', 3], gold: ['World amateur golds', 4],
  };
  const BARE = {
    fight: ['Fights', 0.3], win: ['Wins', 1], stop: ['Wins by stoppage', 0.7], loss: ['Defeats', -0.6], top: ['Wins in the BKC', 1.5], bout: ['BKC title fights', 4], belt: ['BKC belts won', 20],
    defence: ['BKC defences', 6], lowBout: ['Title fights lower down', 0.5], lowBelt: ['Belts lower down', 4], lowDefence: ['Defences lower down', 1],
  };

  function boxing(world, m) {
    const n = m.W + m.L + m.D, isWorld = (label) => label && label.split('/').some((k) => world.constructor.WORLD.includes(k));
    let bouts = 0, big = 0;
    for (const h of m.hist) { if (isWorld(h[6])) bouts++; if (h[3] === 'W' && h[6] !== 'Amateur') { const o = world.get(h[1]); if (o && o.reigns && o.st !== 'am' && h[0] >= (m.pro ?? 1e9)) big++; } }
    const divs = Math.max(0, (m.divs || []).length - 1), gold = m.hon.filter((h) => h[2] === 'gold' && /^World (Games|Amateur)/.test(h[1])).length;
    return total(BOXING, { fight: n, win: m.W, stop: m.K, loss: m.L, bout: bouts, belt: m.reigns, defence: m.defs, division: divs, champion: big, gold });
  }
  /* m.t: title bouts (b), belts won (w) and defences (d) by organisation, and wins at the top (top). */
  function bare(m, TOP) {
    const t = m.t || { b: {}, w: {}, d: {}, top: 0 }, n = m.W + m.L + m.D, at = (o) => o[TOP] || 0, low = (o) => sum(o) - at(o);
    return total(BARE, { fight: n, win: m.W, stop: m.K, loss: m.L, top: t.top, bout: at(t.b), belt: at(t.w), defence: at(t.d), lowBout: low(t.b), lowBelt: low(t.w), lowDefence: low(t.d) });
  }
  /* Everybody with enough points, best first: [man, points]. in: retired and inducted; out: still fighting. */
  function list(men, count) {
    const all = []; for (const m of men) { const p = count(m).points; if (p >= 25) all.push([m, p]); } all.sort((a, b) => b[1] - a[1] || a[0].id - b[0].id);
    return { in: all.filter(([m, p]) => m.st === 'ret' && p >= MIN), out: all.filter(([m]) => m.st !== 'ret') };
  }
  BX.Hall = {
    MIN, BOXING, BARE, boxing, bare,
    ofBoxing: (world) => list([...world.men.values()].filter((m) => m.reigns || m.you), (m) => boxing(world, m)),
    ofBare: (c) => list(c.men.values(), (m) => bare(m, BX.Bare.TOP)),
  };
})(globalThis);
