// Switchback Grand Prix — the marks a race leaves behind.
//
// Skid marks where tyres slid, smoke where they spun, and nothing else:
// the renderer draws these from the race state, so a drift reads without
// sound and a corner shows where cars braked. Marks fade; smoke rises and
// thins. All state lives here so a staged screenshot can seed it by hand.

export function createEffects() {
  return { skids: [], smoke: [], sparks: [] };
}

// Watch one car's step and leave marks for it: drifting or hard cornering
// at speed lays rubber; drifting or off-track throws smoke.
export function observeEffects(fx, car, before, input, dt) {
  const sliding = car.drifting || (Math.abs(car.steer) > 0 && Math.abs(car.speed) > 300);
  if (sliding && Math.abs(car.speed) > 120) {
    const rear = 14;
    const bx = car.x - Math.cos(car.angle) * rear;
    const by = car.y - Math.sin(car.angle) * rear;
    const px = before.x - Math.cos(before.angle) * rear;
    const py = before.y - Math.sin(before.angle) * rear;
    if (Math.hypot(bx - px, by - py) > 2) {
      fx.skids.push({ x1: px, y1: py, x2: bx, y2: by, life: 9 });
      if (fx.skids.length > 420) fx.skids.shift();
    }
    if (car.drifting && Math.random() < 0.55) {
      fx.smoke.push({
        x: bx, y: by,
        vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24 - 8,
        life: 0.9, max: 0.9, size: 7 + Math.random() * 9,
      });
    }
  }
  if (car.offTrack && Math.abs(car.speed) > 90 && Math.random() < 0.4) {
    fx.smoke.push({
      x: car.x, y: car.y,
      vx: (Math.random() - 0.5) * 30, vy: -14 - Math.random() * 10,
      life: 0.7, max: 0.7, size: 6 + Math.random() * 8,
    });
  }
  if (fx.smoke.length > 260) fx.smoke.splice(0, fx.smoke.length - 260);
}

// Age everything one step.
export function stepEffects(fx, dt) {
  for (let i = fx.skids.length - 1; i >= 0; i -= 1) {
    fx.skids[i].life -= dt;
    if (fx.skids[i].life <= 0) fx.skids.splice(i, 1);
  }
  for (let i = fx.smoke.length - 1; i >= 0; i -= 1) {
    const p = fx.smoke[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.size += 14 * dt;
    if (p.life <= 0) fx.smoke.splice(i, 1);
  }
}

// Seed a drift's skid arc by hand, for a staged screenshot: a curve of
// marks following the racing line through a corner at distance s.
export function seedSkidArc(fx, model, sStart, sEnd, offset, step) {
  let prev = null;
  for (let s = sStart; s <= sEnd; s += step || 14) {
    const p = model.pts[Math.floor(((s % model.totalLength) / model.totalLength) * model.count) % model.count];
    const q = model.pts[(Math.floor(((s % model.totalLength) / model.totalLength) * model.count) + 1) % model.count];
    const angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const x = p[0] + -Math.sin(angle) * offset;
    const y = p[1] + Math.cos(angle) * offset;
    if (prev) fx.skids.push({ x1: prev[0], y1: prev[1], x2: x, y2: y, life: 9 });
    prev = [x, y];
  }
}

// Seed a puff of smoke at a point, for a staged screenshot.
export function seedSmoke(fx, x, y, n) {
  for (let i = 0; i < n; i += 1) {
    fx.smoke.push({
      x: x + (Math.random() - 0.5) * 36,
      y: y + (Math.random() - 0.5) * 26,
      vx: (Math.random() - 0.5) * 18, vy: -6 - Math.random() * 8,
      life: 0.5 + Math.random() * 0.4, max: 0.9, size: 8 + Math.random() * 12,
    });
  }
}
