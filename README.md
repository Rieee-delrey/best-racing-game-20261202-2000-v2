# Switchback Grand Prix

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Rieee-delrey/best-racing-game-20261202-2000-v2/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Rieee-delrey/best-racing-game-20261202-2000-v2/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A top-down 2D arcade racer, built for the [make.fun best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000). Three laps, seven rivals, one switchback.

## The game

You start somewhere in an 8-car grid and fight through the field over 3 laps. Four cars with genuinely different handling (a balanced all-rounder, a straight-line missile, a grip car that launches hard, a drift master), three tracks with different characters (a hairpin-and-S park circuit, a kinked harbour loop, a twisty ridge climb), drift boosts you earn by sliding, boost chevrons painted on the road, off-track drag, skid marks and smoke, rubber-banded rivals that brake for corners and race a line, a live minimap, lap and best-lap times, and a results table when you cross the line.

Everything is drawn in code on a canvas. No images, no audio files, no network calls while playing. The engine hum, the countdown beeps and the skid noise are synthesised in the browser.

## How to play

Open `game/index.html` in a browser, or serve the folder and visit it:

```sh
node serve.ts
# game/ is on http://localhost:8321
```

On the title screen pick a track with 1/2/3, then press Enter to race.

- Arrows or WASD drive, Space drifts (hold it through a corner to fill the boost meter, release it for a boost)
- P pauses, R restarts, Enter races again from the results screen

## Structure

- `game/index.html` — the page and the canvas
- `game/src/main.js` — boot, the fixed-step loop, the screens
- `game/src/config.js` — canvas, cars, tuning numbers
- `game/src/random.js` — the seeded RNG behind the scenery
- `game/src/trackModel.js` — Catmull-Rom track loops and the geometry the rest of the game reads
- `game/src/trackShapes.js` — the three tracks and their scenery
- `game/src/carPhysics.js` — one car, one fixed step: drift, off-track drag, boost, laps
- `game/src/raceAI.js` — rival drivers: racing line, corner-speed braking, rubber band
- `game/src/raceState.js` — countdown, positions, gaps, results
- `game/src/raceEffects.js` — skid marks and smoke
- `game/src/raceRender.js` — the baked track layer, the cars, the camera
- `game/src/raceHud.js` — panels, minimap, countdown lights, results board
- `game/src/raceShots.js` — the four screenshot scenes (`?shot=cover|start|battle|finish&seed=7`)
- `game/src/input.js` — keyboard, with a one-shot action set
- `game/src/audio.js` — synthesised engine, beeps and skid noise
- `main.ts` — copies `game/` and `screenshots/` to the output and writes the dossier
- `screenshots/` — the four entry screenshots, taken headlessly at seed 7

## Screenshots

The four entry shots are `screenshots/1-cover.jpg` (a drift through the Switchback Park hairpin on lap 2), `2-start.jpg` (the grid under the lights), `3-battle.jpg` (two cars side by side through the S-curves), and `4-finish.jpg` (the results table, P1).
