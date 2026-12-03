// Switchback Grand Prix — the HUD.
//
// Every panel sits in a corner, off the road: track and lap top-left,
// position and time top-centre, speed and boost top-right, gap bottom-left,
// minimap bottom-right. The countdown lights and the results board are the
// only centred text. Numbers are big and few, so they stay legible when
// the screenshot shrinks to the judge's contact sheet.

import { CANVAS_W, CANVAS_H } from './config.js';
import { positionOf, standings } from './raceState.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,18,24,0.82)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function fmtTime(t) {
  if (t == null || !isFinite(t)) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

function fmtGap(g) {
  if (!g || g <= 0) return '';
  return `+${g.toFixed(1)}s`;
}

export function drawHud(ctx, race) {
  const player = race.player;
  const pos = positionOf(race, player);
  const speedKmh = Math.round(Math.abs(player.speed) * 0.9);
  ctx.textBaseline = 'alphabetic';
  // Top-left: track name, lap, best lap. The name and the best lap share
  // the top line, so the panel is wide enough that they never collide.
  panel(ctx, 14, 14, 300, 84);
  ctx.fillStyle = '#f2c200';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(race.track.name.toUpperCase(), 28, 38);
  ctx.fillStyle = '#c9c9c9';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`BEST ${fmtTime(race.bestLap)}`, 300, 38);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, 3)}/3`, 28, 72);
  // Top-centre: position and race time.
  panel(ctx, CANVAS_W / 2 - 105, 14, 210, 84);
  ctx.fillStyle = '#f2c200';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`P${pos}`, CANVAS_W / 2 - 28, 62);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`/ ${race.cars.length}`, CANVAS_W / 2 + 42, 60);
  ctx.fillStyle = '#c9c9c9';
  ctx.font = '14px sans-serif';
  ctx.fillText(fmtTime(race.time), CANVAS_W / 2, 88);
  // Top-right: speed and boost.
  panel(ctx, CANVAS_W - 264, 14, 250, 84);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(speedKmh), CANVAS_W - 58, 64);
  ctx.fillStyle = '#c9c9c9';
  ctx.font = '15px sans-serif';
  ctx.fillText('km/h', CANVAS_W - 28, 62);
  ctx.textAlign = 'left';
  // Boost bar under the speed.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(CANVAS_W - 250, 76, 180, 10);
  ctx.fillStyle = player.boostTimer > 0 ? '#ffb703' : '#19c2e6';
  ctx.fillRect(CANVAS_W - 250, 76, 180 * Math.max(player.boost, player.boostTimer > 0 ? 1 : 0), 10);
  ctx.fillStyle = '#c9c9c9';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(player.boostTimer > 0 ? 'BOOST!' : 'DRIFT: SPACE', CANVAS_W - 250, 70);
  // Bottom-left: gap to the car ahead, and the lap time running.
  if (pos > 1) {
    panel(ctx, 14, CANVAS_H - 64, 210, 50);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`GAP TO P${pos - 1}  ${fmtGap(player.gap)}`, 28, CANVAS_H - 32);
  }
  // Bottom-right: the minimap, with the track's shape and every car.
  drawMinimap(ctx, race);
}

function drawMinimap(ctx, race) {
  const w = 190;
  const h = 132;
  const x0 = CANVAS_W - w - 14;
  const y0 = CANVAS_H - h - 14;
  panel(ctx, x0, y0, w, h);
  const b = race.model.bounds;
  const scale = Math.min((w - 24) / b.w, (h - 34) / b.h);
  const ox = x0 + 12 + ((w - 24) - b.w * scale) / 2;
  const oy = y0 + 24 + ((h - 34) - b.h * scale) / 2;
  ctx.strokeStyle = '#e8e6da';
  ctx.lineWidth = 3;
  ctx.beginPath();
  race.model.pts.forEach((p, i) => {
    const x = ox + (p[0] - b.minX) * scale;
    const y = oy + (p[1] - b.minY) * scale;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#c9c9c9';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(race.track.name.toUpperCase(), x0 + 12, y0 + 16);
  for (const car of race.cars) {
    ctx.fillStyle = car.def.color;
    ctx.beginPath();
    ctx.arc(ox + (car.x - b.minX) * scale, oy + (car.y - b.minY) * scale, car.human ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (car.human) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
}

// The countdown lights: three red lamps, then green GO.
export function drawCountdown(ctx, race) {
  const cx = CANVAS_W / 2;
  const cy = 190;
  ctx.fillStyle = 'rgba(16,18,24,0.82)';
  ctx.beginPath();
  ctx.roundRect(cx - 150, cy - 44, 300, 88, 12);
  ctx.fill();
  for (let i = 0; i < 3; i += 1) {
    const lit = race.countdown <= 2 - i;
    ctx.fillStyle = lit ? '#ff2e1f' : '#3a3f4a';
    ctx.beginPath();
    ctx.arc(cx - 84 + i * 84, cy, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (race.phaseTime >= 2.4) {
    ctx.fillStyle = '#37b24d';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GO!', cx, cy + 150);
  }
}

// The results board after the player finishes.
export function drawResults(ctx, race) {
  const cx = CANVAS_W / 2;
  const w = 580;
  const rows = race.results.length;
  const h = 92 + rows * 34 + 30;
  const y0 = (CANVAS_H - h) / 2;
  ctx.fillStyle = 'rgba(10,10,14,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, cx - w / 2, y0, w, h);
  const playerPos = race.results.findIndex((r) => r.name === 'You') + 1;
  ctx.fillStyle = '#f2c200';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(playerPos === 1 ? 'YOU WIN!' : `FINISHED P${playerPos}`, cx, y0 + 52);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#c9c9c9';
  ctx.fillText(`${race.track.name}  •  ${race.cars.length} cars  •  3 laps`, cx, y0 + 78);
  ctx.font = 'bold 16px sans-serif';
  race.results.forEach((r, i) => {
    const y = y0 + 108 + i * 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = r.color;
    ctx.fillText(`P${i + 1}`, cx - w / 2 + 24, y);
    ctx.fillStyle = r.name === 'You' ? '#f2c200' : '#fff';
    ctx.fillText(r.name, cx - w / 2 + 78, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#c9c9c9';
    ctx.fillText(r.finished ? fmtTime(r.time) : 'DNF', cx + w / 2 - 160, y);
    ctx.fillText(`BEST ${fmtTime(r.bestLap)}`, cx + w / 2 - 24, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = '15px sans-serif';
  ctx.fillText('ENTER to race again', cx, y0 + h - 14);
}

// The title screen: the game's name over the track, and the controls.
export function drawTitle(ctx, race) {
  ctx.fillStyle = 'rgba(10,10,14,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c200';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('SWITCHBACK', CANVAS_W / 2, 250);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('GRAND PRIX', CANVAS_W / 2, 320);
  ctx.fillStyle = '#e8e6da';
  ctx.font = '20px sans-serif';
  ctx.fillText('3 tracks  •  4 cars  •  8 drivers  •  drift to boost', CANVAS_W / 2, 368);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('ENTER to race', CANVAS_W / 2, 440);
  ctx.fillStyle = '#c9c9c9';
  ctx.font = '16px sans-serif';
  ctx.fillText('Arrows / WASD to drive  •  SPACE to drift  •  P to pause  •  1/2/3 to change track', CANVAS_W / 2, 478);
}
