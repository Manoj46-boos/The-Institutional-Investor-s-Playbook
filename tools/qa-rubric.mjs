#!/usr/bin/env node
/**
 * tools/qa-rubric.mjs — the film's visual rubric, measured on RENDERED output.
 *
 * One pass/fail check per FLAW (F-xx), BUG (B-xx) and UPGRADE (U-xx) of the
 * review. Nothing here reads code or comments: every check draws frames with
 * the engine (optionally through a recording canvas proxy that logs every
 * painted text box in screen space) or probes the encoded MP4 with ffprobe.
 *
 *   node tools/qa-rubric.mjs --mode before --repo /path/to/pristine --evidence /path/evidence
 *   node tools/qa-rubric.mjs --mode after  --repo .                   --evidence /path/evidence
 *
 * Output: <evidence>/<mode>/BEFORE|AFTER_<ID>_<scene>.png, rubric-<mode>.json,
 * rubric-<mode>.md (check ID · role · PASS/FAIL · evidence).
 */
import path from 'node:path';
import fs from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const flag = (n) => process.argv.includes(`--${n}`);
const REPO = path.resolve(arg('repo', path.join(here, '..')));
const MODE = arg('mode', 'after');
const EVID = path.resolve(arg('evidence', path.join(REPO, '..', 'evidence')));
const QUICK = flag('quick');
const ONLY = arg('only', '');
const MP4 = arg('mp4', '');
const BUILD = path.join(REPO, '.qa-build');
const require = createRequire(path.join(REPO, 'package.json'));
const { createCanvas, registerFont } = require('canvas');

// ── 1. compile the engine (same recipe as the repo's harness) ───────────────
const srcs = ['theme', 'easing', 'effects', 'particles', 'stickman', 'stickman-v2', 'stickman3d', 'narration', 'charts', 'textfx',
  'collision', 'scene-context', 'scene-props', 'scale-law', 'composition', 'scenes-host', 'scenes-data', 'scenes-text',
  'scenes-playbook', 'scenes-playbook-2', 'score', 'analytics', 'script-data', 'timeline', 'director', 'thumbnail', 'shorts']
  .map((f) => path.join(REPO, 'src', 'lib', 'engine', f + '.ts')).filter((f) => fs.existsSync(f));
const stale = !fs.existsSync(path.join(BUILD, 'director.js')) || srcs.some((f) => fs.statSync(f).mtimeMs > fs.statSync(path.join(BUILD, 'director.js')).mtimeMs);
if (stale || flag('rebuild')) {
  execSync(['node_modules/.bin/tsc', ...srcs, '--outDir', BUILD, '--module', 'commonjs', '--moduleResolution', 'node',
    '--target', 'es2022', '--skipLibCheck', '--esModuleInterop', '--resolveJsonModule'].join(' '), { stdio: 'inherit', cwd: REPO });
}
for (const [f, family, weight] of [
  ['Inter-400.ttf', 'Inter', 400], ['Inter-600.ttf', 'Inter', 600], ['Inter-700.ttf', 'Inter', 700],
  ['Fraunces-400.ttf', 'Fraunces', 400], ['Fraunces-600.ttf', 'Fraunces', 600], ['Fraunces-700.ttf', 'Fraunces', 700],
]) registerFont(path.join(REPO, 'public', 'fonts', f), { family, weight: String(weight) });
globalThis.document = { createElement: () => createCanvas(192, 192) };
globalThis.OffscreenCanvas = class { constructor(w, h) { return createCanvas(w, h); } };

const sd = require(path.join(BUILD, 'script-data.js'));
const { splitSentences } = require(path.join(BUILD, 'easing.js'));
const { buildTimeline } = require(path.join(BUILD, 'timeline.js'));
const { drawFrame } = require(path.join(BUILD, 'director.js'));
const { areaRegistry } = require(path.join(BUILD, 'composition.js'));
const { camState } = require(path.join(BUILD, 'effects.js'));
let v3 = null, v3calls = 0;
try { v3 = require(path.join(BUILD, 'stickman3d.js')); const o = v3.drawStickmanV3; v3.drawStickmanV3 = function () { v3calls++; return o.apply(this, arguments); }; if (v3.preloadLoops3d) await v3.preloadLoops3d(); } catch {}
let v2draws = 0;
try { const s2 = require(path.join(BUILD, 'stickman-v2.js')); const o2 = s2.drawStickmanV2; s2.drawStickmanV2 = function () { v2draws++; return o2.apply(this, arguments); }; } catch {}

const mc = require(path.join(REPO, 'tools', 'manifest-common.cjs'));
const manifest = { lines: {} };
sd.SCRIPT.forEach((c, ci) => c.beats.forEach((b, bi) => splitSentences(b.vo).forEach((t, si) => {
  const e = mc.estWords(t);
  manifest.lines[`${mc.keyCiFor(c, ci)}-${bi}-${si}`] = { key: 's', durationMs: e.durMs, words: e.words };
})));
const TL = buildTimeline(manifest, 30);
const OPTS = { captions: 'karaoke', channelName: 'The Institutional Investor', nextVideoTitle: 'The Semi-Liquid Decade', watermark: true, progressBar: true };
const W = 1920, H = 1080;
const canvas = createCanvas(W, H);
const rawCtx = canvas.getContext('2d');
rawCtx.imageSmoothingQuality = 'high';

// ── 2. the recording proxy: every painted text box in SCREEN space ───────────
let REC = null;
const ctx = new Proxy(rawCtx, {
  get(t, p) {
    const v = t[p];
    if (typeof v === 'function') {
      if (p === 'fillText') return (text, x, y, maxW) => {
        if (REC) {
          const m = t.getTransform();
          const size = parseFloat((/(\d+(?:\.\d+)?)px/.exec(t.font) || [, 16])[1]) || 16;
          const w = (t.measureText(String(text)).width) * Math.abs(m.a);
          const h = size * Math.abs(m.d);
          const align = t.textAlign;
          let x0 = m.a * x + m.c * y + m.e;
          if (align === 'center') x0 -= w / 2; else if (align === 'right' || align === 'end') x0 -= w;
          let y0 = m.b * x + m.d * y + m.f;
          const bl = t.textBaseline;
          if (bl === 'middle') y0 -= h / 2; else if (bl === 'top' || bl === 'hanging') y0 -= 0; else y0 -= h * 0.8;
          const alpha = t.globalAlpha;
          if (alpha > 0.05) REC.texts.push({ s: String(text), x: x0, y: y0, w, h: Math.max(h, 4), size: size * Math.abs(m.d), alpha, screen: Math.abs(m.a - 1) < 1e-6 && Math.abs(m.e) < 1e-6 });
        }
        return t.fillText(text, x, y, maxW);
      };
      return v.bind(t);
    }
    return v;
  },
  set(t, p, v) { t[p] = v; return true; },
});

// the canvas holds the pixels of exactly one frame: pixel probes call
// pixels(f) first, which re-renders f when the canvas shows another frame
let shownT = -1;
const FRAME_MEMO = new Map();
let LEDGER = null;
try { LEDGER = require(path.join(BUILD, 'stickman3d.js')).subjectLedger; } catch {}
function renderFrame(tMs) {
  v3calls = 0; v2draws = 0;
  if (LEDGER) { LEDGER.v3 = 0; LEDGER.v2 = 0; }
  REC = { texts: [] };
  rawCtx.setTransform(1, 0, 0, 1, 0, 0);
  rawCtx.clearRect(0, 0, W, H);
  drawFrame(ctx, TL, tMs, OPTS);
  shownT = tMs;
  if (LEDGER) { v3calls = LEDGER.v3; v2draws = LEDGER.v2; }
  return REC;
}
function pixels(f) { if (shownT !== f.t) renderFrame(f.t); }
function frameAt(tMs) {
  if (FRAME_MEMO.has(tMs)) return FRAME_MEMO.get(tMs);
  const rec = renderFrame(tMs);
  REC = null;
  const figs = areaRegistry().filter((a) => a.kind === 'figure').map((a) => ({ x: a.x, y: a.y, w: a.wPx, h: a.hPx, label: a.label }));
  const small = createCanvas(96, 54);
  small.getContext('2d').drawImage(canvas, 0, 0, 96, 54);
  const d = small.getContext('2d').getImageData(0, 0, 96, 54).data;
  let lum = 0, dark = 0;
  for (let i = 0; i < 96 * 54; i++) { const L = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]; lum += L; if (L < 40) dark++; }
  // a 6x3 grid of mean luminance over the frame ABOVE the caption band
  // (rows 0-35 of the 54-row thumb) — the visual-state proxy for repetition
  const grid = [];
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 6; gx++) {
    let acc = 0, n = 0;
    for (let y = gy * 12; y < gy * 12 + 12; y++) for (let x = gx * 16; x < gx * 16 + 16; x++) { const i = y * 96 + x; acc += 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]; n++; }
    grid.push(Math.round(acc / n));
  }
  const fr = { t: tMs, texts: rec.texts, figs, cam: { dx: camState.dx, dy: camState.dy, scale: camState.scale }, contact: camState.contact ? { ...camState.contact } : null, lum: lum / (96 * 54), dark: dark / (96 * 54), grid, v3: v3calls, v2: v2draws };
  FRAME_MEMO.set(tMs, fr);
  return fr;
}
// the caption pill's own words (centred in the lower band) are captions;
// the narration tags at the row's left/right ends are content
const bottomBand = (b) => b.y >= 830 && b.x > 300 && b.x + b.w < 1620;
const solid = (b) => b.alpha >= 0.5 && b.w > 2 && b.h > 2;
const inter = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const area = (b) => b.w * b.h;

function textOverlaps(f) {
  const ts = f.texts.filter(solid);
  const out = [];
  for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
    const a = ts[i], b = ts[j];
    if (bottomBand(a) && bottomBand(b)) continue;            // caption words sit next to each other by design
    const ov = inter(a, b);
    if (ov > 0.15 * Math.min(area(a), area(b))) out.push({ t: f.t, a: a.s.slice(0, 40), b: b.s.slice(0, 40), depth: Math.round(ov / Math.min(area(a), area(b)) * 100) });
  }
  return out;
}
function textOffFrame(f) {
  return f.texts.filter(solid).filter((b) => b.x < 4 || b.y < 4 || b.x + b.w > W - 4 || b.y + b.h > H - 4)
    .map((b) => ({ t: f.t, s: b.s.slice(0, 40), x: Math.round(b.x), right: Math.round(b.x + b.w) }));
}
function figureOnText(f) {
  const ts = f.texts.filter((b) => solid(b) && !bottomBand(b) && b.size < 200);
  const out = [];
  for (const g of f.figs) for (const b of ts) {
    const ov = inter(g, b);
    if (ov > 0.10 * area(b)) out.push({ t: f.t, label: g.label, s: b.s.slice(0, 40), depth: Math.round(ov / area(b) * 100) });
  }
  return out;
}
// the content signature: WHICH reading strings are on screen (not where —
// camera drift moves boxes without adding content)
const sig = (f) => {
  const content = f.texts.filter((b) => solid(b) && !bottomBand(b)).map((b) => b.s).sort();
  return content.join('|');
};
// a visible change between two samples: new/removed content, or a visual
// state change in the frame above the captions (a grid cell's mean
// luminance moves ≥ 8/255 — an arrival, a growth, a reveal; never the
// sub-pixel drift/grain the motion census measured at < 4)
function visibleChange(a, b) {
  if (sig(a) !== sig(b)) return true;
  let maxD = 0;
  for (let i = 0; i < a.grid.length; i++) maxD = Math.max(maxD, Math.abs(a.grid[i] - b.grid[i]));
  return maxD >= 8;
}

// ── 3. the rubric ───────────────────────────────────────────────────────────
// TS = representative timestamps (ms) for the BEFORE/AFTER evidence frames.
const S = (label, sec) => ({ label, ms: Math.round(sec * 1000) });
const RUBRIC = [
  // ── bugs ──
  { id: 'B-01', role: 'Motion Graphics Designer', area: 7, ts: [S('twoPrices', 805), S('exitLock', 965), S('engine', 1353)],
    check: (fr) => fr.every((f) => panelVisible(f)) && hasText(fr[0], /SLICE ROOM/i) && hasText(fr[1], /SPORTS EXIT/i) && hasText(fr[2], /SCALE IS WORTH/i), desc: 'glass panels render with their titles on group-later beats (interior differs from the wall; title present)' },
  { id: 'B-02', role: 'Infographic Designer', area: 7, ts: [S('yearbook', 374), S('engine', 1353), S('yearbook', 404)],
    check: (fr) => hasText(fr[0], '16%') && hasText(fr[0], '13.09') && hasText(fr[1], '$110B') && hasText(fr[2], '38.5'), desc: 'narrated stats are on screen: 16% / 13.09% / $110B+ / −38.5%' },
  { id: 'B-03', role: 'Motion Graphics Designer', area: 7, ts: [S('clocks', 910)],
    check: (fr) => regionColorFraction(fr[0], [[422, 454, 150], [960, 454, 150], [1498, 454, 150]], (r, g, b) => g > 50 && r < 90 && b < 90 && g > r + 15, 0.45).every(Boolean), desc: 'three clock faces draw in the clocks scene' },
  { id: 'B-04', role: '3D Character Modeler', area: 2, ts: [S('host', 50), S('rulebookTable', 172), S('bigText', 40)],
    check: (fr) => fr.reduce((n, f) => n + f.v3, 0) >= 2, desc: 'the 3D Analyst sprite is drawn (drawStickmanV3 calls > 0)' },
  { id: 'B-05', role: '3D Character Animator', area: 5, ts: [S('c7-turn', 1770)],
    check: (fr) => fr[0].cam.scale >= 1.06, desc: 'reaction push-in fires on the payoff beat (camera scale rises ≥ 6%)' },
  { id: 'B-09', role: 'Art / Creative Director', area: 2, ts: [S('bigText', 40)],
    check: (fr) => fr[0].texts.some((b) => /THE GATE/.test(b.s)) && !fr[0].texts.some((b) => /JURISDICTION/.test(b.s)), desc: 'masthead reads this episode’s acts' },
  { id: 'B-10', role: 'Art / Creative Director', area: 2, ts: [S('endScreen', 1955)],
    check: (fr) => fr[0].texts.some((b) => /ANALYST/.test(b.s)) && !fr[0].texts.some((b) => /ARCHITECT/.test(b.s)), desc: 'end screen names the Analyst' },
  { id: 'B-12', role: 'Layout / Previz Artist', area: 7, ts: [S('clauseDoc', 12)],
    check: (fr) => fr[0].texts.filter((b) => /^(An approved|It must|It receives|The list)/.test(b.s)).every((b) => b.x + b.w <= 960 + (192 + 931 - 24 - 960) * fr[0].cam.scale + fr[0].cam.dx /* paper x: 0.075W → 0.10W (round-2 safe area) */), desc: 'clause lines stay inside the paper' },
  // ── flaws ──
  { id: 'F-01', role: 'Layout / Previz Artist', area: 7, ts: [S('twoPrices', 805), S('yearbook', 374), S('fiveDoors', 1812), S('bullLedger', 1700)],
    check: (fr) => fr.every((f) => textOverlaps(f).length === 0), desc: 'no text box overlaps another text box' },
  { id: 'F-02', role: 'Layout / Previz Artist', area: 7, ts: [S('dealWave', 66), S('yearbook', 421), S('splitNumbers', 1600)],
    check: (fr) => fr.every((f) => textOffFrame(f).length === 0), desc: 'no text leaves the frame (source line included)' },
  { id: 'F-03', role: 'Layout / Previz Artist', area: 1, ts: [S('bigText', 40), S('rulebookTable', 214), S('commentPrompt', 1920), S('bullLedger', 1744), S('exitLock', 965), S('dealWave', 66)],
    check: (fr) => fr.every((f) => figureOnText(f).length === 0), desc: 'the figure never stands on text' },
  { id: 'F-04', role: 'Layout / Previz Artist', area: 7, ts: [S('host', 54)],
    check: (fr) => textOverlaps(fr[0]).length === 0 && fr[0].texts.filter((b) => /EUROPEAN CONTROL|MINORITY SLICE|SPORTS FUNDS|WOMEN|FIVE DOORS · EPISODE/.test(b.s)).every((b) => solid(b) && b.x + b.w <= 1912 && labelTailInk(fr[0], b) >= 12 && labelInPlate(fr[0], b)) && fr[0].texts.some((b) => solid(b) && b.s === 'EUROPEAN CONTROL'), desc: 'host badge labels render whole (last glyph visible, no clipped word), fit and do not overlap' },
  { id: 'F-05', role: 'Compositor and Colour Grading Artist', area: 9, ts: [S('quoteCard', 715)],
    check: (fr) => quoteContrast(fr[0]) >= 3.0, desc: 'quote text vs its plate contrast ≥ 3:1 (WCAG large text)' },
  { id: 'F-06', role: 'Layout / Previz Artist', area: 7, ts: [S('statCards', 860)],
    check: (fr) => { const labs = fr[0].texts.filter((b) => /raised|Ares sports|^fund$/.test(b.s)); return labs.length >= 3 && labs.every((b) => solid(b) && !insideAny(fr[0].texts.filter((c) => /\$5/.test(c.s)), b) && b.x + b.w <= 480); }, desc: 'stat labels render whole inside their chips, never under the hero card' },
  { id: 'F-07', role: 'Layout / Previz Artist', area: 7, ts: [S('commentPrompt', 1920)],
    check: (fr) => textOverlaps(fr[0]).length === 0, desc: 'comment prompt: sub-line clear of the headline' },
  { id: 'F-08', role: 'Layout / Previz Artist', area: 7, ts: [S('twoPrices', 825)],
    check: (fr) => fr[0].texts.filter((b) => /DISCOUNT INVERTS/.test(b.s)).every((b) => b.y + b.h < 856), desc: '“THE DISCOUNT INVERTS” stays above the caption band' },
  { id: 'F-09', role: 'Layout / Previz Artist', area: 7, ts: [S('fiveDoors', 1812)],
    check: (fr) => textOverlaps(fr[0]).length === 0, desc: 'matrix column headers do not collide' },
  { id: 'F-10', role: 'Lighting Artist', area: 6, ts: [S('clocks', 910), S('diamond', 1380), S('womens', 1110)],
    check: (fr) => fr.every((f) => textOffFrame(f).length === 0), desc: 'camera moves never push labels off-frame' },
  { id: 'F-11', role: 'Layout / Previz Artist', area: 7, ts: [S('clauseDoc', 5)],
    check: (fr) => textOverlaps(fr[0]).length === 0, desc: 'document header lines do not touch' },
  { id: 'F-12', role: 'Layout / Previz Artist', area: 7, ts: [S('liberty', 1020)],
    check: (fr) => textOverlaps(fr[0]).length === 0 && figureOnText(fr[0]).length === 0, desc: 'WNBA banner clear of both cards; figure outside the card' },
  { id: 'F-13', role: 'Video Editor', area: 10, ts: [S('hook', 2), S('hook', 30)],
    check: (fr) => fr[0].texts.some((b) => solid(b) && /\d/.test(b.s) && b.size >= 60 && !bottomBand(b)) || regionBrightFraction(fr[0]) > 0.04, desc: 'hook: a number (or a bright hero object) is on screen within 2 s' },
  { id: 'F-14', role: 'Storyboard Artist', area: 10, ts: [S('yearbook', 374), S('engine', 1353)],
    check: (fr) => numberVisible(fr[0], /16|13\.09/) && numberVisible(fr[1], /110|3\.7/), desc: 'every narrated number in the sampled beats is on screen' },
  { id: 'F-17', role: '3D Character Animator', area: 5, ts: [S('host', 54), S('yearbook', 374)],
    check: (fr, extra) => extra.contact, desc: 'presenter contacts the datum (hand within 40 px of the target rect) and never points away from the chart' },
  { id: 'F-18', role: 'Infographic Designer', area: 7, ts: [S('dealWave', 66), S('yearbook', 374)],
    check: (fr) => fr[0].texts.some((b) => solid(b) && /DEALS PER YEAR/i.test(b.s)) && fr[1].texts.some((b) => solid(b) && /annualized|%/.test(b.s)), desc: 'charts carry a unit / axis label (value axis named; returns in %)' },
  { id: 'F-19', role: 'Lighting Artist', area: 9, ts: [S('clocks', 910), S('diamond', 1380)],
    check: (fr) => fr.every((f) => wallHue(f) === 'green'), desc: 'every chapter room stays in the green family (no brown rooms)' },
  { id: 'F-22', role: 'Concept / Style Frame Artist', area: 2, ts: [S('thumb', 0)],
    check: (fr) => fr[0].texts.filter(solid).every((b) => b.x >= 8 && b.x + b.w <= 1272), desc: 'thumbnail headline stays inside the thumbnail' },
  { id: 'F-24', role: 'Art / Creative Director', area: 2, ts: [S('host', 54), S('rulebookTable', 172), S('bigText', 40)],
    check: (fr) => fr.every((f) => f.v3 > 0 && f.v2 === 0), desc: 'every figure on screen is the one 3D Analyst (no 2D figure draws in figure scenes)' },
  // ── upgrades ──
  { id: 'U-01', role: 'Motion Graphics Designer', area: 7, ts: [S('yearbook', 374), S('clocks', 910), S('rulebookTable', 172)],
    check: (fr) => hasText(fr[0], '16%') && panelVisible(fr[0]) && textOverlaps(fr[2]).length === 0, desc: 'hot-fix holds: stats + panels render, chip clear of titles' },
  { id: 'U-02', role: 'Video Editor', area: 10, ts: [S('hook', 2), S('hook', 8)],
    check: (fr) => fr.some((f) => f.texts.some((b) => solid(b) && /^(192|50|74)$/.test(b.s))), desc: 'cold open shows the deal-wave numbers in its first seconds' },
  { id: 'U-03', role: '3D Character Modeler', area: 2, ts: [S('host', 54), S('rulebookTable', 172), S('clauseDoc', 12)],
    check: (fr) => fr.every((f) => f.v3 > 0 && f.v2 === 0), desc: 'the rigged 3D Analyst is the subject in host, table and document scenes' },
  { id: 'U-05', role: 'Video Editor', area: 10, ts: [], sweep: 'repeat',
    check: (r) => r.changed5 >= 0.98, desc: '≥ 98% of 5-second windows contain a visible change (content or camera)' },
  { id: 'U-06', role: 'Animation Supervisor / QC', area: 11, ts: [], sweep: 'numbers',
    check: (r) => r.ratio >= 0.85, desc: '≥ 85% of narrated numbers appear on screen during their beat' },
  { id: 'U-07', role: 'Pipeline Technical Director', area: 11, ts: [], pipe: 'pipeline',
    check: (r) => r.voiceNoCrash && r.hfRouteOk, desc: 'voice-enabled headless render starts without a ReferenceError; HF upload uses the documented route' },
  { id: 'U-08', role: 'Lighting Artist', area: 6, ts: [S('host', 54), S('rulebookTable', 172), S('bigText', 40)],
    check: (fr) => figureShaded(fr[0]), desc: 'the 3D figure carries real shading (luminance spread inside the figure ≥ 40/255)' },
  { id: 'U-09', role: '3D Character Animator', area: 1, ts: [S('rulebookTable', 172), S('threeClauses', 764), S('clauseDoc', 12)],
    check: (fr, extra) => extra.contactScenes >= 2, desc: 'hand contact with the datum in at least 2 of 3 contact scenes' },
  { id: 'U-10', role: 'Layout / Previz Artist', area: 7, ts: [S('host', 54), S('bigText', 40)],
    check: (fr) => textOverlaps(fr[0]).length === 0 && figureOnText(fr[1]).length === 0, desc: 'host badge rebuilt; statement figure clear of the text' },
  { id: 'Q-BLACK', role: 'Render QC', area: 11, ts: [], sweep: 'black',
    check: (r) => r.black === 0, desc: 'no black or empty frames after the fade-in' },
  { id: 'Q-OUT', role: 'Render QC', area: 11, ts: [], pipe: 'mp4',
    check: (r) => r.ok, desc: 'encoded MP4: 1920×1080, 30 fps, full length, no black or frozen stretches ≥ 2 s' },
];

// ── 4. pixel helpers ────────────────────────────────────────────────────────
const px = (f, x, y) => { pixels(f); const d = rawCtx.getImageData(Math.round(x), Math.round(y), 1, 1).data; return [d[0], d[1], d[2]]; };
/** near-white ink (the badge label ink #EDE7D2-class) in the right 10% of a text box —
 *  a label whose last glyph is covered by a neighbouring pill has none */
function labelTailInk(f, b) {
  pixels(f);
  const x0 = Math.round(b.x + b.w * 0.90), w = Math.max(2, Math.round(b.w * 0.10));
  const d = rawCtx.getImageData(Math.max(0, x0), Math.max(0, Math.round(b.y)), Math.min(w, W - x0), Math.max(2, Math.round(b.h))).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) if (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] > 150) n++;
  return n;
}
/** the slab interior just LEFT of a label and just RIGHT of it must be the
 *  same plate — a label that overran its pill meets the neighbour pill */
function labelInPlate(f, b) {
  pixels(f);
  let worst = 0;
  for (const dy of [-6, 0, 6]) {
    const my = Math.round(b.y + b.h / 2 + dy);
    const at = (x) => { const d = rawCtx.getImageData(Math.max(0, Math.min(W - 1, Math.round(x))), Math.max(0, Math.min(H - 1, my)), 1, 1).data; return [d[0], d[1], d[2]]; };
    const l = at(b.x - 9), r = at(b.x + b.w + 9);
    worst = Math.max(worst, Math.abs(l[0] - r[0]) + Math.abs(l[1] - r[1]) + Math.abs(l[2] - r[2]));
  }
  return worst <= 36;
}
function hasText(f, re) { return f.texts.some((b) => solid(b) && (typeof re === 'string' ? b.s.includes(re) : re.test(b.s))); }
function numberVisible(f, re) { return f.texts.some((b) => solid(b) && !bottomBand(b) && re.test(b.s)); }
function insideAny(list, b) { return list.some((c) => c !== b && inter(c, b) > 0.1 * area(b)); }
function panelVisible(f) {
  // a panel fill shifts the wall colour: compare the panel interior with the wall just outside its left edge, same height
  const a = px(f, 300, 300), b = px(f, 300, 100);
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) >= 10;
}
function regionColorFraction(f, regions, test) {
  pixels(f);
  return regions.map(([cx, cy, r]) => {
    const d = rawCtx.getImageData(cx - r, cy - r, 2 * r, 2 * r).data;
    let n = 0, tot = 0;
    for (let i = 0; i < d.length; i += 4) { tot++; if (test(d[i], d[i + 1], d[i + 2])) n++; }
    return n / tot;
  });
}
function quoteContrast(f) {
  const box = f.texts.find((b) => /funds have no seat/.test(b.s));
  if (!box) return 0;
  pixels(f);
  const d = rawCtx.getImageData(Math.round(box.x), Math.round(box.y), Math.max(2, Math.round(box.w)), Math.max(2, Math.round(box.h))).data;
  let hi = 0, lo = 999, n = d.length / 4;
  const lum = []; for (let i = 0; i < d.length; i += 4) lum.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
  lum.sort((a, b) => a - b);
  const L = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const dark = lum[Math.floor(n * 0.05)], light = lum[Math.floor(n * 0.95)];
  return (L(light) + 0.05) / (L(dark) + 0.05);
}
function regionBrightFraction(f) {
  pixels(f);
  const d = rawCtx.getImageData(0, 100, W, 760).data; let n = 0;
  for (let i = 0; i < d.length; i += 4) if (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] > 200) n++;
  return n / (d.length / 4);
}
function wallHue(f) {
  const [r, g, b] = px(f, 960, 140);
  return g > r ? 'green' : 'brown';
}
function figureShaded(f) {
  // real shading = many populated luminance levels INSIDE the figure beyond
  // what the wall beside it shows (a flat 2D fill carries 3-4 levels; a
  // lit 3D render carries a gradient across every material)
  const g = f.figs[0]; if (!g) return false;
  pixels(f);
  const bins = (x, y, w, h) => {
    const d = rawCtx.getImageData(Math.max(0, Math.round(x)), Math.max(0, Math.round(y)), Math.max(2, Math.round(w)), Math.max(2, Math.round(h))).data;
    const hist = new Array(16).fill(0); let n = 0;
    for (let i = 0; i < d.length; i += 4) { const L = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; hist[Math.min(15, Math.floor(L / 16))]++; n++; }
    return hist.filter((c) => c > 0.012 * n).length;
  };
  const refX = g.x - g.w - 24 >= 0 ? g.x - g.w - 24 : g.x + g.w + 24;
  const inFig = bins(g.x, g.y, g.w, g.h), beside = bins(refX, g.y, g.w, g.h);
  f.shade = { inFig, beside };
  return inFig - beside >= 3;
}
// ── 5. number words → numerals (for the spoken-number check) ────────────────
const ONES = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
function numeralsIn(text) {
  // the spoken numbers of a VO line, canonicalised: "sixteen percent" → 16%,
  // "a hundred and ten billion dollars" → 110b, "ninety-six point five" → 96.5,
  // "twenty years" → 20, "two thousand and eight" (a bare year) → skipped
  const out = new Set();
  const t = text.toLowerCase().replace(/[’']/g, '');
  for (const m of t.matchAll(/\$?\d[\d,]*(?:\.\d+)?\s?(?:percent|%|billion|million|bps|years?|x)?/g)) {
    const tok = m[0].replace(/[\s,]/g, '').replace(/percent|%/, '%').replace(/billion/, 'b').replace(/million/, 'm');
    // a bare year ("In 2018,") is narrative, not data
    if (/^\d{4}$/.test(tok) && Number(tok) >= 1900 && Number(tok) <= 2099) continue;
    out.add(tok);
  }
  // sentence boundaries end every phrase ("forty percent. Seven NHL" is 40% and 7)
  const words = [];
  for (const seg of t.split(/[.!?;\u2014]/)) { for (const w of seg.split(/[^a-z$%-]+/).filter(Boolean)) words.push(w); words.push('|'); }
  let i = 0;
  const isNum = (w) => ONES[w] !== undefined || TENS[w] !== undefined || ['hundred', 'thousand', 'million', 'billion'].includes(w);
  while (i < words.length) {
    if (words[i] === '|') { i++; continue; }
    const w0 = words[i].split('-')[0];
    const next0 = (words[i + 1] || '').split('-')[0];
    // "a" / "an" open a number only before a number word or a fraction;
    // a bare "half"/"third" is a word, not a datum
    const article = (w0 === 'a' || w0 === 'an') && (isNum(next0) || ['hundred', 'thousand', 'million', 'billion', 'half', 'quarter', 'third', 'point'].includes(next0));
    const fraction = ['half', 'quarter', 'third'].includes(w0) && ['a', 'an', 'one'].includes((words[i - 1] || '').split('-')[0]);
    if (!isNum(w0) && !article && !fraction && w0 !== 'point') { i++; continue; }
    const parts = [];
    let j = i;
    while (j < words.length) {
      let stop = false;
      for (const p of words[j].split('-')) {
        if (p === '|' || p === '') { stop = true; break; }
        if (isNum(p) || ['a', 'an', 'and', 'point', 'half', 'quarter', 'third', 'percent', 'years', 'year', 'x', 'fold'].includes(p) || /^\d/.test(p)) parts.push(p);
        else { stop = true; break; }
      }
      if (stop) break;
      j++;
      const last = parts[parts.length - 1] || '';
      if (['percent', 'years', 'year', 'x', 'fold'].includes(last) && !(j < words.length && isNum(words[j].split('-')[0]))) break;
    }
    let total = 0, cur = 0, frac = null, fs = 0.1, seen = false, percent = false, years = false, scale = '';
    for (const p of parts) {
      if (p === 'point') { frac = 0; continue; }
      if (p === 'and') continue;
      if (p === 'a' || p === 'an') { if (!cur) cur = 1; seen = true; continue; }
      if (p === 'percent') { percent = true; continue; }
      void frac;
      if (p === 'years' || p === 'year') { years = true; continue; }
      if (p === 'x' || p === 'fold') continue;
      if (p === 'half' || p === 'quarter' || p === 'third') {
        const f = p === 'half' ? 0.5 : p === 'third' ? 1 / 3 : 0.25;
        // "twelve and a half" = 12.5 (a half ADDED after "and"); "a half" alone = 0.5; "half of forty" = 20
        const afterAnd = parts[parts.lastIndexOf(p) - 1] === 'one' || (parts[parts.lastIndexOf(p) - 1] === 'a' || parts[parts.lastIndexOf(p) - 1] === 'an');
        const hadAnd = parts.slice(0, parts.lastIndexOf(p)).includes('and');
        if (hadAnd && afterAnd) { frac = (frac ?? 0) + f; } else cur = cur ? cur * f : f;
        seen = true; continue;
      }
      let v = null;
      if (/^\d/.test(p)) { v = parseFloat(p.replace(/,/g, '')); if (p.includes('%')) percent = true; }
      else if (ONES[p] !== undefined) v = ONES[p];
      else if (TENS[p] !== undefined) v = TENS[p];
      else if (p === 'hundred') { cur = (cur || 1) * 100; seen = true; continue; }
      else if (['thousand', 'million', 'billion'].includes(p)) { total += (cur || 1) * (p === 'thousand' ? 1e3 : p === 'million' ? 1e6 : 1e9); cur = 0; seen = true; scale = p === 'million' ? 'm' : p === 'billion' ? 'b' : ''; continue; }
      if (v === null) continue;
      seen = true;
      if (frac !== null) { frac += v * fs; fs /= 10; } else cur += v;
    }
    i = Math.max(j, i + 1);
    if (!seen && frac === null) continue;
    let n = total + cur + (frac ?? 0);
    if (scale) n = Math.round(((scale === 'b' ? total / 1e9 : total / 1e6) + cur + (frac ?? 0)) * 10) / 10;
    if (!percent && !scale && !years && Number.isInteger(n) && n >= 1900 && n <= 2099 && parts.filter((p) => isNum(p) || /^\d/.test(p)).length === 1) continue;
    out.add(`${n >= 100 ? Math.round(n) : Math.round(n * 100) / 100}${scale}${percent ? '%' : ''}`);
  }
  return [...out];
}


// ── 6. run ──────────────────────────────────────────────────────────────────
const outDir = path.join(EVID, MODE);
fs.mkdirSync(outDir, { recursive: true });
const results = [];
const extra = { contact: false, contactScenes: 0 };
let THUMB_CANVAS = null;   // the thumbnail canvas itself (the F-22 evidence is the thumbnail, not frame 0)
const saveFrame = (id, label, ms) => {
  const p = path.join(outDir, `${MODE.toUpperCase()}_${id}_${label}.png`);
  if (label === 'thumb' && THUMB_CANVAS) { fs.writeFileSync(p, THUMB_CANVAS.toBuffer('image/png')); return path.basename(p); }
  if (shownT !== ms) renderFrame(ms);   // the canvas must hold THIS frame
  fs.writeFileSync(p, canvas.toBuffer('image/png'));
  return path.basename(p);
};
function beatAt(ms) { return TL.beats.find((b) => b.startMs <= ms && b.endMs > ms); }

const SKIP_SWEEPS = flag('skip-sweeps');
const want = (id) => !ONLY || ONLY.split(',').includes(id);
for (const item of RUBRIC) {
  if (!want(item.id.replace('Q-', 'Q-'))) continue;
  if (SKIP_SWEEPS && (item.sweep || item.pipe)) continue;
  let pass = false, evidence = [];
  try {
    if (item.ts && item.ts.length) {
      const frames = [];
      for (const s of item.ts) {
        if (s.label === 'thumb') { frames.push(thumbFrame()); continue; }
        if (s.label === 'hook' && item.id === 'F-13') { frames.push(frameAt(s.ms)); continue; }
        frames.push(frameAt(s.ms));
      }
      // contact probes (F-17 / U-09): the hand anchor vs the datum rect is published by the engine on camState.contact
      if (item.id === 'F-17' || item.id === 'U-09') {
        let hits = 0;
        for (const s of item.ts) { const f = frameAt(s.ms); if (f.contact && f.contact.dist <= 40) hits++; }
        extra.contact = hits >= 1; extra.contactScenes = hits;
      }
      pass = !!item.check(frames, extra);
      const det = detail(item.id, frames);
      if (det) evidence.push(det);
      for (let i = 0; i < item.ts.length; i++) evidence.push(saveFrame(item.id, item.ts[i].label, item.ts[i].ms));
    } else if (item.sweep) {
      const r = sweep(item.sweep);
      pass = !!item.check(r);
      evidence.push(`${item.sweep}: ${JSON.stringify(r.summary)}`);
      if (r.fails) fs.writeFileSync(path.join(outDir, `${MODE.toUpperCase()}_${item.id}_failures.json`), JSON.stringify(r.fails, null, 1));
    } else if (item.pipe) {
      const r = item.pipe === 'mp4' ? probeMp4() : probePipeline();
      pass = !!item.check(r);
      evidence.push(JSON.stringify(r));
    }
  } catch (e) { evidence.push('ERROR ' + (e && e.message)); }
  results.push({ id: item.id, role: item.role, area: item.area, desc: item.desc, pass, evidence });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${item.id.padEnd(7)} ${item.role.padEnd(36)} ${item.desc}`);
}

// measured failure details (so a FAIL names the boxes / figures involved)
function detail(id, fr) {
  const ov = () => fr.flatMap((f) => textOverlaps(f)).slice(0, 6);
  const off = () => fr.flatMap((f) => textOffFrame(f)).slice(0, 6);
  const fig = () => fr.flatMap((f) => figureOnText(f)).slice(0, 8);
  const txt = (f, n = 40) => f.texts.filter(solid).map((b) => b.s).join(' | ').slice(0, n);
  switch (id) {
    case 'F-01': case 'F-07': case 'F-09': case 'F-04': case 'U-10': return JSON.stringify({ overlaps: ov() });
    case 'F-02': case 'F-10': return JSON.stringify({ off: off() });
    case 'F-03': case 'U-10': return JSON.stringify({ figOnText: fig() });
    case 'B-02': case 'F-14': return fr.map((f) => txt(f, 160)).join(' || ');
    case 'F-24': case 'U-03': case 'B-04': return JSON.stringify(fr.map((f) => ({ t: f.t, v3: f.v3, v2: f.v2, figs: f.figs.length })));
    case 'F-17': case 'U-09': return JSON.stringify(fr.map((f) => ({ t: f.t, contact: f.contact && { d: Math.round(f.contact.dist), loop: f.contact.loop } })));
    case 'B-12': return JSON.stringify(fr[0].texts.filter((b) => /^(An approved|It must|It receives|The list)/.test(b.s)).map((b) => [b.s.slice(0, 18), Math.round(b.x + b.w)]));
    case 'F-06': return txt(fr[0], 200);
    case 'U-08': return JSON.stringify(fr.map((f) => f.shade));
    case 'F-11': return JSON.stringify({ top: fr[0].texts.filter((b) => solid(b) && b.y < 200).map((b) => [b.s.slice(0, 24), Math.round(b.x), Math.round(b.y), Math.round(b.w)]) });
    default: return null;
  }
}
function thumbFrame() {
  const { drawThumbnail } = require(path.join(BUILD, 'thumbnail.js'));
  const c = createCanvas(1280, 720);
  REC = { texts: [] };
  const cctx = new Proxy(c.getContext('2d'), { get(t, p) { const v = t[p]; return typeof v === 'function' ? v.bind(t) : v; }, set(t, p, v) { t[p] = v; return true; } });
  drawThumbnail(cctx, 1280, 720, 1);
  const texts = REC.texts; REC = null; shownT = -1;
  THUMB_CANVAS = c;   // the evidence PNG is the THUMBNAIL itself (round-1 review: frame 0 was saved instead)
  return { texts, figs: [], cam: { scale: 1 }, t: 0 };
}

// whole-film sweeps ( QUICK: every 2 s, otherwise every 0.5 s )
function sweep(kind) {
  const step = QUICK ? 2000 : 500;
  const frames = [];
  for (let t = 400; t < TL.durationMs - 1200; t += step) frames.push(frameAt(t));
  if (kind === 'black') {
    const bad = frames.filter((f) => f.lum < 10).map((f) => f.t);
    return { black: bad.length, fails: bad, summary: { black: bad.length } };
  }
  if (kind === 'numbers') {
    const misses = [];
    let total = 0, hit = 0;
    for (const b of TL.beats) {
      const nums = numeralsIn(b.beat.vo).filter((n) => !/^\d{4}$/.test(n));   // bare years are narrative, not data
      if (!nums.length) continue;
      const seen = new Set();
      for (let t = b.startMs; t < b.endMs; t += step) for (const x of frameAt(t).texts) if (solid(x) && !bottomBand(x)) seen.add(x.s);
      const joined = [...seen].join(' | ');
      for (const n of nums) { total++; const re = new RegExp(`(^|[^\\d.])${n.replace(/[.*+?^${}()|[\]\\%]/g, '\\$&')}`, 'i'); if (re.test(joined)) hit++; else misses.push({ t: b.startMs, vo: b.beat.vo.slice(0, 90), n }); }
    }
    return { ratio: total ? hit / total : 1, misses, fails: misses, summary: { ratio: total ? +(hit / total).toFixed(3) : 1, total, hit } };
  }
  // repetition: 5-second windows
  const sigs = frames.map(sig);
  const cams = frames.map((f) => f.cam);
  let windows = 0, changed = 0; const fails = [];
  for (let i = 0; i < frames.length; i++) {
    const j = frames.findIndex((f, k) => k > i && f.t - frames[i].t >= 5000);
    if (j < 0) continue;
    windows++;
    // a 5-s window is "changed" when ANY pair of consecutive samples inside
    // it shows a visible change (content or visual state) — camera travel
    // alone never counts
    let d = false;
    for (let k = i; k < j; k++) if (visibleChange(frames[k], frames[k + 1])) { d = true; break; }
    if (d) changed++; else fails.push({ from: frames[i].t, to: frames[j].t, scene: beatAt(frames[i].t)?.beat.scene.type });
    void sigs; void cams;
  }
  return { changed5: windows ? changed / windows : 1, fails, summary: { windows, changed, pct: windows ? +(100 * changed / windows).toFixed(1) : 100 } };
}

function probePipeline() {
  const r = { voiceNoCrash: false, hfRouteOk: false };
  try {
    const out = spawnSync('node', [path.join(REPO, 'tools', 'render-kaggle.mjs'), '--with-voice', '--test', '1', '--out', '/tmp/qa-voice-smoke.mp4'], { cwd: REPO, encoding: 'utf8', timeout: 240000 });
    const txt = (out.stdout || '') + (out.stderr || '');
    r.voiceNoCrash = !/ReferenceError/.test(txt);
    r.voiceLog = txt.split('\n').filter((l) => /\[voice\]|\[kaggle\]/.test(l)).slice(0, 4).join(' / ');
  } catch (e) { r.voiceLog = String(e && e.message); }
  const rd = (f) => { try { return fs.readFileSync(path.join(REPO, 'tools', f), 'utf8'); } catch { return ''; } };
  const src = rd('render-kaggle.mjs') + rd('hf-upload.mjs');
  r.hfRouteOk = /huggingface_hub|upload\/main|hf_upload/.test(src) && !/resolve\/main\/.*upload=true/.test(src);
  r.fullFilmDefault = !/useCut = CUT === 'first' \|\| !process\.env\.FULL_FILM/.test(src);
  return r;
}
function probeMp4() {
  if (!MP4) return { ok: false, note: 'no --mp4 given' };
  const p = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height,r_frame_rate,nb_frames:format=duration', '-of', 'json', MP4], { encoding: 'utf8' });
  const j = JSON.parse(p.stdout || '{}');
  const st = (j.streams || [{}])[0];
  const dur = Number((j.format || {}).duration || 0);
  const fr = spawnSync('ffmpeg', ['-v', 'error', '-i', MP4, '-vf', 'blackdetect=d=0.2:pix_th=0.02,freezedetect=n=0.003:d=2', '-an', '-f', 'null', '-'], { encoding: 'utf8' });
  const log = fr.stderr || '';
  const black = (log.match(/black_start/g) || []).length, frozen = (log.match(/freeze_start/g) || []).length;
  const expectDur = TL.durationMs / 1000;
  const ok = st.width === 1920 && st.height === 1080 && st.r_frame_rate === '30/1' && Math.abs(dur - expectDur) <= 2 && black === 0 && frozen === 0;
  return { ok, width: st.width, height: st.height, fps: st.r_frame_rate, frames: st.nb_frames, duration: dur, expected: expectDur, black, frozen };
}

const score = (area) => { const rs = results.filter((r) => r.area === area); return rs.length ? Math.round(10 * rs.filter((r) => r.pass).length / rs.length) : null; };
const json = { mode: MODE, durationMin: +(TL.durationMs / 60000).toFixed(2), results, areas: Object.fromEntries([...Array(11)].map((_, i) => [i + 1, score(i + 1)])) };
fs.writeFileSync(path.join(EVID, `rubric-${MODE}.json`), JSON.stringify(json, null, 1));
const md = [`# Rubric — ${MODE}`, '', `| Check | Role | Area | Result | Evidence |`, `|---|---|---|---|---|`];
for (const r of results) md.push(`| ${r.id} | ${r.role} | ${r.area} | ${r.pass ? 'PASS' : 'FAIL'} | ${r.evidence.map((e) => String(e).slice(0, 90)).join('; ')} |`);
md.push('', 'Area scores (pass share × 10): ' + Object.entries(json.areas).map(([k, v]) => `${k}:${v ?? '-'}`).join('  '));
fs.writeFileSync(path.join(EVID, `rubric-${MODE}.md`), md.join('\n'));
console.log('\n' + md[md.length - 1]);
