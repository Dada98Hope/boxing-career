/* Ten-point-must scoring, by three judges or by the referee alone. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { clamp } = BX;

  /* Each scorer sees the same round but values things a little differently. */
  function makePanel(rng, rules, referee) {
    if (rules.scoring === 'referee') return [{ power: 1, volume: 1, control: 1, defense: 1, big: 1, even: 1, home: 0, noise: 0.045, name: referee.name, desc: referee.desc, card: [] }];
    const asked = rules.judges.map((n) => BX.JUDGES.find((j) => j.name === n));
    const pool = BX.JUDGES.filter((j) => !asked.includes(j));
    return asked.map((j) => ({ ...(j || pool.splice(rng.int(0, pool.length - 1), 1)[0]), card: [] }));
  }

  const value = (j, r, o) =>
    (o.thrown - o.landed) * 0.03 * j.defense + r.late * ((j.last || 1) - 1) * 1.5 +
    r.jabL * 0.9 * j.volume + r.powL * 1.35 * j.power + r.force * 0.35 * j.power +
    r.thrown * 0.035 * j.volume + r.control * 0.05 * j.control;

  function scoreRound(rng, panel, a, b) {
    for (const j of panel) {
      const va = value(j, a, b), vb = value(j, b, a);
      const diff = (va - vb) / (va + vb + 8) + rng.gauss(0, j.noise) + j.home;
      let sa = 10, sb = 10;
      const edge = diff + (b.downs - a.downs) * 0.25;
      if (Math.abs(edge) > 0.006 * j.even) edge > 0 ? sb-- : sa--;
      sa -= a.downs; sb -= b.downs;
      const wide = 0.5 / j.big;
      if (diff > wide) sb--; else if (diff < -wide) sa--;
      const top = Math.max(sa, sb);
      j.card.push([clamp(sa + 10 - top, 6, 10) - a.ded, clamp(sb + 10 - top, 6, 10) - b.ded]);
    }
  }

  const totals = (j) => j.card.reduce((t, r) => [t[0] + r[0], t[1] + r[1]], [0, 0]);

  /* Average lead for fighter A across the panel. */
  const margin = (panel) => panel.reduce((s, j) => { const t = totals(j); return s + t[0] - t[1]; }, 0) / panel.length;

  function decide(panel) {
    let a = 0, b = 0;
    for (const j of panel) { const [x, y] = totals(j); if (x > y) a++; else if (y > x) b++; }
    const winner = a > b ? 0 : b > a ? 1 : null;
    if (panel.length === 1) return { winner, method: winner === null ? 'Draw' : 'PTS', detail: "Referee's decision" };
    const w = Math.max(a, b), l = Math.min(a, b);
    if (winner === null) return { winner, method: 'Draw', detail: a ? 'Split draw' : 'Drawn on the cards' };
    if (w === 3) return { winner, method: 'UD', detail: 'Unanimous decision' };
    if (l === 1) return { winner, method: 'SD', detail: 'Split decision' };
    return w === 2 ? { winner, method: 'MD', detail: 'Majority decision' } : { winner: null, method: 'Draw', detail: 'Majority draw' };
  }

  BX.Scoring = { makePanel, scoreRound, totals, margin, decide };
})(globalThis);
