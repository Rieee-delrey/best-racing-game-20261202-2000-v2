// Switchback Grand Prix — the track model.
//
// A track is a closed loop of road. Control points go through a Catmull-Rom
// spline, sampled into a dense centreline; the model then answers the three
// questions the physics, the AI and the renderer all ask: where is distance
// s along the track, how sharp is the corner there, and how far is a car
// from the centreline. Everything here is pure arithmetic, no DOM, so the
// headless race sim can import this file in Node.

// Samples per spline segment: 800 points around a ~9,000-unit lap.
const SAMPLES_PER_SEGMENT = 44;

// One Catmull-Rom point on the segment p1 -> p2, with p0 before and p3 after.
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Build the model for a closed loop of control points.
export function buildTrackModel(points, roadHalf) {
  const n = points.length;
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let k = 0; k < SAMPLES_PER_SEGMENT; k += 1) {
      pts.push(catmullRom(p0, p1, p2, p3, k / SAMPLES_PER_SEGMENT));
    }
  }
  const count = pts.length;
  const cum = new Float64Array(count + 1);
  for (let i = 0; i < count; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % count];
    cum[i + 1] = cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const totalLength = cum[count];
  // Curvature per sample, from the turn of the tangent over a short window.
  const curve = new Float64Array(count);
  for (let i = 0; i < count; i += 1) {
    const a = pts[(i - 6 + count) % count];
    const b = pts[(i + 6) % count];
    const a1 = Math.atan2(pts[(i + 1) % count][1] - pts[i][1], pts[(i + 1) % count][0] - pts[i][0]);
    const a0 = Math.atan2(pts[i][1] - pts[(i - 1 + count) % count][1], pts[i][0] - pts[(i - 1 + count) % count][0]);
    let turn = a1 - a0;
    while (turn > Math.PI) turn -= 2 * Math.PI;
    while (turn < -Math.PI) turn += 2 * Math.PI;
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    curve[i] = turn / seg;
  }
  return { pts, cum, count, totalLength, curve, roadHalf, bounds: trackBounds(pts) };
}

function trackBounds(pts) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p[0] < minX) minX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] > maxY) maxY = p[1];
  }
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
}

// Wrap a distance into [0, totalLength).
export function wrapDistance(model, s) {
  let v = s % model.totalLength;
  if (v < 0) v += model.totalLength;
  return v;
}

// Centreline point + heading at distance s. Index by binary search on cum.
export function pointAt(model, s) {
  const d = wrapDistance(model, s);
  let lo = 0;
  let hi = model.count;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (model.cum[mid + 1] < d) lo = mid + 1;
    else hi = mid;
  }
  const i = Math.min(lo, model.count - 1);
  const a = model.pts[i];
  const b = model.pts[(i + 1) % model.count];
  const segLen = model.cum[i + 1] - model.cum[i] || 1;
  const t = Math.max(0, Math.min(1, (d - model.cum[i]) / segLen));
  return {
    x: a[0] + (b[0] - a[0]) * t,
    y: a[1] + (b[1] - a[1]) * t,
    angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
    index: i,
  };
}

// Signed curvature (1/units) at distance s; positive is a left-hander.
export function curvatureAt(model, s) {
  const p = pointAt(model, s);
  return model.curve[p.index];
}

// The fastest a car should take the corner at s, from lateral grip.
export function cornerSpeed(model, s, grip) {
  const c = Math.abs(curvatureAt(model, s));
  if (c < 0.00004) return Infinity;
  return Math.sqrt(grip / c);
}

// Nearest centreline sample to (x, y), searching a window around a hint
// index so a moving car costs a few dozen checks, not the whole loop.
// Returns { s, index, dist, side } where side is +1 left of the direction.
export function nearestOnTrack(model, x, y, hintIndex) {
  const count = model.count;
  const window = 48;
  let best = -1;
  let bestD2 = Infinity;
  const start = hintIndex == null ? 0 : hintIndex;
  const span = hintIndex == null ? count : window * 2 + 1;
  for (let k = 0; k < span; k += 1) {
    const i = hintIndex == null ? k : (((start - window + k) % count) + count) % count;
    const dx = model.pts[i][0] - x;
    const dy = model.pts[i][1] - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = i;
    }
  }
  const p = model.pts[best];
  const q = model.pts[(best + 1) % count];
  const angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
  // Side: cross product of the tangent with (point - centreline).
  const side = Math.sign((x - p[0]) * Math.sin(angle) - (y - p[1]) * Math.cos(angle)) || 1;
  return { s: model.cum[best], index: best, dist: Math.sqrt(bestD2), side };
}

// True when (x, y) sits on the asphalt (inside the road plus a small verge).
export function isOnRoad(model, x, y, hintIndex) {
  return nearestOnTrack(model, x, y, hintIndex).dist <= model.roadHalf + 6;
}
