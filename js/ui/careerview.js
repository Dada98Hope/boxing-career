/* The career screens: main menu, making a fighter, the week, and everything behind the tabs. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const { $, esc, clamp, WEIGHTS, World, Career, Parts: P, Store, Units: U } = BX, { BELTS, WORLD } = World, { overall } = BX.Fighter;
  const el = () => $('#career');
  const V = (BX.view = { c: null, tab: 'week', phase: 'base', rank: { d: null, who: 'pro' }, hist: { d: 5, key: 'CBA', what: 'champs' }, draft: null, busy: false, last: null });
  const TABS = [['week', 'This week'], ['fights', 'Fights'], ['gym', 'Training'], ['food', 'Food and weight'], ['team', 'Team'], ['ranks', 'Rankings'], ['world', 'World'], ['hall', 'Hall of Fame'], ['me', 'My career']];
  const PHASES = { base: 'Between fights', camp: 'Fight camp', taper: 'Fight week' };
  let toastT = 0;
  function toast(text) { const t = $('#toast'); t.textContent = text; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 4200); }
  const save = () => Store.soon(V.c);

  /* ================= main menu and creation ================= */
  async function home() {
    BX.App.show('home'); document.body.classList.remove('bare');
    let card = null, raw = null; try { card = await Store.load('card'); raw = await Store.load('bareCard'); } catch (e) { Store.failed = true; }
    P.draft = card && { look: card.look };
    const del = (slot) => ` <button class="quiet" data-go2="del" data-slot="${slot}" type="button">Delete</button>`;
    $('#home').innerHTML = `<header class="top"><h1>Boxing Career</h1><p>Sixteen years old, a hundred years of history ahead of you in the record book.</p></header>
      ${card ? `<section class="card resume">${P.face('look')}<div><h2>${esc(card.name)}</h2><p>Boxing. ${card.div}, ${card.record}. ${card.over ? 'Retired' : `Aged ${card.age}`}, ${card.year}.</p><button class="primary" data-go2="load" type="button">${card.over ? 'Look back' : 'Continue'}</button>${del('career')}</div></section>` : ''}
      ${raw ? `<section class="card resume knuckle">${P.face('raw')}<div><h2>${esc(raw.name)}</h2><p>Bare knuckle. ${esc(raw.org)}, ${raw.record}. ${raw.over ? 'Finished' : `Aged ${raw.age}`}, ${raw.year}.</p><button class="primary" data-go2="bareload" type="button">${raw.over ? 'Look back' : 'Continue'}</button>${del('bare')}</div></section>` : ''}
      <div class="modes"><button class="mode" data-go2="new" type="button"><b>${card ? 'New boxing career' : 'Boxing career'}</b><span>Start at 16 as an amateur. Medals, money, four world belts, and a century of history.</span></button>
        <button class="mode raw" data-go2="bare" type="button"><b>${raw ? 'New bare-knuckle career' : 'Bare-knuckle career'}</b><span>Start at 20 in a barn. Ten organisations up to the BKC, no gloves, and a body that will not last.</span></button></div>
      <div class="go"><button data-go2="lab" type="button">Single fight</button>${U.control()}</div>
      ${Store.failed ? '<p class="warn">This browser is not letting the page save. You can play, but the career will be lost when you close it.</p>' : ''}${BX.Version.line()}`;
    P.paint($('#home'), null, { raw: raw && { look: raw.look } });
    $('#home').onclick = async (e) => {
      const at = e.target.closest('[data-go2]'), go = at && at.dataset.go2; if (!go) return;
      if (go === 'del') {                                    // ask first: there is no way back
        const { slot } = at.dataset, who = slot === 'bare' ? raw : card, box = at.closest('p, div'); box.querySelectorAll('.sure, [data-go2]').forEach((x) => (x.hidden = true));
        box.insertAdjacentHTML('beforeend', `<div class="sure" role="alert"><p class="warn">Delete the career of ${esc(who.name)}? It cannot be brought back.</p><button class="danger" data-go2="gone" data-slot="${slot}" type="button">Delete for good</button> <button data-go2="keep" type="button">Keep it</button></div>`); return $('[data-go2="keep"]', box).focus();
      }
      if (go === 'keep') return home();
      if (go === 'gone') {
        const { slot } = at.dataset; at.disabled = true;
        try { await Store.remove(slot); await Store.remove(slot === 'bare' ? 'bareCard' : 'card'); if (slot === 'bare') BX.BareView.state.c = null; else V.c = null; toast('Career deleted.'); } catch (err) { console.error(err); toast('That career could not be deleted.'); }
        return home();
      }
      if (go === 'news') return BX.Version.show();
      if (go === 'bare') return create(!!raw, true); if (go === 'bareload') { at.textContent = 'Loading'; at.disabled = true; return BX.BareView.load().catch((err) => { console.error(err); toast('That save could not be opened.'); home(); }); }
      if (go === 'lab') return BX.App.show('setup'); if (go === 'new') return create(!!card);
      e.target.textContent = 'Loading'; e.target.disabled = true;
      try { V.c = Career.unpack(await Store.load('career')); V.last = null; V.tab = 'week'; enter(); } catch (err) { console.error(err); toast('That save could not be opened.'); home(); }
    };
  }
  function enter() { V.rank.d = V.c.rec.div; V.hist.d = V.c.rec.div; BX.App.show('career'); render(); }

  const arms = (n) => (n === 0 ? 'The same as his height' : `${U.sayLength(Math.abs(n))} ${n > 0 ? 'longer' : 'shorter'} than he is tall${n > 10 ? ', very long arms' : n < -3 ? ', short arms' : ''}`);
  function create(replaces, raw) {
    const rng = new BX.RNG(Date.now()), N = BX.NATIONS;
    const d = (V.draft = V.draft || { nat: 'United States', weight: 4, stance: 'Orthodox', style: 'Boxer-puncher', temper: 'Quiet professional', talent: 'good', height: WEIGHTS[4].height, reach: WEIGHTS[4].reach, look: BX.makeLook(rng, 17), name: '', nick: '' });
    if (!BX.TEMPERS[d.temper]) d.temper = Object.keys(BX.TEMPERS)[0];
    if (!d.name) { d.name = `${rng.pick(N[d.nat].first)} ${rng.pick(N[d.nat].last)}`; d.look.beard = 'Clean shaven'; }
    P.draft = d; BX.App.show('career'); document.body.classList.toggle('bare', !!raw); const years = raw ? 20 : 17;
    const opt = (list, now, f = (x) => x) => list.map((x) => `<option value="${esc(x)}"${x === now ? ' selected' : ''}>${esc(f(x))}</option>`).join(''), fam = [...new Set(Object.values(BX.STYLES).map((s) => s.family))];
    const TALENT = raw ? [['gifted', 'Born to it', 'Heavy hands and no fear. The BKC title is there if your body holds.'], ['good', 'Tough and talented', 'You can reach the BKC. The belt would take a great night.'], ['honest', 'Just stubborn', 'Every rung is a war. The small rooms will love you.']] : [['gifted', 'Gifted', 'Coaches stop talking when you hit the bag. World titles are realistic.'], ['good', 'Talented', 'A real prospect. A world title if you do nearly everything right.'], ['honest', 'Honest worker', 'No gifts. Every step up has to be earned.']];
    const draw = () => {
      const w = WEIGHTS[d.weight];
      el().innerHTML = `<header class="top"><button type="button" data-n="back">Main menu</button><h1>${raw ? 'New bare-knuckle career' : 'New career'}</h1><p>${raw ? 'You are 20. Nobody knows your name, and nobody will lend you gloves.' : 'You are 16 and have never boxed for real.'}</p>${U.control(draw)}</header>
      <section class="card make"><div class="lookbox">${P.face('look')}
        ${[['skin', 'Skin'], ['hairColor', 'Hair colour'], ['eyes', 'Eyes']].map(([k, l]) => `<div class="swatches" role="group" aria-label="${l}"><span>${l}</span>${BX.LOOKS[k].map((c, i) => `<button type="button" data-look="${k}" data-v="${c}" style="background:${c}" aria-label="${l} ${i + 1}" aria-pressed="${d.look[k] === c}"></button>`).join('')}</div>`).join('')}
        <div class="pair">${[['hair', 'Hair'], ['beard', 'Beard'], ['build', 'Face'], ['nose', 'Nose']].map(([k, l]) => `<label>${l}<select data-lk="${k}">${opt(BX.LOOKS[k], d.look[k])}</select></label>`).join('')}</div><button type="button" data-n="look">Random look</button></div>
      <div class="fields"><div class="pair"><label>Name<input class="name" data-k="name" maxlength="28" value="${esc(d.name)}"></label><label>Nickname (optional)<input class="name" data-k="nick" maxlength="20" value="${esc(d.nick)}"></label>
        <label>Country<select data-k="nat">${opt(Object.keys(N), d.nat)}</select></label><label>Weight class${raw ? ' (you also fight one up and one down)' : ''}<select data-k="weight">${WEIGHTS.map((x, i) => `<option value="${i}"${i === d.weight ? ' selected' : ''}>${x.name}, ${x.open ? `over ${U.wt(200)}` : U.wt(x.lb)}</option>`).join('')}</select></label>
        <label>Height, ${U.height(d.height)}<input type="range" data-k="height" min="${w.height - 10}" max="${w.height + 12}" value="${d.height}"></label><label>Reach, ${U.reach(d.reach)}<input type="range" data-k="reach" min="${BX.Fighter.reachRange(d.height)[0]}" max="${BX.Fighter.reachRange(d.height)[1]}" value="${d.reach}"><small>${arms(d.reach - d.height)}</small></label>
        <label>Stance<select data-k="stance">${opt(['Orthodox', 'Southpaw'], d.stance)}</select></label><label>Temperament<select data-k="temper">${opt(Object.keys(BX.TEMPERS), d.temper)}</select></label></div>
        <label>Fighting style<select data-k="style">${fam.map((f) => `<optgroup label="${f}">${opt(Object.keys(BX.STYLES).filter((s) => BX.STYLES[s].family === f), d.style)}</optgroup>`).join('')}</select></label><p class="dim">${esc(BX.STYLES[d.style].desc)}</p>
        <div class="choices" role="group" aria-label="Talent">${TALENT.map(([k, l, t]) => `<button type="button" data-t="${k}" aria-pressed="${d.talent === k}"><b>${l}</b>${t}</button>`).join('')}</div>
        <button class="primary" type="button" data-n="go">${raw ? 'Take off the gloves' : 'Build the world and start'}</button>${replaces ? `<p class="warn">Starting replaces the ${raw ? 'bare-knuckle ' : 'boxing '}career you have saved.</p>` : ''}</div></section>`;
      P.paint(el());
    };
    draw();
    el().onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.n === 'back') return home(); if (b.dataset.n === 'look') { d.look = raw ? BX.makeLook(rng, years) : { ...BX.makeLook(rng, 17), beard: 'Clean shaven' }; return draw(); }
      if (b.dataset.look) { d.look[b.dataset.look] = b.dataset.v; return draw(); } if (b.dataset.t) { d.talent = b.dataset.t; return draw(); } if (b.dataset.n === 'go') { if (raw) BX.BareView.begin(d); else build(d); }
    };
    el().oninput = null;
    el().onchange = (e) => {
      const { k, lk } = e.target.dataset, v = e.target.value; if (lk) d.look[lk] = v;
      else if (k === 'weight') { const a = WEIGHTS[d.weight], b = WEIGHTS[+v]; d.weight = +v; d.height += b.height - a.height; d.reach = BX.Fighter.fitReach(d.height, d.reach + b.reach - a.reach); }
      else if (k === 'height') { d.reach = BX.Fighter.fitReach(+v, d.reach + +v - d.height); d.height = +v; }      // his arms grow with him
      else if (k) d[k] = k === 'reach' ? +v : v.trim();
      draw();
    };
  }

  /* A century goes by, a few months per frame. */
  function build(d) {
    const seed = (Math.random() * 2 ** 32) >>> 0; el().onclick = el().onchange = null;
    el().innerHTML = '<section class="century"><b id="yr">1926</b><div class="prog"><i></i></div><p>Building a hundred years of boxing.</p><ol id="past"></ol></section>';
    let w = null, shown = 0; const past = $('#past'), title = new Map();
    setTimeout(function go() {
      const t = performance.now(); w = w || new World(seed);
      while (w.year < 2026 && performance.now() - t < 26) {
        w.step(); if (w.w % 52) continue;
        const h = w.belts[8].CBA; if (h && h.champ && title.get('h') !== h.name) { title.set('h', h.name); past.insertAdjacentHTML('afterbegin', `<li><time>${w.year}</time> ${esc(h.name)} is heavyweight champion of the world.</li>`); if (++shown > 7) past.lastChild.remove(); }
      }
      $('#yr').textContent = w.year; $('.prog i').style.width = `${w.year - 1926}%`;
      if (w.year < 2026) return setTimeout(go, 0);
      V.c = Career.create(w, { ...d, name: d.name || 'Unknown', look: { ...d.look } }); V.draft = null; V.last = null; V.tab = 'week'; Store.now(V.c); enter();
    }, 30);
  }

  /* ================= the frame round every tab ================= */
  function render() {
    const { c } = V; if (!c) return; const r = c.rec, w = WEIGHTS[r.div], belts = c.over ? [] : c.world.beltsOf(r);
    const keep = root.scrollY;
    el().innerHTML = `<header class="cbar"><div class="id">${P.face(c.id, 'small')}<div><h1>${esc(c.f.name)}</h1><p>${Math.floor(c.age)}, ${w.name.toLowerCase()}, ${P.rec(r)}${c.over ? '' : c.pro ? c.rank() ? `, ranked ${c.rank()}` : ', world champion' : `, no. ${c.amRank()}`}</p>${belts.length ? `<div class="mybelts">${P.belts(belts)}</div>` : ''}</div></div>
      <dl><div><dt>Date</dt><dd>${P.date(c.w)}</dd></div><div><dt>Money</dt><dd class="${c.money < 0 ? 'neg' : ''}">${P.money(c.money)}</dd></div><div><dt>Weight</dt><dd>${U.fine(c.f.walk)}${w.open ? '' : ` <small>limit ${U.num(w.lb)}</small>`}</dd></div></dl>
      <div class="advance">${c.over ? '' : c.due ? '<button class="primary" data-act="night" type="button">Go to the arena</button>' : `<button class="primary" data-act="week" type="button">Live this week</button><button data-act="skip" type="button">${c.fight ? 'Skip to the fight' : c.entered ? 'Skip to the tournament' : 'Skip to the next news'}</button>`}</div></header>
      <nav class="tabs" aria-label="Career">${TABS.map(([k, l]) => `<button type="button" data-act="tab" data-v="${k}" ${V.tab === k ? 'aria-current="page"' : ''}>${l}${k === 'fights' && !c.fight && !c.over && c.offers.length ? ` <span>${c.offers.length}</span>` : ''}</button>`).join('')}</nav>
      <div id="tab">${PAGES[V.tab]()}</div><footer class="foot"><button type="button" data-act="home">Main menu</button><span>${Store.failed ? 'Saving does not work in this browser.' : 'Saved automatically.'}</span>${U.control(render)}</footer>`;
    P.paint(el(), c.world); root.scrollTo(0, keep);
    const nav = $('.tabs [aria-current]'); if (nav && nav.parentElement.scrollWidth > nav.parentElement.clientWidth) nav.parentElement.scrollLeft = nav.offsetLeft - 60;
    el().onclick = click; el().onchange = change; el().oninput = input;
  }
  const go = (tab) => { V.tab = tab; render(); };

  /* ---- this week ---- */
  function poster() {
    const { c } = V, w = c.world;
    if (c.over) return `<section class="card poster"><h2>${esc(c.over.text)}</h2><p>${esc(c.over.why)}</p>${place()}</section>`;
    if (c.cup) { const m = c.cupFoe(); return card(m, `${esc(c.cup.name)}`, `${c.cupStage()}, three rounds`, []); }
    if (c.fight) { const f = c.fight; return card(w.get(f.o), f.keys.length ? esc(c.beltText(f.keys)) : f.kind, `${f.rounds} rounds at ${P.hall(c.venue(f), f.city)}, ${P.weeks(f.w - c.w)}${f.purse ? `. Purse ${P.money(f.purse)}` : ''}`, f.keys, true); }
    const next = c.entered; if (next) return `<section class="card poster"><h2>${esc(next.name)}</h2><p>Starts ${P.weeks(next.w - c.w)}. Make sure you can make the weight.</p>${weightLine()}<button type="button" data-act="tab" data-v="fights">See the calendar</button></section>`;
    const ban = c.banned > c.w ? `The doctors want you to rest for another ${c.banned - c.w} weeks.` : c.offers.length ? `${c.offers.length} offers are waiting.` : 'No offers this week.';
    return `<section class="card poster"><h2>No fight signed</h2><p>${ban}</p><button type="button" ${c.offers.length ? 'class="primary"' : ''} data-act="tab" data-v="fights">Look at fights</button></section>`;
    function card(m, head, sub, keys, can) { return `<section class="card poster vs"><h2>${head}</h2><p>${sub}</p><div class="versus"><div>${P.face(c.id)}<b>${esc(c.f.name)}</b><span>${P.rec(c.rec)}</span></div><i>v</i><div>${P.face(m.id)}<b>${P.who(m)}</b><span>${P.rec(m)}</span></div></div>${keys.length ? `<div class="stake">${keys.map((k) => P.belt(k, true)).join('')}</div>` : ''}<p>${esc(c.scout(m).word)}.</p>${weightLine()}${can && !c.due ? '<button type="button" class="quiet" data-act="pull">Pull out of the fight</button>' : ''}</section>`; }
  }
  function weightLine() {
    const { c } = V, s = c.scale(), risk = c.missRisk(); if (!s.limit) return '';
    const over = c.f.walk - s.limit; if (over <= 0) return `<p class="dim">You are ${U.fine(Math.abs(over))} under the limit without cutting.</p>`;
    return `<p class="${risk > 0.05 || s.drain > 0.5 ? 'warn' : 'dim'}">You would have to sweat off ${U.fine(over)} at the end${s.drain > 0.7 ? ', which would leave you badly drained' : s.drain > 0.15 ? ', which would cost you some stamina' : ', which is no problem'}.${risk > 0.05 ? ` Chance of missing the weight: ${Math.round(risk * 100)}%.` : ''}</p>`;
  }
  function condition() {
    const { c } = V, s = c.scale();
    return `<section class="card"><h2>Condition</h2>${P.bar('Fitness', c.fit, { good: c.fit > 68 })}${P.bar('Tiredness', c.tired, { good: c.tired < 50 })}${P.bar('Sharpness', c.sharp, { good: c.sharp > 45 })}${P.bar('Body fat', c.fat, { max: 30, good: c.fat < c.fatBest + 4 && c.fat > 6.5, text: `${c.fat.toFixed(1)}%` })}
      <p class="dim">In the ring you would weigh about ${U.wt(s.fight)}. ${WEIGHTS[c.rec.div].open ? '' : `Most men in the division come back to ${U.wt(s.limit * (c.pro ? 1.07 : 1.035))}.`}</p>
      ${c.injuries.length ? `<ul class="hurt">${c.injuries.map((i) => `<li>${esc(i.label)} <span>${Math.ceil(i.weeks)} week${Math.ceil(i.weeks) > 1 ? 's' : ''}</span></li>`).join('')}</ul>` : ''}</section>`;
  }
  const PHASE_HELP = {
    base: 'For the months without a fight signed. Work on your skills and your weak spots.',
    camp: 'Starts by itself nine weeks before a fight. More running and sparring, so you arrive fit and sharp.',
    taper: 'Starts by itself in the last week. Rest, so the tiredness is gone when the bell rings.',
  };
  const gymHelp = () => `${P.help('How training works')}<ul>
    <li>You have up to 14 sessions a week, and up to 5 of one kind.</li><li>The first session of a kind teaches the most. Each extra one adds less, so a mix beats doing one thing all week.</li>
    <li>You improve towards the limit of your talent. The closer you get, the slower it goes, and young fighters learn fastest.</li><li>A better trainer, better sparring partners and enough food make every session count for more. See Team and Food.</li>
    <li>Heart, chin and cut resistance mostly come with time.</li><li>Not sure? Press "Use the trainer's plan" under the list.</li></ul></details>`;
  const PAGES = {
    week() {
      const { c } = V, wk = c.lastWeek, best = wk ? Object.entries(wk.gains).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5) : [];
      const news = [...c.log.map(([w, t, k]) => [w, t, k, 0]), ...c.world.news.map(([w, t, k, id]) => [w, t, k, id])].sort((a, b) => b[0] - a[0] || (a[3] ? 1 : -1)).slice(0, 16);
      return `<div class="cols">${poster()}<div>${condition()}${wk ? `<section class="card"><h2>Last week</h2><p>${wk.sessions} sessions. Weight ${wk.lb >= 0 ? 'up' : 'down'} ${U.fine(Math.abs(wk.lb))}. Money ${wk.money >= 0 ? 'up' : 'down'} ${P.money(Math.abs(wk.money))}.</p>
        <ul class="gains">${best.map(([k, g]) => `<li><span>${P.LABEL[k]}</span><b class="${g < 0 ? 'neg' : ''}">${g > 0 ? '+' : ''}${g.toFixed(2)}</b></li>`).join('')}</ul>${wk.notes.map((n) => `<p class="warn">${esc(n)}</p>`).join('')}</section>` : `<section class="card"><h2>First day</h2><p>Set your training and food, pick a club fight, then live the week. Win three amateur fights and the national championships are open to you. At 18 you may turn professional.</p></section>`}</div>
        <section class="card wide"><h2>News</h2><ul class="news">${news.map(([w, t, k, id]) => `<li class="${k}"><time>${P.date(w, true)}</time><span>${esc(t)}</span>${id && c.world.get(id) ? `<button class="link" data-act="who" data-id="${id}" type="button">Profile</button>` : ''}</li>`).join('')}</ul></section></div>`;
    },

    /* ---- fights ---- */
    fights() {
      const { c } = V, w = c.world, block = c.blocked(); if (c.over) return poster();
      const offer = (o, i) => { const m = w.get(o.o); if (!m) return ''; const s = c.scout(m), clash = o.w < c.banned, cup = c.entered && c.entered.w >= c.w && c.entered.w <= o.w;
        return `<article class="offer ${o.keys.length ? 'title' : ''}">${P.face(m.id)}<div><header><h3>${P.who(m)}</h3><span>${o.keys.length ? esc(c.beltText(o.keys)) : esc(o.kind)}</span></header>${o.keys.length ? `<div>${P.belts(o.keys)}</div>` : ''}
          <p>${P.rec(m)}, ${Math.floor(w.age(m))}, ${P.nation(m)}. ${c.pro ? w.place(m) ? `Ranked ${w.place(m)}` : 'World champion' : `Amateur no. ${w.amRanking(m.div).indexOf(m) + 1}`}. ${esc(m.style)}, ${U.height(s.f.height)}, reach ${U.reach(s.f.reach)}.</p>
          <p><b class="${s.diff > 2 ? 'neg' : s.diff < -2 ? 'pos' : ''}">${s.word}.</b> Watch his ${s.strong.slice(0, 2).map((k) => P.low(k)).join(' and ')}. Weak spot: ${P.low(s.weak[0])}.</p>
          <p class="dim">${o.rounds} rounds at ${P.hall(c.venue(o), o.city)}, ${P.weeks(o.w - c.w)}.${o.purse ? ` Purse <b>${P.money(o.purse)}</b>.` : ''}</p>${clash ? '<p class="warn">Too soon: the doctors have not cleared you.</p>' : ''}${cup ? `<p class="warn">Signing cancels your place at the ${esc(c.entered.name)}.</p>` : ''}
          <div class="acts"><button class="primary" type="button" data-act="sign" data-i="${i}" ${clash || block ? 'disabled' : ''}>Sign</button>${o.purse && !o.haggled ? `<button type="button" data-act="haggle" data-i="${i}">Ask for more money</button>` : ''}</div></div></article>`; };
      const list = c.fight || c.cup ? poster() : `<section class="card"><h2>Offers</h2>${block ? `<p class="warn">${esc(block)}</p>` : ''}${c.offers.length ? `<div class="offers">${c.offers.map(offer).join('')}</div>` : '<p class="dim">Nothing this week. New offers come every few weeks, or call somebody out from the rankings.</p>'}</section>`;
      const cal = c.pro ? '' : `<section class="card"><h2>Tournaments</h2><p class="dim">You box again every few hours, so damage carries over. You weigh in on the same day.</p><ul class="calendar">${c.eventsAhead().map((e) => `<li class="${e.open ? '' : 'shut'}"><div><b>${esc(e.name)}</b><span>${P.date(e.w, true)}, ${P.weeks(e.w - c.w)}. ${e.size} men. ${esc(e.needs)}.</span></div>${e.open && !c.fight ? `<button type="button" data-act="enter" data-v="${esc(e.name)}" aria-pressed="${!!(c.entered && c.entered.w === e.w)}">${c.entered && c.entered.w === e.w ? 'Entered' : 'Enter'}</button>` : `<em>${e.open ? 'You have a fight' : 'Not qualified'}</em>`}</li>`).join('')}</ul></section>`;
      const turn = c.pro ? '' : `<section class="card"><h2>Turn professional</h2>${c.age < 18 ? `<p class="dim">You have to be 18. That is ${Math.ceil((18 - c.age) * 52)} weeks away. Medals raise the signing bonus.</p>` : `<p>No way back once you sign: no more tournaments, no headguard, and a record that counts. Medals raise the bonus.</p><div class="choices">${Career.PROMOTERS.map((p, i) => `<button type="button" data-act="pro" data-i="${i}" ${c.fight || c.cup ? 'disabled' : ''}><b>${p.name}</b>${p.text}<strong>${P.money(c.bonus(p))} now</strong></button>`).join('')}</div>`}</section>`;
      return list + cal + turn;
    },

    /* ---- training ---- */
    gym() {
      const { c } = V, plan = c.plans[V.phase], l = c.load(plan), D = Career.DRILLS, settle = clamp((l.load * 3.2 - 14 - c.f.attr.recovery * 0.03 - c.tier('physio')[2] * 3) / 0.22, 0, 100), now = c.phase === V.phase,
        fitTo = clamp(26 + l.load * 3.4 + l.cardio * 3.6, 0, 100), sharpTo = clamp((plan.spar * 7 + plan.pads * 2 - 2) / 0.16, 0, 100);
      return `<div class="cols"><section class="card"><h2>Weekly plan</h2><p>Use + and - to choose how often you do each session. Then live the week: that is when you train.</p>${gymHelp()}${P.seg('phase', Object.entries(PHASES), V.phase)}<p class="dim"><b>${now ? 'You are on this plan now.' : `You are on "${PHASES[c.phase]}" now.`}</b> ${PHASE_HELP[V.phase]}</p>
        <ul class="drills">${Object.entries(D).map(([k, d]) => `<li><div>${P.drill(d, d.gain, k === 'spar' ? 'Wears you down and can injure you' : '')}</div><div class="step"><button type="button" data-act="less" data-v="${k}" aria-label="Less ${d.name}" ${plan[k] ? '' : 'disabled'}>-</button><output>${plan[k]}</output><button type="button" data-act="more" data-v="${k}" aria-label="More ${d.name}" ${plan[k] > 4 || l.n > 13 ? 'disabled' : ''}>+</button></div></li>`).join('')}</ul>
        ${P.bar('Sessions', l.n, { max: 14, text: `${l.n} of 14` })}<p class="${settle > 75 ? 'warn' : 'dim'}">${settle > 75 ? 'Too much. You would be exhausted, learn little and get hurt.' : settle > 55 ? 'Hard. Fine for a camp, as long as fight week is light.' : settle < 12 ? 'Very light. You will freshen up but lose fitness.' : 'A plan you can live with for months.'}</p><button type="button" data-act="coachplan">Use the trainer's plan</button></section>
        <div><section class="card"><h2>What this plan does</h2>${P.builds(plan, (k) => D[k].gain)}<p class="dim">The bar is today. The mark is where you end up if you keep this plan for a couple of months.</p>
        ${P.trend('Fitness', c.fit, fitTo, c.fit > 68, 'Decides how fresh you are in the late rounds. Above 72 it helps you, below it costs you.')}${P.trend('Tiredness', c.tired, settle, c.tired < 50, 'Above 45 you learn less. Above 55 injuries become more likely. Go into a fight as low as you can.')}${P.trend('Sharpness', c.sharp, sharpTo, c.sharp > 45, 'Timing. Comes from sparring, pads and real fights, and fades without them.')}${c.injuries.length ? '<p class="warn">You are injured, so training counts for less until you heal.</p>' : ''}</section>
        <section class="card"><h2>Attributes</h2>${attrs(c.f, c.lastWeek)}<p class="dim"><s class="up">+</s> grew last week, <s class="down">-</s> slipped.</p>${P.meaning()}<p class="dim">${talent()}</p></section></div></div>`;
    },

    /* ---- food ---- */
    food() {
      const { c } = V, m = c.maintenance(), w = WEIGHTS[c.rec.div];
      const F = Career.FOOD, quick = [['Lose quickly', -750], ['Lose', -350], ['Hold', 0], ['Build', 250]];
      return `<div class="cols"><section class="card"><h2>What you eat</h2><label>Calories a day: <output id="kcal">${c.diet.kcal.toLocaleString('en-US')}</output><input type="range" min="1400" max="5600" step="10" value="${c.diet.kcal}" data-f="kcal"></label>
        <p class="dim">With this training you burn about ${Math.round(m / 10) * 10} a day.</p><div class="acts">${quick.map(([l, k]) => `<button type="button" data-act="kcal" data-v="${k}">${l}</button>`).join('')}</div>
        <label>Protein: <output id="prot">${prot()}</output> g per ${U.metric ? 'kg' : 'lb'} of body weight<input type="range" min="0.4" max="1.2" step="0.05" value="${c.diet.protein}" data-f="protein"></label>
        <h3>Carbohydrates</h3>${P.seg('carbs', Object.entries(Career.CARBS), c.diet.carbs)}<p class="dim">High fuels training and holds water. Low drops a little water weight, but sessions suffer.</p>
        <h3>Food</h3><div class="choices">${Object.entries(F).map(([k, [l, cost]]) => `<button type="button" data-act="foodq" data-v="${k}" aria-pressed="${c.diet.food === k}"><b>${l}</b>${P.money(cost)} a week</button>`).join('')}</div></section>
        <div><section class="card" id="forecast">${forecast()}</section><section class="card"><h2>Weight class</h2><p>You box at ${w.name.toLowerCase()}${w.open ? ', where there is no limit' : `, limit ${U.wt(w.lb)}`}. Moving costs you most of your ranking and any belts.</p><div class="acts">${[-1, 1].map((s) => { const d = WEIGHTS[c.rec.div + s]; return d && !(s > 0 && d.open && c.f.walk < 195) ? `<button type="button" data-act="move" data-v="${s}" ${c.fight || c.cup || c.over ? 'disabled' : ''}>${s < 0 ? 'Down' : 'Up'} to ${d.name.toLowerCase()}, ${d.open ? 'no limit' : U.wt(d.lb)}</button>` : ''; }).join('')}</div>${c.fight ? '<p class="dim">Not while you have a fight signed.</p>' : ''}</section></div></div>`;
    },

    team() {
      const { c } = V;
      return `<section class="card"><h2>Your people</h2><p>Every week: ${P.money(c.income())} from work and support, ${P.money(c.costs())} going out${c.costs() > c.income() ? `, so you live off ${P.money(c.costs() - c.income())} of savings` : ''}.</p>${Object.entries(Career.TEAM).map(([k, t]) => `<h3>${t.name}</h3><p class="dim">${t.what}</p><div class="choices">${t.tiers.map(([l, cost], i) => `<button type="button" data-act="hire" data-k="${k}" data-v="${i}" aria-pressed="${c.team[k] === i}" ${cost * 4 > c.money && c.team[k] < i ? 'disabled' : ''}><b>${l}</b>${cost ? `${P.money(cost)} a week` : 'Free'}</button>`).join('')}</div>`).join('')}<p class="dim">You need four weeks' pay in the bank to hire someone.</p></section>`;
    },

    ranks() {
      const { c } = V, w = c.world, { d, who } = V.rank, list = who === 'pro' ? w.ranking(d).map((i) => w.get(i)) : w.amRanking(d), top = list.slice(0, 60), me = list.indexOf(c.rec), near = me >= 60 ? list.slice(Math.max(60, me - 3), me + 4) : [];
      const row = (m) => `<tr class="${m.id === c.id ? 'you' : ''}"><td>${who === 'pro' ? w.place(m) || '<b title="World champion">C</b>' : list.indexOf(m) + 1}</td><td>${P.who(m)}</td><td>${P.rec(m)}</td><td>${Math.floor(w.age(m))}</td><td>${BX.NATIONS[m.nat].code}</td><td>${P.belts(w.beltsOf(m))}${m.booked ? ' <span class="dim">booked</span>' : ''}</td></tr>`;
      return `<section class="card"><div class="filters"><label>Division<select data-f="rankdiv">${WEIGHTS.map((x, i) => `<option value="${i}"${i === d ? ' selected' : ''}>${x.name}</option>`).join('')}</select></label>${P.seg('rankwho', [['pro', 'Professionals'], ['am', 'Amateurs']], who)}</div>
        ${who === 'pro' ? `<div class="holders">${Object.keys(w.belts[d]).map((k) => { const b = w.belts[d][k], m = b.champ && w.get(b.champ); return `<div>${P.belt(k, true)}<span>${BELTS[k].name}</span><b>${m ? P.who(m) : 'Vacant'}</b>${m ? `<em>since ${P.date(b.since, true)}, ${b.defs} defence${b.defs === 1 ? '' : 's'}</em>` : ''}</div>`; }).join('')}</div>` : ''}
        <p class="dim">${list.length} active ${who === 'pro' ? 'professionals' : 'amateurs'} in the division.${who === 'pro' ? ' World champions (C) stand above the numbered contenders.' : ''} Open a man's profile to call him out.</p><div class="scroll"><table class="list"><thead><tr><th>#</th><th>Name</th><th>Record</th><th>Age</th><th>From</th><th></th></tr></thead><tbody>${top.map(row).join('')}${near.length ? `<tr><td colspan="6" class="dim">Further down</td></tr>${near.map(row).join('')}` : ''}</tbody></table></div></section>`;
    },

    world() {
      const { c } = V, w = c.world, H = V.hist, tabs = P.seg('hist', [['champs', 'Champions'], ['line', 'Title history'], ['games', 'Amateur champions'], ['tapes', 'Watch title fights']], H.what);
      const divs = `<label>Division<select data-f="histdiv">${WEIGHTS.map((x, i) => `<option value="${i}"${i === H.d ? ' selected' : ''}>${x.name}</option>`).join('')}</select></label>`;
      let body = '';
      if (H.what === 'champs') body = `<div class="scroll"><table class="list champs"><thead><tr><th>Division</th>${WORLD.map((k) => `<th>${P.belt(k)}</th>`).join('')}</tr></thead><tbody>${[...WEIGHTS.keys()].reverse().map((d) => `<tr><th>${WEIGHTS[d].name}</th>${WORLD.map((k) => { const b = w.belts[d][k]; return `<td>${b && b.champ ? P.who(w.get(b.champ)) : '<span class="dim">Vacant</span>'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div><h3>Records</h3><ul class="plain">${Object.entries(w.records).map(([k, r]) => `<li><b>${k}:</b> ${w.get(r.id) ? P.who(r) : esc(r.name)}, ${esc(r.text)} (${r.year}). </li>`).join('')}</ul>`;
      if (H.what === 'line') { const b = w.belts[H.d][H.key], rows = b ? [...(b.champ ? [[b.name, b.champ, b.nat, b.since, null, b.defs, 'champion now']] : []), ...[...b.log].reverse()] : []; body = `<div class="filters">${divs}<label>Belt<select data-f="histkey">${Object.keys(BELTS).map((k) => `<option value="${k}"${k === H.key ? ' selected' : ''}>${BELTS[k].name}</option>`).join('')}</select></label></div><p class="dim">${rows.length} reigns${BELTS[H.key].tier === 'world' ? ` since ${BELTS[H.key].from}` : ', the latest ones'}.</p><div class="scroll"><table class="list"><thead><tr><th>From</th><th>To</th><th>Champion</th><th>Country</th><th>Defences</th><th>How it ended</th></tr></thead><tbody>${rows.map(([n, id, nat, a, z, df, how]) => `<tr><td>${P.date(a, true)}</td><td>${z === null ? '' : P.date(z, true)}</td><td>${w.get(id) ? P.who({ id, name: n }) : esc(n)}</td><td>${BX.NATIONS[nat] ? BX.NATIONS[nat].code : ''}</td><td>${df}</td><td>${esc(how)}</td></tr>`).join('')}</tbody></table></div>`; }
      if (H.what === 'games') body = `<div class="filters">${divs}</div><div class="scroll"><table class="list"><thead><tr><th>Year</th><th>Event</th><th>Gold</th><th>Country</th></tr></thead><tbody>${w.games.filter((g) => g[2] === H.d).reverse().slice(0, 80).map(([y, e, , n, nat, id]) => `<tr class="${id === c.id ? 'you' : ''}"><td>${y}</td><td>${esc(e)}</td><td>${w.get(id) ? P.who({ id, name: n }) : esc(n)}</td><td>${BX.NATIONS[nat].code}</td></tr>`).join('')}</tbody></table></div>`;
      if (H.what === 'tapes') body = w.tapes.length ? `<p class="dim">The latest world title fights. Results are hidden here.</p><ul class="calendar">${w.tapes.map((t, i) => `<li><div><b>${esc(t.names[0])} v ${esc(t.names[1])}</b><span>${esc(t.title)}, ${P.date(t.w, true)}</span></div><button type="button" data-act="tape" data-i="${i}">Watch</button></li>`).join('')}</ul>` : '<p class="dim">Live a week or two and the latest world title fights appear here.</p>';
      return `<section class="card">${tabs}${body}</section>`;
    },

    hall() {
      const { c } = V, w = c.world;
      return `<div class="cols">${P.famePage({ hall: BX.Hall.ofBoxing(w), me: c.rec, mine: fame(c.rec), V: BX.Hall.BOXING, over: c.over, link: P.who, rec: (m) => `${m.W}-${m.L}-${m.D}, ${m.K} KO`, year: (t) => World.START + Math.floor(t / 52), belts: (m) => m.reigns, what: 'boxers have gone in', since: World.START })}</div>`;
    },
    me() {
      const { c } = V, r = c.rec, t = c.track;
      return `<div class="cols"><section class="card"><h2>Record</h2>${P.medals(r)}${P.fights(r, 120)}</section><div><section class="card"><h2>${esc(c.f.name)}</h2><p>"${esc(c.f.nick)}". ${esc(c.f.style)}, ${c.f.stance.toLowerCase()}, ${U.height(c.f.height)}, reach ${U.reach(c.f.reach)}. ${P.nation(r)}.</p><p>Amateur ${r.aW}-${r.aL}. Professional ${r.W}-${r.L}-${r.D}, ${r.K} by stoppage. Earned ${P.money(c.earned)}.</p>${c.promoter ? `<p>Promoted by ${esc(c.promoter)}.</p>` : ''}
        ${P.bar('Fame', c.fame)}${P.bar('Wear and tear', c.f.wear, { max: 260, good: c.f.wear < 130 })}<p class="dim">Hard fights and hard sparring add up. Too much wear ends a career early.</p></section>
        <section class="card"><h2>Overall by age</h2>${P.chart([{ pts: t.map((x) => [x[0], x[1]]) }], { label: 'Overall rating by age', x: t.length > 1 ? [[t[0][0], `${Math.floor((t[0][0] - r.born) / 52)}`], [t[t.length - 1][0], `${Math.floor(c.age)}`]] : [] })}</section>
        <section class="card"><h2>Attributes</h2>${attrs(c.f)}</section>
        ${c.over ? `<section class="card"><h2>${esc(c.over.text)}</h2>${place()}</section>` : `<section class="card"><h2>Retire</h2><p>Hang them up at ${Math.floor(c.age)}. This cannot be undone.</p><button type="button" data-act="retire">${V.sure === 'retire' ? 'Yes, retire for good' : 'Retire'}</button></section>`}</div></div>`;
    },
  };

  const fame = (m) => BX.Hall.boxing(V.c.world, m);
  function place() { const p = fame(V.c.rec).points, l = BX.Hall.ofBoxing(V.c.world).in, i = l.findIndex(([m]) => m === V.c.rec); return `<p>${i >= 0 ? `In the Hall of Fame with ${p} points, number ${i + 1} of ${l.length}.` : V.c.rec.pro ? `${p} Hall of Fame points. It takes ${BX.Hall.MIN} to get in.` : 'He never boxed for money.'}</p>`; }
  const talent = () => { const p = V.c.f.potential; return `Your trainer says: "${p > 90 ? 'I have waited thirty years for one like you.' : p > 84 ? 'You can go all the way if you live right.' : p > 78 ? 'You could be a champion on the right night.' : 'You will have to outwork every one of them.'}"`; };
  function attrs(f, wk) { return `<div class="attrs">${Object.entries(BX.GROUPS).map(([g, keys]) => `<div><h3>${g}</h3>${Object.entries(keys).map(([k, l]) => { const d = wk && wk.gains[k]; return P.bar(l, f.attr[k], { text: `${Math.round(f.attr[k])}${d > 0.12 ? ' <s class="up">+</s>' : d < -0.02 ? ' <s class="down">-</s>' : ''}` }); }).join('')}</div>`).join('')}</div><p><b>Overall ${Math.round(overall(f))}</b></p>`; }

  /* Where the scales are heading if nothing changes. */
  function forecast() {
    const { c } = V, w = WEIGHTS[c.rec.div], d = c.diets(), until = c.fight ? c.fight.w - c.w : c.entered ? c.entered.w - c.w : 10, n = Math.max(2, until), then = c.f.walk + d.lb * until, s = c.scale(then), risk = c.missRisk(then);
    const pts = Array.from({ length: n + 1 }, (_, i) => [i, c.f.walk + d.lb * i]);
    return `<h2>Forecast</h2><p>${Math.abs(d.lb) < 0.08 ? 'Your weight holds steady.' : `You ${d.lb < 0 ? 'lose' : 'gain'} ${U.fine(Math.abs(d.lb))} a week: ${U.fine(Math.abs(d.fat))} fat ${d.fat < 0 ? 'off' : 'on'}, ${U.fine(Math.abs(d.lean))} muscle ${d.lean < 0 ? 'off' : 'on'}.`}</p>
      ${P.chart([{ pts }], { fmt: U.num, marks: w.open ? [] : [{ y: w.lb, text: `limit ${U.num(w.lb)}` }], x: [[0, 'now'], [n, c.fight ? 'fight' : c.entered ? 'tournament' : `${n} weeks`]], label: 'Weight forecast', pad: 2 })}
      ${s.limit ? `<p class="${risk > 0.05 || s.drain > 0.5 ? 'warn' : ''}">${then <= s.limit ? `At ${U.wt(then)} you make the limit without cutting. You could carry a little more.` : `From ${U.wt(then)} you cut ${(s.cut * 100).toFixed(0)}% and are back to ${U.wt(s.fight)} by the bell${s.drain > 0.7 ? ', but badly drained' : s.drain > 0.15 ? ', a little drained' : ', still strong'}.`}${risk > 0.05 ? ` Chance of missing the weight: ${Math.round(risk * 100)}%.` : ''}</p><p class="dim">${c.pro ? 'Professionals weigh in the day before, so about 8% over the limit is ideal.' : 'Amateurs weigh in on the day, so stay within about 3% of the limit.'}</p>` : `<p class="dim">No limit here. Too much fat slows you down.</p>`}`;
  }

  /* ---- another man's profile ---- */
  function profile(id) {
    const { c } = V, w = c.world, m = w.get(id), dlg = $('#profile'); if (!m) return toast('He has retired and left the record books.'); const f = w.full(m), s = m.you ? null : c.scout(m), i = m.st === 'pro' ? w.place(m) : 0, keys = m.st === 'ret' ? [] : w.beltsOf(m), can = !m.you && !c.over && m.st === c.rec.st && m.div === c.rec.div;
    dlg.innerHTML = `<button class="close" type="button" data-act="close">Close</button><div class="phead">${P.face(id)}<div><h2>${esc(m.name)}</h2><p>"${esc(f.nick)}", ${P.nation(m)}</p><p>${m.st === 'ret' ? `Retired in ${World.START + Math.floor(m.ret / 52)}` : `${Math.floor(w.age(m))} years old`}, ${WEIGHTS[m.div].name.toLowerCase()}${i ? `, ranked ${i}` : ''}</p><p><b>${P.rec(m.st === 'ret' && m.pro ? { ...m, st: 'pro' } : m)}</b>${m.pro ? `, ${m.aW}-${m.aL} as an amateur` : ''}</p>${keys.length ? `<div>${P.belts(keys)}</div>` : ''}${m.reigns ? `<p>${m.reigns} world titles won, ${m.defs} defences.</p>` : ''}${m.pro ? P.fameLine(m, fame(m).points) : ''}</div></div>
      <p>${esc(m.style)}: ${esc(BX.STYLES[m.style].desc)} ${f.stance}, ${U.height(f.height)}, reach ${U.reach(f.reach)}.</p>${s && m.st !== 'ret' ? `<p><b>${m.div === c.rec.div ? `${s.word}. ` : ''}</b>Best at ${s.strong.map(P.low).join(', ')}. Weakest at ${s.weak.map(P.low).join(', ')}.</p>` : ''}
      ${can ? `<button class="primary" type="button" data-act="call" data-id="${id}">Call him out</button><p id="reply" class="warn" role="status"></p>` : ''}${P.medals(m)}${m.hist.length || m.pro ? P.fights(m) : ''}`;
    P.paint(dlg, w); dlg.onclick = (e) => { if (e.target === dlg) return dlg.close(); const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset.act === 'close') dlg.close(); if (b.dataset.act === 'who') profile(+b.dataset.id); if (b.dataset.act === 'call') { $('#reply').textContent = c.callOut(id); b.disabled = true; save(); } };
    if (!dlg.open) { dlg.showModal(); dlg.addEventListener('close', () => V.c && !$('#career').hidden && render(), { once: true }); } dlg.scrollTop = 0;
  }

  /* ================= time and fights ================= */
  function live() { const { c } = V; if (c.due) return night(); const due = c.week(); save(); if (due) return night(); }
  /* Days fly by until something needs a decision. */
  function fly() {
    const { c } = V; if (V.busy) return; V.busy = true; const hurt = c.injuries.length, note = c.log.length, free = !c.fight && !c.entered; let n = 0;
    (function next() {
      const had = c.offers.map((o) => o.o).join(), due = c.week(); n++;
      const stop = due || c.over || c.injuries.length > hurt || (free && ((c.offers.length && c.offers.map((o) => o.o).join() !== had && c.banned <= c.w + 2) || c.log.length > note)) || (!free && !c.fight && !c.entered) || c.tired > 85 || n >= 30;
      const d = $('.cbar dd'); if (d) d.textContent = P.date(c.w);
      if (!stop) return setTimeout(next, 45);
      V.busy = false; save(); if (due) night(); else render();
    })();
  }

  /* Weigh-in and the way to the ring. */
  function night() {
    const { c } = V, card = c.card(), foe = c.cup ? c.cupFoe() : c.world.get(c.fight.o), same = !c.pro, a = BX.Fighter.scales(card.a, same), b = BX.Fighter.scales(card.b, same), x = c.condition(), keys = c.cup ? [] : c.fight.keys, name = c.cup ? c.cup.name : keys.length ? c.beltText(keys) : c.fight.kind;
    const rows = [['Record', P.rec(c.rec), P.rec(foe)], ['Age', Math.floor(c.age), Math.floor(c.world.age(foe))], ['Height', U.height(card.a.height), U.height(card.b.height)], ['Reach', U.reach(card.a.reach), U.reach(card.b.reach)], ['Weigh-in', U.fine(a.weighIn), U.fine(b.weighIn)], ['In the ring', U.wt(a.fight), U.wt(b.fight)], ['Style', esc(card.a.style), esc(card.b.style)]];
    const say = []; if (!c.cup && c.fight.miss) say.push(`You missed the weight. ${c.pro ? 'A quarter of your purse is gone' : 'The bout goes on as an exhibition weight'}${keys.length ? ', and you cannot win the title tonight' : ''}.`);
    if (a.drain > 0.5) say.push('The weight cut has taken a lot out of you.'); if (c.tired > 50) say.push('You go in tired.'); if (c.fit < 60) say.push('Your fitness is not where it should be.'); if (c.injuries.length) say.push(`You are carrying an injury: ${c.injuries.map((i) => i.label.toLowerCase()).join(', ')}.`); if (c.cup && c.cup.trauma > 25) say.push('You are still sore from your last bout.'); if (!say.length) say.push(x.stamina > 1 ? 'You are in the shape of your life.' : 'You are ready.');
    el().innerHTML = `<section class="night"><p>${c.cup ? `${c.cupStage()}, ` : `${c.fight.rounds} rounds, `}${P.hall(c.venue(), c.cup ? c.venue().city : c.fight.city)}, ${c.venue().p.toLocaleString('en-US')} people in</p><h1>${esc(name)}</h1>${keys.length ? `<div class="stake">${keys.map((k) => P.belt(k, true)).join('')}</div>` : ''}
      <div class="versus big"><div class="red">${P.face(c.id)}<h2>${esc(c.f.name)}</h2></div><table>${rows.map(([l, p, q]) => `<tr><td>${p}</td><th scope="row">${l}</th><td>${q}</td></tr>`).join('')}</table><div class="blue">${P.face(foe.id)}<h2>${esc(foe.name)}</h2></div></div>
      ${say.map((t) => `<p>${esc(t)}</p>`).join('')}<div class="go"><button class="primary" data-act="watch" data-v="ring" type="button">Watch the fight</button><button data-act="watch" data-v="text" type="button">Follow as text</button><button data-act="watch" data-v="instant" type="button">Just the result</button></div></section>`;
    BX.App.show('career'); P.paint(el(), c.world);
    el().onchange = el().oninput = null; el().onclick = (e) => { const v = e.target.dataset.v; if (e.target.dataset.act === 'watch') fight(v, card); };
  }
  function fight(mode, card) {
    const { c } = V; let out = null;
    const page = (r, lines) => {
      if (!out) { out = c.settle(r); Store.now(c); }       // written down once, however often it is watched
      const [r0, r1] = out.rank, moved = r1 < 900 && r0 < 900 && r1 !== r0 ? `Ranking: ${r0 || 'champion'} to ${r1 || 'champion'}.` : '', note = `<section class="card after"><h2>${out.won === null ? 'A draw' : out.won ? 'You won' : 'You lost'}</h2>${out.lines.map((l) => `<p>${esc(l)}</p>`).join('')}<p>${out.purse ? `You take home ${P.money(out.purse)}. ` : ''}${moved}</p></section>`;
      BX.showResult(r, lines, card, { note, buttons: [['back', c.due ? 'Next bout' : 'Back to the gym'], ['replay', 'Watch this fight'], ['highlights', 'Highlights and decision']], back: () => { document.body.classList.remove('bare'); if (c.due) night(); else { V.tab = 'week'; BX.App.show('career'); render(); } }, replay: () => BX.App.careerFight('ring', card, page), highlights: () => BX.App.careerFight('highlights', card, page) });
      BX.App.show('result');
    };
    BX.App.careerFight(mode, card, page);
  }
  function tape(i) { const t = V.c.world.tapes[i], page = (r, lines) => { BX.showResult(r, lines, t.card, { buttons: [['back', 'Back'], ['replay', 'Watch again']], back: () => { BX.App.show('career'); render(); }, replay: () => BX.App.careerFight('ring', t.card, page) }); BX.App.show('result'); }; BX.App.careerFight('ring', t.card, page); }

  /* ================= clicks ================= */
  function click(e) {
    const b = e.target.closest('[data-act]'); if (!b || V.busy) return; const { act, v, i, id, k } = b.dataset, { c } = V, plan = c.plans[V.phase]; if (V.sure && !V.sure.startsWith(act)) V.sure = '';
    const A = {
      tab: () => { V.tab = v; root.scrollTo(0, 0); }, home: () => { Store.now(c); home(); return true; }, who: () => { profile(+id); return true; }, week: () => { live(); if (c.due) return true; }, skip: () => { fly(); return true; }, night: () => { night(); return true; },
      sign: () => { const m = c.world.get(c.offers[+i].o); if (c.accept(+i)) { toast(`Signed. ${m.name}, ${P.weeks(c.fight.w - c.w)}.`); V.tab = 'week'; root.scrollTo(0, 0); } else toast('That fight has fallen through.'); },
      haggle: () => { const r = c.haggle(+i); toast(r === true ? 'They came up with more money.' : r === false ? 'They walked away from the table.' : 'They will not move.'); },
      enter: () => { if (c.enter(v)) toast(c.entered ? `Entered for the ${v}.` : 'Entry withdrawn.'); }, pull: () => { if (V.sure !== 'pull') { V.sure = 'pull'; b.textContent = 'Sure? It costs you ranking and respect'; return true; } c.withdraw(); V.sure = ''; },
      pro: () => { if (V.sure !== `pro${i}`) { V.sure = `pro${i}`; b.querySelector('strong').textContent = 'Press again to sign'; return true; } c.turnPro(+i); V.sure = ''; toast('You are a professional boxer.'); },
      phase: () => { V.phase = v; }, less: () => { plan[v] = Math.max(0, plan[v] - 1); }, more: () => { plan[v]++; }, coachplan: () => { c.plans[V.phase] = { ...Career.PLANS[V.phase] }; },
      kcal: () => { c.diet.kcal = clamp(Math.round((c.maintenance() + +v) / 10) * 10, 1400, 5600); }, carbs: () => { c.diet.carbs = v; }, foodq: () => { c.diet.food = v; }, hire: () => { c.team[k] = +v; },
      move: () => { if (V.sure !== `move${v}`) { V.sure = `move${v}`; b.textContent = 'Press again to move'; return true; } c.moveTo(c.rec.div + +v); V.sure = ''; V.rank.d = c.rec.div; },
      rankwho: () => { V.rank.who = v; }, hist: () => { V.hist.what = v; }, tape: () => { tape(+i); return true; }, retire: () => { if (V.sure !== 'retire') { V.sure = 'retire'; return; } c.retire('His own decision.'); V.sure = ''; },
    };
    if (!A[act]) return; if (A[act]() === true) return; save(); render();
    const again = [...el().querySelectorAll(`[data-act="${act}"]`)].find((x) => x.dataset.v === v && x.dataset.i === i && x.dataset.k === k); if (again && !again.disabled) again.focus({ preventScroll: true });
  }
  const prot = () => (V.c.diet.protein * (U.metric ? 2.2046 : 1)).toFixed(2);
  function input(e) {
    const { f } = e.target.dataset, { c } = V; if (f !== 'kcal' && f !== 'protein') return;
    c.diet[f] = +e.target.value; $('#kcal').textContent = c.diet.kcal.toLocaleString('en-US'); $('#prot').textContent = prot(); $('#forecast').innerHTML = forecast(); save();
  }
  function change(e) { const { f } = e.target.dataset, v = e.target.value; if (f === 'rankdiv') V.rank.d = +v; else if (f === 'histdiv') V.hist.d = +v; else if (f === 'histkey') V.hist.key = v; else return; render(); }

  BX.CareerView = { init: home, home, render, go };
})(globalThis);
