/**
 * Clip preview — renders a few seconds of chosen windows to MP4 (the
 * "render a few seconds and judge" gate). Frames render on node-canvas at
 * 30fps and pipe straight into ffmpeg (libx264, faststart).
 *
 * Usage:
 *   node tools/clip-preview.mjs --out /tmp/clip.mp4 --win 0:14 --win 208:10 --win 1560:12
 *     --win START_SECONDS:DURATION_SECONDS (repeatable)
 *   --fps 30 --width 1920 --height 1080 --rebuild
 */
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createCanvas, registerFont } from 'canvas';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD = path.join(REPO, '.render-check-build');

const arg = (name, def = undefined) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : def;
};
const flag = (name) => process.argv.includes(`--${name}`);
const wins = [];
{
  let i = 0;
  while (process.argv.indexOf('--win', i) >= 0) {
    const idx = process.argv.indexOf('--win', i);
    const [s, d] = String(process.argv[idx + 1]).split(':').map(Number);
    wins.push({ start: s, dur: d });
    i = idx + 2;
  }
}
if (!wins.length) wins.push({ start: 0, dur: 14 });

if (flag('rebuild') || !fs.existsSync(path.join(BUILD, 'director.js'))) {
  const files = [
    'theme', 'easing', 'effects', 'particles', 'stickman', 'stickman-v2', 'charts', 'textfx',
    'collision', 'scene-context', 'scene-props', 'scale-law', 'scenes-host', 'scenes-data', 'scenes-text',
    'scenes-playbook', 'scenes-playbook-2', 'score',
    'analytics', 'script-data', 'timeline', 'director', 'thumbnail', 'shorts',
  ].map((f) => path.join(REPO, 'src', 'lib', 'engine', f + '.ts'));
  spawnSync('node_modules/.bin/tsc', [...files,
    '--outDir', BUILD, '--module', 'commonjs', '--moduleResolution', 'node',
    '--target', 'es2022', '--skipLibCheck', '--esModuleInterop', '--resolveJsonModule'].join(' ').split(' '),
    { stdio: 'inherit', cwd: REPO });
}

for (const [f, family, weight] of [
  ['Inter-400.ttf', 'Inter', 400], ['Inter-600.ttf', 'Inter', 600], ['Inter-700.ttf', 'Inter', 700],
  ['Fraunces-400.ttf', 'Fraunces', 400], ['Fraunces-600.ttf', 'Fraunces', 600], ['Fraunces-700.ttf', 'Fraunces', 700],
]) {
  registerFont(path.join(REPO, 'public', 'fonts', f), { family, weight: String(weight) });
}
globalThis.document = { createElement: () => createCanvas(192, 192) };
globalThis.OffscreenCanvas = class { constructor(w, h) { return createCanvas(w, h); } };

const { SCRIPT } = require(path.join(BUILD, 'script-data.js'));
const { splitSentences } = require(path.join(BUILD, 'easing.js'));
const { buildTimeline } = require(path.join(BUILD, 'timeline.js'));
const { drawFrame } = require(path.join(BUILD, 'director.js'));

function estWords(text) {
  const words = text.split(/\s+/).filter(Boolean);
  const out = [];
  let t = 0;
  for (const w of words) {
    const d = Math.min(650, 180 + w.length * 38);
    out.push({ t: Math.round(t), d: Math.round(d), w });
    t += d + 45;
  }
  return { words: out, durMs: Math.round(t) };
}
const manifest = { lines: {} };
SCRIPT.forEach((chapter, ci) => {
  chapter.beats.forEach((beat, bi) => {
    splitSentences(beat.vo).forEach((text, si) => {
      const { words, durMs } = estWords(text);
      manifest.lines[`${ci}-${bi}-${si}`] = { key: `s-${ci}-${bi}-${si}`, durationMs: durMs, words };
    });
  });
});
const tl = buildTimeline(manifest, 30);
const OPTS = {
  captions: 'karaoke', channelName: 'The Institutional Investor',
  nextVideoTitle: 'The Semi-Liquid Decade',
  watermark: true, progressBar: true,
};

const W = Number(arg('width', 1920)), H = Number(arg('height', 1080));
const FPS = Number(arg('fps', 30));
const OUT = arg('out', '/tmp/clip.mp4');
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
ctx.imageSmoothingQuality = 'high';

const totalMs = tl.durationMs;
for (const w of wins) {
  if (w.start * 1000 > totalMs) {
    console.error(`!! window start ${w.start}s is past the film end (${(totalMs / 60000).toFixed(1)} min) — skipped`);
    w.skip = true;
  }
}
const active = wins.filter((w) => !w.skip);

const ff = spawn('ffmpeg', [
  '-y', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', `${W}x${H}`, '-r', String(FPS),
  '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT,
], { stdio: ['pipe', 'ignore', 'inherit'] });

const t0 = Date.now();
let frames = 0;
for (const w of active) {
  const n = Math.floor(w.dur * FPS);
  for (let i = 0; i < n; i++) {
    const tMs = w.start * 1000 + (i / FPS) * 1000;
    if (tMs > totalMs) break;
    drawFrame(ctx, tl, tMs, OPTS);
    // node-canvas toBuffer('raw') emits BGRA byte order — piped straight
    // into ffmpeg's 'bgra' rawvideo input (the render-kaggle law).
    const buf = canvas.toBuffer('raw');
    if (!ff.stdin.write(buf)) {
      await new Promise((res) => ff.stdin.once('drain', res));
    }
    frames++;
  }
}
ff.stdin.end();
await new Promise((res) => ff.on('close', res));
const secs = ((Date.now() - t0) / 1000).toFixed(1);
console.log(`clip done: ${OUT} — ${frames} frames @ ${W}x${H} ${FPS}fps in ${secs}s (film ${(totalMs / 60000).toFixed(1)} min)`);
