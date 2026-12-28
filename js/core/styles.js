/* Fighter personas. Each one is a body, a skill set and a way of fighting.

   h, r    height and reach in cm, relative to the average man in the division
   cut     extra share of body weight he boils off to make the limit (0.03 = 3%)
   stance  'S' southpaw, 'O' orthodox; left out = mostly orthodox
   a       attribute offsets. The generator re-centres them, so no persona is
           better overall than another; it is only good at different things
   t       tendencies the engine acts on (see TEND for the neutral values) */
(function (root) {
  const BX = (root.BX = root.BX || {});

  const TEND = {
    press: 0,                                             // + crowds, - keeps range (added to a 0..1 scale)
    jab: 1, straight: 1, hook: 1, over: 1, upper: 1,      // how much he likes each punch
    body: 0,                                              // + goes to the body more
    combo: 0,                                             // + longer combinations, - single shots
    pace: 1, early: 1, late: 1, steal: 1,                 // output overall, at the start, at the end, in the last 30 s of a round
    clinch: 1, lateral: 1, counter: 1,                    // holding, circling, looking for counters
    rope: 0,                                              // 1 = happy to fight off the ropes
  };

  const S = {};
  const add = (family, name, desc, h, r, a, t = {}, more = {}) => { S[name] = { family, desc, h, r, a, t, ...more }; };

  /* ---- Classic: the five basic types ---- */
  add('Classic', 'Boxer-puncher', 'Does everything well, nothing badly.', 0, 0, { power: 6, jab: 5, speed: 3, iq: 2 });
  add('Classic', 'Out-boxer', 'Boxes at long range and keeps off the ropes.', 3, 4, { jab: 13, footwork: 13, speed: 7, defense: 6, iq: 5, strength: -10, power: -8, inside: -13, aggression: -18 });
  add('Classic', 'Swarmer', 'Walks forward and never stops punching.', -3, -4, { workRate: 12, inside: 12, stamina: 7, aggression: 20, heart: 7, chin: 4, body: 4, jab: -9, counter: -11, defense: -9 });
  add('Classic', 'Slugger', 'Trades skill for one big punch.', 0, 0, { strength: 15, power: 17, chin: 13, aggression: 15, heart: 6, speed: -6, footwork: -11, defense: -6, stamina: -4, jab: -5, iq: -4 });
  add('Classic', 'Counter-puncher', 'Waits for a mistake and punishes it.', 0, 1, { counter: 18, reflexes: 11, defense: 10, iq: 8, speed: 3, workRate: -12, aggression: -20, strength: -3, inside: -5 });

  /* ---- Long range ---- */
  add('Long range', 'Telephone Pole', 'Freakishly tall and long. Lives behind a stiff jab and hates company.', 10, 13, { jab: 16, power: 3, inside: -18, footwork: -3, body: -8, strength: -4, aggression: -10 }, { press: -0.2, jab: 1.6, straight: 1.4, hook: 0.5, upper: 0.6, clinch: 1.6 }, { cut: 0.02 });
  add('Long range', 'Matador', 'Turns, pivots and makes the bull look foolish.', 1, 2, { footwork: 18, reflexes: 9, defense: 10, speed: 5, power: -12, strength: -10, aggression: -15 }, { press: -0.15, lateral: 1.5, counter: 1.3 });
  add('Long range', 'Sniper', 'Long, patient, and only throws the straight one when it is there.', 5, 7, { power: 12, iq: 9, counter: 7, jab: 6, workRate: -7, inside: -10, stamina: -4 }, { press: -0.12, straight: 2.2, hook: 0.5, combo: -0.05, pace: 1 });
  add('Long range', 'Ballroom Dancer', 'Always on his toes, never where you left him.', 0, 1, { footwork: 20, stamina: 12, speed: 8, power: -16, strength: -12, chin: -5, aggression: -15 }, { press: -0.2, lateral: 1.6, jab: 1.3, combo: 0.05 });
  add('Long range', 'Jab Machine', 'Eighty jabs a round, doubled and tripled.', 3, 5, { jab: 16, workRate: 9, stamina: 7, power: -14, inside: -10, counter: -4 }, { press: -0.1, jab: 2.2, hook: 0.6, upper: 0.5, combo: 0.04 });
  add('Long range', 'Long-armed Lefty', 'Southpaw with a straight left down the pipe.', 4, 8, { power: 7, jab: 6, footwork: 6, defense: 3, inside: -12, body: -6 }, { press: -0.12, straight: 1.9 }, { stance: 'S' });
  add('Long range', 'Point Fencer', 'In, touch, out. An amateur star who never changed.', 2, 3, { speed: 14, footwork: 13, jab: 9, power: -15, strength: -9, body: -5, chin: -3 }, { press: -0.12, combo: -0.1, steal: 1.4, lateral: 1.2 });
  add('Long range', 'Lighthouse', 'Tall, upright and proud of it. Great view, open chin.', 9, 8, { jab: 11, power: 10, strength: 4, defense: -11, reflexes: -5, inside: -6 }, { press: -0.1, jab: 1.3, straight: 1.4, upper: 1.2 });

  /* ---- Pressure ---- */
  add('Pressure', 'Bulldozer', 'Short, thick and always coming through the middle.', -6, -6, { strength: 17, chin: 10, inside: 9, body: 9, aggression: 18, speed: -8, footwork: -8, jab: -10 }, { press: 0.2, body: 0.08, lateral: 0.5 }, { cut: 0.02 });
  add('Pressure', 'Volume Monster', 'Throws a hundred a round and dares you to match it.', -1, 0, { workRate: 22, stamina: 18, speed: 4, power: -16, defense: -7, aggression: 10 }, { combo: 0.12, pace: 1.12, press: 0.05 });
  add('Pressure', 'Body Snatcher', 'Rips the ribs from round one and collects late.', -3, -3, { inside: 7, power: 8, body: 6, strength: 5, jab: -8, defense: -4, aggression: 12 }, { body: 0.25, press: 0.12, hook: 1.7, late: 1.12 });
  add('Pressure', 'Peek-a-boo', 'Low, bobbing, gloves on his cheeks. Explodes when he gets in.', -7, -7, { defense: 10, reflexes: 9, speed: 9, power: 11, aggression: 14, jab: -10, stamina: -6, iq: -3 }, { press: 0.2, hook: 1.6, upper: 1.6, combo: 0.06, early: 1.15, late: 0.85 });
  add('Pressure', 'Ring Cutter', 'Patient pressure. Takes away the ring one step at a time.', 0, 0, { footwork: 12, iq: 10, chin: 6, power: 6, speed: -8, reflexes: -6, aggression: 10 }, { press: 0.12, lateral: 0.6, body: 0.08 });
  add('Pressure', 'Windmill', 'Punches from everywhere. Nobody taught him any of them.', 0, 1, { workRate: 18, heart: 10, aggression: 22, strength: 5, defense: -15, jab: -10, iq: -9 }, { combo: 0.14, over: 2.2, hook: 1.3, jab: 0.5, press: 0.1 });
  add('Pressure', 'Chest-to-chest Mauler', 'Fights in a phone booth, forehead on your collarbone.', -4, -5, { inside: 14, strength: 12, stamina: 6, body: 6, footwork: -10, jab: -14, speed: -5, aggression: 14 }, { press: 0.28, upper: 1.8, hook: 1.3, body: 0.02, clinch: 1.3 });
  add('Pressure', 'Terrier', 'Smallest man in the division, biggest attitude.', -9, -9, { speed: 11, workRate: 13, heart: 14, stamina: 9, strength: -8, power: -7, aggression: 18 }, { press: 0.18, combo: 0.08, body: 0.1 }, { cut: -0.04 });
  add('Pressure', 'Southpaw Swarm', 'Pressure from the wrong side, all angles.', -2, -1, { workRate: 13, inside: 7, stamina: 8, footwork: 4, power: -5, defense: -6, aggression: 14 }, { press: 0.12, hook: 1.3, combo: 0.08 }, { stance: 'S' });

  /* ---- Punchers ---- */
  add('Punchers', 'One-shot Artist', 'Losing every round until he is not.', 1, 3, { power: 24, strength: 10, workRate: -7, stamina: -6, footwork: -6, jab: -4 }, { combo: -0.1, straight: 1.5, over: 1.3, pace: 0.95 });
  add('Punchers', 'Left Hook Specialist', 'Everything is a set-up for the left hook.', -1, -1, { power: 16, speed: 6, counter: 5, jab: -4, defense: -5, stamina: -4 }, { hook: 2.8, straight: 0.6, over: 0.4 }, { stance: 'O' });
  add('Punchers', 'Bomb Thrower', 'Loops the overhand from the parking lot.', 0, 0, { strength: 18, power: 13, chin: 7, speed: -8, defense: -9, iq: -6, aggression: 15 }, { over: 4, jab: 0.6, combo: -0.08 });
  add('Punchers', 'Early Knockout', 'Goes for it at the first bell. No plan for round six.', 1, 1, { power: 17, speed: 9, strength: 8, stamina: -16, heart: -6, aggression: 20 }, { early: 1.45, late: 0.65, press: 0.05, combo: 0.06 });
  add('Punchers', 'Heavy Hands', 'Every shot hurts, even the ones you block.', 0, 0, { strength: 24, power: 6, body: 5, speed: -5, reflexes: -3, footwork: -5 }, { pace: 0.95 });
  add('Punchers', 'Uppercut Hunter', 'Tall man who loves it when you duck.', 5, 4, { power: 13, inside: 8, counter: 4, jab: -5, footwork: -6 }, { upper: 3.2, hook: 0.8, counter: 1.2 });
  add('Punchers', 'Liver Shot Specialist', 'One left hand under the elbow and the night is over.', 0, 1, { power: 14, inside: 8, iq: 6, chin: -4, workRate: -5, jab: -3 }, { body: 0.34, hook: 2.0, press: 0.06 });
  add('Punchers', 'Glass Cannon', 'Hits like a truck, made of porcelain.', 3, 4, { power: 24, speed: 11, strength: 7, chin: -24, body: -6, recovery: -5, aggression: 8 }, { early: 1.2 });
  add('Punchers', 'Weight Bully', 'Huge for the weight. Boils down, blows up, leans on you.', 5, 4, { strength: 14, power: 7, inside: 5, stamina: -7, speed: -5, footwork: -4 }, { press: 0.08, clinch: 1.4 }, { cut: 0.045 });
  add('Punchers', 'Southpaw Assassin', 'Circles, waits, and fires the left hand from nowhere.', 1, 3, { power: 14, counter: 9, speed: 6, workRate: -10, stamina: -4, inside: -6 }, { straight: 2.4, combo: -0.08, counter: 1.3 }, { stance: 'S' });

  /* ---- Defence and counters ---- */
  add('Counters', 'Shoulder Roller', 'Chin behind the shoulder, right hand loaded.', 0, 3, { defense: 20, counter: 13, reflexes: 9, iq: 8, workRate: -14, stamina: -2, aggression: -18 }, { counter: 1.5, combo: -0.06, straight: 1.4, rope: 0.6 }, { stance: 'O' });
  add('Counters', 'Ghost', 'You will not hit him. You may also fall asleep.', 0, 1, { reflexes: 20, defense: 15, footwork: 10, power: -17, workRate: -10, strength: -8, aggression: -25 }, { press: -0.12, pace: 0.85, lateral: 1.3, steal: 1.3 });
  add('Counters', 'Rope-a-doper', 'Lies on the ropes, lets you empty the tank, then wakes up.', 3, 3, { chin: 13, body: 13, stamina: 8, defense: 7, iq: 6, workRate: -3, footwork: -4, aggression: -15 }, { rope: 1, early: 0.85, late: 1.4, counter: 1.2, clinch: 1.3 });
  add('Counters', 'Trap Setter', 'Shows you the opening. It is not an opening.', 0, 0, { iq: 18, counter: 14, power: 5, workRate: -12, speed: -4, strength: -4, aggression: -12 }, { counter: 1.6, combo: -0.05, body: 0.05 });
  add('Counters', 'Reflex Freak', 'Hands at his waist, pulls back from everything. Until he is thirty.', 2, 3, { reflexes: 23, speed: 14, defense: -5, chin: -7, iq: -3, inside: -8, aggression: -5 }, { counter: 1.4, straight: 1.3, press: -0.08 });
  add('Counters', 'Turtle', 'Tight shell, short punches, very little risk.', -2, -3, { defense: 22, chin: 7, body: 7, workRate: -4, speed: -5, power: -4, aggression: -14 }, { combo: 0, press: 0.05, rope: 0.5, lateral: 0.7 });
  add('Counters', 'Switch-hitting Counterpuncher', 'Awkward angles from both sides, always answering.', 1, 2, { counter: 13, footwork: 9, iq: 7, reflexes: 5, power: -4, strength: -6, chin: -3 }, { counter: 1.4, lateral: 1.3, combo: 0.05 });
  add('Counters', 'Check Hook Artist', 'Rush him and he turns you into a left hook.', 0, 0, { counter: 15, footwork: 10, speed: 7, workRate: -8, inside: -7, strength: -5 }, { hook: 2.4, counter: 1.5, press: -0.08, lateral: 1.2 });

  /* ---- Technicians ---- */
  add('Technicians', 'Professor', 'Solves you by the fourth, teaches you after that.', 0, 0, { iq: 21, defense: 8, jab: 7, counter: 6, power: -8, strength: -6, speed: -5 }, { early: 0.85, late: 1.15 });
  add('Technicians', 'Combination Puncher', 'Never throws one when five will do.', 0, 0, { speed: 14, power: 6, workRate: 8, stamina: 2, strength: -8, defense: -4, chin: -3 }, { combo: 0.2, upper: 1.4, body: 0.06 });
  add('Technicians', 'Soviet School', 'Upright, balanced, one-two all night long.', 2, 2, { jab: 11, footwork: 9, power: 5, iq: 5, inside: -11, heart: 2 }, { straight: 1.9, hook: 0.7, upper: 0.5, over: 0.4 });
  add('Technicians', 'Mexican Style', 'Hooks to the liver, chin like a brick, pride above all.', -1, -1, { body: 9, chin: 9, heart: 12, inside: 8, footwork: -7, defense: -8, aggression: 14 }, { body: 0.22, hook: 1.8, combo: 0.08, press: 0.1, clinch: 0.4 });
  add('Technicians', 'Philly Fighter', 'Slick in the gym, a war on fight night.', 0, 1, { defense: 7, inside: 9, heart: 8, counter: 6, jab: 3, stamina: -3, aggression: 8 }, { hook: 1.6, press: 0.05, combo: 0.05 });
  add('Technicians', 'Cuban Stylist', 'Beautiful feet, beautiful hands, hates a brawl.', 1, 2, { footwork: 14, defense: 9, speed: 9, iq: 5, heart: -9, inside: -10, workRate: -4, aggression: -12 }, { lateral: 1.4, straight: 1.4, clinch: 1.3, press: -0.1 });
  add('Technicians', 'Angle Merchant', 'Steps off at forty-five degrees and hits you from there.', -1, 0, { footwork: 16, speed: 7, iq: 7, strength: -7, power: -3, chin: -4 }, { lateral: 1.7, combo: 0.08, press: 0.04 });
  add('Technicians', 'Old-school Craftsman', 'Knows every trick, and three the referee has not seen.', 0, 0, { iq: 14, inside: 12, defense: 7, chin: 4, speed: -11, reflexes: -9 }, { clinch: 1.5, upper: 1.3, body: 0.1 });
  add('Technicians', 'Adjuster', 'Quiet start, better every round.', 0, 0, { iq: 15, stamina: 10, recovery: 8, speed: -4, power: -4, aggression: -5 }, { early: 0.75, late: 1.3 });

  /* ---- Survivors ---- */
  add('Survivors', 'Iron Chin', 'Has never been down and does not plan to start.', 0, 0, { chin: 26, heart: 11, recovery: 7, defense: -5, reflexes: -3, footwork: -5, aggression: 8 }, { press: 0.06, clinch: 0.5 });
  add('Survivors', 'Marathon Man', 'Same pace in the twelfth as in the first.', 0, 0, { stamina: 24, recovery: 14, workRate: 9, power: -14, strength: -6 }, { late: 1.25 });
  add('Survivors', 'Journeyman', 'Three hundred rounds in small halls. Knows how to last.', -1, -1, { iq: 11, chin: 8, defense: 6, recovery: 5, speed: -9, power: -7, aggression: -8 }, { clinch: 1.8, pace: 0.88 });
  add('Survivors', 'Comeback Kid', 'Gets dropped, gets up, gets even.', 1, 1, { heart: 24, recovery: 18, power: 7, defense: -11, chin: -7, jab: -3 }, { late: 1.2 });
  add('Survivors', 'Clinch Master', 'Jab, grab, lean, repeat.', 6, 6, { strength: 13, inside: 9, jab: 8, iq: 6, speed: -8, workRate: -3, aggression: -8 }, { clinch: 2.5, combo: -0.05, press: -0.05 });
  add('Survivors', 'Blood and Guts', 'Skin like paper, heart like an ox.', 0, 0, { heart: 20, chin: 10, workRate: 14, cutRes: -26, defense: -2, aggression: 20 }, { press: 0.12, combo: 0.08, clinch: 0.3 });

  /* ---- Oddballs ---- */
  add('Oddballs', 'Showboat', 'Hands down, tongue out, fast enough to get away with it.', 1, 2, { speed: 17, reflexes: 14, footwork: 7, defense: -10, iq: -7, chin: -4 }, { steal: 1.7, over: 1.5, lateral: 1.3, pace: 0.92 });
  add('Oddballs', 'Round Stealer', 'Coasts for two and a half minutes, then puts on a show.', 0, 0, { iq: 13, speed: 9, defense: 5, stamina: -5, workRate: -6, heart: -3 }, { steal: 2.4, pace: 0.82 });
  add('Oddballs', 'Awkward Giant', 'Nobody looks good against him, including him.', 11, 12, { strength: 11, chin: 6, defense: 4, speed: -12, footwork: -11, reflexes: -6, inside: -4 }, { clinch: 1.7, over: 1.6, upper: 1.4, lateral: 0.6 });
  add('Oddballs', 'Stocky Southpaw', 'Low, left-handed and built like a barrel.', -6, -5, { strength: 11, body: 9, power: 7, inside: 5, jab: -8, footwork: -4 }, { press: 0.12, straight: 1.4, body: 0.12, hook: 1.2 }, { stance: 'S' });
  add('Oddballs', 'Street Brawler', 'Learned it outside a pub. Bareknuckle suits him fine.', 0, 0, { strength: 11, chin: 12, heart: 11, cutRes: 11, jab: -14, footwork: -8, iq: -7, aggression: 22 }, { over: 2.2, hook: 1.4, combo: 0.06, press: 0.1, clinch: 1.2 });
  add('Oddballs', 'T-Rex', 'Tall body, short arms. Has to get close to touch you.', 5, -8, { inside: 15, strength: 10, power: 8, jab: -14, chin: 4, footwork: -3, aggression: 8 }, { press: 0.2, upper: 1.7, hook: 1.4 });
  add('Oddballs', 'Spider', 'Average height, arms down to his knees.', 0, 13, { jab: 10, counter: 7, speed: 4, strength: -10, body: -6, inside: -8 }, { straight: 1.5, press: -0.12, jab: 1.3 });
  add('Oddballs', 'Gym Rat', 'No gifts. Outworks everybody.', 0, 0, { stamina: 14, workRate: 11, iq: 6, defense: 5, recovery: 6, speed: -10, reflexes: -9, power: -5 }, { pace: 1.05 });

  BX.STYLES = S;
  BX.TEND = TEND;
})(globalThis);
