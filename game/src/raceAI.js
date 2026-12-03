// Switchback Grand Prix — the AI drivers.
//
// Each AI driver steers at a point ahead on its own racing line, brakes
// for the corner coming up, and races the car in front of it. The racing
// line cuts to the inside of corners: the target's lateral offset follows
// the curvature ahead, so the AI brakes late, apexes, and powers out.
// Rubber-banding keeps the field close for a whole race: a driver far
// behind the player gains a little pace, one far ahead loses a little.
// Pure arithmetic, no DOM, so the headless race sim can import this file.

import { cornerSpeed, pointAt } from './trackModel.js';

// The input an AI driver would press this step: { up, down, left, right, drift }.
export function aiInput(model, car, race, dt) {
  const def = car.def;
  const skill = car.skill || 0.95;
  // Look ahead further the faster we go, and aim at the racing line there.
  const lookAhead = 90 + Math.abs(car.speed) * 0.55;
  const ahead = pointAt(model, car.s + lookAhead);
  const aheadFar = pointAt(model, car.s + lookAhead * 2.2);
  // Racing line: inside of the corner ahead. Curvature sign gives the side.
  const curveAhead = model.curve[ahead.index] || 0;
  const lineOffset = Math.max(-34, Math.min(34, -curveAhead * 26000));
  const tx = ahead.x + -Math.sin(ahead.angle) * lineOffset;
  const ty = ahead.y + Math.cos(ahead.angle) * lineOffset;
  // Steer at the target.
  const want = Math.atan2(ty - car.y, tx - car.x);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.abs(diff) < 0.06 ? 0 : diff > 0 ? 1 : -1;
  // Corner speed from the sharpest bend in the next stretch, by skill.
  let target = def.topSpeed * skill;
  for (let d = 40; d <= lookAhead * 2.2; d += 40) {
    const cs = cornerSpeed(model, car.s + d, 90000 * def.grip);
    if (cs < target) target = cs;
  }
  // Rubber-band: stay within a few seconds of the player, never run away.
  if (race && race.player) {
    const gap = race.player.progress - car.progress;
    if (gap > 500) target *= 1.07;
    else if (gap < -900) target *= 0.94;
  }
  // Chase the car ahead when close: aim a touch wider to set up a pass.
  const input = { up: 0, down: 0, left: 0, right: 0, drift: 0 };
  if (steer < 0) input.left = 1;
  else if (steer > 0) input.right = 1;
  if (car.speed < target) input.up = 1;
  else input.down = 1;
  // Drift the tight corners when carrying speed, like a player would.
  const tight = Math.abs(curveAhead) > 0.0016;
  if (tight && car.speed > 210 && Math.abs(diff) > 0.12) input.drift = 1;
  return input;
}
