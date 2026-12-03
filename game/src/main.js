// Switchback Grand Prix — the game itself.
//
// Boot, the fixed-step loop, the screens (title, race, paused) and the
// staged screenshots. The URL decides the mode: ?shot=cover|start|battle|
// finish stages a screenshot and stops, ?track=0|1|2 picks the track,
// ?seed=N seeds the race. Otherwise it is the title screen, and ENTER
// starts the race. The camera follows the player with a look-ahead; the
// title camera fits the whole track on screen.

import { CANVAS_W, CANVAS_H, STEP, CAMERA_ZOOM, DEFAULT_TRACK } from './config.js';
import { createRandom } from './random.js';
import { TRACKS } from './trackShapes.js';
import { createRace, stepRace, PHASE_COUNTDOWN, PHASE_RACING, PHASE_FINISHED } from './raceState.js';
import { createEffects, observeEffects, stepEffects } from './raceEffects.js';
import { createRenderer } from './raceRender.js';
import { drawHud, drawCountdown, drawResults, drawTitle } from './raceHud.js';
import { stageShot } from './raceShots.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';

const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;
const shotName = params.get('shot');
const trackParam = parseInt(params.get('track') || String(DEFAULT_TRACK), 10);
const startTrack = Number.isFinite(trackParam) && trackParam >= 0 && trackParam < TRACKS.length ? trackParam : DEFAULT_TRACK;

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = createRenderer(canvas);
const ctx = canvas.getContext('2d');
const input = createInput();
const audio = createAudio();
const effects = createEffects();

let screen = 'title';
let trackIndex = startTrack;
let race = null;
let cam = { x: 0, y: 0, zoom: CAMERA_ZOOM };
let shotCam = null;
let beeped = 0;

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
  document.title = `Switchback Grand Prix — ${text}`;
}

// A fresh race on a track, with its static layer painted.
function newRace(index) {
  const rnd = createRandom(seed * 31 + index * 7 + 1);
  const r = createRace(index, rnd);
  renderer.prerenderTrack(r.track, r.model, createRandom(seed + index));
  return r;
}

// The title camera fits the whole track; the race camera chases the player.
function updateCamera() {
  if (shotCam) {
    cam.x = shotCam.x;
    cam.y = shotCam.y;
    cam.zoom = shotCam.zoom;
    return;
  }
  if (!race) return;
  if (screen === 'title') {
    const b = race.model.bounds;
    const zoom = Math.min(CANVAS_W / (b.w + 120), CANVAS_H / (b.h + 120));
    cam.x = b.minX + b.w / 2;
    cam.y = b.minY + b.h / 2;
    cam.zoom = zoom;
    return;
  }
  const p = race.player;
  const tx = p.x + Math.cos(p.angle) * 60;
  const ty = p.y + Math.sin(p.angle) * 60;
  cam.x += (tx - cam.x) * 0.12;
  cam.y += (ty - cam.y) * 0.12;
  cam.zoom = CAMERA_ZOOM;
}

function draw() {
  if (!race) return;
  updateCamera();
  renderer.draw(race, effects, cam);
  if (screen === 'title') {
    drawTitle(ctx, race);
  } else if (race.phase === PHASE_COUNTDOWN) {
    drawHud(ctx, race);
    drawCountdown(ctx, race);
  } else if (race.player.finished) {
    drawHud(ctx, race);
    drawResults(ctx, race);
  } else {
    drawHud(ctx, race);
  }
  if (screen === 'paused') {
    ctx.fillStyle = 'rgba(10,10,14,0.6)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', CANVAS_W / 2, CANVAS_H / 2);
    ctx.font = '18px sans-serif';
    ctx.fillText('P to resume  •  R to restart', CANVAS_W / 2, CANVAS_H / 2 + 40);
  }
}

function step(dt) {
  if (!race || screen !== 'race') return;
  if (race.phase === PHASE_RACING || race.phase === PHASE_COUNTDOWN) {
    const before = race.cars.map((c) => ({ x: c.x, y: c.y, angle: c.angle }));
    stepRace(race, input.read(), dt, {
      observe(car, b, inp, d) {
        observeEffects(effects, car, b, inp, d);
      },
    });
    stepEffects(effects, dt);
    const p = race.player;
    audio.setSpeed(p.speed, p.drifting);
    if (race.phase === PHASE_COUNTDOWN && race.countdown !== beeped) {
      beeped = race.countdown;
      audio.beep(false);
    }
    if (race.phase === PHASE_RACING && beeped !== 99) {
      beeped = 99;
      audio.beep(true);
    }
    setStatus(`Racing ${race.track.name} — LAP ${Math.min(p.lap, 3)}/3, P${p.position || '?'} of 8, ${Math.round(Math.abs(p.speed) * 0.9)} km/h`);
  }
}

function handleActions() {
  for (const a of input.drainActions()) {
    audio.unlock();
    if (a === 'confirm') {
      if (screen === 'title') {
        screen = 'race';
        race = newRace(trackIndex);
        cam.x = race.player.x;
        cam.y = race.player.y;
        beeped = 0;
        setStatus(`Racing ${race.track.name} — countdown`);
      } else if (race && race.player.finished) {
        screen = 'race';
        race = newRace(trackIndex);
        cam.x = race.player.x;
        cam.y = race.player.y;
        beeped = 0;
      }
    } else if (a === 'pause') {
      if (screen === 'race') screen = 'paused';
      else if (screen === 'paused') screen = 'race';
    } else if (a === 'restart') {
      if (screen === 'race' || screen === 'paused') {
        screen = 'race';
        race = newRace(trackIndex);
        cam.x = race.player.x;
        cam.y = race.player.y;
        beeped = 0;
      }
    } else if (a === 'track0' || a === 'track1' || a === 'track2') {
      const idx = parseInt(a.slice(-1), 10);
      if (screen === 'title' && idx !== trackIndex) {
        trackIndex = idx;
        race = newRace(trackIndex);
        setStatus(`Switchback Grand Prix — ${race.track.name} (press ENTER to race)`);
      }
    }
  }
}

// The loop: fixed steps for the race, one draw per frame.
let last = performance.now();
let acc = 0;
function frame(now) {
  handleActions();
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += elapsed;
  while (acc >= STEP) {
    step(STEP);
    acc -= STEP;
  }
  draw();
  requestAnimationFrame(frame);
}

// Boot: a staged shot renders twice and stops; otherwise the title screen.
function boot() {
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  if (shotName) {
    const staged = stageShot(trackIndex, shotName, createRandom(seed), effects);
    race = staged.race;
    shotCam = staged.cam;
    renderer.prerenderTrack(race.track, race.model, createRandom(seed + trackIndex));
    screen = 'race';
    draw();
    draw();
    setStatus(`Staged shot: ${shotName} on ${race.track.name}`);
    window.__shotReady = true;
    return;
  }
  race = newRace(trackIndex);
  screen = 'title';
  setStatus(`Switchback Grand Prix — ${race.track.name} (press ENTER to race)`);
  requestAnimationFrame(frame);
}

boot();
