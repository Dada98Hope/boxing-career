# MMA plan

**Goal:** turn the game into an MMA career game with real kicking, clinch and ground fighting, real rule sets, and grappling that looks right. Boxing stays as one of the rule sets.

## 1. The main design decisions

1. **One fight engine, two sports.** The parts of `engine.js` that both sports need (stamina, damage, punches, injuries, rest, results) move into a shared base. Boxing and MMA each add their own rules on top. Boxing fights must come out identical to today, seed for seed.
2. **Grappling is a map of positions.** At any moment the fighters are in one named position. Each position lists what each man can try from there. This keeps impossible moves out: no jumping from closed guard to back control.
3. **The engine drives the animation directly.** A takedown, pass or choke has a progress from 0 to 1 that both men fight over, and the picture shows exactly that progress. A half-finished pass looks half-finished, and a defended one visibly gets pushed back. Nothing teleports.
4. **A new body skeleton.** Today, standing, falling and lying are separate drawing systems. They get replaced by one skeleton whose joints have height as well as position, so limbs can pass over and under each other. Everything in clinch and ground depends on this, so it comes first.
5. **All modes still agree.** Top-down, text and instant keep running the same engine and giving the same fight.

## 2. Attributes

The 18 existing attributes stay. New ones:

| Group | Attack | Defence |
|---|---|---|
| Kicking | Kicks | Kick defence (checks, catches) |
| Clinch | Clinch attack (knees, elbows, trips, control) | Clinch defence (framing, pummelling, breaking away) |
| Wrestling | Takedowns | Takedown defence (sprawl, balance, fence work) |
| Ground | Ground attack (passing, control, ground and pound) | Ground defence (guard, sweeps, getting up) |
| Submissions | Submissions | Submission defence |
| Physical | Flexibility (high kicks, guard, escapes) | Leg toughness |

- Overall rating becomes sport-specific: a boxer with no wrestling rates high in boxing and low in MMA.
- Stamina gets a second cost: **grip and arm fatigue** from grappling, which weakens punches and submissions until it recovers.
- Each new attribute gets its own growth and ageing curve. Explosive ones (kicks, takedowns) fade early; ground skill lasts longest.
- MMA gets its own weight classes: 125, 135, 145, 155, 170, 185, 205, 265 lb.

## 3. Attacks

**Kicks:** calf, inside and outside leg, body, head, switch, teep/front, side, oblique, spinning back, wheel, question mark, axe, plus flying and stepping knees. Each can be checked, caught, slipped or blocked, and a caught kick leads to a trip or a counter. Leg damage builds into a limp, a stance switch, slower movement and finally a leg-kick stoppage.

**Extra strikes:** elbows (horizontal, up, over the top, spinning, 12-6), spinning backfist, superman punch.

**Takedowns:** double leg, single leg, high crotch, ankle pick, body lock, inside/outside trip, hip throw, suplex, knee tap, throw from a caught kick. Defences: sprawl, whizzer, underhook, fence balance, front headlock, guillotine.

**Ground and pound:** punches, hammerfists, elbows, body shots and knees, limited by posture and position. Upkicks from the bottom. Soccer kicks, stomps and grounded knees where the rules allow.

**Submissions:** rear-naked choke, guillotine, triangle, arm-triangle, D'Arce, anaconda, north-south choke, armbar, kimura, americana, omoplata, kneebar, ankle lock, heel hook, toe hold.
- Each goes through *set-up → locked → squeezing*, and can be escaped at every stage with that hold's real defence.
- Endings: tap, passing out, or an injured joint if he refuses to tap. Heart and temperament decide who refuses.

## 4. Positions

- **Standing:** kicking range, punching range, pocket.
- **Clinch:** collar tie, Thai clinch, over-under, double underhooks, body lock, back clinch, front headlock. Most also exist against the fence.
- **In between:** shot, single leg held, sprawl, knocked down with the opponent over him.
- **Ground:** closed guard, open/butterfly guard, half guard, side control, north-south, knee on belly, mount, back control, turtle, leg entanglement. Seated against the fence is a variant.

A typical route: *shot → half guard → side control → mount → opponent turns → back control → rear-naked choke*, with an escape possible at every step.

**Fight brains:** each fighter has a game plan (keep it standing, pin him to the fence, take him down, hunt the submission) and changes it when it fails or when he is hurt or tired.

## 5. Rule sets

| | Unified (UFC) | Pride | ONE | Rizin |
|---|---|---|---|---|
| Rounds | 3 × 5, title 5 × 5 | 10, 5, 5 | 3 × 5, title 5 × 5 | 3 × 5 |
| Rest | 1 min | 2 min | 1 min | 1 min* |
| Venue | Cage | Ring | Cage or ring* | Ring or cage |
| Elbows to the head | Yes, 12-6 since Nov 2024 | No | Yes | Yes* |
| Knees to a grounded head | No | Yes | Yes | Yes |
| Soccer kicks, head stomps | No | Yes | No | Yes |
| Scoring | 10-point, each round | Whole fight, no draws | Whole fight | Whole fight |
| Stalling | Warnings, stand-ups | Yellow card, 10% of purse | Yellow card, 10% of purse | Warnings, cards* |

\* My sources disagreed or didn't say. I'll check the promotion's own rules before building that preset.

**Judging order**
- **Unified:** effective striking and grappling, with immediate impact counting most. Aggression, then cage control, only break an exact tie. 10-8 rounds weigh dominance, duration and impact. Merely holding a position doesn't win a round.
- **Pride:** effort to finish, damage, combinations and ground control, takedowns and defending them, aggression, then body weight if the gap is 10 kg or more.
- **ONE:** near-finishes, damage, striking or ground control, takedowns, aggression.

**Other presets:** Unified before Nov 2024 (no 12-6 elbows, hands on the canvas can count as grounded), Pride Bushido (10, 5), Pride Grand Prix, amateur MMA, and early no-holds-barred. A **custom** screen switches every rule on or off.

**Shared by all**
- No ten count: a knockdown leads straight to follow-up strikes or a let-up.
- Endings: KO, TKO, submission, technical submission, doctor, corner, decision, technical decision, disqualification, no contest.
- Fouls: fence or rope grabs, eye pokes, groin shots, back of the head, illegal strikes on a grounded man. The fouled man gets recovery time (up to five minutes for a groin shot), and points or cards follow.
- Referee: warns for inactivity, separates stalled clinches, stands stalled ground fights up, and moves them from the ropes to the centre in a ring.

## 6. Styles

About 50 new ones, built from real backgrounds and mixes. As now, they have no real fighters' names and none is better overall.

- **Strikers (12):** Muay Thai plum fighter, Dutch kickboxer, low-kick specialist, karate in-and-out, taekwondo spinner, southpaw body kicker, counter sprawler, elbow cutter, and others
- **Wrestlers (12):** double-leg freight train, chain wrestler, fence grinder, Greco body-locker, single-leg specialist, front-headlock hunter, wrestle-boxer, sprawl-and-brawler, and others
- **Submission and ground (14):** closed-guard spider, leg-lock hunter, pressure passer, back-taker, guillotine trapper, triangle artist, scrambler, half-guard sweeper, ground-and-pounder, and others
- **Throwers and clinchers (6):** judo hip-thrower, sambo all-rounder, sumo-style pusher, dirty boxer, and others
- **All-rounders and oddballs (6+):** modern hybrid, point fighter, brawler, slow-starting veteran, and others

The 63 boxing personas stay. In MMA they are boxers crossing over, with the weaknesses that brings.

## 7. Animation

This is the hardest part and where most of the work goes.

- **Paired poses:** every position is drawn as two bodies together, not two separate men pushed close. Grips, hooks, hips and heads are pinned to the other body, so hands don't float and limbs don't pass through each other.
- **Every move has its real steps.** A double leg, for example: level change → penetration step → shoulder to hip, hands behind the knees → drive or turn the corner → land in half guard or guard. An armbar: control the arm → hips up → leg over the face → fall back → extend.
- **Weight:** the top man settles, the bottom man bridges and hip-escapes, both breathe, heads look for space, and failed attempts slip back.
- **Camera:** moves in for clinch and ground, and the referee crouches to look.
- **Kicks:** the hip turns over and the foot pivots. Checks lift the shin, caught kicks leave a man hopping, and heavy leg kicks buckle the leg.
- **Knockouts:** follow-up strikes on the ground, then the referee diving in.
- **Sound and commentary:** shin on leg, body slams, fence rattle, strain and choking breaths, tapping, plus a name and a call for every position and submission.

**The honest limit:** I can't use motion capture. I'll build the moves from how each technique works and check them frame by frame. Straight from above, some things (head kicks, knees, chokes) are hard to read. Because the new skeleton has height, I can also try a slightly tilted camera. You'd compare the two in step 1 before I build dozens of moves.

## 8. Build order

Each step ends with something you can watch or play.

| Step | What gets built | Done when |
|---|---|---|
| **1. Skeleton and look test** | New skeleton, existing boxing moved onto it, and five trial moves: head kick, Thai clinch knee, double leg, mount ground and pound, rear-naked choke. Overhead and tilted camera | Boxing looks as good as now, and you approve the look |
| **2. Engine split** | Shared base, boxing and MMA on top, new attributes, weight classes | 500 saved boxing fights give identical results |
| **3. Kicks and elbows** | All kicks, elbows, leg damage, follow-ups after knockdowns, first MMA fights | A stand-up MMA fight plays from start to finish |
| **4. Clinch and takedowns** | Clinch positions, fence, takedowns and defences | Every route animates with no jumps |
| **5. Ground and submissions** | All ground positions, ground and pound, submissions, escapes | Every position can be entered and escaped |
| **6. Rules and judging** | All rule sets, fouls, cards, stand-ups, new endings, custom rules | Each rule has its own test |
| **7. Styles and brains** | New styles, game plans, balance | No style wins too much; finish rates look like real MMA |
| **8. Broadcast** | Commentary, sounds, replays, stats (takedowns, control time, submission attempts), setup screens | A full event works in all three modes |

After step 8 the career mode can be built for MMA from the start.

**Order matters:** the look test comes before the engine because a bad-looking skeleton would mean redoing every move. Steps 4 and 5 are the largest.

## 9. How I'll check it

- **Boxing unchanged:** compare fights before and after against saved results.
- **Position map:** a test walks every route and flags dead ends and illegal jumps.
- **Animation:** the existing jump detector, extended to check that grips stay attached, limbs don't change length and bodies don't sink into each other.
- **Rules:** fights that force each foul, card, stand-up and ending.
- **Balance:** thousands of instant fights per rule set, checked against published UFC finish rates that I'll look up at that point.

## 10. Risks

- **Grappling realism** is the biggest. The look test in step 1 is there to catch it early.
- **Speed:** two detailed intertwined bodies cost more to draw, so I'll measure on a phone-sized screen in step 1.
- **Too many numbers:** 30 attributes is a lot to read. The setup screen will show grouped ratings first, with details on demand.
- **Known small twitch** in cage fights gets fixed in step 1, because that code is replaced.

## Rule sources

- [Unified Rules, ABC 2019 text](https://www.abcboxing.com/wp-content/uploads/2020/02/unified-rules-mma-2019.pdf)
- [2024 changes to the Unified Rules](https://combatsportslaw.com/2024/07/24/mmas-two-brand-new-rules/) and [CBS Sports on the same](https://www.cbssports.com/mma/news/commission-removes-12-6-elbows-from-unified-mma-rules-updates-grounded-opponent-rule)
- [MMA rules, including Pride](https://en.wikipedia.org/wiki/Mixed_martial_arts_rules) and [Pride FC](https://en.wikipedia.org/wiki/Pride_Fighting_Championships)
- [ONE global rule set, Colorado 2021](https://combatsportslaw.com/2021/07/27/full-colorado-approved-one-championship-global-ruleset/)
- [Rizin](https://en.wikipedia.org/wiki/Rizin_Fighting_Federation)

Not every athletic commission has adopted the 2024 changes, which is why both versions are presets.
