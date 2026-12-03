// Switchback Grand Prix — the race itself.
//
// A race holds the track, the eight cars, the clock and the standings.
// Phases: countdown (lights), racing, finished (results). Positions come
// from total progress (laps then distance), gaps from the car ahead, and
// lap times from the start-line crossings the physics already counts.
// The human player is always cars[0]; the AI drives the other seven.

import { CARS, DRIVERS, LAPS } from './config.js';
import { buildTrackModel, pointAt } from './trackModel.js';
import { TRACKS } from './trackShapes.js';
import { createCar, placeCarAtS, separateCars, stepCar } from './carPhysics.js';
import { aiInput } from './raceAI.js';

export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACING = 'racing';
export const PHASE_FINISHED = 'finished';

// Grid slots: two columns behind the start line, 46 units apart.
function gridSlot(i) {
  const row = Math.floor(i / 2);
  const col = i % 2;
  return { s: -58 - row * 46, offset: col === 0 ? -26 : 26 };
}

export function createRace(trackIndex, rnd) {
  const track = TRACKS[trackIndex % TRACKS.length];
  const model = buildTrackModel(track.points, track.roadHalf);
  const cars = DRIVERS.map((d, i) => {
    const car = createCar(CARS[d.car], d.name, i + 1, d.human);
    car.skill = d.skill;
    return car;
  });
  // Grid order is the driver list shuffled, so the player rarely starts P1.
  const order = [0, 1, 2, 3, 4, 5, 6, 7];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }
  cars.forEach((car, gridPos) => {
    const slot = gridSlot(order.indexOf(gridPos));
    const s = model.totalLength + slot.s;
    placeCarAtS(model, car, s, slot.offset, 0, 1);
    car.lapStart = 0;
  });
  return {
    track, model, cars,
    player: cars[0],
    phase: PHASE_COUNTDOWN,
    phaseTime: 0,
    time: 0,
    countdown: 3,
    playerFinishedAt: 0,
    results: [],
    bestLap: 0,
  };
}

// Standings: most progress first; finished cars keep their finish order.
export function standings(race) {
  const done = race.cars.filter((c) => c.finished).sort((a, b) => a.finishTime - b.finishTime);
  const racing = race.cars.filter((c) => !c.finished).sort((a, b) => b.progress - a.progress);
  return done.concat(racing);
}

export function positionOf(race, car) {
  return standings(race).indexOf(car) + 1;
}

// Gap in seconds to the car ahead, from progress and speed.
export function gapToAhead(race, car) {
  const order = standings(race);
  const i = order.indexOf(car);
  if (i <= 0) return 0;
  const ahead = order[i - 1];
  const dist = ahead.progress - car.progress;
  const speed = Math.max(60, car.speed);
  return dist / speed;
}

// One fixed step. humanInput is the player's keys; the AI drives the rest.
// Returns true while the race is live.
export function stepRace(race, humanInput, dt, effects) {
  race.time += dt;
  race.phaseTime += dt;
  if (race.phase === PHASE_COUNTDOWN) {
    race.countdown = 3 - Math.floor(race.phaseTime / 0.8);
    if (race.phaseTime >= 2.4) {
      race.phase = PHASE_RACING;
      race.phaseTime = 0;
      race.cars.forEach((c) => { c.lapStart = race.time; });
    }
    return true;
  }
  if (race.phase === PHASE_FINISHED) return false;
  // The player drives; the AI drives the rest. Nobody moves before GO.
  race.cars.forEach((car) => {
    const input = car.human ? humanInput : aiInput(race.model, car, race, dt);
    const before = { x: car.x, y: car.y, angle: car.angle };
    stepCar(race.model, car, input, dt, race.time);
    if (effects) effects.observe(car, before, input, dt);
  });
  separateCars(race.cars);
  // Positions, gaps and the best lap for the HUD.
  const order = standings(race);
  order.forEach((car, i) => {
    car.position = i + 1;
    car.gap = i === 0 ? 0 : gapToAhead(race, car);
  });
  // A stuck car gets put back on the road: once a second, check whether
  // each car gained any ground; one that has not in 3 seconds (wedged in
  // a hairpin, spun around, or shoved off the line) is re-placed on the
  // centreline at its own distance, facing along the road, at half speed.
  // A slow car still gains 20+ units a second, so this never fires on one.
  race.cars.forEach((car) => {
    if (car.finished) return;
    car.watchTime = (car.watchTime || 0) + dt;
    if (car.watchTime >= 1) {
      const gained = car.progress - (car.watchProgress ?? car.progress);
      if (gained > 20) {
        car.stuckTime = 0;
      } else {
        car.stuckTime = (car.stuckTime || 0) + car.watchTime;
        if (car.stuckTime > 3) {
          const p = pointAt(race.model, car.s);
          car.x = p.x;
          car.y = p.y;
          car.angle = p.angle;
          car.speed = Math.max(40, car.speed * 0.5);
          car.stuckTime = 0;
        }
      }
      car.watchProgress = car.progress;
      car.watchTime = 0;
    }
  });
  race.bestLap = 0;
  race.cars.forEach((c) => {
    if (c.bestLap && (!race.bestLap || c.bestLap < race.bestLap)) race.bestLap = c.bestLap;
  });
  // The player crossing the line does not stop the race: the field keeps
  // racing behind them so the results board fills in. The race ends when
  // every car is home, or 25 s after the player finished (stragglers DNF).
  if (race.player.finished && !race.playerFinishedAt) race.playerFinishedAt = race.time;
  if (race.player.finished) {
    race.results = order.map((car) => ({
      name: car.name,
      number: car.number,
      color: car.def.color,
      time: car.finished ? car.finishTime : 0,
      bestLap: car.bestLap,
      finished: car.finished,
    }));
  }
  if (race.cars.every((c) => c.finished) || (race.playerFinishedAt && race.time - race.playerFinishedAt > 25)) {
    if (race.phase !== PHASE_FINISHED) {
      race.phase = PHASE_FINISHED;
      race.phaseTime = 0;
    }
  }
  return true;
}

// The start line point, for the gantry and the grid.
export function startPoint(race) {
  return pointAt(race.model, 0);
}
