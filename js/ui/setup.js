/* Setup screen: tale of the tape, rules, and quick odds. */
(function (root) {
  const BX = (root.BX = root.BX || {}), U = BX.Units;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  BX.$ = $; BX.esc = esc;

  const copyRules = (p) => ({ ...BX.Rules.PRESETS[p], judges: [...BX.Rules.PRESETS[p].judges] });
  const rng = new BX.RNG(Date.now());
  const state = (BX.state = { fighters: [], rules: copyRules('Contender'), preset: 'Contender', weight: 5 });

  function newFighter(i, style, level) {
    const other = state.fighters[1 - i];
    let f;
    do f = BX.Fighter.generate(rng, { weight: state.weight, style, level: level ?? (other ? BX.Fighter.overall(other) + rng.range(-3, 3) : rng.range(60, 74)) });
    while (other && f.name.split(' ')[1] === other.name.split(' ')[1]);
    state.fighters[i] = f;
  }

  /* Overall by age: growth to potential, then the cliff. */
  function arc(f) {
    const pts = BX.Fighter.project(f, Math.max(44, f.age + 2)), a0 = pts[0].age, a1 = pts[pts.length - 1].age;
    const X = (a) => 6 + ((a - a0) / (a1 - a0)) * 228, Y = (o) => 50 - ((o - 20) / 80) * 46;
    const best = pts.reduce((m, p) => (p.ovr > m.ovr ? p : m)), cliff = Math.min(Math.max(f.cliffAge, a0), a1);
    return `<svg viewBox="0 0 240 66" role="img" aria-label="Expected overall by age. Peak ${Math.round(best.ovr)} at ${Math.round(best.age)}">
      <line class="cliff" x1="${X(cliff)}" x2="${X(cliff)}" y1="2" y2="52"/>
      <polyline points="${pts.map((p) => `${X(p.age).toFixed(1)},${Y(p.ovr).toFixed(1)}`).join(' ')}"/>
      <circle cx="${X(best.age)}" cy="${Y(best.ovr)}" r="3"/>
      <text x="6" y="64">${Math.floor(a0)}</text><text x="234" y="64" text-anchor="end">${Math.floor(a1)}</text>
      <text x="120" y="64" text-anchor="middle">peak ${Math.round(best.ovr)} at ${Math.round(best.age)}</text></svg>`;
  }

  const families = [...new Set(Object.values(BX.STYLES).map((s) => s.family))];
  const styleOptions = (now) => families.map((fam) => `<optgroup label="${fam}">${Object.keys(BX.STYLES).filter((s) => BX.STYLES[s].family === fam).map((s) => `<option${s === now ? ' selected' : ''}>${s}</option>`).join('')}</optgroup>`).join('');

  /* What the scales will do to him, in words. */
  function scaleNote(f) {
    const s = BX.Fighter.scales(f, state.rules.weighIn === 'same day');
    if (!s.limit) return `No limit at heavyweight. Fights at ${U.wt(s.fight)}.`;
    const how = s.cut < 0.005 ? 'No cut needed.' : `Cuts ${(s.cut * 100).toFixed(0)}%, weighs in at ${U.wt(s.weighIn)}, fights at ${U.wt(s.fight)}.`;
    return how + (s.drain > 0.7 ? ' A brutal cut: stamina and chin will suffer.' : s.drain > 0.2 ? ' A hard cut that will cost him some stamina.' : '');
  }
  const drawScale = () => state.fighters.forEach((f, i) => { const s = BX.Fighter.scales(f, state.rules.weighIn === 'same day'), el = $(`#corner${i} .scale`); if (!el) return; el.textContent = scaleNote(f); el.classList.toggle('warn', s.drain > 0.2); });

  const opts = (list, now) => list.map((s) => `<option${s === now ? ' selected' : ''}>${s}</option>`).join('');
  const opened = [false, false];
  const LOOK = [['hair', 'Hairstyle'], ['beard', 'Beard'], ['build', 'Face shape'], ['nose', 'Nose']], TONES = [['skin', 'Skin'], ['hairColor', 'Hair colour'], ['eyes', 'Eyes']];
  function looks(f, i) {
    return `<details class="looks"${opened[i] ? ' open' : ''}><summary>Appearance</summary>
      ${TONES.map(([k, l]) => `<div class="swatches" role="group" aria-label="${l}"><span>${l}</span>${BX.LOOKS[k].map((c, n) => `<button type="button" data-look="${k}" data-v="${c}" style="background:${c}" aria-label="${l} ${n + 1}" aria-pressed="${f.look[k] === c}"></button>`).join('')}</div>`).join('')}
      <div class="facts two-up">${LOOK.map(([k, l]) => `<label>${l}<select data-look="${k}">${opts(BX.LOOKS[k], f.look[k])}</select></label>`).join('')}</div>
      <label class="check"><input type="checkbox" data-look="tattoo"${f.look.tattoo ? ' checked' : ''}> Tattoos</label><button type="button" class="shuffle">Random look</button></details>`;
  }
  function portrait(i) {
    const cv = $(`#corner${i} .face`), r = state.rules;
    if (!cv) return;
    const k = 1.2, g = cv.getContext('2d'); cv.width = 200 * k; cv.height = 250 * k;
    BX.drawFace(g, BX.freshFace(state.fighters[i]), { scale: k, headgear: r.headgear ? BX.CORNER[i] : null, vest: r.vest ? BX.CORNER[i] : null });
  }

  function drawCorner(i) {
    const f = state.fighters[i], el = $(`#corner${i}`);
    const num = (k, label, min, max, kind = '') => `<label>${label}<input type="number" data-k="${k}" data-kind="${kind}" data-lo="${min}" data-hi="${max}" min="${U.show(min, kind)}" max="${U.show(max, kind)}" value="${U.show(f[k], kind)}"></label>`, len = U.metric ? 'cm' : 'inches';
    el.innerHTML = `
      <div class="who"><canvas class="face" aria-hidden="true"></canvas><input class="name" data-k="name" maxlength="28" aria-label="Name" value="${esc(f.name)}"><b class="ovr" title="Overall">${Math.round(BX.Fighter.overall(f))}</b></div>
      <label class="persona">Persona<select data-k="style">${styleOptions(f.style)}</select></label>
      <p class="desc">${esc(BX.STYLES[f.style].desc)}</p>
      <label class="persona">Temperament<select data-k="temper">${opts(Object.keys(BX.TEMPERS), f.temper)}</select></label>
      <p class="desc short">${esc(BX.TEMPERS[f.temper].desc)}</p>
      <div class="facts">
        <label>Stance<select data-k="stance">${['Orthodox', 'Southpaw'].map((s) => `<option${s === f.stance ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
        ${num('height', `Height (${len})`, 145, 215, 'len')}${num('reach', `Reach (${len})`, ...BX.Fighter.reachRange(f.height), 'len')}${num('walk', `Weight (${U.metric ? 'kg' : 'lb'})`, BX.WEIGHTS[f.weight].open ? 200 : Math.round(BX.WEIGHTS[f.weight].lb * 0.94), BX.WEIGHTS[f.weight].open ? 320 : Math.round(BX.WEIGHTS[f.weight].lb * 1.2), 'wt')}${num('age', 'Age', 16, 45)}${num('potential', 'Potential', 1, 99)}${num('cliffAge', 'Age cliff', 26, 42)}
      </div>
      <p class="scale"></p>
      <div class="arc">${arc(f)}</div>
      ${looks(f, i)}
      <button type="button" class="new">New opponent</button>`;
    portrait(i);
    $('details', el).ontoggle = (e) => { opened[i] = e.target.open; };
    const restyle = (k, v) => { f.look[k] = v; drawCorner(i); const again = $(`#corner${i} [data-look="${k}"][data-v="${CSS.escape(String(v))}"], #corner${i} select[data-look="${k}"], #corner${i} input[data-look="${k}"]`); if (again) again.focus({ preventScroll: true }); };
    el.querySelectorAll('[data-look]').forEach((x) => { if (x.tagName === 'BUTTON') x.onclick = () => restyle(x.dataset.look, x.dataset.v); else x.onchange = () => restyle(x.dataset.look, x.type === 'checkbox' ? x.checked : x.value); });
    $('.shuffle', el).onclick = () => { f.look = BX.makeLook(rng, f.age); drawCorner(i); };
    drawScale();
    $('.new', el).textContent = i ? 'New blue corner' : 'New red corner';
    $('.new', el).onclick = () => { newFighter(i); render(); };
    el.querySelectorAll('[data-k]').forEach((inp) => (inp.onchange = () => {
      const k = inp.dataset.k;
      if (k === 'style') { const keep = { name: f.name, nick: f.nick, age: f.age, look: f.look, temper: f.temper, cliffAge: f.cliffAge }; newFighter(i, inp.value, BX.Fighter.overall(f)); Object.assign(state.fighters[i], keep); return render(); }
      const tall = f.height;
      if (inp.type === 'number') f[k] = BX.clamp(U.read(+inp.value || +inp.min, inp.dataset.kind), +inp.dataset.lo, +inp.dataset.hi);
      else f[k] = k === 'name' ? inp.value.trim() || 'Unknown' : inp.value;
      if (k === 'height') f.reach = BX.Fighter.fitReach(f.height, f.reach + f.height - tall);
      drawCorner(i); clearOdds();
    }));
  }

  function drawTape() {
    const row = (k, label) => {
      const side = (i) => { const v = Math.round(state.fighters[i].attr[k]); return `<output>${v}</output><input type="range" min="1" max="99" value="${v}" style="--v:${v}%" data-i="${i}" data-a="${k}" aria-label="${label}, ${i ? 'blue' : 'red'} corner">`; };
      return `<div class="row"><div class="side red">${side(0)}</div><span>${label}</span><div class="side blue">${side(1)}</div></div>`;
    };
    $('#tape').innerHTML = Object.entries(BX.GROUPS).map(([g, keys]) => `<fieldset><legend>${g}</legend>${Object.entries(keys).map(([k, l]) => row(k, l)).join('')}</fieldset>`).join('');
  }

  const labels = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.label]));
  const FIELDS = [
    ['rounds', 'Rounds', 'number', 1, 20], ['roundTime', 'Round length (sec)', 'number', 30, 600], ['restTime', 'Rest (sec)', 'number', 10, 120],
    ['knockdownRule', 'Knockdown rule', { 0: 'Off', 2: 'Two in a round', 3: 'Three in a round' }],
    ['scoring', 'Scored by', { judges: 'Three judges', referee: 'Referee alone' }],
    ['doctor', 'Ringside doctor', { strict: 'Strict', normal: 'Normal', lenient: 'Lenient' }],
    ['weighIn', 'Weigh-in', { 'day before': 'Day before', 'same day': 'Same day' }],
    ['gloves', 'Gloves', { auto: 'By weight (8 or 10 oz)', ...labels(BX.Rules.GLOVES) }],
    ['venue', 'Venue', 'venue'],
    ['clinch', 'Clinch', { break: 'Referee parts them', fight: 'Fight out of it' }], ['elbows', 'Elbows', { false: 'Foul', true: 'Allowed' }],
    ['headgear', 'Headgear', { false: 'None', true: 'Worn' }],
    ['vest', 'Clothing', { false: 'Trunks', true: 'Amateur vest' }],
  ];
  /* Referee and judges, each with a word about what they are like. */
  function drawOfficials() {
    const r = state.rules, pick = (label, attr, now, extra, people) => {
      const who = people.find((p) => p.name === now);
      return `<div><label>${label}<select ${attr}>${extra.map(([v, l]) => `<option value="${v}"${v === now ? ' selected' : ''}>${l}</option>`).join('')}${people.map((p) => `<option value="${esc(p.name)}"${p.name === now ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label><p>${esc(who ? who.desc : 'Drawn on the night.')}</p></div>`;
    };
    $('#officials').innerHTML = pick('Referee', 'data-ref', r.referee, [['any', 'Anyone'], ['quick', 'Someone quick to stop it'], ['normal', 'Someone balanced'], ['lenient', 'Someone who lets them fight']], BX.REFEREES)
      + (r.scoring === 'judges' ? r.judges.map((j, n) => pick(`Judge ${n + 1}`, `data-judge="${n}"`, j, [['any', 'Anyone']], BX.JUDGES.filter((p) => p.name === j || !r.judges.includes(p.name)))).join('') : '');
    $('#officials').onchange = (e) => { const d = e.target.dataset; if ('ref' in d) r.referee = e.target.value; else r.judges[+d.judge] = e.target.value; state.preset = null; drawRules(); clearOdds(); };
  }
  function drawRules() {
    const r = state.rules;
    document.body.classList.toggle('bare', r.gloves === 'bare');
    $('#presets').innerHTML = Object.keys(BX.Rules.PRESETS).map((p) => `<button type="button" aria-pressed="${p === state.preset}" data-p="${p}">${p}</button>`).join('');
    $('#rules').innerHTML = FIELDS.map(([k, label, t, min, max]) => `<label>${label}${t === 'number'
      ? `<input type="number" data-r="${k}" min="${min}" max="${max}" value="${r[k]}">`
      : t === 'venue' ? `<select data-r="venue">${['Boxing', 'Bare knuckle', 'Other'].map((G) => `<optgroup label="${G}">${Object.entries(BX.Rules.VENUES).filter(([, v]) => (v.group || 'Other') === G).map(([v, x]) => `<option value="${v}"${r.venue === v ? ' selected' : ''}>${x.label}, ${U.ring(x.ring)}</option>`).join('')}</optgroup>`).join('')}</select>`
      : `<select data-r="${k}">${Object.entries(t).map(([v, l]) => `<option value="${v}"${String(r[k]) === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`}</label>`).join('');
    drawScale(); drawOfficials(); portrait(0); portrait(1);
    $('#presets').onclick = (e) => { const p = e.target.dataset.p; if (p) { state.preset = p; state.rules = copyRules(p); drawRules(); clearOdds(); } };
    $('#rules').onchange = (e) => {
      const k = e.target.dataset.r, v = e.target.value;
      if (e.target.type === 'number') state.rules[k] = BX.clamp(Math.round(+v) || +e.target.min, +e.target.min, +e.target.max);
      else state.rules[k] = k === 'knockdownRule' ? +v : v === 'true' ? true : v === 'false' ? false : v;
      state.preset = null;
      drawRules(); clearOdds();
    };
  }

  let oddsRun = 0;
  const clearOdds = () => { oddsRun++; $('#oddsOut').innerHTML = ''; };

  function render() { drawCorner(0); drawCorner(1); drawTape(); clearOdds(); }

  /* Small slices, so the page stays responsive while 200 fights run. */
  function odds() {
    clearOdds();
    const id = oddsRun, N = 200, { fighters: [a, b], rules } = state, w = [0, 0, 0], how = {};
    let n = 0;
    (function slice() {
      if (id !== oddsRun) return;
      const t = performance.now();
      while (n < N && performance.now() - t < 40) {
        const r = new BX.Bout({ a, b, rules, seed: (Math.random() * 2 ** 32) >>> 0 }).run();
        w[r.winner ?? 2]++; n++;
        const k = r.winner === null ? 'Draw' : `${r.corners[r.winner].name}, ${r.early ? 'inside the distance' : 'on points'}`;
        how[k] = (how[k] || 0) + 1;
      }
      const p = (x) => Math.round((100 * x) / n);
      $('#oddsOut').innerHTML = `<div class="split"><i class="red" style="flex:${w[0]}"></i><i class="draw" style="flex:${w[2]}"></i><i class="blue" style="flex:${w[1]}"></i></div>
        <p><b>${esc(a.name)} ${p(w[0])}%</b>, <b>${esc(b.name)} ${p(w[1])}%</b>, draw ${p(w[2])}% ${n < N ? `(${n} of ${N})` : `over ${N} fights`}</p>
        <ul>${Object.entries(how).filter(([k]) => k !== 'Draw').sort((x, y) => y[1] - x[1]).map(([k, v]) => `<li>${esc(k)}: ${p(v)}%</li>`).join('')}</ul>`;
      if (n < N) setTimeout(slice, 0);
    })();
  }

  const drawWeights = () => { $('#weight').innerHTML = BX.WEIGHTS.map((w, i) => `<option value="${i}"${i === state.weight ? ' selected' : ''}>${w.name}, ${w.open ? `over ${U.wt(200)}` : U.wt(w.lb)}</option>`).join(''); };
  BX.redrawSetup = () => { drawWeights(); render(); drawRules(); };
  BX.initSetup = function () {
    newFighter(0); newFighter(1);
    drawWeights(); $('#setupUnits').innerHTML = U.control();
    $('#weight').onchange = (e) => {
      const from = BX.WEIGHTS[state.weight], to = BX.WEIGHTS[+e.target.value];
      state.weight = +e.target.value;
      // Same proportions, scaled to the new division.
      const norm = (w) => w.lb * (w.open ? 1 : 1.085);
      for (const f of state.fighters) { f.weight = state.weight; f.height += to.height - from.height; f.reach = BX.Fighter.fitReach(f.height, f.reach + to.reach - from.reach); f.walk = Math.round((f.walk / norm(from)) * norm(to)); }
      render();
    };
    $('#swap').onclick = () => { state.fighters.reverse(); render(); };
    $('#tape').oninput = (e) => {
      const { i, a } = e.target.dataset, v = +e.target.value;
      state.fighters[i].attr[a] = v;
      e.target.style.setProperty('--v', `${v}%`);
      e.target.previousElementSibling.textContent = v;
      drawCorner(+i); clearOdds();
    };
    $('#odds').onclick = odds;
    render(); drawRules();
  };
})(globalThis);
