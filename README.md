# makefun-word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ayath666/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ayath666/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Compound Craft** — a word game with a twist: every answer is *two* words joined into one.
Read the clue, then pick the two halves from the rack that join into the word the clue
wants (SUN + FLOWER, RAIN + BOW, SEA + HORSE…). 10 rounds, 40 seconds a round,
3 sparks, streak bonuses, hints, and a Word Wall that fills with every compound you crack.
Built for the [make.fun bounty u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## How it plays

- Each round shows one clue and a rack of 8 word tiles: the two correct halves hidden
  among six decoys. Click tiles (or press 1–8) to fill the two answer slots, then
  CHECK (Enter). The order matters — FLOWER + SUN is not a word.
- A solved word scores 100 points, plus 5 per second left on the clock, plus 20 per
  step of your streak. A wrong pair costs a spark and clears the slots; run out of
  sparks, or out of rounds, and the game is over.
- HINT (H) reveals one correct half for 25 points, once per round. CLEAR (Backspace)
  empties the slots. P pauses.
- 36 original clues and compounds, a seeded deck so `?seed=N` replays the same game,
  and a best score kept in the browser.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No install, no network: the game
is static files under `game/` (`game/index.html` and its ES modules).

## Layout

- `game/index.html` — the page; `game/src/main.js` — boot and the game loop
- `game/src/world.js` — rounds, tiles, clock, sparks, streaks, score
- `game/src/words.js` — the 36-clue compound word bank
- `game/src/render.js` — canvas drawing and click hit-testing
- `game/src/input.js` — keyboard and pointer input
- `game/src/shots.js` — the staged start / play / end scenes (`?shot=start|play|end`)
- `game/src/config.js`, `game/src/random.js` — tuning, palette, seeded RNG
- `main.ts` — hands `game/` and `screenshots/` in with a dossier (`MAKEFUN_OUTPUT_DIR=out node main.ts`)
- `screenshots/` — start, play and end renders of the game's own code

## Licence

MIT, see LICENSE.
