/* Result page: verdict, cards, punch stats, injuries, full commentary. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { $, esc } = BX;

  BX.showResult = function (r, lines, card, actions) {
    const [a, b] = r.corners, pct = (x, y) => `${y ? Math.round((100 * x) / y) : 0}%`;
    const row = (label, f) => `<tr><td>${f(a.stats, a)}</td><th scope="row">${label}</th><td>${f(b.stats, b)}</td></tr>`;
    const head = r.winner === null ? 'Draw' : `${esc(r.corners[r.winner].name)} wins`;
    const how = r.winner === null ? r.detail : r.early ? `${r.method}, ${r.detail[0].toLowerCase()}${r.detail.slice(1)}` : r.detail;
    const n = Math.max(0, ...r.cards.map((c) => c.rounds.length));
    const cards = n ? `<div class="scroll"><table class="cards"><thead><tr><th></th>${Array.from({ length: n }, (_, i) => `<th>${i + 1}</th>`).join('')}<th>Total</th></tr></thead><tbody>
      ${r.cards.map((c) => [a, b].map((f, i) => `<tr class="${i ? 'blue' : 'red'}"><th scope="row">${i ? '' : `${esc(c.name)}: `}${esc(f.name)}</th>${c.rounds.map((x) => `<td class="${x[i] > x[1 - i] ? 'won' : ''}">${x[i]}</td>`).join('')}<td class="tot">${c.total[i]}</td></tr>`).join('')).join('')}</tbody></table></div>` : '<p>It ended before a round was scored.</p>';
    const hurt = (f) => (f.injuries.length ? `<ul>${f.injuries.map((i) => `<li>${esc(i.label)} <span>${i.weeks} week${i.weeks > 1 ? 's' : ''}</span></li>`).join('')}</ul>` : '<p>Came through unmarked.</p>');

    const src = [card.a, card.b], quote = (i) => {
      const t = BX.TEMPERS[src[i].temper] || BX.TEMPER0, text = r.winner === null ? 'I thought I did enough. Do it again.' : r.winner === i ? t.win : t.lose;
      return text ? `<blockquote class="${i ? 'blue' : 'red'}">${esc(text)}<cite>${esc(src[i].name)}, ${esc(src[i].temper.toLowerCase())}</cite></blockquote>` : '';
    };
    const ref = BX.REFEREES.find((x) => x.name === r.referee), person = (role, name, desc) => `<p><b>${esc(name)}</b> <span>${role}. ${esc(desc || '')}</span></p>`;
    const officials = person('Referee', r.referee, ref && ref.desc) + (r.cards.length > 1 ? r.cards.map((c) => person('Judge', c.name, c.desc)).join('') : '');

    const el = $('#result');
    el.innerHTML = `
      <header class="verdict ${r.winner === null ? '' : r.winner ? 'blue' : 'red'}"><h1>${head}</h1><p>${esc(how)}. ${r.early ? `Round ${r.round}, ${BX.clock(r.time)}` : `After ${r.round} rounds`}</p>
        <div class="quotes">${quote(r.winner ?? 0)}${quote(1 - (r.winner ?? 0))}</div></header>
      ${actions.note || ''}<div class="go">${(actions.buttons || [['rematch', 'Rematch'], ['replay', 'Watch this fight'], ['highlights', 'Highlights and decision'], ['setup', 'Change the match']]).map(([k, l], i) => `<button${i ? '' : ' class="primary"'} data-do="${k}" type="button">${l}</button>`).join('')}</div>
      <section class="card"><h2>${r.early ? 'Cards at the stoppage' : 'Scorecards'}</h2>${cards}<div class="officials">${officials}</div></section>
      <div class="two">
        <section class="card"><h2>Punches</h2><table class="stats"><thead><tr><th class="red">${esc(a.name)}</th><th></th><th class="blue">${esc(b.name)}</th></tr></thead><tbody>
          ${row('Landed / thrown', (s) => `${s.landed} / ${s.thrown}`)}${row('Accuracy', (s) => pct(s.landed, s.thrown))}${row('Jabs landed', (s) => s.jabL)}
          ${row('Power landed', (s) => s.powL)}${row('To the body', (s) => s.bodyL)}${row('Times down', (s, f) => f.knockdowns)}</tbody></table></section>
        <section class="card"><h2>Medical</h2><div class="med"><div><h3 class="red">${esc(a.name)}</h3>${hurt(a)}</div><div><h3 class="blue">${esc(b.name)}</h3>${hurt(b)}</div></div></section>
      </div>
      <details class="card"><summary>Full commentary</summary><ol class="log">${lines.map((l) => `<li class="${l.cls}"><time>${l.cls === 'round' ? '' : l.clock}</time><span>${esc(l.text)}</span></li>`).join('')}</ol></details>`;
    el.querySelectorAll('[data-do]').forEach((btn) => (btn.onclick = () => actions[btn.dataset.do]()));
  };
})(globalThis);
