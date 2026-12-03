// Diagnose where AI cars stall: run one AI car per track and log the spots
// where its progress stops growing (speed, s, curvature at the stall).
import { createRandom } from './game/src/random.js';
import { createRace, stepRace } from './game/src/raceState.js';
import { aiInput } from './game/src/raceAI.js';
import { createEffects } from './game/src/raceEffects.js';
import { buildTrackModel } from './game/src/trackModel.js';
import { TRACKS } from './game/src/trackShapes.js';

const STEP = 1 / 60;

for (let track = 0; track < 3; track += 1) {
  const model = buildTrackModel(TRACKS[track].points, TRACKS[track].roadHalf);
  let maxC = 0;
  let maxS = 0;
  for (let i = 0; i < model.count; i += 1) {
    if (Math.abs(model.curve[i]) > maxC) {
      maxC = Math.abs(model.curve[i]);
      maxS = model.cum[i];
    }
  }
  console.log(`track ${track}: length ${model.totalLength.toFixed(0)}, max curvature ${maxC.toFixed(5)} (min radius ${(1 / maxC).toFixed(0)}) at s=${maxS.toFixed(0)} (${(maxS / model.totalLength * 100).toFixed(1)}%)`);
  const race = createRace(track, createRandom(1000 + track));
  const effects = createEffects();
  let t = 0;
  let lastProgress = 0;
  let stallSince = 0;
  const stalls = [];
  while (t < 200) {
    const human = aiInput(race.model, race.player, race, STEP);
    stepRace(race, human, STEP, { observe() {} });
    t += STEP;
    const p = race.player.progress;
    if (p - lastProgress < 0.5) {
      if (stallSince === 0) stallSince = t;
      if (t - stallSince > 3 && stalls.length < 3) {
        stalls.push({ t: t.toFixed(1), s: race.player.s.toFixed(0), speed: race.player.speed.toFixed(0), curve: (race.model.curve[race.player.hint] || 0).toFixed(5), x: race.player.x.toFixed(0), y: race.player.y.toFixed(0) });
        stallSince = -999;
      }
    } else {
      stallSince = 0;
    }
    lastProgress = p;
    if (race.player.finished) break;
  }
  console.log(`  player finished: ${race.player.finished}, time ${t.toFixed(1)}s, stalls:`, JSON.stringify(stalls));
}
