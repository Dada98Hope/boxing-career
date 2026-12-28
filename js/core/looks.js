/* Appearance: what a fighter looks like. No effect on the fight. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const LOOKS = {
    skin: ['#f6dcc6', '#f0c9a4', '#e6b78f', '#dca77a', '#cd9566', '#bb8052', '#a56b43', '#8f5a37', '#7c4a2d', '#673c25', '#53301e', '#3d2317'],
    hairColor: ['#0f0d0c', '#231812', '#3b2618', '#5a3a22', '#7d5230', '#a8753f', '#d0a862', '#8e3b1f', '#8d8d8b', '#d9d6cf', '#2c5fb8', '#c9342b'],
    hair: ['Bald', 'Buzz cut', 'Crew cut', 'Fade', 'High top', 'Afro', 'Curls', 'Cornrows', 'Dreadlocks', 'Top knot', 'Mohawk', 'Slicked back', 'Receding', 'Mullet', 'Fringe'],
    beard: ['Clean shaven', 'Stubble', 'Moustache', 'Goatee', 'Van Dyke', 'Chin strap', 'Short beard', 'Full beard', 'Long beard', 'Mutton chops'],
    eyes: ['#2b1a10', '#4a2d18', '#6b4a22', '#5d6b34', '#3f6d86', '#6c8796'],
    build: ['Lean face', 'Square jaw', 'Round face', 'Long face', 'Heavy brow'],
    nose: ['Straight', 'Broad', 'Narrow', 'Flattened', 'Hooked'],
  };
  function makeLook(rng, age = 25) {
    const s = rng.int(0, LOOKS.skin.length - 1), dark = s > 5;
    const hair = rng.weighted(LOOKS.hair.map((h) => [h,
      h === 'Afro' || h === 'High top' || h === 'Cornrows' || h === 'Dreadlocks' ? (dark ? 1.6 : 0.15) :
      h === 'Slicked back' || h === 'Mullet' || h === 'Fringe' ? (dark ? 0.1 : 0.9) :
      h === 'Receding' ? (age > 30 ? 1.2 : 0.05) : h === 'Fade' || h === 'Buzz cut' ? 1.6 : 0.8]));
    return {
      skin: LOOKS.skin[s],
      hairColor: LOOKS.hairColor[rng.chance(0.03) ? rng.int(10, 11) : age > 36 && rng.chance(0.5) ? 8 : dark ? rng.int(0, 1) : rng.int(0, 7)],
      hair, beard: age < 19 ? 'Clean shaven' : rng.weighted(LOOKS.beard.map((b) => [b, { 'Clean shaven': 3, Stubble: 2.5, 'Short beard': 1.6, 'Mutton chops': 0.15 }[b] || 0.7])),
      eyes: LOOKS.eyes[dark ? rng.int(0, 1) : rng.int(0, 5)],
      build: rng.pick(LOOKS.build), nose: rng.pick(LOOKS.nose),
      tattoo: rng.chance(0.3),
    };
  }
  BX.LOOKS = LOOKS;
  BX.makeLook = makeLook;
})(globalThis);
