/* The version, and what changed. Newest first: the top entry is the version the game shows. */
(function (root) {
  const BX = (root.BX = root.BX || {}), { $, esc } = BX, KEY = 'boxing-career-seen';
  const CHANGES = [
    { v: '1.2.3', date: '28 December 2026', list: [
      'Less blood on the canvas. Only hard shots on open cuts leave big marks, and old blood dries, fades and gets rubbed away by feet.',
      'Fixed: "a elbow" and "2 point off".'] },
    { v: '1.2.2', date: '28 December 2026', list: ['Fixed: the Fights tab and fight offers would not open since 1.2.0, in both careers.'] },
    { v: '1.2.1', date: '28 December 2026', list: ['Saved careers can be deleted from the main menu.', 'Reach follows height when you make a fighter, so nobody is 150 cm tall with a 200 cm reach.', 'Fixed: the height in boxing fight offers follows your choice of units.'] },
    { v: '1.2.0', date: '28 December 2026', list: [
      'Metric or American units, everywhere. The switch is on the main menu, in both careers and in Single fight.',
      'Training explained: what every session improves and costs, what your whole plan does, and what each attribute is for.',
      'The referee\'s count is shown big over the ring, in the window and in full screen.',
      'Full screen fights show the commentary.',
      'Hall of Fame in both careers. Points for fights, wins, stoppages, title fights, belts and defences; 100 gets you in.',
      'The bare-knuckle world now has fifty years of fights behind it, with every champion of every organisation.',
      'Fixed: the selected organisation on the bare-knuckle ladder can be read again.'] },
    { v: '1.1.1', date: '28 December 2026', list: ['The version number and this list, on the main menu.'] },
    { v: '1.1.0', date: '28 December 2026', list: [
      'Bare-knuckle career: ten organisations from a barn to the BKC, combined weight classes, and damage that stays.',
      '31 new venues, from a church hall and the city fair to a football stadium. Bigger fights get bigger places.',
      'Clinch fighting with short punches inside, and headbutts, elbows, low blows and rabbit punches.',
      'Smarter boxers: they read punches, slip, roll, counter, feint and change plans between rounds.',
      'New layout for phones, upright and sideways.',
      'Fixed: replays now show the mat as it was at that moment, without blood from later rounds.'] },
    { v: '1.0.0', date: '28 December 2026', list: ['Boxing career from 16 to retirement, in a world with a hundred years of history.', 'Rankings led by the champions.', 'Full screen fights.', 'Amateurs keep their headgear on between rounds.'] },
  ];
  const now = CHANGES[0].v;
  const seen = () => { try { return localStorage.getItem(KEY) === now; } catch (e) { return true; } };      // no storage: no badge that never goes away
  BX.Version = {
    now, CHANGES,
    line: () => `<footer class="version"><span>Version ${now}</span><button type="button" data-go2="news">What changed${seen() ? '' : ' <b>New</b>'}</button></footer>`,
    show() {
      const d = $('#changes'); try { localStorage.setItem(KEY, now); } catch (e) { /* the badge just stays away */ }
      d.innerHTML = `<button class="close" type="button">Close</button><h2>What changed</h2>${CHANGES.map((c) => `<section><h3>Version ${c.v}</h3><time>${c.date}</time><ul>${c.list.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>`).join('')}`;
      d.onclick = (e) => { if (e.target === d || e.target.closest('.close')) d.close(); };
      const badge = $('.version b'); if (badge) badge.remove(); d.showModal(); d.scrollTop = 0;
    },
  };
})(globalThis);
