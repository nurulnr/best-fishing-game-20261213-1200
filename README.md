# 🏮 Lanternfin Cove — a day on the water 🎣

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/nurulnr/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/nurulnr/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

An original fishing game for the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
Sixteen casts from dawn to lantern-light: aim, charge, and drop your bobber in
three spots — the reed shallows, the old pier, the deep channel. Ten original
species bite by spot and by hour (ember koi at dawn and dusk, moon trout at
night, and one gilded legend). Read the false nibbles, strike the instant the
bobber dives, then play the tension: reel while the fish rests, ease off while
it runs, because red tension snaps the line and slack shakes the hook free.
Sell your creel at the tackle shop, upgrade rod, bait and line, and bring the
inn 650 coins of fish before the lanterns take over.

## Screenshots

![Title at dusk](screenshots/1-start.jpg)
![A lantern pike runs — tension in the amber](screenshots/2-play.jpg)
![Caught: an ember koi, counted and valued](screenshots/3-catch.jpg)
![Creel log & tackle shop — what the day was worth](screenshots/4-shop.jpg)

## How to play

- **Aim** with the mouse or ↑ / ↓; the dotted arc previews the cast.
- **Cast**: hold SPACE or the mouse button to charge power, release to throw.
- **Spot**: keys 1–3 (Reed Shallows / Old Pier / Deep Channel) or click a tab.
- **Bite**: nibbles dip the bobber; a real bite drags it under with a splash
  and a chime — strike (SPACE / click) inside the window.
- **Fight**: hold to reel, release while the fish runs. Watch the tension
  needle and the distance-to-net bar.
- **Shop & log**: B — sell the creel, buy better rod (forgiving tension),
  bait (rarer fish, faster bites) and line (survives the red zone longer).
- **Day**: 16 casts across dawn, morning, midday, dusk and lantern night.
  Meet the inn's 650-coin goal, then fish another day with your gear kept.
- P pause · M mute · R restart day · H help. Touch works too.

## Tech

Static files, no build step, no network, no libraries. Canvas 2D art drawn
entirely in code (gradient sky and water, parallax hills, lantern-lit dock,
patterned fish), synthesized Web Audio (splashes, reel clicks, catch chimes,
water ambience). Open `game/index.html` in a desktop browser, or serve the
`game/` folder with any static server.

- `game/src/data.js` — species, spots, phases of light, gear, seeded RNG
- `game/src/art.js` — the cove, the fisher, the fish, all hand-drawn in code
- `game/src/audio.js` — synthesized soundscape, zero audio files
- `game/src/main.js` — cast / bite / tension-fight state machine, HUD,
  creel log & shop, day cycle, staged `?shot=` screenshot scenes
- `main.ts` — entrypoint that copies `game/` + `screenshots/` to the output
  and writes the dossier via the vendored `vendor/makefun-game.ts`

MIT licensed. Built for [make.fun](https://make.fun/?ref=1qjw595z&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200).
