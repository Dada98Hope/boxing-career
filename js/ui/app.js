/* Ties the screens together. */
(function (root) {
  const BX = root.BX, { $ } = BX;
  const newSeed = () => (Math.random() * 2 ** 32) >>> 0;
  const mood = (rules) => document.body.classList.toggle('bare', rules.gloves === 'bare');

  function show(id) {
    for (const s of ['home', 'career', 'setup', 'bout', 'result']) $(`#${s}`).hidden = s !== id;
    root.scrollTo(0, 0);
  }

  function fight(mode, card) {
    // Freeze the fighters, so replays match even if the sliders move later.
    card = card || { a: BX.Fighter.clone(BX.state.fighters[0]), b: BX.Fighter.clone(BX.state.fighters[1]), rules: { ...BX.state.rules, judges: [...BX.state.rules.judges] }, seed: newSeed() };
    mood(card.rules);
    const back = () => { mood(BX.state.rules); show('setup'); };
    const page = (result, lines) => {
      BX.showResult(result, lines, card, {
        rematch: () => fight(mode === 'highlights' ? 'ring' : mode, { ...card, seed: newSeed() }),
        replay: () => fight('ring', card),
        highlights: () => fight('highlights', card),
        setup: back,
      });
      show('result');
    };
    if (mode === 'instant') {
      const bout = new BX.Bout(card), talk = new BX.Commentary(bout, card.seed);
      return page(bout.run(), talk.lines);
    }
    show('bout');
    BX.BoutScreen.start({ ...card, view: mode === 'text' ? 'text' : 'ring', highlights: mode === 'highlights', onDone: page, onQuit: back });
  }

  /* The career hands over a finished card and gets the result back once. */
  function careerFight(mode, card, page) {
    mood(card.rules);
    if (mode === 'instant') { const bout = new BX.Bout(card), talk = new BX.Commentary(bout, card.seed); return page(bout.run(), talk.lines); }
    show('bout');
    BX.BoutScreen.start({ ...card, view: mode === 'text' ? 'text' : 'ring', highlights: mode === 'highlights', onDone: page });
  }
  BX.App = { show, careerFight };

  BX.initSetup();
  BX.CareerView.init();
  $('#toHome').onclick = () => BX.CareerView.home();
  setTimeout(BX.Sound.warm, 400);
  document.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => fight(b.dataset.go)));
})(globalThis);
