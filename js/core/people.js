/* Personalities: fighters' temperaments, referees and judges. */
(function (root) {
  const BX = (root.BX = root.BX || {});

  /* Temperament is separate from style: the same out-boxer can be ice cold or a hothead.
     hurt    + trades when hurt, - holds and runs       rage   how wild he gets after being dropped (0..1)
     ahead   output when winning                        behind output when losing
     early / late  output at the start / end            taunt, dirty  0..1 */
  const T0 = { hurt: 0, rage: 0, ahead: 1, behind: 1, early: 1, late: 1, taunt: 0.05, dirty: 0.12, a: {} };
  const TEMPERS = {};
  const temper = (name, desc, o, win, lose) => { TEMPERS[name] = { ...T0, desc, ...o, win, lose }; };
  temper('Ice cold', 'Nothing gets to him. Fights the same at 0-0 and at the end of the world.', { hurt: -0.15, taunt: 0, dirty: 0.05, a: { iq: 4, aggression: -5 } }, 'Did what I trained to do. Next.', 'He was better tonight. I will look at the tape.');
  temper('Hothead', 'Hit him clean and he forgets the plan.', { hurt: 0.4, rage: 1, behind: 1.12, dirty: 0.4, a: { aggression: 10, iq: -4 } }, 'He made me mad. You saw what happens.', 'Run it back! Right now! Tonight!');
  temper('Showman', 'Here for the cameras. The boxing is part of the act.', { taunt: 0.9, ahead: 0.9, a: { aggression: 3 } }, 'Was there ever a doubt? Did I look good? I looked good.', 'Even the loss was entertaining. You are welcome.');
  temper('Quiet professional', 'Clocks in, does the job, goes home to the kids.', { taunt: 0, dirty: 0.03, a: { stamina: 2, defense: 1 } }, 'Thanks to my team. Going home now.', 'No excuses. Back to the gym on Monday.');
  temper('Warrior', 'Would rather lose a great fight than win a boring one.', { hurt: 0.3, rage: 0.4, behind: 1.12, ahead: 1.05, a: { heart: 6, aggression: 7, defense: -4 } }, 'That one was for the fans.', 'I gave everything. You cannot ask for more than that.');
  temper('Front-runner', 'Unplayable when winning, sulks when it gets hard.', { ahead: 1.15, behind: 0.8, hurt: -0.1, taunt: 0.4, a: { heart: -5 } }, 'Easy work. Easy.', 'The gloves were wrong, the ring was slow, the judges... whatever.');
  temper('Slow burner', 'Needs a few rounds to believe he belongs there.', { early: 0.82, late: 1.15, a: { heart: 3 } }, 'Took me a while to warm up, sorry about that.', 'I started too late. Story of my life.');
  temper('Dirty fighter', 'Elbows, laces, hips. All accidental, of course.', { dirty: 1, a: { inside: 3, iq: 2 } }, 'Clean fight, I thought.', 'He complained all night. This is boxing.');
  temper('Trash talker', 'Won the press conference. Now he has to win this.', { taunt: 0.75, rage: 0.4, hurt: 0.1, a: { aggression: 5 } }, 'I told you the round! I told you!', 'He got lucky. He knows he got lucky.');
  temper('Gentleman', 'Touches gloves, helps you up, sends flowers.', { taunt: 0, dirty: 0, a: { iq: 2, aggression: -4 } }, 'All respect to my opponent. A true champion.', 'The better man won. Buy him a drink.');
  temper('Perfectionist', 'Hates being touched. Really hates being touched twice.', { ahead: 0.94, hurt: -0.25, a: { defense: 4, heart: -3 } }, 'Seven out of ten. I dropped my left in the third.', 'I do not want to talk about it.');
  temper('Killer instinct', 'Smells blood before the rest of us see it.', { a: { aggression: 6, power: 2 }, hurt: 0.05, finish: 1.3 }, 'He blinked. That was enough.', 'I had him hurt. I should have finished.');
  temper('Nervous wreck', 'Threw up twice in the dressing room. Settles down after a round or two.', { early: 0.75, hurt: -0.2, a: { iq: -2, reflexes: 2 } }, 'Is it over? Did I win? I won?', 'I could not feel my legs in there.');
  temper('Old soul', 'Has seen everything. Does not hurry for anybody.', { early: 0.9, late: 1.08, dirty: 0.35, a: { iq: 5, speed: -2 } }, 'Kids today do not know how to cut off a ring.', 'My knees knew before I did.');
  temper('Chip on the shoulder', 'Remembers every bad thing you ever said about him.', { behind: 1.18, rage: 0.6, taunt: 0.3, a: { workRate: 3, heart: 3 } }, 'Write that down! Write it down!', 'Robbed. Again. Same people, every time.');
  temper('Man of faith', 'Kneels in the corner before every round.', { hurt: 0.1, late: 1.06, dirty: 0.02, taunt: 0, a: { heart: 6 } }, 'Not me. I only showed up.', 'There is a reason for this too.');
  temper('Party animal', 'Trained for almost three weeks this time.', { early: 1.15, late: 0.82, taunt: 0.5, a: { stamina: -5, speed: 3 } }, 'Drinks are on me!', 'Drinks are on me anyway.');
  temper('Robot', 'Punch count, distance, angle. Repeat.', { taunt: 0, dirty: 0, a: { iq: 2, workRate: 2, heart: 1, aggression: -3 } }, 'The numbers were good.', 'We will adjust the numbers.');
  temper('Local hero', 'Half the arena went to school with him.', { late: 1.1, behind: 1.1, a: { heart: 4 } }, 'This is for the neighbourhood!', 'Sorry, everybody. I will make it right.');
  temper('Mercenary', 'Fights for the cheque and reads the contract twice.', { ahead: 0.88, hurt: -0.15, a: { iq: 3, heart: -4 } }, 'Did the transfer go through?', 'The purse is the same either way.');

  /* fuse: punishment he lets a hurt man take (7 quick .. 14 slow). eye: share of fouls he sees.
     patience: warnings before a point goes. hold: how long he lets a clinch go on. */
  const REFEREES = [
    { name: 'Walter Finch', temper: 'quick', fuse: 6.6, eye: 0.7, patience: 3, hold: 0.8, desc: 'Lost a fighter once. Never again.' },
    { name: 'Dr. Ines Morland', temper: 'quick', fuse: 7, eye: 0.85, patience: 2, hold: 0.7, desc: 'Works in an emergency room on weekdays.' },
    { name: 'Benny Tran', temper: 'quick', fuse: 7.6, eye: 0.6, patience: 3, hold: 1, desc: 'Jumps in early and gets booed for it.' },
    { name: 'Stan Kowalczyk', temper: 'normal', fuse: 9.5, eye: 0.95, patience: 1, hold: 0.8, desc: 'By the book. He wrote some of the book.' },
    { name: 'Marcia Bell', temper: 'normal', fuse: 10, eye: 0.8, patience: 2, hold: 0.8, desc: 'Calm voice, nobody argues.' },
    { name: 'Jorge Quintana', temper: 'normal', fuse: 10.4, eye: 0.6, patience: 3, hold: 1.1, desc: 'Keeps it moving. "Punch out, gentlemen."' },
    { name: 'Lloyd Abernathy', temper: 'normal', fuse: 11, eye: 0.35, patience: 3, hold: 1.5, desc: 'Seventy-one and needs new glasses.' },
    { name: 'Big Pat Rooney', temper: 'lenient', fuse: 13.5, eye: 0.5, patience: 4, hold: 1.4, desc: 'Former heavyweight. Thinks you are fine.' },
    { name: 'Sergei Antonov', temper: 'lenient', fuse: 14.5, eye: 0.4, patience: 4, hold: 1.2, desc: 'You leave on your shield or not at all.' },
    { name: 'Tony "Let It Go" Marsh', temper: 'lenient', fuse: 13, eye: 0.25, patience: 5, hold: 1.7, desc: 'Has never seen a low blow. Not one.' },
  ];
  /* Older settings ask for a temperament rather than a person. */
  function pickReferee(rng, want) {
    const named = REFEREES.find((r) => r.name === want);
    const roll = rng.next();                                // always one die, so the choice never shifts the fight
    if (named) return named;
    const pool = REFEREES.filter((r) => r.temper === want);
    const list = pool.length ? pool : REFEREES;
    return list[Math.floor(roll * list.length)];
  }

  /* What each judge values. defense: credit for making a man miss. big: how readily he gives a 10-8.
     even: how readily he gives a 10-10. home: lean toward the red corner. noise: how erratic. */
  const J0 = { power: 1, volume: 1, control: 1, defense: 1, big: 1, even: 1, home: 0, noise: 0.045 };
  const JUDGES = [
    { name: 'Harold Lowell', desc: 'Scores clean punching and nothing else.', power: 1.1, volume: 0.9, control: 0.4 },
    { name: 'Maria Ferrante', desc: 'Loves a counterpuncher.', defense: 3, volume: 0.75, power: 1.1 },
    { name: 'Chidi Adeyemi', desc: 'The most accurate card in the building.', noise: 0.015 },
    { name: 'Ray Stroud', desc: 'If it did not hurt, it did not count.', power: 1.5, volume: 0.6, big: 1.5 },
    { name: 'Emi Nakano', desc: 'Counts every punch. Every one.', volume: 1.5, power: 0.85, noise: 0.025 },
    { name: 'Gerry Whelan', desc: 'Always seems to like the local man.', home: 0.05 },
    { name: 'Teresa Barros', desc: 'Rewards the one who makes the fight.', control: 2.6, defense: 0.4 },
    { name: 'Clive Hatherley', desc: 'Loves an even round. Refuses to be rushed.', even: 7 },
    { name: 'Buddy Kaplan', desc: 'Nobody has ever understood his cards.', noise: 0.16 },
    { name: 'Olga Reznik', desc: 'Old amateur judge. Touches count, drama does not.', volume: 1.35, power: 0.7, big: 0.6 },
    { name: 'Duane Pettigrew', desc: 'Hands out 10-8 rounds like sweets.', big: 2, power: 1.2 },
    { name: 'Father Tom Keane', desc: 'Fair to a fault. Admires good defence.', defense: 2.2, noise: 0.03 },
    { name: 'Lucia Ortega', desc: 'Pressure wins rounds in her book.', control: 2, volume: 1.2 },
    { name: 'Neville Shaw', desc: 'Remembers only the last thirty seconds.', noise: 0.07, last: 1.6 },
  ].map((j) => ({ ...J0, ...j }));

  BX.TEMPERS = TEMPERS; BX.TEMPER0 = T0;
  BX.REFEREES = REFEREES; BX.JUDGES = JUDGES; BX.pickReferee = pickReferee;
})(globalThis);
