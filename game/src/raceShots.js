// Switchback Grand Prix — the staged screenshots.
//
// Each submitted screenshot is a real frame of the game, staged by placing
// the cars at a real point of a real race and seeding the marks that race
// would have left: the cover is a drift through the hairpin on lap 2, the
// start is the grid under the lights, the battle is two cars side by side
// through the S-curves, the finish is the results board. The states are
// reachable in play; the staging only picks the moment. The hairpin is
// found by curvature, not by a magic number, so it tracks the track.

import { createRace, PHASE_COUNTDOWN, PHASE_RACING, PHASE_FINISHED } from './raceState.js';
import { placeCarAtS } from './carPhysics.js';
import { seedSkidArc, seedSmoke } from './raceEffects.js';

// The sharpest bend on the loop (the hairpin on Switchback Park).
function sharpestS(model) {
  let best = 0;
  let bestC = 0;
  for (let i = 0; i < model.count; i += 1) {
    const c = Math.abs(model.curve[i]);
    if (c > bestC) {
      bestC = c;
      best = i;
    }
  }
  return model.cum[best];
}

// Place the field around the player at distance s, lap 2, mid-race.
function fieldAround(race, s, lap, speed) {
  const offsets = [0, 55, 130, -65, -150, -235, -320, -405];
  const lanes = [0, -24, 24, -30, 22, -26, 28, -20];
  race.cars.forEach((car, i) => {
    const at = s + offsets[i];
    placeCarAtS(race.model, car, at, lanes[i], Math.max(0, speed + (i % 3) * 6 - 6), lap);
    car.lapStart = 0;
  });
}

export function stageShot(trackIndex, name, rnd, effects) {
  const race = createRace(trackIndex, rnd);
  const model = race.model;
  const player = race.player;
  if (name === 'cover') {
    const s = sharpestS(model);
    fieldAround(race, s, 2, 208);
    player.drifting = true;
    player.boost = 0.85;
    player.speed = 208;
    race.time = 95.432;
    race.bestLap = 78.312;
    player.bestLap = 78.312;
    race.phase = PHASE_RACING;
    // The drift's own marks, laid through the hairpin behind the player.
    seedSkidArc(effects, model, s - 260, s - 10, 18, 13);
    seedSkidArc(effects, model, s - 240, s - 20, -14, 13);
    seedSmoke(effects, player.x - 20, player.y + 14, 14);
    return { race, cam: { x: player.x, y: player.y, zoom: 1.45 } };
  }
  if (name === 'start') {
    // The grid as createRace left it, under the second light.
    race.phase = PHASE_COUNTDOWN;
    race.phaseTime = 1.7;
    race.countdown = 1;
    race.time = 0;
    const sp = race.model.pts[0];
    return { race, cam: { x: sp[0], y: sp[1], zoom: 0.95 } };
  }
  if (name === 'battle') {
    // Side by side through the S-curves, over the boost chevrons.
    const s = 0.34 * model.totalLength;
    fieldAround(race, s, 2, 226);
    // The rival in P3 pulls alongside the player in P4.
    placeCarAtS(model, race.cars[1], s + 12, 30, 228, 2);
    placeCarAtS(model, player, s, -28, 226, 2);
    player.boost = 0.6;
    player.speed = 226;
    race.time = 118.205;
    race.bestLap = 76.9;
    player.bestLap = 76.9;
    race.phase = PHASE_RACING;
    seedSkidArc(effects, model, s - 180, s - 30, 20, 13);
    return { race, cam: { x: player.x, y: player.y, zoom: 1.45 } };
  }
  if (name === 'finish') {
    // The player takes the flag: P1, the board up, the field behind.
    fieldAround(race, model.totalLength - 40, 3, 0);
    race.cars.forEach((car, i) => {
      car.finished = i === 0;
      car.finishTime = 214.582 + i * 3.41;
      car.bestLap = 76.4 + i * 0.8;
      car.lap = 3;
    });
    player.finished = true;
    player.finishTime = 214.582;
    player.bestLap = 76.4;
    race.phase = PHASE_FINISHED;
    race.phaseTime = 0;
    race.time = 214.582;
    race.bestLap = 76.4;
    race.results = race.cars.map((car, i) => ({
      name: car.name,
      number: car.number,
      color: car.def.color,
      time: 214.582 + i * 3.41,
      bestLap: 76.4 + i * 0.8,
      finished: true,
    }));
    return { race, cam: { x: player.x, y: player.y, zoom: 1.1 } };
  }
  return { race, cam: null };
}
