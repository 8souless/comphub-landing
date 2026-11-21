#!/usr/bin/env node
/* eslint-disable no-console -- CLI script: printing what it wrote is its report */
// Encodes the scroll film for the page. Run it on the master cut every time the film changes:
//
//   node scripts/encode-film.mjs path/to/new-cut.mp4            (writes into public/media/)
//   node scripts/encode-film.mjs path/to/new-cut.mp4 --out some/dir --only stills,mobile
//
// It writes three things (needs ffmpeg on PATH, Node 23.6+ to load the TypeScript config):
//   film.mp4                 desktop encode, 1280×720
//   film-mobile.mp4          phone / slow-connection encode, 854×480
//   stills/seg-<what>.webp   one still per CONFIG.segments entry, shown instead of the film under reduced motion
//
// Both videos are H.264, no audio, no B-frames, a keyframe every 4 frames (so a scroll seek decodes at most 3 frames)
// and +faststart (the index sits at the front, so playback and seeking start before the whole file has arrived).
// Targets: desktop ≲ 25 MB, mobile ≲ 9 MB for a ~66 s cut. If a new cut runs over, raise the CRF by 1 and re-run.
// Update CONFIG.segments / CONFIG.duration (src/scripts/config.ts) for the new cut BEFORE running, so the stills match.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { CONFIG } from '../src/scripts/config.ts';
import { stillTime } from '../src/scripts/film-media.ts';

const KEYFRAME_EVERY = 4;
const ENCODES = {
  desktop: { file: 'film.mp4', height: 720, crf: 29 },
  mobile: { file: 'film-mobile.mp4', height: 480, crf: 33 },
};
const STILL_WIDTH = 1280;
const STILL_QUALITY = 78;

function parseArgs(argv) {
  const args = { input: '', out: 'public/media', only: ['stills', 'mobile', 'desktop'] };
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

const mb = (file) => (statSync(file).size / 1e6).toFixed(2) + ' MB';

function encodeVideo(input, outDir, { file, height, crf }) {
  const target = join(outDir, file);
  const tmp = target + '.tmp.mp4'; // the input may be the current film.mp4, so never write over it mid-read
  // prettier-ignore
  ffmpeg([
    '-i', input, '-an',
    '-vf', `scale=-2:${height}:flags=lanczos`,
    '-c:v', 'libx264', '-preset', 'slower', '-crf', String(crf), '-pix_fmt', 'yuv420p',
    '-g', String(KEYFRAME_EVERY), '-keyint_min', '1', '-sc_threshold', '0', '-bf', '0',
    '-movflags', '+faststart',
    tmp,
  ]);
  renameSync(tmp, target);
  console.log(`${file}: ${mb(target)}`);
}

function extractStills(input, outDir) {
  const dir = join(outDir, 'stills');
  mkdirSync(dir, { recursive: true });
  CONFIG.segments.forEach((seg, i) => {
    const t = stillTime(i, CONFIG.segments, CONFIG.duration);
    const target = join(dir, `seg-${seg.what}.webp`);
    // prettier-ignore
    ffmpeg([
      '-ss', t.toFixed(3), '-i', input, '-frames:v', '1',
      '-vf', `scale=${STILL_WIDTH}:-2:flags=lanczos`,
      '-c:v', 'libwebp', '-quality', String(STILL_QUALITY),
      target,
    ]);
    console.log(`stills/seg-${seg.what}.webp @ ${t.toFixed(2)} s: ${(statSync(target).size / 1e3).toFixed(0)} kB`);
  });
}

const { input, out, only } = parseArgs(process.argv.slice(2));
if (!input || !existsSync(input)) {
  console.error('Usage: node scripts/encode-film.mjs <input.mp4> [--out public/media] [--only stills,mobile,desktop]');
  process.exit(1);
}
const outDir = resolve(out);
mkdirSync(outDir, { recursive: true });
// Stills first and desktop last: when the input is public/media/film.mp4 itself, it is only replaced at the very end.
if (only.includes('stills')) extractStills(input, outDir);
if (only.includes('mobile')) encodeVideo(input, outDir, ENCODES.mobile);
if (only.includes('desktop')) encodeVideo(input, outDir, ENCODES.desktop);
