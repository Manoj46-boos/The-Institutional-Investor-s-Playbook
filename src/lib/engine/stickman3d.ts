/**
 * THE ANALYST — the film's one rigged 3D character, as a hybrid loop bank
 * (December 2026 review, Part 3 — THE SIGNATURE 3D CHARACTER).
 *
 * ONE character (blender/analyst_rig.py: skinned armature, 2-bone IK arms
 * and legs, tie bones, facial rig) is rendered ONCE, offline, as a bank of
 * reusable loops (blender/render_loops.py — Cycles, transparent film,
 * Kaggle-safe CPU/GPU). The 2D engine composites those frames as its
 * SUBJECT LAYER and keeps everything that makes the film look like one
 * production: the one-light ground shadow, the camera, the data world.
 *
 * Contract (the part the film's layout depends on):
 *  - assets: public/loops3d/<loop>/f####.png (RGBA) + manifest.json with
 *    the MEASURED geometry (feet, head, and the finger tip of every frame);
 *  - scale law: the figure's height is 260 × rig px — the same number the
 *    2D rig used, so every existing staging keeps its proportions;
 *  - CONTACT IS SOLVED, NOT GUESSED: when a scene hands a datum to
 *    drawAnalyst(), the figure is placed so the finger tip (manifest) lands
 *    ON the datum, and camState.contact publishes the residual distance so
 *    the rubric can measure it on the rendered frame;
 *  - every draw registers the figure's body rect with the collision guard
 *    (cls 'host') and the occupancy registry, exactly like the 2D rig;
 *  - if a frame is not loaded the draw returns false and the caller's 2D
 *    fallback runs — the film never renders without a subject.
 */
import { camState } from './effects';
import { registerRect } from './collision';
import { frameContext, registerFigureArea } from './composition';
import type { CamContact } from './effects';

export const LOOPS3D_NAMES = [
  'walk', 'present', 'talk', 'think', 'wave', 'shock', 'hold_card',
  'point_low_strike', 'point_low_hold', 'point_mid_strike', 'point_mid_hold',
  'point_high_strike', 'point_high_hold',
] as const;
export type Loop3dName = typeof LOOPS3D_NAMES[number];
export type PointBand = 'low' | 'mid' | 'high';

export interface Loop3dSpec {
  name: string;
  frames: number;
  fps: number;
  cycle: boolean;
  pose: string;
  /** per frame: the finger tip(s) in frame px — { R: [x, y] } (L for hold_card) */
  hands: Record<string, number[]>[];
}
export interface Loops3dManifest {
  fps: number; w: number; h: number; yaw: number;
  feet: number[]; head: number[]; figH: number;
  loops: Loop3dSpec[];
}

const LOOP_FPS = 24;
/** fallback geometry (the measured values of the shipped bank) — used only
 *  until the manifest loads, or if it is missing */
const FALLBACK: Loops3dManifest = {
  fps: 24, w: 640, h: 800, yaw: 40, feet: [320, 689.2], head: [320, 134.5], figH: 554.7,
  loops: [
    { name: 'walk', frames: 24, fps: 24, cycle: true, pose: 'walk', hands: [] },
    { name: 'present', frames: 24, fps: 24, cycle: true, pose: 'present', hands: [] },
    { name: 'talk', frames: 24, fps: 24, cycle: true, pose: 'talk', hands: [] },
    { name: 'think', frames: 24, fps: 24, cycle: true, pose: 'think', hands: [] },
    { name: 'wave', frames: 24, fps: 24, cycle: true, pose: 'wave', hands: [] },
    { name: 'shock', frames: 18, fps: 24, cycle: false, pose: 'shock', hands: [] },
    { name: 'hold_card', frames: 12, fps: 24, cycle: true, pose: 'hold_card', hands: [] },
    { name: 'point_low_strike', frames: 14, fps: 24, cycle: false, pose: 'point_low', hands: [] },
    { name: 'point_low_hold', frames: 12, fps: 24, cycle: true, pose: 'point_low', hands: [] },
    { name: 'point_mid_strike', frames: 14, fps: 24, cycle: false, pose: 'point_mid', hands: [] },
    { name: 'point_mid_hold', frames: 12, fps: 24, cycle: true, pose: 'point_mid', hands: [] },
    { name: 'point_high_strike', frames: 14, fps: 24, cycle: false, pose: 'point_high', hands: [] },
    { name: 'point_high_hold', frames: 12, fps: 24, cycle: true, pose: 'point_high', hands: [] },
  ],
};
let MANIFEST: Loops3dManifest = FALLBACK;
const specOf = (name: string): Loop3dSpec | undefined => MANIFEST.loops.find((l) => l.name === name) ?? FALLBACK.loops.find((l) => l.name === name);

const isNode = typeof process !== 'undefined' && !!(process as { versions?: { node?: string } }).versions?.node;

/** CJS-safe lazy requires (the tsc harness build is CommonJS; in browser
 *  bundles `require` is undefined and these branches never run). */
function nodeRequire(mod: string): unknown | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return typeof require === 'function' ? require(mod) : null;
  } catch { return null; }
}

type Img = unknown; // CanvasImage (node-canvas Image | HTMLImageElement)
const cache = new Map<string, Img | null>();
let loading: false | 'done' = false;

function publicDir(): string | null {
  const pth = nodeRequire('path') as { resolve(...s: string[]): string; basename(p: string): string } | null;
  if (!pth) return null;
  try {
    const dir = (typeof __dirname === 'string') ? __dirname : null;
    if (dir) {
      // the compiled harness build sits in <repo>/.qa-build | .render-check-build | dist
      const up = pth.resolve(dir, '..');
      if (pth.basename(up) !== 'lib') return pth.resolve(up, 'public');
      return pth.resolve(up, '..', '..', 'public');
    }
  } catch { /* fall through */ }
  return pth.resolve(process.cwd(), 'public');
}

function assetPath(loop: string, i: number): string {
  const f = `f${String(i).padStart(4, '0')}.png`;
  if (isNode) {
    const d = publicDir();
    return d ? `${d}/loops3d/${loop}/${f}` : `public/loops3d/${loop}/${f}`;
  }
  return `/loops3d/${loop}/${f}`;
}

function adoptManifest(m: Partial<Loops3dManifest> | null | undefined): void {
  if (!m || !Array.isArray(m.loops) || !m.loops.length) return;
  MANIFEST = {
    fps: m.fps ?? LOOP_FPS, w: m.w ?? 640, h: m.h ?? 800, yaw: m.yaw ?? 40,
    feet: m.feet ?? FALLBACK.feet, head: m.head ?? FALLBACK.head, figH: m.figH ?? FALLBACK.figH,
    loops: m.loops.map((l) => ({ name: l.name, frames: l.frames, fps: l.fps ?? LOOP_FPS, cycle: !!l.cycle, pose: l.pose ?? l.name, hands: l.hands ?? [] })),
  };
}

/** Sync load (node). Browser callers go through preloadLoops3d(). */
export function loadLoops3dManifest(): Loops3dManifest {
  if (isNode && MANIFEST === FALLBACK) {
    try {
      const fsMod = nodeRequire('fs') as { readFileSync(p: string, enc: string): string } | null;
      const d = publicDir();
      if (fsMod && d) adoptManifest(JSON.parse(fsMod.readFileSync(`${d}/loops3d/manifest.json`, 'utf8')));
    } catch { /* fallback geometry stays */ }
  }
  return MANIFEST;
}

/** Async preload. Node (Kaggle/harness): node-canvas loadImage + the
 *  manifest. Browser: Image elements + fetch. Safe to call twice. */
export async function preloadLoops3d(): Promise<void> {
  if (loading === 'done') return;
  loading = 'done';
  if (isNode) loadLoops3dManifest();
  else if (typeof fetch === 'function') {
    try { adoptManifest(await (await fetch('/loops3d/manifest.json')).json()); } catch { /* fallback */ }
  }
  let loadImage: ((p: string) => Promise<Img>) | null = null;
  if (isNode) {
    try {
      const canvasMod = nodeRequire('canvas') as { loadImage?: (p: string) => Promise<Img> } | null;
      if (canvasMod?.loadImage) loadImage = (p: string) => canvasMod.loadImage!(p);
    } catch { loadImage = null; }
  } else if (typeof Image !== 'undefined') {
    loadImage = (p: string) => new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = p;
    });
  }
  if (!loadImage) return;
  const jobs: Promise<void>[] = [];
  for (const loop of LOOPS3D_NAMES) {
    const n = specOf(loop)?.frames ?? 0;
    for (let i = 0; i < n; i++) {
      const p = assetPath(loop, i);
      jobs.push((async () => {
        if (isNode) {
          const fsMod = nodeRequire('fs') as { existsSync(p: string): boolean } | null;
          if (fsMod && !fsMod.existsSync(p)) { cache.set(p, null); return; }
        }
        try { cache.set(p, await loadImage(p)); } catch { cache.set(p, null); }
      })());
    }
  }
  await Promise.all(jobs);
}

/** How many frames actually loaded (the readiness probe in tools). */
export function loops3dReady(): number {
  let n = 0;
  for (const v of cache.values()) if (v) n++;
  return n;
}

/** figure geometry in FRAME px (feet, head, height) */
export function loops3dGeometry(): { feet: [number, number]; head: [number, number]; figH: number; w: number; h: number } {
  return { feet: [MANIFEST.feet[0], MANIFEST.feet[1]], head: [MANIFEST.head[0], MANIFEST.head[1]], figH: MANIFEST.figH, w: MANIFEST.w, h: MANIFEST.h };
}

/** ROUND-2 REVIEW (the 60 px safe area): the bank's widest opaque extents
 *  either side of the feet column, in sprite px — measured over every frame
 *  of every loop (left 247 = the point strike, right 187 = the shock recoil). */
export const BANK_EXT = { left: 247, right: 187 };
export const SAFE_MARGIN = 60;

/** The feet column's safe-area law: the WIDEST bank pose keeps its outermost
 *  pixel ≥ 60 px inside the right frame edge, so no gesture (talk, present,
 *  shock) reaches the edge whatever the staging or the camera parallax does.
 *  Loop-independent — a stance change never shifts the feet. A walk-in still
 *  arrives from off-frame: while walking, the clamp only engages over the
 *  last 160 px before the limit, so the arrival has no step. */
export function analystSafeX(x: number, rig: number, mirror: boolean, walking: boolean): number {
  const fc = frameContext();
  const s = (260 * rig) / MANIFEST.figH;
  // scenes draw inside the camera stack (screen = W/2 + camX + (x − W/2)·sc),
  // so the screen-space margin is solved back into scene space
  const sc = Math.min(camState.scale || 1, 1.12); // the director caps the push at 1.12
  const camX = camState.dx / sc;
  const half = fc.W / 2;
  const limit = half + (fc.W - SAFE_MARGIN - (mirror ? BANK_EXT.left : BANK_EXT.right) * s * sc - half - camX) / sc;
  if (x <= limit) return x;
  const k = walking ? clamp01((limit + 160 - x) / 160) : 1;
  return x - k * (x - limit);
}

export interface AnalystOpts {
  /** the film's figure scale law (the number drawStickmanV2 receives) */
  rig: number;
  /** 0-1 presence alpha */
  alpha: number;
  /** which way the figure faces (the bank is rendered facing screen-left) */
  faceDir?: 'left' | 'right';
  /** frame phase offset so parallel figures never lock-step */
  seed?: number;
  /** entrance / crossing: the walk cycle */
  walking?: boolean;
  /** the voice is live: the talk loop */
  speaking?: boolean;
  /** an explicit loop (wins over walking/speaking) */
  loop?: Loop3dName;
  /** scene-ms a shock lands → the 18-frame one-shot, then the base loop */
  shockAt?: number;
  /** a datum the hand must land ON: strike (anticipation → hit) then hold */
  pointAt?: { x: number; y: number; t0: number };
  /** foreground parallax amount (0 = rides the camera exactly) */
  parallax?: number;
  /** 0-1 landing squash about the feet */
  squash?: number;
}

/** the hand tip of a loop frame in frame px (null when the loop has no hand) */
export function loop3dHand(loop: string, fIdx: number): { side: 'L' | 'R'; x: number; y: number } | null {
  const sp = specOf(loop);
  const h = sp?.hands?.[fIdx];
  if (!h) return null;
  const side = h.R ? 'R' : h.L ? 'L' : null;
  if (!side) return null;
  return { side, x: h[side]![0], y: h[side]![1] };
}

/** which point band lands the hand at `dy` px above the feet for `rig` */
export function pointBandFor(dy: number, rig: number): PointBand {
  // measured on the shipped bank: the tip sits at −0.49 / −0.65 / −0.95 of
  // the figure height for the low / mid / high holds (manifest hands)
  const f = dy / (260 * rig);
  if (f < -0.80) return 'high';
  if (f < -0.57) return 'mid';
  return 'low';
}

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const easeOutCubic = (x: number): number => 1 - Math.pow(1 - x, 3);

/**
 * Draw the Analyst at (x, groundY): x = the feet column, groundY = the floor
 * line the shoes stand on. With `pointAt`, x is re-solved so the finger tip
 * lands on the datum (the ground is kept). Returns true when a frame was
 * drawn; false = caller runs its 2D fallback.
 */
export function drawStickmanV3(
  ctx: CanvasDrawCtx,
  xIn: number,
  groundY: number,
  t: number,
  opts: AnalystOpts
): boolean {
  loadLoops3dManifest();
  const face = opts.faceDir ?? 'left';
  const mirror = face === 'right';
  let loop: string = opts.loop ?? (opts.walking ? 'walk' : opts.speaking ? 'talk' : 'present');
  let fIdx: number;
  const seedOff = (opts.seed ?? 0) % 5;
  const fps = MANIFEST.fps;
  if (opts.shockAt !== undefined && t >= opts.shockAt && t < opts.shockAt + 750) {
    loop = 'shock';
    fIdx = Math.min(specOf('shock')!.frames - 1, Math.floor(((t - opts.shockAt) / 1000) * fps));
  } else if (opts.pointAt && !opts.walking && opts.loop !== 'walk' && opts.loop !== 'hold_card') {
    const band = pointBandFor(opts.pointAt.y - groundY, opts.rig);
    const since = t - opts.pointAt.t0;
    if (since < 0) {
      loop = opts.speaking ? 'talk' : 'present';
      fIdx = Math.floor(((t / 1000) * fps + seedOff)) % specOf(loop)!.frames;
    } else if (since < 360) {
      loop = `point_${band}_strike`;
      // the strike bank spans −200 ms (anticipation) → +340 ms (hit + settle)
      const u = (since + 200) / 560;
      fIdx = Math.max(0, Math.min(specOf(loop)!.frames - 1, Math.floor(u * specOf(loop)!.frames)));
    } else {
      loop = `point_${band}_hold`;
      fIdx = Math.floor(((since - 360) / 1000) * fps + seedOff) % specOf(loop)!.frames;
    }
  } else {
    fIdx = Math.floor(((t / 1000) * fps + seedOff)) % specOf(loop)!.frames;
  }
  const sp = specOf(loop);
  if (!sp) return false;
  const p = assetPath(loop, fIdx);
  const img = cache.get(p);
  if (!img) return false;
  // ROUND-1 REVIEW (a gesture on every caption change, never a pop): when
  // the routed loop changes — present ↔ think on the sentence clock, a
  // point strike after a stance — the outgoing loop keeps cycling UNDER
  // the new one for 180 ms. Designed continuations (strike → hold of the
  // same band, the walk, the shock) cut as animated.
  const fadeKey = `${Math.round(xIn)}|${Math.round(groundY)}|${mirror ? 1 : 0}`;
  let under: { img: Img; fIdx: number; loop: string } | null = null;
  let underA = 0;
  // only a walk START and the shock hit cut (both are designed hits);
  // every other loop change — stance flips, walk arrival, strike → hold —
  // crossfades for 200 ms from the outgoing loop's LAST DRAWN frame
  const cont = (a: string, b: string): boolean => b === 'walk' || b === 'shock';
  let st = LAST_LOOP.get(fadeKey);
  if (!st || st.loop !== loop || (st.fromT !== undefined && t < st.fromT)) {
    st = st && !cont(st.loop, loop)
      ? { loop, fIdx, from: st.loop, fromF: st.fIdx, fromT: t }
      : { loop, fIdx };
    LAST_LOOP.set(fadeKey, st);
  } else {
    st.fIdx = fIdx;
  }
  if (st.from !== undefined && st.fromT !== undefined) {
    const k = Math.min(1, (t - st.fromT) / 200);
    if (k < 1) {
      const ps = specOf(st.from);
      // a cycling loop keeps moving under the new pose; a one-shot holds its last frame
      const pf = ps ? (((ps as { cycle?: boolean }).cycle) ? Math.floor(((t / 1000) * fps + seedOff)) % ps.frames : (st.fromF ?? 0)) : 0;
      const pImg = ps ? cache.get(assetPath(st.from, pf)) : undefined;
      if (pImg) { under = { img: pImg, fIdx: pf, loop: st.from ?? loop }; underA = 1 - k; }
    }
  }

  // the film's scale law: the figure is 260 × rig px tall
  const targetH = 260 * opts.rig;
  const s = targetH / MANIFEST.figH;
  const dw = MANIFEST.w * s, dh = MANIFEST.h * s;
  const fx = MANIFEST.feet[0], fy = MANIFEST.feet[1];
  // foreground parallax (the 2D presenter's law: the figure slides against
  // its stage on every camera move)
  const pAmt = opts.parallax ?? 0;
  let x = xIn + camState.dx * pAmt;
  let gy = groundY + camState.dy * pAmt;
  // CONTACT: re-solve the feet column so the tip lands ON the datum. The
  // hand must move with the object it touches, so a pointing figure rides
  // the scene exactly (the parallax stands down while the touch is live).
  const hand = loop3dHand(loop, fIdx);
  let dist = NaN;
  let solved = false; // an x-solved contact keeps its palm ON the datum
  if (hand) {
    const hx = (mirror ? MANIFEST.w - hand.x : hand.x) - fx;
    const hy = hand.y - fy;
    if (opts.pointAt) {
      // the root steps toward the datum only when the datum is inside the
      // arm's reach (+80px of lean); a far strip is pointed AT, not touched
      const reach = Math.abs(hx) * s;
      const gap = Math.abs(opts.pointAt.x - x);
      if (t >= opts.pointAt.t0 && gap <= reach + 200) {
        x = opts.pointAt.x - hx * s;
        solved = true;
        const gySolved = opts.pointAt.y - hy * s;
        if (Math.abs(gySolved - gy) <= 48) gy = gySolved;
      }
      dist = Math.hypot(x + hx * s - opts.pointAt.x, gy + hy * s - opts.pointAt.y);
    }
    camState.contact = { x: x + hx * s, y: gy + hy * s, tx: opts.pointAt?.x ?? NaN, ty: opts.pointAt?.y ?? NaN, dist, hand: hand.side, loop };
  } else if (camState.contact) {
    camState.contact = { ...camState.contact, dist: NaN };
  }
  // ROUND-2 REVIEW (the 60 px safe area): a gesture never reaches the frame
  // edge — see analystSafeX (loop-independent, so no stance change moves the
  // feet). A solved contact is the exception: the palm stays ON its datum.
  const xSolved = x;
  if (!solved) x = analystSafeX(x, opts.rig, mirror, !!opts.walking || loop === 'walk');
  if (x !== xSolved && camState.contact) camState.contact = { ...camState.contact, x: camState.contact.x + (x - xSolved) };
  const squash = clamp01(opts.squash ?? 0);
  const sy = 1 - 0.06 * squash, sx = 1 + 0.05 * squash;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, opts.alpha));
  ctx.translate(x, gy);
  if (mirror) ctx.scale(-sx, sy); else ctx.scale(sx, sy);
  if (under) { ctx.globalAlpha *= underA; ctx.drawImage(under.img as never, -fx * s, -fy * s, dw, dh); ctx.globalAlpha = Math.max(0, Math.min(1, opts.alpha)); }
  ctx.drawImage(img as never, -fx * s, -fy * s, dw, dh);
  ctx.restore();
  subjectLedger.v3++;
  v3Drawn = { loop, fIdx, x, y: gy, s, hand };
  return true;
}

export interface CanvasDrawCtx {
  save(): void; restore(): void; globalAlpha: number;
  drawImage(im: Img, dx: number, dy: number, dw: number, dh: number): void;
  translate(dx: number, dy: number): void; scale(sx: number, sy: number): void;
  rotate(a: number): void; fillRect(x: number, y: number, w: number, h: number): void;
  fillText(s: string, x: number, y: number): void;
  fillStyle: string; font: string; textAlign: string;
}
/** per-frame subject ledger: how many 3D Analyst draws and how many 2D rig
 *  draws painted the frame (reset by the director; read by the QA rubric) */
export const subjectLedger = { v3: 0, v2: 0 };
let v3Drawn: { loop: string; fIdx: number; x: number; y: number; s: number; hand: { side: 'L' | 'R'; x: number; y: number } | null } | null = null;
const LAST_LOOP = new Map<string, { loop: string; fIdx: number; from?: string; fromF?: number; fromT?: number }>();
/** the director's sentence clock for the Analyst route (set per frame) */
export const analystClock = { sentenceId: '', sentenceT: 0 };
const STANCE = { sent: '', flip: 0 };


/** what the last drawStickmanV3 drew (for the ground shadow + the guard) */
export function lastAnalystDraw(): typeof v3Drawn { return v3Drawn; }

/** the body rect of the figure just drawn (scene px) — the collision guard's
 *  'host' band and the occupancy registry's figure area */
export function analystBand(loop: string, x: number, groundY: number, rig: number): { x: number; y: number; w: number; h: number } {
  loadLoops3dManifest();
  const s = (260 * rig) / MANIFEST.figH;
  // body core ≈ ±0.115 figH (the suit's shoulder line); the point/present
  // arm is accounted for by the contact rect (the hand never plates text)
  const half = 0.115 * MANIFEST.figH * s;
  return { x: x - half, y: groundY - MANIFEST.figH * s - 4, w: half * 2, h: MANIFEST.figH * s + 10 };
}

/** The film's ground-contact law, drawn under the Analyst (the same
 *  ambient + crisp ellipse pair the 2D renderer ships — the 3D figure
 *  inherits the film's one-light ground story). */
export function drawLoop3dGroundShadow(
  ctx: { save(): void; restore(): void; globalAlpha: number; beginPath(): void; ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number): void; fill(): void; fillStyle: string },
  x: number, groundY: number, rig: number, alpha: number, skew = 1
): void {
  loadLoops3dManifest();
  const s = (260 * rig) / MANIFEST.figH;
  const rx = 62 * s * skew, ry = 12 * s;
  ctx.save();
  ctx.globalAlpha = 0.26 * alpha;
  ctx.fillStyle = '#101820';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 2 * s, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.40 * alpha;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 2 * s, rx * 0.60, ry * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** keep the old export name working for callers that used it as a band */
export const loop3dBand = analystBand;

/** The occupancy registry records SCREEN space: the figure draws inside the
 *  camera stack, so its band is mapped through the transform the director
 *  applies (screen = W/2 + camX + (x − W/2)·sc, push capped at 1.12) — the
 *  same space the QA recorder measures text boxes in. */
function bandOnScreen(b: { x: number; y: number; w: number; h: number }, W: number, H: number): { x: number; y: number; w: number; h: number } {
  const sc = Math.min(camState.scale || 1, 1.12);
  const camX = camState.dx / sc, camY = camState.dy / sc;
  return { x: W / 2 + camX + (b.x - W / 2) * sc, y: H / 2 + camY + (b.y - H / 2) * sc, w: b.w * sc, h: b.h * sc };
}

/** one call for the scenes: shadow + figure + guard band + occupancy.
 *  Returns true when the 3D Analyst owns this frame's subject layer. */
export function drawAnalyst(
  ctx: CanvasDrawCtx,
  sceneKey: string,
  x: number,
  groundY: number,
  rig: number,
  t: number,
  opts: AnalystOpts,
  group?: string
): boolean {
  loadLoops3dManifest();
  const pAmt = opts.parallax ?? 0;
  // the shadow follows the same safe-area law as the feet (round-2 review);
  // a contact-solved figure keeps its staged shadow column
  const sx0 = x + camState.dx * pAmt;
  const sx = opts.pointAt ? sx0 : analystSafeX(sx0, rig, opts.faceDir === 'right', !!opts.walking);
  drawLoop3dGroundShadow(ctx as never, sx, groundY + camState.dy * pAmt, rig, opts.alpha, 1);
  if (!drawStickmanV3(ctx, x, groundY, t, opts)) return false;
  const d = lastAnalystDraw()!;
  const band = analystBand(d.loop, d.x, d.y, rig);
  registerRect(`analyst3d@${Math.round(d.x)},${Math.round(d.y)}`, band.x, band.y, band.w, band.h, 'host');
  const fc = frameContext();
  const sb = bandOnScreen(band, fc.W, fc.H);
  registerFigureArea(fc.sceneKey, `${sceneKey}-analyst`, sb.x, sb.y, sb.w, sb.h, fc.W, fc.H, group);
  if (d.hand) {
    // the hand's own rect: 28 px about the tip, so the guard keeps the
    // caption pill and the watermark clear of the gesture too
    const hx = d.x + ((opts.faceDir === 'right' ? MANIFEST.w - d.hand.x : d.hand.x) - MANIFEST.feet[0]) * d.s;
    const hy = d.y + (d.hand.y - MANIFEST.feet[1]) * d.s;
    registerRect(`analyst3dHand@${Math.round(hx)},${Math.round(hy)}`, hx - 14, hy - 14, 28, 28, 'contact');
  }
  return true;
}

/**
 * The routing layer: every drawStickmanV2 call in the film becomes the 3D
 * Analyst when the loop bank is loaded. The scene's staging is honoured
 * unchanged — same (cx, groundY, scale), same datum (contact / pointAt),
 * same parallax (already applied by the caller), same guard bands. The
 * 2D pose is read only to choose the LOOP: a walk, a touch, a held card,
 * the voice, a wave, or the presenting stance.
 */
export function analystRoute3d(
  ctx: CanvasDrawCtx,
  cx: number,
  groundY: number,
  scale: number,
  t: number,
  r: {
    pose?: { smile?: number; browRaise?: number; rAU?: number; lAU?: number; lToe?: number; lLift?: number };
    alpha?: number; look?: number; walkPhase?: number; talk?: number; squash?: number;
    contact?: { x: number; y: number; easeAt?: number; hand?: string };
    pointAt?: { x: number; y: number; w?: number; h?: number };
    prop?: string; holdCardData?: { value: string; label: string };
    hostBody?: boolean; phase?: string;
  },
  pose?: { smile?: number; browRaise?: number; rAU?: number; lAU?: number }
): boolean {
  if (r.phase === 'far') return true; // the split draw: the sprite lands in one pass on 'rest'
  // a contact is a point; a pointAt is a STRIP — its near edge is the datum
  const datum = r.contact
    ? { x: r.contact.x, y: r.contact.y, t0: r.contact.easeAt ?? -1e9 }
    : r.pointAt
      ? (() => {
          const pa = r.pointAt;
          const right = pa.x + (pa.w ?? 0);
          const nearX = cx > right ? right : cx < pa.x ? pa.x : cx;
          return { x: nearX, y: pa.y + (pa.h ?? 0) / 2, t0: -1e9 };
        })()
      : undefined;
  const p = { ...(r.pose ?? {}), ...(pose ?? {}) };
  // the 2D rig is walking only when its pose is the walk pose (the walk
  // phases carry toe/lift keys); a resting host may still carry a phase
  const walking = r.walkPhase !== undefined;
  let loop: Loop3dName | undefined;
  // ROUND-2 REVIEW (the 4–6 s frozen presenter): every stance change keys to
  // the SENTENCE clock — one flip per spoken sentence, plus a re-flip every
  // 2.6 s inside a long sentence — so the body changes when the caption does
  if (analystClock.sentenceId !== STANCE.sent) { STANCE.flip = 1 - STANCE.flip; STANCE.sent = analystClock.sentenceId; }
  const term = STANCE.flip + Math.floor(analystClock.sentenceT / 2600);
  if (walking) loop = 'walk';
  else if (r.prop === 'holdCard') loop = 'hold_card';
  else if (datum) loop = undefined; // the point bank (band solved inside)
  else if ((r.talk ?? 0) > 0.04) loop = term % 2 === 0 ? 'talk' : 'think';
  else if ((p.smile ?? 0) > 0.6 && ((p.rAU ?? 0) > 110 || (p.lAU ?? 0) > 110)) loop = 'wave';
  else loop = term % 2 === 0 ? 'present' : 'think';
  const faceDir: 'left' | 'right' = datum
    ? (datum.x < cx ? 'left' : 'right')
    : (r.look ?? 0) < 0 ? 'left' : (r.look ?? 0) > 0 ? 'right' : cx > 960 ? 'left' : 'right';
  const ok = drawStickmanV3(ctx, cx, groundY, t, {
    rig: scale, alpha: r.alpha ?? 1, faceDir, seed: Math.round(cx) % 5, loop, walking,
    pointAt: datum && !walking ? { x: datum.x, y: datum.y, t0: datum.t0 } : undefined,
    squash: r.squash,
  });
  if (!ok) return false;
  const d = lastAnalystDraw()!;
  const band = analystBand(d.loop, d.x, d.y, scale);
  const tag = `analyst3d@${Math.round(d.x)},${Math.round(d.y)}`;
  if (r.hostBody) registerRect(tag, band.x, band.y, band.w, band.h, 'host', { walkGrace: walking });
  else registerRect(tag, band.x, band.y, band.w, band.h);
  const fc = frameContext();
  const sb = bandOnScreen(band, fc.W, fc.H);
  registerFigureArea(fc.sceneKey, 'analyst', sb.x, sb.y, sb.w, sb.h, fc.W, fc.H);
  if (d.hand) {
    const hx = d.x + ((faceDir === 'right' ? MANIFEST.w - d.hand.x : d.hand.x) - MANIFEST.feet[0]) * d.s;
    const hy = d.y + (d.hand.y - MANIFEST.feet[1]) * d.s;
    registerRect(`analyst3dHand@${Math.round(hx)},${Math.round(hy)}`, hx - 14, hy - 14, 28, 28, 'contact');
    // the held card: the beat's own value + label on an ivory card at the hand
    if (loop === 'hold_card' && r.holdCardData) {
      const cw = 150 * scale * 0.6, ch = 96 * scale * 0.6;
      ctx.save();
      ctx.globalAlpha = r.alpha ?? 1;
      ctx.translate(hx + cw * 0.35, hy);
      ctx.rotate(-0.08);
      ctx.fillStyle = '#F4EFE2';
      ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
      ctx.fillStyle = '#101820';
      ctx.font = `700 ${Math.round(26 * scale * 0.6)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(r.holdCardData.value, 0, -ch * 0.05);
      ctx.font = `600 ${Math.round(15 * scale * 0.6)}px Inter, sans-serif`;
      ctx.fillStyle = '#4A5568';
      ctx.fillText(r.holdCardData.label.slice(0, 22), 0, ch * 0.3);
      ctx.restore();
    }
  }
  return true;
}

// easeOutCubic is used by callers that build the landing squash
export { easeOutCubic };
