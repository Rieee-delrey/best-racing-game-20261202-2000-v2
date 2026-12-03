// Switchback Grand Prix — the world renderer.
//
// The track, its scenery and its dressing are painted once per track onto
// an offscreen layer; each frame draws that layer through the camera, then
// the skid marks, the smoke, the cars and the speed lines. The camera
// follows the player with a look-ahead, zoomed close enough that the cars
// read at a glance and the road fills the frame. No text is drawn here:
// the HUD owns every panel, so the road stays clean.

import { CANVAS_W, CANVAS_H, CAMERA_ZOOM } from './config.js';
import { pointAt } from './trackModel.js';

// Car silhouettes: length and width per car, so the four cars read apart
// even in one colour family. The number sits on the roof.
const SILHOUETTES = [
  { len: 34, wid: 18 },
  { len: 37, wid: 17 },
  { len: 32, wid: 20 },
  { len: 36, wid: 16 },
];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const layer = document.createElement('canvas');
  const lctx = layer.getContext('2d');
  let layerTrack = null;

  // Paint the static world once: grass, road, curbs, gantry, scenery.
  function prerenderTrack(track, model, rnd) {
    const b = model.bounds;
    const pad = 260;
    layer.width = Math.ceil(b.w + pad * 2);
    layer.height = Math.ceil(b.h + pad * 2);
    const ox = pad - b.minX;
    const oy = pad - b.minY;
    layerTrack = { ox, oy };
    // Grass, two tones with seeded speckles for texture.
    lctx.fillStyle = track.grass;
    lctx.fillRect(0, 0, layer.width, layer.height);
    lctx.fillStyle = track.grassDark;
    for (let i = 0; i < 2600; i += 1) {
      const x = rnd() * layer.width;
      const y = rnd() * layer.height;
      lctx.fillRect(x, y, 3, 3);
    }
    // The road: dark verge, asphalt, edge lines, centre dashes.
    const path = new Path2D();
    model.pts.forEach((p, i) => {
      if (i === 0) path.moveTo(p[0] + ox, p[1] + oy);
      else path.lineTo(p[0] + ox, p[1] + oy);
    });
    path.closePath();
    lctx.lineJoin = 'round';
    lctx.lineCap = 'round';
    lctx.strokeStyle = '#23262e';
    lctx.lineWidth = track.roadHalf * 2 + 14;
    lctx.stroke(path);
    lctx.strokeStyle = track.asphalt;
    lctx.lineWidth = track.roadHalf * 2;
    lctx.stroke(path);
    lctx.strokeStyle = track.edge;
    lctx.lineWidth = 3;
    lctx.setLineDash([26, 30]);
    lctx.stroke(path);
    lctx.setLineDash([]);
    // Curbs: red/white blocks on the outside of the sharp corners.
    for (let i = 0; i < model.count; i += 12) {
      if (Math.abs(model.curve[i]) < 0.0011) continue;
      const p = model.pts[i];
      const q = model.pts[(i + 4) % model.count];
      const angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
      const side = model.curve[i] > 0 ? -1 : 1;
      const nx = -Math.sin(angle) * side;
      const ny = Math.cos(angle) * side;
      lctx.fillStyle = (Math.floor(i / 12) % 2 === 0) ? track.curbA : track.curbB;
      lctx.save();
      lctx.translate(p[0] + ox + nx * (track.roadHalf + 2), p[1] + oy + ny * (track.roadHalf + 2));
      lctx.rotate(angle);
      lctx.fillRect(-14, -5, 28, 10);
      lctx.restore();
    }
    // Start/finish: a checkered band across the road, and the gantry.
    const sp = pointAt(model, 0);
    const nx = -Math.sin(sp.angle);
    const ny = Math.cos(sp.angle);
    for (let k = -7; k < 7; k += 1) {
      for (let r = 0; r < 2; r += 1) {
        lctx.fillStyle = (k + r) % 2 === 0 ? '#111' : '#f5f2e8';
        lctx.save();
        lctx.translate(sp.x + ox + nx * k * 8, sp.y + oy + ny * k * 8);
        lctx.rotate(sp.angle);
        lctx.fillRect(-4 + r * 8, -4, 8, 8);
        lctx.restore();
      }
    }
    // Boost chevrons painted on the road after the hairpin exits.
    paintChevrons(lctx, model, track, ox, oy, 0.34);
    paintChevrons(lctx, model, track, ox, oy, 0.71);
    // Scenery: grandstands, trees, tyre stacks, by distance along the loop.
    for (const s of track.scenery) {
      const d = s.s * model.totalLength;
      const p = pointAt(model, d);
      const sx = -Math.sin(p.angle) * s.side;
      const sy = Math.cos(p.angle) * s.side;
      const cx = p.x + ox + sx * (track.roadHalf + 120);
      const cy = p.y + oy + sy * (track.roadHalf + 120);
      if (s.kind === 'grandstand') paintGrandstand(lctx, cx, cy, p.angle, s.w || 360, rnd);
      else if (s.kind === 'trees') paintTrees(lctx, cx, cy, s.n || 7, rnd);
      else if (s.kind === 'tyres') paintTyres(lctx, cx, cy, rnd);
    }
  }

  function paintChevrons(c, model, track, ox, oy, frac) {
    const d = frac * model.totalLength;
    for (let k = 0; k < 3; k += 1) {
      const p = pointAt(model, d + k * 46);
      c.save();
      c.translate(p.x + ox, p.y + oy);
      c.rotate(p.angle);
      c.fillStyle = '#19c2e6';
      c.globalAlpha = 0.85;
      c.beginPath();
      c.moveTo(16, -22);
      c.lineTo(30, 0);
      c.lineTo(16, 22);
      c.lineTo(4, 0);
      c.closePath();
      c.fill();
      c.restore();
    }
    c.globalAlpha = 1;
  }

  function paintGrandstand(c, x, y, angle, w, rnd) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = '#2c2f38';
    c.fillRect(-w / 2, -34, w, 68);
    const cols = Math.floor(w / 14);
    for (let r = 0; r < 3; r += 1) {
      for (let i = 0; i < cols; i += 1) {
        c.fillStyle = ['#e63b2e', '#f2c200', '#2e7fe6', '#f2efe4', '#37b24d'][Math.floor(rnd() * 5)];
        c.fillRect(-w / 2 + 6 + i * 14, -26 + r * 20, 9, 13);
      }
    }
    c.restore();
  }

  function paintTrees(c, x, y, n, rnd) {
    for (let i = 0; i < n; i += 1) {
      const tx = x + (rnd() - 0.5) * 260;
      const ty = y + (rnd() - 0.5) * 160;
      c.fillStyle = '#2f6b2a';
      c.beginPath();
      c.arc(tx, ty, 15 + rnd() * 9, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#3f8a35';
      c.beginPath();
      c.arc(tx - 4, ty - 4, 9 + rnd() * 6, 0, Math.PI * 2);
      c.fill();
    }
  }

  function paintTyres(c, x, y, rnd) {
    for (let i = 0; i < 3; i += 1) {
      const tx = x + (rnd() - 0.5) * 60;
      const ty = y + (rnd() - 0.5) * 40;
      c.fillStyle = '#1c1e24';
      c.beginPath();
      c.arc(tx, ty, 13, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#3a3f4a';
      c.beginPath();
      c.arc(tx, ty, 6, 0, Math.PI * 2);
      c.fill();
    }
  }

  function drawCar(car) {
    const sil = SILHOUETTES[car.number % SILHOUETTES.length];
    const ctx2 = ctx;
    ctx2.save();
    ctx2.translate(car.x, car.y);
    ctx2.rotate(car.angle);
    // Shadow.
    ctx2.fillStyle = 'rgba(0,0,0,0.28)';
    ctx2.beginPath();
    ctx2.ellipse(2, 4, sil.len / 2 + 2, sil.wid / 2 + 3, 0, 0, Math.PI * 2);
    ctx2.fill();
    // Body.
    ctx2.fillStyle = car.def.dark;
    roundRect(ctx2, -sil.len / 2 - 1, -sil.wid / 2 - 1, sil.len + 2, sil.wid + 2, 7);
    ctx2.fill();
    ctx2.fillStyle = car.def.color;
    roundRect(ctx2, -sil.len / 2, -sil.wid / 2, sil.len, sil.wid, 6);
    ctx2.fill();
    // Windshield, nose stripe and rear wing.
    ctx2.fillStyle = '#cfe8f5';
    roundRect(ctx2, sil.len * 0.08, -sil.wid / 2 + 3, sil.len * 0.22, sil.wid - 6, 3);
    ctx2.fill();
    ctx2.fillStyle = 'rgba(255,255,255,0.85)';
    ctx2.fillRect(-sil.len / 2 + 2, -2, 7, 4);
    ctx2.fillStyle = car.def.dark;
    ctx2.fillRect(-sil.len / 2 - 2, -sil.wid / 2 - 2, 4, sil.wid + 4);
    // Number on the roof.
    ctx2.fillStyle = '#fff';
    ctx2.beginPath();
    ctx2.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = '#111';
    ctx2.font = 'bold 10px sans-serif';
    ctx2.textAlign = 'center';
    ctx2.textBaseline = 'middle';
    ctx2.fillText(String(car.number), 0, 0.5);
    // Boost flame.
    if (car.boostTimer > 0) {
      ctx2.fillStyle = '#ffb703';
      ctx2.beginPath();
      ctx2.moveTo(-sil.len / 2 - 2, -5);
      ctx2.lineTo(-sil.len / 2 - 16 - Math.random() * 8, 0);
      ctx2.lineTo(-sil.len / 2 - 2, 5);
      ctx2.closePath();
      ctx2.fill();
    }
    ctx2.restore();
    // Player ring, so the eye finds your car in a pack.
    if (car.human) {
      ctx.save();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(car.x, car.y, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // Draw the world for a race. cam is { x, y, zoom } in world units.
  function draw(race, effects, cam) {
    const track = race.track;
    const model = race.model;
    if (!layerTrack) return;
    ctx.fillStyle = race.track.grass;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    // The layer's top-left sits at (minX - pad, minY - pad) in world units.
    ctx.save();
    ctx.translate(CANVAS_W / 2, CANVAS_H / 2);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);
    ctx.drawImage(layer, model.bounds.minX - 260, model.bounds.minY - 260);
    // Skid marks.
    ctx.strokeStyle = 'rgba(20,20,24,0.55)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const s of effects.skids) {
      ctx.globalAlpha = Math.min(1, s.life / 4);
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Smoke.
    for (const p of effects.smoke) {
      ctx.fillStyle = `rgba(235,235,230,${(p.life / p.max) * 0.5})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cars, backmarkers first so the leaders paint over them.
    const order = race.cars.slice().sort((a, b) => a.progress - b.progress);
    for (const car of order) drawCar(car);
    // Speed lines at the screen edge when the player is flat out.
    const player = race.player;
    if (player && Math.abs(player.speed) > 330) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2 + race.time * 0.4;
        const r0 = 300 + (i % 3) * 40;
        const x0 = player.x + Math.cos(a) * r0;
        const y0 = player.y + Math.sin(a) * r0;
        const x1 = player.x + Math.cos(a) * (r0 + 46);
        const y1 = player.y + Math.sin(a) * (r0 + 46);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  return { draw, prerenderTrack };
}
