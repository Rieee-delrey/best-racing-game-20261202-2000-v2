// Find where each AI car stalls: log every car's s/speed each second and
// report the cars whose progress freezes, with their position.
import { createRandom } from './game/src/random.js';
import { createRace, stepRace } from './game/src/raceState.js';
import { aiInput } from './game/src/raceAI.js';
import { createEffects } from './game/src/raceEffects.js';

const STEP = 1 / 60;
for (let track = 0; track < 3; track += 1) {
  const race = createRace(track, createRandom(1000 + track));
  const effects = createEffects();
  const last = new Map();
  const frozen = new Map();
  let t = 0;
  while (t < 120) {
    const human = aiInput(race.model, race.player, race, STEP);
    stepRace(race, human, STEP, { observe() {} });
    t += STEP;
    for (const car of race.cars) {
      const prev = last.get(car.name) || 0;
      if (car.progress - prev < 1 && !car.finished) {
        frozen.set(car.name, (frozen.get(car.name) || 0) + STEP);
      } else {
        frozen.set(car.name, 0);
      }
      last.set(car.name, car.progress);
      if ((frozen.get(car.name) || 0) > 5) {
        console.log(`track ${track} ${car.name}: FROZEN at t=${t.toFixed(0)} s=${car.s.toFixed(0)}/${race.model.totalLength.toFixed(0)} speed=${car.speed.toFixed(0)} x=${car.x.toFixed(0)} y=${car.y.toFixed(0)} hint=${car.hint} offTrack=${car.offTrack} angle=${car.angle.toFixed(2)}`);
        frozen.set(car.name, -9999);
      }
    }
    if (race.cars.every((c) => c.finished)) break;
  }
  console.log(`track ${track}: done t=${t.toFixed(0)}, finished ${race.cars.filter((c) => c.finished).length}/8`);
}
