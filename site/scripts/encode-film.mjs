#!/usr/bin/env node
/* eslint-disable no-console -- CLI script: printing what it wrote is its report */
// Encodes the hero media from the master cut. Run it again whenever the cut or CONFIG.intro changes:
//
//   node scripts/encode-film.mjs ../assets/film/film-v2.mp4                (writes into public/media/hero/)
//   node scripts/encode-film.mjs ../assets/film/film-v2.mp4 --out some/dir --only hold
//
// It writes (needs ffmpeg on PATH, Node 23.6+ to load the TypeScript config):
//   intro.mp4          the door opening, 0 → CONFIG.intro.end s, 1280×720
//   intro-mobile.mp4   the same at 854×480, for phones, Data Saver and slow connections
//   hold.webp          the clip's last frame, 1280×720: the hero rests on it, and reduced motion shows only it
//   ../desk/desk.webp  the cut's very last frame (front-on desk), 1280×720: the plate the broadcast is projected on;
//                      if a new cut changes it, measure the panel corners again for CONFIG.monitor.quad
//
// Both videos are H.264, no audio, +faststart (playback starts before the whole file has arrived).
// Targets: intro ≲ 2 MB, intro-mobile ≲ 1 MB. If a new cut runs over, raise the CRF by 1 and re-run.
// After a new hold frame, run scripts/cut-hero-matte.py on hold.webp to cut the Operator out again.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CONFIG } from '../src/scripts/config.ts';

const FPS = 30;
const ENCODES = {
  desktop: { file: 'intro.mp4', height: 720, crf: 24 },
  mobile: { file: 'intro-mobile.mp4', height: 480, crf: 27 },
};
const HOLD_QUALITY = 84;
/** Index of the clip's last frame: the hold still must be exactly the frame the video stops on. */
const LAST_FRAME = Math.round(CONFIG.intro.end * FPS) - 1;

function parseArgs(argv) {
  const args = { input: '', out: 'public/media/hero', only: ['hold', 'desk', 'mobile', 'desktop'] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') args.out = argv[++i] ?? args.out;
    else if (a === '--only') args.only = (argv[++i] ?? '').split(',').filter(Boolean);
    else if (!args.input) args.input = a;
  }
  return args;
}

function ffmpeg(args) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
  if (r.error) throw new Error(`ffmpeg could not start: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`ffmpeg exited with ${r.status}`);
}

const size = (file) => {
  const b = statSync(file).size;
  return b > 1e6 ? (b / 1e6).toFixed(2) + ' MB' : (b / 1e3).toFixed(0) + ' kB';
};

function encodeVideo(input, outDir, { file, height, crf }) {
  const target = join(outDir, file);
  const tmp = target + '.tmp.mp4';
  // prettier-ignore
  ffmpeg([
    '-i', input, '-an', '-frames:v', String(LAST_FRAME + 1),
    '-vf', `scale=-2:${height}:flags=lanczos`,
    '-c:v', 'libx264', '-preset', 'slower', '-crf', String(crf), '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    tmp,
  ]);
  renameSync(tmp, target);
  console.log(`${file}: ${size(target)}`);
}

function extractHold(input, outDir) {
  const target = join(outDir, 'hold.webp');
  // prettier-ignore
  ffmpeg([
    '-i', input, '-vf', `select=eq(n\\,${LAST_FRAME})`, '-frames:v', '1',
    '-c:v', 'libwebp', '-quality', String(HOLD_QUALITY),
    target,
  ]);
  console.log(`hold.webp (frame ${LAST_FRAME}, ${(LAST_FRAME / FPS).toFixed(2)} s): ${size(target)}`);
}

function extractDesk(input, outDir) {
  const dir = join(outDir, '..', 'desk');
  mkdirSync(dir, { recursive: true });
  const target = join(dir, 'desk.webp');
  // prettier-ignore
  ffmpeg([
    '-sseof', '-0.05', '-i', input, '-frames:v', '1',
    '-c:v', 'libwebp', '-quality', String(HOLD_QUALITY),
    target,
  ]);
  console.log(`desk/desk.webp (last frame): ${size(target)}`);
}

const { input, out, only } = parseArgs(process.argv.slice(2));
if (!input || !existsSync(input)) {
  console.error(
    'Usage: node scripts/encode-film.mjs <master.mp4> [--out public/media/hero] [--only hold,desk,mobile,desktop]',
  );
  process.exit(1);
}
const outDir = resolve(out);
mkdirSync(outDir, { recursive: true });
if (only.includes('hold')) extractHold(input, outDir);
if (only.includes('desk')) extractDesk(input, outDir);
if (only.includes('mobile')) encodeVideo(input, outDir, ENCODES.mobile);
if (only.includes('desktop')) encodeVideo(input, outDir, ENCODES.desktop);
