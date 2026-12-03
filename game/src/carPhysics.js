// Switchback Grand Prix — car physics.
//
// A car is a point on the track with a heading and a speed. The model is
// arcade, not simulation: throttle builds speed, steering turns harder the
// slower you go, holding drift slides the tail out and charges boost, and
// leaving the asphalt drags you down. Lap counting watches the start line:
// a lap counts only after the car has passed three quarters of the loop,
// so cutting the line backwards never laps. Pure arithmetic, no DOM, so the
// headless race sim can import this file in Node.

import { BRAKE, REVERSE_MAX, STEER_RATE, DRIFT_STEER, DRIFT_CHARGE, BOOST_TIME, BOOST_ACCEL, OFFTRACK_DRAG, GRIP_CURVE } from './config.js';
import { nearestOnTrack, pointAt, wrapDistance } from './trackModel.js';

// A fresh car on the grid. s is its distance along the loop, offset its
// lateral place on the road (negative is left of the direction of travel).
export function createCar(def, name, number, human) {
  return {
    def, name, number, human: !!human,
    x: 0, y: 0, angle: 0, speed: 0,
    s: 0, hint: 0, offset: 0,
    lap: 1, progress: 0, finished: false, finishTime: 0,
    lapStart: 0, lapTimes: [], bestLap: 0,
    // s0 is where the car was when its distance counting started, so
    // progress (distance + s0) never jumps at the start line. passedHalf
    // remembers whether the car has reached the far side of the loop,
    // so the first start-line crossing off the grid never counts as a lap.
    s0: 0, distance: 0, passedHalf: false,
    drifting: false, boost: 0, boostTimer: 0,
    offTrack: false, steer: 0, throttle: 0,
    gap: 0,
  };
}

// Put a car at distance s with a lateral offset, facing along the road.
export function placeCarAtS(model, car, s, offset, speed, lap) {
  const p = pointAt(model, s);
  const nx = -Math.sin(p.angle);
  const ny = Math.cos(p.angle);
  car.s = wrapDistance(model, s);
  car.hint = p.index;
  car.offset = offset;
  car.x = p.x + nx * offset;
  car.y = p.y + ny * offset;
  car.angle = p.angle;
  car.speed = speed;
  car.lap = lap || 1;
  // Progress base: laps already done plus the position on this lap. The
  // grid sits behind the line, so a lap-1 car starts at total - 58, and
  // progress only ever grows from there.
  car.s0 = (car.lap - 1) * model.totalLength + car.s;
  car.distance = 0;
  car.progress = car.s0;
  car.passedHalf = car.lap > 1 && car.s > model.totalLength / 2;
  car.finished = false;
  car.finishTime = 0;
  car.lapStart = 0;
  car.lapTimes = [];
  car.bestLap = 0;
  car.drifting = false;
  car.boost = 0;
  car.boostTimer = 0;
  car.offTrack = false;
}

// One fixed step. input is { up, down, left, right, drift } as 0/1.
export function stepCar(model, car, input, dt, raceTime) {
  const def = car.def;
  // Steering: full lock at low speed, less as the car goes faster; drift
  // lets the tail step out and the nose turn quicker.
  const steerAuthority = Math.min(1, Math.abs(car.speed) / 120 + 0.25);
  const steerRate = (car.drifting ? DRIFT_STEER : STEER_RATE) * steerAuthority;
  const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  car.steer = steer;
  if (car.speed > 4 || input.down) {
    car.angle += steer * steerRate * dt * Math.sign(car.speed || 1);
  }
  // Drift: hold the button while turning and the car slides, charging
  // boost; let go and the charge fires as a boost.
  const wantDrift = !!input.drift && Math.abs(car.speed) > 140 && steer !== 0;
  if (wantDrift && !car.drifting) car.drifting = true;
  if (!wantDrift && car.drifting) {
    car.drifting = false;
    if (car.boost > 0.35) car.boostTimer = BOOST_TIME * car.boost;
    car.boost = 0;
  }
  if (car.drifting) {
    car.boost = Math.min(1, car.boost + DRIFT_CHARGE * dt);
    // The slide: the car keeps some of its old heading while the nose turns.
    car.angle += steer * 0.9 * dt;
  }
  // Longitudinal: throttle, brake, reverse, then the boost push.
  if (input.up) car.speed += def.accel * dt;
  if (input.down) {
    car.speed -= (car.speed > 10 ? BRAKE : def.accel * 0.7) * dt;
    if (car.speed < -REVERSE_MAX) car.speed = -REVERSE_MAX;
  }
  if (car.boostTimer > 0) {
    car.boostTimer -= dt;
    car.speed += BOOST_ACCEL * dt;
  }
  // Rolling drag and the corner tax: grip decides how much speed a bend costs.
  const cornerC = Math.abs(model.curve[car.hint] || 0);
  const top = def.topSpeed * def.grip * (cornerC > 0.001 ? Math.min(1, Math.sqrt(GRIP_CURVE * 0.0009 / cornerC) / 30 + 0.72) : 1);
  const drag = car.offTrack ? OFFTRACK_DRAG : 0.12;
  car.speed -= car.speed * drag * dt;
  if (car.speed > top) car.speed = Math.max(top, car.speed - 320 * dt);
  if (!input.up && !input.down && car.speed > 0) car.speed = Math.max(0, car.speed - 26 * dt);
  if (!input.up && !input.down && car.speed < 0) car.speed = Math.min(0, car.speed + 26 * dt);
  // Integrate along the heading, then re-anchor to the centreline.
  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;
  const near = nearestOnTrack(model, car.x, car.y, car.hint);
  car.hint = near.index;
  car.offTrack = near.dist > model.roadHalf + 6;
  if (car.offTrack) car.speed *= 1 - 0.55 * dt;
  // Lap counting by line crossings, gated on having reached the far side:
  // the grid sits behind the line, so the first crossing off the grid is
  // the start of lap 1, not the end of it. Progress never jumps, because
  // it is distance driven plus the placement base.
  const prevS = car.s;
  car.s = near.s;
  let ds = car.s - prevS;
  if (ds > model.totalLength / 2) ds -= model.totalLength;
  if (ds < -model.totalLength / 2) ds += model.totalLength;
  car.distance += ds;
  car.progress = car.distance + car.s0;
  if (prevS < model.totalLength / 2 && car.s >= model.totalLength / 2) car.passedHalf = true;
  if (prevS > model.totalLength * 0.75 && car.s < model.totalLength * 0.25 && car.passedHalf && !car.finished) {
    const lapTime = raceTime - car.lapStart;
    car.lapTimes.push(lapTime);
    if (!car.bestLap || lapTime < car.bestLap) car.bestLap = lapTime;
    car.lap += 1;
    car.lapStart = raceTime;
    car.passedHalf = false;
    if (car.lap > 3) {
      car.finished = true;
      car.finishTime = raceTime;
    }
  }
  return near;
}

// Keep cars from driving through each other: a soft push-apart on overlap.
export function separateCars(cars) {
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      const min = 30;
      if (d2 > 0.01 && d2 < min * min) {
        const d = Math.sqrt(d2);
        const push = (min - d) / 2;
        const ux = dx / d;
        const uy = dy / d;
        a.x -= ux * push;
        a.y -= uy * push;
        b.x += ux * push;
        b.y += uy * push;
        const avg = (a.speed + b.speed) / 2;
        a.speed = avg;
        b.speed = avg;
      }
    }
  }
}
