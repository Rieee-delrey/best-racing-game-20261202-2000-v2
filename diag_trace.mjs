// Trace one AI car (Mara, track 1) around the freeze: what the AI sees.
import { createRandom } from './game/src/random.js';
import { createRace, stepRace } from './game/src/raceState.js';
import { aiInput } from './game/src/raceAI.js';
import { pointAt } from './game/src/trackModel.js';

const STEP = 1 / 60;
const race = createRace(1, createRandom(1001));
const mara = race.cars[1];
let t = 0;
let lastLog = 0;
while (t < 70) {
  const human = aiInput(race.model, race.player, race, STEP);
  stepRace(race, human, STEP, { observe() {} });
  t += STEP;
  if (t - lastLog >= 0.5 && t > 50) {
    lastLog = t;
    const inp = aiInput(race.model, mara, race, STEP);
    const lookAhead = 90 + Math.abs(mara.speed) * 0.55;
    const tgt = pointAt(race.model, mara.s + lookAhead);
    const want = Math.atan2(tgt.y - mara.y, tgt.x - mara.x);
    let diff = want - mara.angle;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    console.log(`t=${t.toFixed(1)} Mara s=${mara.s.toFixed(0)} x=${mara.x.toFixed(0)} y=${mara.y.toFixed(0)} ang=${mara.angle.toFixed(2)} spd=${mara.speed.toFixed(0)} off=${mara.offTrack} drift=${mara.drifting} tgt=(${tgt.x.toFixed(0)},${tgt.y.toFixed(0)}) diff=${diff.toFixed(2)} in=${JSON.stringify(inp)} lap=${mara.lap} prog=${mara.progress.toFixed(0)}`);
  }
  if (mara.finished) break;
}
console.log('Mara finished:', mara.finished, 'progress:', mara.progress.toFixed(0));
