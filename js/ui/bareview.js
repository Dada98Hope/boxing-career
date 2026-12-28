/* The bare-knuckle career's screens. Shares the small parts, the fight and the result page with boxing. */
(function (root) {
  const BX = (root.BX = root.BX || {}), U = BX.Units;
  const { $, esc, clamp, WEIGHTS, Bare, Parts: P, Store } = BX, { ORGS, DRILLS, CARE, TOP } = Bare;
  const el = () => $('#career'), S = { c: null, tab: 'now', rung: 0, busy: false, sure: '' };
  const TABS = [['now', 'Now'], ['fights', 'Fights'], ['train', 'Training'], ['body', 'Your body'], ['ladder', 'The ladder'], ['hall', 'Hall of Fame'], ['story', 'Your story']];
  const KIND = { std: 'Standard bout', contender: 'Title contender bout', title: 'Championship fight' }, HOW = { UD: 'Unanimous decision', SD: 'Split decision', MD: 'Majority decision', PTS: 'Points', D: 'Draw' };
  let toastT = 0; const toast = (t) => { const b = $('#toast'); b.textContent = t; b.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (b.hidden = true), 4200); };
  const mins = (s) => (s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s / 60}`), rounds = ([n, s]) => `${n} x ${mins(s)} min`, rec = (m) => `${m.W}-${m.L}${m.D ? `-${m.D}` : ''}, ${m.K} KO`;
  const place = (r) => (r === 0 ? 'Champion' : `Number ${r}`), date = (w) => `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Math.floor((((w % 52) + 52) % 52) / 4.34)]} ${2026 + Math.floor(w / 52)}`;

  async function load() { S.c = Bare.unpack(await Store.load('bare')); open(); }
  /* Fifty years go by, one a frame. */
  function begin(d) {
    const seed = (Math.random() * 2 ** 32) >>> 0, w = Bare.before(seed, d.weight, d.name || 'Unknown'), first = Bare.START - Bare.PAST; let last = '', shown = 0; el().onclick = el().onchange = null; document.body.classList.add('bare');
    el().innerHTML = `<section class="century"><b id="yr">${first}</b><div class="prog"><i></i></div><p>Building fifty years of bare-knuckle fighting.</p><ol id="past"></ol></section>`;
    setTimeout(function go() {
      for (let i = 0; i < Bare.YEAR && w.w < 0; i++) w.world(true); const y = Bare.START + Math.floor(w.w / Bare.YEAR), ch = w.get(w.champs[TOP]), past = $('#past');
      if (ch && ch.name !== last) { last = ch.name; past.insertAdjacentHTML('afterbegin', `<li><time>${y}</time> ${esc(ch.name)} is the BKC champion.</li>`); if (++shown > 7) past.lastChild.remove(); }
      $('#yr').textContent = y; $('.prog i').style.width = `${(100 * (y - first)) / Bare.PAST}%`;
      if (w.w < 0) return setTimeout(go, 24);
      S.c = Bare.create(seed, { ...d, name: d.name || 'Unknown' }, w); BX.view.draft = null; Store.now(S.c); open();
    }, 30);
  }
  function open() { S.tab = 'now'; S.rung = S.c.rec.org; document.body.classList.add('bare'); BX.App.show('career'); render(); }

  function render() {
    const { c } = S, r = c.rec, O = c.org;
    document.body.classList.add('bare');
    el().innerHTML = `<header class="cbar"><div class="id"><canvas class="pic small" width="200" height="250" data-face="${c.id}" aria-hidden="true"></canvas><div><h1>${esc(r.name)}</h1><p>${esc(O.name)}, ${c.over ? 'finished' : place(c.rank()).toLowerCase()}. Aged ${Math.floor(c.age())}</p></div></div>
      <dl><div><dt>Record</dt><dd>${r.W}-${r.L}-${r.D}</dd></div><div><dt>Reputation</dt><dd>${Math.round(c.rep)}</dd></div><div><dt>Cash</dt><dd>${P.money(c.money)}</dd></div><div><dt>Date</dt><dd>${date(c.w)}</dd></div></dl>
      <div class="advance">${c.over ? '' : c.due ? '<button class="primary" data-b="night" type="button">Go to the fight</button>' : `<button class="primary" data-b="week" type="button">Live this week</button><button data-b="skip" type="button">${c.fight ? 'Skip to the fight' : 'Skip to the next offers'}</button>`}</div></header>
      <nav class="tabs" aria-label="Career">${TABS.map(([k, l]) => `<button type="button" data-b="tab" data-v="${k}"${S.tab === k ? ' aria-current="page"' : ''}>${l}${k === 'fights' && c.offers.length ? ` <span>${c.offers.length}</span>` : ''}</button>`).join('')}</nav>
      <div class="cols">${{ now, fights, train, body, ladder, hall, story }[S.tab]()}</div><footer class="foot"><button type="button" data-b="home">Main menu</button><span>${Store.failed ? 'This browser is not letting the page save.' : 'Saved as you go.'}</span>${U.control(render)}</footer>`;
    P.paint(el(), c); el().onclick = click; el().onchange = null; el().oninput = null;
    const tab = $('[aria-current]', el()); if (tab && tab.scrollIntoView && innerWidth < 860) { const n = tab.parentNode; n.scrollLeft = tab.offsetLeft - n.clientWidth / 2 + tab.clientWidth / 2; }
  }

  const rules = (O) => `<ul class="chips"><li>${O.clinch === 'fight' ? 'Clinch fighting allowed' : 'Clinch is broken'}</li><li>Elbows ${O.elbows ? 'allowed' : 'are a foul'}</li><li>${O.scoring === 'judges' ? 'Three judges' : 'Referee decides'}</li><li>${O.doctor === 'lenient' ? 'Doctor looks away' : 'Ringside doctor'}</li></ul>`;
  const who = (m) => `<button class="link" data-b="who" data-v="${m.id}" type="button">${esc(m.name)}</button>`;
  const word = (d) => (d < -9 ? 'You should walk through him' : d < -3 ? 'You are the favourite' : d < 3 ? 'Even money' : d < 9 ? 'He is the favourite' : 'Everybody thinks you will get hurt');

  function now() {
    const { c } = S, f = c.fight, r = c.rec, next = ORGS[r.org + 1];
    const main = c.over ? `<section class="card poster"><h2>${esc(c.over.text)}</h2><p>Finished at ${Math.floor(c.over.age)}. ${esc(c.over.why)}</p><p>Record ${rec(r)}. Highest organisation: ${ORGS[c.best].name}.${c.belts.length ? ` Belts won: ${c.belts.map((b) => ORGS[b[1]].key).join(', ')}.` : ''}</p>${fameNow()}</section>`
      : f ? (() => { const m = c.get(f.o); return `<section class="card poster vs"><h2>${KIND[f.kind]}</h2><p>${ORGS[f.org].name}. ${rounds([f.rounds, f.time])} at ${P.hall(f.v, f.city)}, ${P.weeks(f.w - c.w)}</p><div class="versus"><div>${P.face(c.id)}<b>${esc(c.f.name)}</b><span>${rec(r)}</span></div><i>v</i><div>${P.face(m.id)}<b>${who(m)}</b><span>${rec(m)}</span></div></div><p>${word(m.lvl - r.lvl)}.</p>${c.due ? '' : `<button class="quiet" type="button" data-b="pull">${S.sure === 'pull' ? 'Sure? Your name will suffer' : 'Pull out of the fight'}</button>`}</section>`; })()
      : `<section class="card poster"><h2>${c.offers.length ? 'Pick your next fight' : 'Waiting for the phone'}</h2><p>${c.offers.length ? `${c.offers.length === 1 ? 'One man wants' : `${c.offers.length} men want`} to fight you.` : c.banned > c.w ? `You need about ${c.banned - c.w} weeks to heal first.` : 'Live another week. Somebody always needs an opponent.'}</p>${c.offers.length ? '<button class="primary" type="button" data-b="tab" data-v="fights">See the offers</button>' : ''}</section>`;
    const up = !c.over && next ? `<section class="card"><h2>Next rung: ${next.name}</h2><p class="dim">${next.text}</p>${P.bar('Reputation', c.rep, { max: Math.max(next.rep, 1), text: `${Math.round(c.rep)} / ${next.rep}`, good: c.invite })}${c.invite ? `<button class="primary" type="button" data-b="sign" ${f ? 'disabled' : ''}>Sign with ${next.name}</button>${f ? '<p class="dim">After this fight.</p>' : c.champ ? '<p class="warn">You will leave your belt behind.</p>' : ''}` : '<p class="dim">Win their attention, or win the belt here, and they will come for you.</p>'}</section>` : '';
    return `<div>${main}${up}</div><div><section class="card"><h2>How you are holding up</h2>${bars()}${c.injuries.length ? `<ul class="hurt">${c.injuries.map((i) => `<li>${esc(i.label)} <span>${i.weeks} week${i.weeks > 1 ? 's' : ''}</span></li>`).join('')}</ul>` : ''}</section><section class="card"><h2>Lately</h2>${log(7)}</section></div>`;
  }
  const bars = () => { const { c } = S; return P.bar('Fitness', c.fit, { good: c.fit > 65 }) + P.bar('Tiredness', c.tired, { good: c.tired < 50 }) + P.bar('Head damage', c.head, { good: c.head < 45 }) + P.bar('Hand damage', c.hands, { good: c.hands < 35 }) + P.bar('Scar tissue', c.skin, { good: c.skin < 40 }); };
  const log = (n) => `<ul class="news">${S.c.log.slice(-n).reverse().map(([w, t, k]) => `<li class="${k}"><time>${date(w)}</time><span>${esc(t)}</span></li>`).join('')}</ul>`;

  function fights() {
    const { c } = S, why = c.blocked();
    return `<section class="card wide"><h2>Offers</h2>${why ? `<p>${why}</p>` : ''}${!c.offers.length && !why ? `<p class="dim">${c.banned > c.w ? `Heal first: ${c.banned - c.w} weeks.` : 'Nothing this week.'}</p>` : ''}<div class="offers">${c.offers.map((o, i) => { const m = c.get(o.o), O = ORGS[o.org]; return `<article class="offer${o.kind === 'title' || o.callUp ? ' title' : ''}">${P.face(m.id)}<div><header><h3>${who(m)}</h3><span>${o.callUp ? `${O.key} call-up, short notice` : KIND[o.kind]}</span></header>
      <p>${c.champs[o.org] === m.id ? `${O.key} champion` : `Number ${c.rank(m)} in ${O.name}`}. ${rec(m)}. ${esc(m.style)}, ${WEIGHTS[m.div].name.toLowerCase()}.</p><p>${word(m.lvl - c.rec.lvl)}.</p><p class="dim">${rounds([o.rounds, o.time])} at ${P.hall(o.v, o.city)}, ${P.weeks(o.w - c.w)}. ${P.money(o.purse)}.</p>${o.callUp ? `<p class="warn">Fight him and you are on the ${O.name} roster, win or lose.</p>` : ''}<div class="acts"><button class="primary" type="button" data-b="take" data-v="${i}" ${o.w < c.banned ? 'disabled' : ''}>Fight him</button></div></div></article>`; }).join('')}</div></section>
      <section class="card wide"><h2>House rules at ${c.org.name}</h2><p>${c.org.text}</p>${rules(c.org)}<p class="dim">Standard ${rounds(c.org.std)}. Contender ${rounds(c.org.contender)}. Championship ${rounds(c.org.title)}.</p></section><section class="card wide"><h2>Your fights</h2>${hist(c.rec)}</section>`;
  }
  const hist = (m) => (m.hist.length ? `<div class="scroll"><table class="list stack"><thead><tr><th>When</th><th></th><th>Opponent</th><th>How</th><th>Where</th></tr></thead><tbody>${[...m.hist].reverse().map(([w, id, name, r, how, rd, t]) => `<tr><td>${date(w)}</td><td class="res ${r}">${{ W: 'Won', L: 'Lost', D: 'Drew' }[r]}</td><td>${S.c.get(id) ? who({ id, name }) : esc(name)}</td><td>${HOW[how] || `${how}, round ${rd}`}</td><td>${esc(t)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="dim">No fights yet.</p>');

  function train() {
    const { c } = S, l = c.load(), s = c.scale(), easy = c.banned > c.w || c.injuries.some((i) => i.weeks > 2) ? 0.45 : 1, E = [[-1, 'Eat less'], [0, 'Stay'], [1, 'Eat more']];
    return `<section class="card"><h2>Your week</h2><p>Use + and - to choose how often you do each session. Then live the week: that is when you train.</p>${P.help('How training works')}<ul><li>You have up to 12 sessions a week.</li><li>Every session moves you towards the limit of your talent. The closer you get, the slower it goes.</li><li>The more tired you are, the less you learn. Drop to a light week before a fight.</li><li>The heavy bag wears down your hands, and sparring wears down your head. Head damage never heals.</li><li>While you are injured or healing after a fight, sessions count for less than half.</li></ul></details><ul class="drills">${Object.entries(DRILLS).map(([k, d]) => `<li><div>${P.drill(d, d.up, { bag: 'Damages your hands', spar: 'Damages your head' }[k])}</div><div class="step"><button type="button" data-b="less" data-v="${k}" aria-label="Less ${d.name}">-</button><output>${c.plan[k]}</output><button type="button" data-b="more" data-v="${k}" aria-label="More ${d.name}">+</button></div></li>`).join('')}</ul>${P.bar('Sessions', l.n, { max: 12, text: `${l.n} of 12` })}<p class="${l.load > 9.5 ? 'warn' : 'dim'}">${l.load > 9.5 ? 'Too much. You will be worn out by fight night.' : l.load < 3 ? 'Light. Good for the week before a fight.' : 'You can live with this.'}</p></section>
      <div><section class="card"><h2>What this week does</h2>${P.builds(c.plan, (k) => DRILLS[k].up)}<p class="dim">The bar is today. The mark is where you end up if you keep this plan for a few months.</p>
        ${P.trend('Fitness', c.fit, Math.max(20, Math.min(100, 34 + (l.cardio * 15 + l.load * 2.6) * easy)), c.fit > 65, 'Decides how fresh you are in the late rounds. Mostly from the road.')}${P.trend('Tiredness', c.tired, Math.max(0, Math.min(100, (l.load * 2.9 * easy - 13 - c.f.attr.recovery * 0.04) / 0.16)), c.tired < 50, 'Slows your learning and your hands. Go into a fight as low as you can.')}${easy < 1 ? '<p class="warn">You are healing, so sessions count for less than half.</p>' : ''}</section>
      <section class="card"><h2>Weight</h2><p>You walk around at <b>${U.wt(c.f.walk)}</b>. ${c.bandText(U.wt)}.</p><div class="seg">${E.map(([v, t]) => `<button type="button" data-b="eat" data-v="${v}" aria-pressed="${c.eat === v}">${t}</button>`).join('')}</div><p class="${s.drain > 0.4 ? 'warn' : 'dim'}">${s.drain > 0.4 ? 'You are cutting too much. It will show in the ring.' : s.ratio > 1.04 ? 'You will be the bigger man most nights.' : s.ratio < 0.96 ? 'You will give away weight, but you will be quick.' : 'You are a normal size for this class.'}</p></section>
      <section class="card"><h2>What you have</h2><div class="attrs">${Object.entries(BX.GROUPS).map(([g, keys]) => `<div><h3>${g}</h3>${Object.entries(keys).map(([k, n]) => P.bar(n, c.f.attr[k], { text: `${Math.round(c.f.attr[k])}${c.gains[k] > 0.05 ? ' <s class="up">+</s>' : c.gains[k] < -0.02 ? ' <s class="down">-</s>' : ''}` })).join('')}</div>`).join('')}</div><p><b>Overall ${Math.round(c.rec.lvl)}</b></p><p class="dim"><s class="up">+</s> grew last week, <s class="down">-</s> slipped.</p>${P.meaning()}</section></div>`;
  }
  function body() {
    const { c } = S, x = c.condition(), low = Object.entries(x).filter(([, v]) => v < -0.9).sort((a, b) => a[1] - b[1]);
    return `<section class="card"><h2>What it has cost you</h2><div class="bodyface">${P.face(c.id)}<div><p>${c.lost ? `${c.lost} ${c.lost === 1 ? 'tooth' : 'teeth'} gone. ` : 'All your own teeth. '}${c.noses ? `Nose broken ${c.noses === 1 ? 'once' : `${c.noses} times`}. ` : ''}${(c.f.look.scars || []).length ? `${c.f.look.scars.length} scars you can see.` : 'No scars yet.'}</p><p><b>${c.health()}.</b></p></div></div>${bars()}<p class="dim">Head damage never heals. When it is full, you are finished.</p>${low.length ? `<p>On fight night this costs you: ${low.map(([k, v]) => `${P.low(k)} ${Math.round(v)}`).join(', ')}.</p>` : ''}</section>
      <section class="card"><h2>Get something fixed</h2><ul class="drills">${Object.entries(CARE).map(([k, t]) => `<li><div><b>${t.name}</b><span>${t.text} ${P.money(t.cost)}, ${t.weeks} week${t.weeks > 1 ? 's' : ''}.</span></div><button type="button" data-b="care" data-v="${k}" ${c.over || c.fight || c.money < t.cost || (k === 'teeth' ? !c.lost : c[k] < 8) ? 'disabled' : ''}>Do it</button></li>`).join('')}</ul>${c.fight ? '<p class="dim">Not with a fight signed.</p>' : ''}</section>`;
  }
  function ladder() {
    const { c } = S, O = ORGS[S.rung], t = c.table(S.rung), ch = c.get(c.champs[S.rung]);
    return `<section class="card"><h2>The ladder</h2><ol class="rungs">${ORGS.map((o, i) => [o, i]).reverse().map(([o, i]) => `<li><button type="button" data-b="rung" data-v="${i}" aria-pressed="${S.rung === i}"${i === c.rec.org && !c.over ? ' class="here"' : ''}><b>${o.key}</b><span>${o.name}${i === c.rec.org && !c.over ? ', you are here' : c.belts.some((b) => b[1] === i) ? ', belt won' : ''}</span></button></li>`).join('')}</ol></section>
      <div><section class="card"><h2>${O.name}</h2><p>${O.text}</p>${rules(O)}<p class="dim">Standard ${rounds(O.std)}. Contender ${rounds(O.contender)}. Championship ${rounds(O.title)}.</p></section>
      <section class="card"><h2>${c.bandText(U.wt)}</h2><div class="scroll"><table class="list"><thead><tr><th></th><th>Fighter</th><th>Record</th><th>Age</th></tr></thead><tbody>${t.map((m, i) => `<tr class="${m.you ? 'you' : ''}"><td>${m === ch ? 'C' : i + (ch ? 0 : 1)}</td><td>${m.you ? esc(m.name) : who(m)}</td><td>${rec(m)}</td><td>${Math.floor(c.age(m))}</td></tr>`).join('')}</tbody></table></div></section></div>
      <section class="card wide"><h2>News from the top</h2>${c.news.length ? `<ul class="news">${c.news.slice(0, 10).map(([w, x]) => `<li><time>${date(w)}</time><span>${esc(x)}</span></li>`).join('')}</ul>` : '<p class="dim">Quiet so far.</p>'}</section>${lineage(S.rung)}`;
  }
  const points = (m) => BX.Hall.bare(m, TOP);
  const fameNow = () => { const { c } = S, p = points(c.rec).points, l = BX.Hall.ofBare(c).in, i = l.findIndex(([m]) => m === c.rec); return `<p>${i >= 0 ? `In the Hall of Fame with <b>${p}</b> points, number ${i + 1} of ${l.length}.` : `<b>${p}</b> Hall of Fame points. It takes ${BX.Hall.MIN} to get in.`}</p>`; };
  const year = (w) => Bare.START + Math.floor(w / Bare.YEAR);
  function hall() {
    const { c } = S; return P.famePage({ hall: BX.Hall.ofBare(c), me: c.rec, mine: points(c.rec), V: BX.Hall.BARE, over: c.over, link: who, rec, year, belts: (m) => { const w = (m.t && m.t.w) || {}, low = Object.entries(w).reduce((s, [o, n]) => s + (+o === TOP ? 0 : n), 0); return [w[TOP] ? `${w[TOP]} BKC` : '', low ? `${low} lower` : ''].filter(Boolean).join(', '); }, what: 'bare-knuckle men have gone in', since: Bare.START - Bare.PAST });
  }
  /* Who held the belt of this organisation, back to the beginning. */
  function lineage(o) {
    const { c } = S, l = c.line[o], best = [...l].sort((a, b) => b[5] - a[5])[0], name = (r) => (c.get(r[1]) && r[1] !== c.id ? who({ id: r[1], name: r[0] }) : esc(r[0]));
    return `<section class="card wide"><h2>${ORGS[o].key} champions since ${Bare.START - Bare.PAST}</h2>${best ? `<p class="dim">${l.length} reigns. Most defences in one: ${best[0]}, ${best[5]}, from ${year(best[3])}.</p>` : ''}<div class="scroll"><table class="list"><thead><tr><th>Champion</th><th>From</th><th>To</th><th>Defences</th><th>How it ended</th></tr></thead><tbody>${[...l].reverse().slice(0, 25).map((r) => `<tr class="${r[1] === c.id ? 'you' : ''}"><td>${name(r)}</td><td>${date(r[3])}</td><td>${r[4] === null ? 'now' : date(r[4])}</td><td>${r[5]}</td><td>${r[4] === null ? 'champion now' : esc(r[6])}</td></tr>`).join('')}</tbody></table></div>${l.length > 25 ? '<p class="dim">The latest 25.</p>' : ''}</section>`;
  }
  function story() {
    const { c } = S, line = (i) => c.track.map((t) => [2026 + t[0] / 52, t[i]]);
    return `<section class="card"><h2>Reputation and head damage</h2>${P.chart([{ pts: line(2) }, { pts: line(3), cls: 'harm' }], { label: 'Reputation and head damage over the years', x: [] })}<p class="dim">Yellow is your name. Red is what it is costing you.</p>${c.belts.length ? `<h3>Belts</h3><ul class="plain">${c.belts.map(([w, o]) => `<li>${ORGS[o].name}, ${date(w)}</li>`).join('')}</ul>` : ''}<p>${c.standing()}.</p>${fameNow()}${c.over ? '' : `<button type="button" data-b="retire">${S.sure === 'retire' ? 'Press again to stop for good' : 'Walk away'}</button>`}</section><section class="card"><h2>Diary</h2>${log(60)}</section>`;
  }

  function profile(id) {
    const { c } = S, m = c.get(id); if (!m) return; const f = c.full(m), d = $('#profile');
    d.innerHTML = `<button class="close" type="button">Close</button><div class="phead">${P.face(m.id)}<div><h2>${esc(m.name)}</h2><p>${ORGS[m.org].name}${m.st === 'ret' ? `, retired in ${year(m.ret ?? c.w)}` : `, ${place(c.rank(m)).toLowerCase()}`}</p><p>${rec(m)}. ${m.st === 'ret' ? '' : `Aged ${Math.floor(c.age(m))}, `}${BX.NATIONS[m.nat].name}.</p>${P.fameLine(m, points(m).points)}<p>${esc(m.style)}, ${f.stance.toLowerCase()}. ${U.height(f.height)}, reach ${U.reach(f.reach)}.</p></div></div><p>${esc(BX.STYLES[m.style].desc)}</p><h3>Last fights</h3>${hist(m)}`;
    P.paint(d, c); d.onclick = (e) => { const b = e.target.closest('[data-b="who"]'); if (b) return profile(+b.dataset.v); if (e.target === d || e.target.closest('.close')) d.close(); }; if (!d.open) d.showModal();
  }

  function night() {
    const { c } = S, o = c.fight, m = c.get(o.o), card = c.card(), sc = (f) => BX.Fighter.scales(f, false, c.band), a = sc(card.a), b = sc(card.b), O = ORGS[o.org];
    const rows = [['Record', rec(c.rec), rec(m)], ['Age', Math.floor(c.age()), Math.floor(c.age(m))], ['Class', WEIGHTS[c.div].name, WEIGHTS[m.div].name], ['Height', U.height(card.a.height), U.height(card.b.height)], ['Reach', U.reach(card.a.reach), U.reach(card.b.reach)], ['In the ring', U.wt(a.fight), U.wt(b.fight)], ['Style', esc(card.a.style), esc(card.b.style)]];
    const say = []; if (c.tired > 50) say.push('You go in tired.'); if (c.fit < 60) say.push('Your wind is not there.'); if (c.hands > 45) say.push('Your hands ache before you have thrown a punch.'); if (c.skin > 50) say.push('Your brows will open at the first touch.'); if (a.drain > 0.4) say.push('The cut has taken a lot out of you.'); if (!say.length) say.push('Hands wrapped at the wrist. Knuckles bare. You are ready.');
    el().innerHTML = `<section class="night"><p>${esc(O.name)}. ${P.hall(o.v, o.city)}, ${o.v.p.toLocaleString('en-US')} people in</p><h1>${o.kind === 'title' ? `${O.key} title` : KIND[o.kind]}</h1><p>${rounds([o.rounds, o.time])}</p>${rules(O)}
      <div class="versus big"><div class="red">${P.face(c.id)}<h2>${esc(c.f.name)}</h2></div><table>${rows.map(([l, p, q]) => `<tr><td>${p}</td><th scope="row">${l}</th><td>${q}</td></tr>`).join('')}</table><div class="blue">${P.face(m.id)}<h2>${esc(m.name)}</h2></div></div>
      ${say.map((t) => `<p>${t}</p>`).join('')}<div class="go"><button class="primary" data-b="watch" data-v="ring" type="button">Watch the fight</button><button data-b="watch" data-v="text" type="button">Follow as text</button><button data-b="watch" data-v="instant" type="button">Just the result</button></div></section>`;
    BX.App.show('career'); P.paint(el(), c); el().onclick = (e) => { const t = e.target.closest('[data-b="watch"]'); if (t) fight(t.dataset.v, card); };
  }
  function fight(mode, card) {
    const { c } = S; let out = null;
    const page = (r, lines) => {
      if (!out) { out = c.settle(r); Store.now(c); }         // written down once, however often it is watched
      const [a, b] = out.rep, note = `<section class="card after"><h2>${out.won === null ? 'A draw' : out.won ? 'You won' : 'You lost'}</h2>${out.lines.map((l) => `<p>${esc(l)}</p>`).join('')}<p>Reputation ${Math.round(a)} to ${Math.round(b)}. ${P.money(out.purse)} in an envelope.</p></section>`;
      BX.showResult(r, lines, card, { note, buttons: [['back', c.over ? 'It is over' : 'Go home'], ['replay', 'Watch this fight'], ['highlights', 'Highlights and decision']], back: () => { S.rung = c.rec.org; S.tab = 'now'; BX.App.show('career'); render(); }, replay: () => BX.App.careerFight('ring', card, page), highlights: () => BX.App.careerFight('highlights', card, page) });
      BX.App.show('result');
    };
    BX.App.careerFight(mode, card, page);
  }
  function skip() {
    const { c } = S, had = c.offers.length, fresh = () => c.offers.some((o) => o.w >= c.banned); let n = 0; c.offers = c.fight ? c.offers : [];
    do { if (c.week()) break; } while (!c.over && ++n < 40 && (c.fight || !c.offers.length || !fresh())); return had;
  }

  function click(e) {
    const b = e.target.closest('[data-b]'); if (!b) return; const { b: act, v } = b.dataset, { c } = S; if (S.sure && S.sure !== act) S.sure = '';
    const twice = () => { if (S.sure === act) { S.sure = ''; return true; } S.sure = act; return false; };
    const A = {
      tab: () => { S.tab = v; root.scrollTo(0, 0); }, home: () => { Store.now(c); BX.CareerView.home(); return true; }, who: () => { profile(+v); return true; }, night: () => { night(); return true; }, rung: () => { S.rung = +v; },
      week: () => { if (c.week()) { Store.soon(c); night(); return true; } }, skip: () => { skip(); if (c.due) { Store.soon(c); night(); return true; } },
      take: () => { const m = c.get(c.offers[+v].o); if (c.accept(+v)) { toast(`Done. ${m.name}, ${P.weeks(c.fight.w - c.w)}.`); S.tab = 'now'; root.scrollTo(0, 0); } else toast('That fight has fallen through.'); },
      pull: () => { if (twice()) c.pullOut(); }, sign: () => { if (c.sign()) { S.rung = c.rec.org; toast(`You are with ${c.org.name} now.`); } }, retire: () => { if (twice()) { c.retire('His own decision.'); S.tab = 'now'; } },
      less: () => { c.plan[v] = Math.max(0, c.plan[v] - 1); }, more: () => { if (c.load().n < 12) c.plan[v]++; else toast('There are only so many hours in the week.'); }, eat: () => { c.eat = clamp(+v, -1, 1); }, care: () => { if (c.care(v)) toast('Booked in. Rest now.'); },
    };
    if (!A[act] || A[act]() === true) return; Store.soon(c); render();
    const again = [...el().querySelectorAll(`[data-b="${act}"]`)].find((x) => x.dataset.v === v); if (again && !again.disabled) again.focus({ preventScroll: true });
  }
  BX.BareView = { load, begin, state: S };
})(globalThis);
