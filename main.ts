// Switchback Grand Prix — the entrypoint.
//
// The program hands the game in: it copies game/ and screenshots/ from
// beside this file into the output directory (MAKEFUN_OUTPUT_DIR, or
// /output in the grader) and writes dossier.json there with the vendored
// make.fun library, under the competition's caps. It runs twice and
// writes byte-identical output, and it proves that to itself by building
// the dossier a second time and comparing the bytes before it prints the
// summary. Node 22, standard library only.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { buildDossier, readGameTree, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for best-racing-game-20261202-2000 (gate.json): the
// text cap shapes the dossier's bytes; the rest refuse an entry the
// scorer would refuse.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const SHOT_NAMES = ['1-cover.jpg', '2-start.jpg', '3-battle.jpg', '4-finish.jpg'];

function sha256Hex(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

// A short report of what is wrong, when the dossier refuses: every
// screenshot over its cap, a missing index.html, a game tree over its cap.
function refusalLines(dir) {
  const lines = [];
  const shotsDir = join(dir, 'screenshots');
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) lines.push('game/index.html is missing (the page a browser opens, at game/\'s root)');
  let entries = 0;
  let bytes = 0;
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      entries += 1;
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.isFile()) bytes += lstatSync(p).size;
      else lines.push(`game/${p.slice(gameDir.length + 1)} is a link or special file (game/ holds plain files only)`);
    }
  };
  if (existsSync(gameDir)) walk(gameDir);
  if (entries > CAPS.game_max_files) lines.push(`game/ has ${entries} entries (max ${CAPS.game_max_files})`);
  if (bytes > CAPS.game_max_bytes) lines.push(`game/ files come to ${bytes} bytes (max ${CAPS.game_max_bytes})`);
  if (!existsSync(shotsDir)) {
    lines.push('screenshots/ is missing (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) lines.push('screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > CAPS.screenshots.max) lines.push(`screenshots/ has ${shots.length} files (max ${CAPS.screenshots.max})`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > CAPS.screenshots.max_bytes) lines.push(`screenshots/${name} is ${size} bytes (max ${CAPS.screenshots.max_bytes})`);
      const head = readFileSync(join(shotsDir, name)).subarray(0, 3);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) lines.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return lines;
}

function main() {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  // The four screenshots, in name order; the first is the cover.
  const present = existsSync(join(out, 'screenshots'))
    ? readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).sort()
    : [];
  const missing = SHOT_NAMES.filter((n) => !present.includes(n));
  if (missing.length > 0) {
    console.error(`main.ts: screenshots missing: ${missing.join(', ')} (expected ${SHOT_NAMES.join(', ')})`);
    process.exitCode = 1;
    return;
  }
  let dossier;
  try {
    dossier = buildDossier(out, CAPS);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    const found = refusalLines(out);
    console.error('main.ts: no dossier.json written: buildDossier refuses this entry:');
    for (const line of found) console.error(`  ${line}`);
    console.error(`(buildDossier stopped at the first it met: ${err.message})`);
    process.exitCode = 1;
    return;
  }
  // The scorer runs this twice and requires byte-identical output, so
  // build it a second time here and refuse to write a dossier that
  // does not reproduce itself.
  const again = buildDossier(out, CAPS);
  if (sha256Hex(dossier) !== sha256Hex(again)) {
    console.error('main.ts: no dossier.json written: the dossier does not reproduce itself byte for byte');
    process.exitCode = 1;
    return;
  }
  writeFileSync(join(out, 'dossier.json'), dossier);
  const tree = readGameTree(join(out, 'game'), CAPS);
  const sourceCount = tree.files.filter((f) => f.cls === 'source').length;
  const shots = present.map((n) => `${n} (${lstatSync(join(out, 'screenshots', n)).size} bytes)`);
  console.log(`dossier.json written: ${dossier.length} bytes, sha256 ${sha256Hex(dossier)}`);
  console.log(`game/: ${tree.files.length} files, ${tree.totalBytes} bytes (${sourceCount} source files)`);
  console.log(`screenshots: ${shots.join(', ')}`);
}

main();
