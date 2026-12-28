/* Small pieces the career screens are built from. Each returns HTML text. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { esc, clamp, WEIGHTS, World } = BX, { BELTS } = World;
  const LABEL = Object.assign({}, ...Object.values(BX.GROUPS));
  const unfolded = new Set();
  document.addEventListener('toggle', (e) => { const d = e.target; if (d.classList && d.classList.contains('help')) unfolded[d.open ? 'add' : 'delete'](d.firstChild.textContent); }, true);
  const MEANS = {
    speed: 'Faster hands and feet. Punches land before he sees them.', strength: 'Heavier punches, and you win the wrestling in the clinch.', stamina: 'How long you can keep going before you slow down.', reflexes: 'Seeing punches in time to slip or block them.',
    body: 'How well you take punches to the body.', chin: 'How well you take punches to the head.', cutRes: 'How easily your skin opens.',
    jab: 'Landing the jab, which sets up everything else.', power: 'Landing hooks, crosses and uppercuts, and hurting him with them.', footwork: 'Getting in and out of range and off the ropes.', defense: 'Blocking, slipping and rolling with punches.', inside: 'Fighting up close and in the clinch.', counter: 'Making him pay when he misses.',
    iq: 'Reading him, setting traps, and changing the plan between rounds.', workRate: 'How many punches you throw.', heart: 'Fighting on when hurt, and getting up from knockdowns.', aggression: 'How much you press forward. A temperament: training does not change it.', recovery: 'Getting your breath and your legs back, in a fight and between sessions.',
  };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const P = {
    LABEL,
    low: (k) => (k === 'iq' ? 'ring IQ' : LABEL[k].toLowerCase()),
    money: (n) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`,
    date(w, short) { const y = World.START + Math.floor(w / 52), k = ((w % 52) + 52) % 52, m = MONTHS[Math.min(11, Math.floor((k / 52) * 12))]; return short ? `${m.slice(0, 3)} ${y}` : `${m} ${y}, week ${k + 1}`; },
    weeks: (n) => (n <= 0 ? 'this week' : n === 1 ? 'next week' : `in ${n} weeks`),
    rec: (m) => (m.st === 'am' ? `${m.aW}-${m.aL} amateur` : `${m.W}-${m.L}-${m.D}${m.K ? `, ${m.K} KO` : ''}`),
    nation: (m) => BX.NATIONS[m.nat].name,
    face: (id, cls = '') => `<canvas class="pic ${cls}" width="200" height="250" data-face="${id}" aria-hidden="true"></canvas>`,
    hall: (v, city) => `${esc(v.n)}${v.n.includes(city) ? '' : `, ${esc(city)}`}`,
    who: (m) => (m ? `<button class="link" data-act="who" data-id="${m.id}" type="button">${esc(m.name)}</button>` : 'Nobody'),
    /* A championship belt, small. */
    belt: (key, wide) => `<svg class="belt${wide ? ' wide' : ''}" viewBox="0 0 64 26" role="img" aria-label="${BELTS[key].name}"><path d="M1 9 Q32 18 63 9 V17 Q32 26 1 17Z" fill="#5a4330"/><path d="M7 10.6 l7 1.8 v7 l-7 -1.8zM50 12.4 l7 -1.8 v7 l-7 1.8z" fill="${BELTS[key].color}" opacity=".85"/><ellipse cx="32" cy="14.5" rx="12.5" ry="10.5" fill="${BELTS[key].color}"/><ellipse cx="32" cy="14.5" rx="10" ry="8.2" fill="none" stroke="#fff" stroke-opacity=".55"/><text x="32" y="17.6" text-anchor="middle" font-size="8" font-weight="800" fill="#fff">${key === 'YTH' ? 'U24' : key}</text></svg>`,
    belts: (keys) => keys.map((k) => P.belt(k)).join(''),
    bar(label, v, { max = 100, good, text, mark } = {}) { const p = clamp((v / max) * 100, 0, 100); return `<div class="gauge ${good === undefined ? '' : good ? 'ok' : 'bad'}"><span>${label}</span><i><b style="width:${p}%"></b>${mark === undefined ? '' : `<u style="left:${clamp((mark / max) * 100, 0, 100)}%"></u>`}</i><em>${text ?? Math.round(v)}</em></div>`; },
    /* Lines over time. sets: [{ pts: [[x, y]], cls }], marks: [{ y, text }] */
    chart(sets, { marks = [], x = [], unit = '', label = '', h = 120, pad = 4, fmt = Math.round } = {}) {
      const all = sets.flatMap((s) => s.pts), W = 420, xs = all.map((p) => p[0]), ys = [...all.map((p) => p[1]), ...marks.map((m) => m.y)]; if (all.length < 2) return '<p class="dim">The line starts after a few weeks.</p>';
      const x0 = Math.min(...xs), x1 = Math.max(...xs), lo = Math.min(...ys) - pad, hi = Math.max(...ys) + pad, X = (v) => 34 + ((v - x0) / (x1 - x0 || 1)) * (W - 40), Y = (v) => 8 + (1 - (v - lo) / (hi - lo || 1)) * (h - 28);
      return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img" aria-label="${label}">${[lo + pad, hi - pad].map((v) => `<text x="29" y="${Y(v) + 3}" text-anchor="end">${fmt(v)}${unit}</text>`).join('')}${marks.map((m) => `<line class="mark" x1="34" x2="${W - 6}" y1="${Y(m.y)}" y2="${Y(m.y)}"/><text x="${W - 6}" y="${Y(m.y) - 4}" text-anchor="end">${m.text}</text>`).join('')}${sets.map((s) => `<polyline class="${s.cls || ''}" points="${s.pts.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')}"/>`).join('')}${x.map(([v, t], i) => `<text x="${X(v)}" y="${h - 3}" text-anchor="${i === 0 ? 'start' : i === x.length - 1 ? 'end' : 'middle'}">${t}</text>`).join('')}</svg>`;
    },
    seg: (name, opts, now) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" data-act="${name}" data-v="${v}" aria-pressed="${String(v) === String(now)}">${l}</button>`).join('')}</div>`,
    /* ---- training, explained ---- */
    /* Folded help that stays open, or shut, while the page repaints. */
    help: (title) => `<details class="help"${unfolded.has(title) ? ' open' : ''}><summary>${title}</summary>`,
    /* One drill: what you do, what it improves, what it costs. */
    drill(d, gains, risk) {
      const g = Object.entries(gains).sort((a, b) => b[1] - a[1]), main = g.filter(([, v]) => v >= g[0][1] * 0.7), rest = g.filter(([, v]) => v < g[0][1] * 0.7), names = (l) => l.map(([k]) => P.low(k)).join(', ');
      return `<b>${d.name}</b><span>${d.hint || d.text}</span><span class="what"><em>Improves ${names(main)}</em>${rest.length ? ` and a little ${names(rest)}` : ''}</span><span class="cost">${d.load < 0.5 ? 'Hardly tiring' : d.load <= 0.8 ? 'Light work' : d.load <= 1.1 ? 'Tiring' : 'Very tiring'}${d.cardio >= 1 ? '. Good for fitness' : ''}${risk ? `. <i>${risk}</i>` : ''}</span>`;
    },
    /* What a whole week of it adds up to. */
    builds(plan, gains) {
      const s = {}; for (const k in plan) for (const a in gains(k)) s[a] = (s[a] || 0) + plan[k] * gains(k)[a];
      const on = Object.entries(s).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k]) => k), off = Object.keys(LABEL).filter((k) => !(s[k] > 0) && !['aggression', 'heart', 'cutRes', 'recovery'].includes(k));
      return `<p><b>Improves most:</b> ${on.length ? on.slice(0, 5).map(P.low).join(', ') : 'nothing, you are resting'}.</p>${off.length && on.length ? `<p class="dim"><b>Not trained this week:</b> ${off.map(P.low).join(', ')}.</p>` : ''}`;
    },
    /* Where a gauge is heading: the bar is today, the mark is where this plan takes it. */
    trend: (label, now, to, good, text) => `${P.bar(label, now, { good, mark: to, text: `${Math.round(now)} <s class="dim">to</s> ${Math.round(to)}` })}<p class="dim under">${text}</p>`,
    meaning: () => `${P.help('What each attribute does')}<dl>${Object.entries(MEANS).map(([k, t]) => `<div><dt>${LABEL[k]}</dt><dd>${t}</dd></div>`).join('')}</dl></details>`,
    /* ---- the hall of fame, the same page for both sports ----
       hall: { in, out } from BX.Hall; me: his own record; mine: his points; V: what each thing is worth. */
    famePage({ hall, me, mine, V, over, link, rec, year, belts, what, since }) {
      const MIN = BX.Hall.MIN, at = hall.in.findIndex(([m]) => m === me), beaten = hall.in.filter(([, p]) => p >= mine.points).length, list = hall.in.slice(0, 100), num = (n) => (Math.abs(n) >= 10 || Number.isInteger(n) ? Math.round(n) : n.toFixed(1));
      const row = ([m, p], i) => `<tr class="${m === me ? 'you' : ''}"><td>${i + 1}</td><td>${m === me ? esc(m.name) : link(m)}</td><td>${rec(m)}</td><td>${year(m.ret)}</td><td>${belts(m)}</td><td><b>${p}</b></td></tr>`;
      return `<section class="card"><h2>${over ? (at >= 0 ? 'You are in the Hall of Fame' : 'The hall stayed closed') : 'Your place in history'}</h2>${P.bar('Points', mine.points, { max: MIN, good: mine.points >= MIN, text: `${mine.points} of ${MIN}` })}
        <p>${at >= 0 ? `Number ${at + 1} of ${hall.in.length}.` : over ? `You finished ${MIN - mine.points} points short.` : mine.points >= MIN ? `If you stopped today you would go in at number ${beaten + 1}.` : `${MIN - mine.points} more points and they have to let you in.`}</p>
        ${mine.parts.length ? `<table class="list tally"><tbody>${mine.parts.map(([l, n, p]) => `<tr><td>${l}</td><td>${n}</td><td>${p > 0 ? '+' : ''}${num(p)}</td></tr>`).join('')}</tbody></table>` : '<p class="dim">Nothing to count yet.</p>'}
        ${P.help('How points are counted')}<p>Every man is measured the same way. Whoever stops with ${MIN} points or more goes in.</p><ul>${Object.values(V).map(([l, v]) => `<li>${l}: ${v > 0 ? '+' : ''}${v} each</li>`).join('')}</ul></details></section>
      <section class="card"><h2>Still fighting</h2><p class="dim">The active men with the most points.</p><ol class="plain chase">${hall.out.filter(([m]) => m !== me).slice(0, 8).map(([m, p]) => `<li>${link(m)}<span>${rec(m)}</span><b class="${p >= MIN ? 'up' : ''}">${p}</b></li>`).join('') || '<li class="dim">Nobody near it.</li>'}</ol></section>
      <section class="card wide"><h2>Hall of Fame</h2><p class="dim">${hall.in.length} ${what} since ${since}.${hall.in.length > 100 ? ' The first hundred are listed.' : ''}</p>
        <div class="plaques">${hall.in.slice(0, 3).map(([m, p], i) => `<div>${P.face(m.id)}<b>${i + 1}. ${m === me ? esc(m.name) : link(m)}</b><span>${rec(m)}</span><em>${p} points</em></div>`).join('')}</div>
        <div class="scroll"><table class="list"><thead><tr><th>#</th><th>Name</th><th>Record</th><th>Retired</th><th>Belts won</th><th>Points</th></tr></thead><tbody>${list.map(row).join('')}${at >= 100 ? row(hall.in[at], at) : ''}</tbody></table></div></section>`;
    },
    /* One line of it, for a man's profile. */
    fameLine(m, p) { return p < 25 ? '' : `<p><b>${m.st === 'ret' && p >= BX.Hall.MIN ? 'In the Hall of Fame' : 'Hall of Fame'}:</b> ${p}${p >= BX.Hall.MIN ? '' : ` of ${BX.Hall.MIN}`} points.</p>`; },
    /* Fight record, newest first. */
    fights(m, n = 60) {
      const list = m.hist.slice(-n).reverse(); if (!list.length) return '<p class="dim">No fights yet.</p>';
      const HOW = { UD: 'Unanimous decision', SD: 'Split decision', MD: 'Majority decision', PTS: 'Points', D: 'Draw', WO: 'Withdrew hurt' }, words = { W: 'Won', L: 'Lost', D: 'Drew' };
      return `<div class="scroll"><table class="list stack"><thead><tr><th>When</th><th></th><th>Opponent</th><th>How</th><th>For</th></tr></thead><tbody>${list.map(([w, id, name, r, how, rd, t]) => `<tr><td>${P.date(w, true)}</td><td class="res ${r}">${words[r]}</td><td>${BX.view && BX.view.c.world.get(id) ? P.who({ id, name }) : esc(name)}</td><td>${HOW[how] || `${how}, round ${rd}`}</td><td>${esc(t || '')}</td></tr>`).join('')}</tbody></table></div>`;
    },
    medals: (m) => (m.hon.length ? `<ul class="medals">${[...m.hon].reverse().map(([y, e, k]) => `<li class="${k}"><b>${k[0].toUpperCase()}${k.slice(1)}</b> ${esc(e)}, ${y}</li>`).join('')}</ul>` : ''),
    /* Paint every face on the page. Big men are drawn once, then it is just a picture. */
    paint(el, world, extra = {}) {
      for (const cv of el.querySelectorAll('canvas[data-face]')) {
        const g = cv.getContext('2d'), m = cv.dataset.face === 'look' ? null : world && world.get(+cv.dataset.face), src = m ? world.full(m) : extra[cv.dataset.face] || (cv.dataset.face === 'look' ? P.draft : null); if (!src) continue;
        g.clearRect(0, 0, cv.width, cv.height); BX.drawFace(g, m && world.mug ? world.mug(m, src) : BX.freshFace(src), { scale: cv.width / 200 });
      }
    },
  };
  BX.Parts = P;
})(globalThis);
