# Boxing Career

A boxing career game for the browser. You start at 16 as an amateur in a world with a hundred years of generated history, pick your fights, train, manage your weight, and watch the bouts from above.

Play it at https://dada98hope.github.io/boxing-career/, or open `index.html`. There is nothing to install or build.

## What is in it

- **World.** 1926 to 2026, nine divisions with about 240 professionals and 110 amateurs each, and ten belts per division.
- **Career.** Offers, call-outs and amateur tournaments; training plans, food and weight cuts; a team, purses, injuries, ageing and retirement.
- **Bare-knuckle career.** A separate save: ten organisations from a barn to the Broken Knuckle Championship, combined weight classes, house rules on every rung, and damage that stays.
- **Venues.** 35 places, from a church hall and the city fair to a stadium, chosen by how big the fight is.
- **Fights.** Watch them from above (press F for full screen), follow them as text, or take just the result.
- **Single fight.** Match any two fighters under any rules, bare knuckle included.

Each career is saved in the browser, in one slot of its own. Each address has its own save, so the online game and a local copy don't share one.

## Where things are

| Path | What it holds |
| --- | --- |
| `js/core/` | The bout engine: fighters, styles, rules, injuries, scoring |
| `js/career/` | The generated world, the boxing career and the bare-knuckle career (`bare.js`) |
| `js/ui/` | Everything on screen, and sound |
| `tests/` | Checks, run with Node: `node tests/check.js`, `node tests/world.js`, `node tests/career.js 8`, `node tests/bare.js 24` |
| `mma-lab/` | An earlier MMA experiment, not part of the game |

## Publishing

The version number and the list of changes shown on the main menu are in `js/ui/version.js`. Add an entry at the top for every release.

GitHub Pages serves the `gh-pages` branch, which holds only `index.html`, `css/` and `js/`.
