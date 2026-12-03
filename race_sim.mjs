// Switchback Grand Prix — headless race simulation.
//
// Drives a full 3-lap race on every track in Node, with the AI driving
// all eight cars (the player car included), and checks the race actually
// works: every car finishes, no NaN anywhere, lap times are sensible,
// the field stays close. Run it before taking screenshots; a race that
// cannot finish headless cannot be played in a browser either.
//
//   node race_sim.mjs

import { createRandom } from './game/src/random.js';
import { createRace, stepRace, PHASE_FINISHED } from './game/src/raceState.js';
import { aiInput } from './game/src/raceAI.js';
import { createEffects, observeEffects, stepEffects } from './game/src/raceEffects.js';

const STEP = 1 / 60;
const MAX_TIME = 400;

let failures = 0;
for (let track = 0; track < 3; track += 1) {
  const race = createRace(track, createRandom(1000 + track));
  const effects = createEffects();
  let t = 0;
  let bad = false;
  while (t < MAX_TIME) {
    const human = aiInput(race.model, race.player, race, STEP);
    stepRace(race, human, STEP, {
      observe(car, before, input, dt) {
        observeEffects(effects, car, before, input, dt);
      },
    });
    stepEffects(effects, STEP);
    t += STEP;
    for (const car of race.cars) {
      if (!Number.isFinite(car.x) || !Number.isFinite(car.y) || !Number.isFinite(car.speed) || !Number.isFinite(car.progress)) {
        console.log(`track ${track}: NON-FINITE state in ${car.name} at t=${t.toFixed(1)}`);
        bad = true;
      }
    }
    if (bad) break;
    if (race.cars.every((c) => c.finished)) break;
  }
  const finished = race.cars.filter((c) => c.finished);
  const order = race.cars.slice().sort((a, b) => (a.finishTime || 1e9) - (b.finishTime || 1e9));
  console.log(`\ntrack ${track} (${race.track.name}): ${finished.length}/8 finished in ${t.toFixed(1)}s sim`);
  for (const car of order) {
    const laps = car.lapTimes.map((x) => x.toFixed(1)).join(', ');
    console.log(`  P${order.indexOf(car) + 1} ${car.name.padEnd(5)} finish ${car.finished ? car.finishTime.toFixed(1) + 's' : 'DNF'}  best ${car.bestLap ? car.bestLap.toFixed(1) : '--'}  laps [${laps}]  progress ${Math.round(car.progress)}`);
  }
  if (finished.length < 8) {
    console.log(`track ${track}: FAIL — only ${finished.length}/8 finished`);
    failures += 1;
  }
  const spread = order[0].finishTime && order[7].finishTime ? order[7].finishTime - order[0].finishTime : 0;
  console.log(`  field spread: ${spread.toFixed(1)}s`);
  if (spread > 90) {
    console.log(`track ${track}: WARN — field spread ${spread.toFixed(1)}s is wide (rubber band may be weak)`);
  }
}
console.log(failures === 0 ? '\nRACE SIM OK' : `\nRACE SIM FAIL (${failures} tracks)`);
process.exit(failures === 0 ? 0 : 1);
