/* Metric or American. The game itself counts in pounds and centimetres; only what is shown changes. */
(function (root) {
  const BX = (root.BX = root.BX || {}), KEY = 'boxing-career-units', KG = 0.45359237, IN = 2.54;
  const guess = () => { try { const v = localStorage.getItem(KEY); if (v) return v === 'metric'; return !/^en-US/i.test(navigator.language || ''); } catch (e) { return true; } };
  const U = (BX.Units = {
    metric: guess(), redraw: null,
    /* weights, given in pounds */
    num: (lb) => (U.metric ? (lb * KG).toFixed(1) : String(Math.round(lb))),
    wt: (lb) => `${U.num(lb)} ${U.metric ? 'kg' : 'lb'}`,
    fine: (lb) => (U.metric ? `${(lb * KG).toFixed(1)} kg` : `${lb.toFixed(1)} lb`),
    /* lengths, given in centimetres */
    height: (cm) => { if (U.metric) return `${Math.round(cm)} cm`; const t = Math.round(cm / IN); return `${Math.floor(t / 12)}'${t % 12}"`; },
    reach: (cm) => (U.metric ? `${Math.round(cm)} cm` : `${Math.round(cm / IN)} in`),
    ring: (ft) => (U.metric ? `${(ft * 0.3048).toFixed(1)} m` : `${ft} ft`),
    /* as the commentator says them */
    sayLength: (cm) => (U.metric ? `${cm} cm` : `${Math.round(cm / IN)} inches`),
    sayWeight: (lb) => (U.metric ? `${Math.round(lb * KG)} kilos` : `${lb} pounds`),
    /* number boxes: there and back */
    show: (v, kind) => Math.round(kind === 'len' ? (U.metric ? v : v / IN) : kind === 'wt' ? (U.metric ? v * KG : v) : v),
    read: (v, kind) => Math.round(kind === 'len' ? (U.metric ? v : v * IN) : kind === 'wt' ? (U.metric ? v / KG : v) : v),
    /* The switch. redraw: how the screen it sits on paints itself again. */
    control(redraw) {
      if (redraw) U.redraw = redraw;
      return `<div class="seg units" role="group" aria-label="Units">${[['metric', 'Metric (kg, cm)'], ['us', 'American (lb, ft)']].map(([k, l]) => `<button type="button" data-units="${k}" aria-pressed="${(k === 'metric') === U.metric}">${l}</button>`).join('')}</div>`;
    },
  });
  if (!root.document) return;
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-units]'); if (!b) return; const metric = b.dataset.units === 'metric', inSetup = b.closest('#setup'); if (metric === U.metric) return;
    U.metric = metric; try { localStorage.setItem(KEY, metric ? 'metric' : 'us'); } catch (err) { /* lasts until the page closes */ }
    for (const x of document.querySelectorAll('[data-units]')) x.setAttribute('aria-pressed', (x.dataset.units === 'metric') === metric);
    BX.redrawSetup(); if (!inSetup && !b.closest('#home') && U.redraw) U.redraw();
  });
})(globalThis);
