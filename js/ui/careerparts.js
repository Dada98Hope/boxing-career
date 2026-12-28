/* Small pieces the career screens are built from. Each returns HTML text. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { esc, clamp, WEIGHTS, World } = BX, { BELTS } = World;
  const LABEL = Object.assign({}, ...Object.values(BX.GROUPS));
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
    chart(sets, { marks = [], x = [], unit = '', label = '', h = 120, pad = 4 } = {}) {
      const all = sets.flatMap((s) => s.pts), W = 420, xs = all.map((p) => p[0]), ys = [...all.map((p) => p[1]), ...marks.map((m) => m.y)]; if (all.length < 2) return '<p class="dim">The line starts after a few weeks.</p>';
      const x0 = Math.min(...xs), x1 = Math.max(...xs), lo = Math.min(...ys) - pad, hi = Math.max(...ys) + pad, X = (v) => 34 + ((v - x0) / (x1 - x0 || 1)) * (W - 40), Y = (v) => 8 + (1 - (v - lo) / (hi - lo || 1)) * (h - 28);
      return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img" aria-label="${label}">${[lo + pad, hi - pad].map((v) => `<text x="29" y="${Y(v) + 3}" text-anchor="end">${Math.round(v)}${unit}</text>`).join('')}${marks.map((m) => `<line class="mark" x1="34" x2="${W - 6}" y1="${Y(m.y)}" y2="${Y(m.y)}"/><text x="${W - 6}" y="${Y(m.y) - 4}" text-anchor="end">${m.text}</text>`).join('')}${sets.map((s) => `<polyline class="${s.cls || ''}" points="${s.pts.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')}"/>`).join('')}${x.map(([v, t], i) => `<text x="${X(v)}" y="${h - 3}" text-anchor="${i === 0 ? 'start' : i === x.length - 1 ? 'end' : 'middle'}">${t}</text>`).join('')}</svg>`;
    },
    seg: (name, opts, now) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" data-act="${name}" data-v="${v}" aria-pressed="${String(v) === String(now)}">${l}</button>`).join('')}</div>`,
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
