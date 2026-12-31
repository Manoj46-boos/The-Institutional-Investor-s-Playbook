/**
 * THE PLAYBOOK SCENES — part 1 (the cold open, the gate, the yearbook,
 * the clause). Ten bespoke scene families authored for "Owning a Piece of
 * a Sports Team", on the Club Level design system.
 *
 * House idiom (inherited from the engine's scene grammar): paint the room,
 * plate the chapter family, gate core staging on g.stageT, gate per-beat
 * arrivals on g.t / g.sentenceIndex, register every plate and reading text
 * with the collision guard, declare big headlines, and stage the Analyst
 * as the side host where the data needs a presenter.
 */

import { clamp01, easeOutCubic, easeOutBack, hashStr, landIn, seamArrival } from './easing';
import {
  PALETTE, rgba, mixHex, roundRect, card, chip, setFont, FONT_DISPLAY, FONT_UI,
  scenePlate, paintBg, chapterFamily, toneRoom, roomFill, fitText, chipWidth,
} from './theme';
import { wrapText, statCard, sourceTag } from './charts';
import { strikeScale } from './effects';
import { registerRect, registerText, declareHostContact } from './collision';
import { registerFigure } from './scale-law';
import { Stickman, POSES, blendPose, walkIn, take } from './stickman';
import { drawStickmanV2 } from './stickman-v2';
import { AMP, RIG, INK } from './perception';
import { impactRing, microShake, subjectHalo, bokehField, lightVignette, sparkles } from './effects';
import { SceneCtx, declareOnScreenHeadline } from './scene-context';
import { resolveProp } from './scene-props';

// ── shared room + furniture helpers ─────────────────────────────────────────

/** The Club Level room for a playbook scene: wall, floodlights, chapter
 *  wash, chalk grid, stage world + the chapter's plate. */
export function pbBg(g: SceneCtx, tone: 'up' | 'down' | 'gold' | 'neutral', opts: { furniture?: boolean; deep?: boolean } = {}): void {
  const { ctx, W, H, t } = g;
  paintBg(ctx, W, H, t, g.chapterTone);
  // Round-1 review (act chips and data on the window): the data wall keeps the
  // plate, wash, floor band and rails; the window stays in the chapter rooms
  scenePlate(ctx, W, H, tone, opts.deep ? 0.95 : 0.9, chapterFamily(g.chapterIdx), { furniture: opts.furniture === true });
  bokehField(ctx, W, H, t, { intensity: 0.55, seed: hashStr(String(g.s.sceneKey)) % 1000 });
}

/** The inline breadcrumb kicker (top-left), the scene's section name. */
export function pbKicker(ctx: CanvasRenderingContext2D, text: string, t: number): void {
  const p = clamp01((t - 60) / 420);
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha = p;
  setFont(ctx, 30, 600, FONT_UI);
  const w = ctx.measureText(text.toUpperCase()).width;
  // F-10: the chip's right edge sits inside the camera-safe area (x 125…1795
  // survives the 1.15 push), so no camera state crops it
  const x = 1760 - (w + 56), y = 112, h = 48; // round-1 review: 55px clear of the wall-panel border
  ctx.fillStyle = rgba(PALETTE.chipBg, 0.9);
  roundRect(ctx, x, y, w + 56, h, 12);
  ctx.fill();
  ctx.strokeStyle = rgba(PALETTE.gold, 0.5);
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w + 56, h, 12);
  ctx.stroke();
  ctx.fillStyle = rgba(PALETTE.gold, 1);
  roundRect(ctx, x + 14, y + h / 2 - 5, 10, 10, 2);
  ctx.fill();
  ctx.fillStyle = rgba(PALETTE.ink, 0.95);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.toUpperCase(), x + 38, y + h / 2 + 1);
  ctx.restore();
  registerRect(`pbKicker`, x, y, w + 56, h);
}

export interface PbHostOpts {
  gesture?: string;
  seed?: number;
  groundY?: number;
  rig?: number;
  faceDir?: 'left' | 'right';
  walk?: boolean;
  expression?: string;
  datumList?: Array<{ x: number; y: number; w: number; h: number }>;
  pointAt?: { x: number; y: number; w: number; h: number };
  prop?: 'coffee' | 'thumb' | 'holdCard' | 'coinStack';
  holdCardData?: { value: string; label: string };
}

/** The Analyst as the side host — the playbook's presenter staging for
 *  data scenes. Poses from the sentence-keyed gesture cycle, datum
 *  rotation across sentences, one contact verb per real target. */
export function pbSideHost(g: SceneCtx, xIn: number, opts: PbHostOpts = {}): void {
  const { ctx, W, H, t } = g;
  // F-02 (December 2026 review — THE SAFE-AREA LAW): the side host's feet
  // column never leaves the camera-safe area (x ≤ 1780 survives the 1.12
  // push with his body core intact); the walk-in still arrives from off-frame.
  let x = Math.min(xIn, W * 0.925);
  // CONTACT LAW (U-09): a host given a datum stands where his fingertip can
  // reach it — one arm's length (the mid band, ≈ 0.65 figure heights) off
  // the strip's near edge — instead of a stage position the arm cannot span
  if (opts.pointAt) {
    const right = opts.pointAt.x + (opts.pointAt.w ?? 0);
    const reach = 0.65 * 260 * Math.min(opts.rig ?? RIG.PRESENTER_SIDE, 1.62);
    x = Math.min(x, right + reach + 14);
  }
  const groundY = opts.groundY ?? H * 0.665;
  const rig = Math.min(opts.rig ?? RIG.PRESENTER_SIDE, 1.62);
  const seed = opts.seed ?? 7;
  const talk = g.speaking ? Math.min(1, (g.wordTimes.length ? 1 : 0.7)) * (0.5 + 0.5 * Math.min(1, Math.sin(g.beatT / 180) * 0.5 + 0.5)) : 0;
  const talkEnv = g.speaking ? talk : 0;
  let pose = Stickman.poseAt(t, {
    gesture: opts.gesture ?? 'present',
    speaking: g.speaking,
    seed,
    sentenceId: g.sentenceId,
    prevSentenceId: g.prevSentenceId,
    sentenceT: g.sentenceT,
    wordTimes: g.gWordTimes,
    words: g.wordTexts,
    pointBias: opts.faceDir === 'left' ? 'left' : 'right',
  });
  if (opts.expression === 'serious') pose = blendPose(pose, POSES.serious, 0.5);
  if (opts.expression === 'wry') pose = blendPose(pose, POSES.wry, 0.45);
  if (opts.expression === 'curious') pose = blendPose(pose, POSES.think, 0.3);
  const walkDur = 1500;
  const from = W + 220;
  // ROUND-2 REVIEW (twoPrices pop at 2.7 / 3.6 s): the entrance keyed to the
  // BEAT clock, so every beat boundary restarted the walk off-frame right —
  // the figure vanished and walked in again mid-scene. The walk now keys to
  // the RUN clock (every consecutive beat sharing this sceneKey): the side
  // host arrives ONCE per scene and then holds his mark.
  const walk = opts.walk === true
    ? walkIn(g.runT, from, x, walkDur, opts.gesture ? POSES[(opts.gesture in POSES ? opts.gesture : 'present')] as never : undefined, rig, seed)
    : { x, pose, walking: false, phase: undefined as number | undefined };
  const talkAmt = g.speaking && !walk.walking ? talkEnv : 0;
  subjectHalo(ctx, walk.x, groundY - 210 * rig, 330 * rig, 0.5);
  drawStickmanV2(ctx, walk.x, groundY, rig, t, {
    pose: walk.pose,
    look: opts.faceDir === 'left' ? -0.85 : 0.85,
    shadow: 0.75,
    talk: talkAmt,
    nod: talkAmt,
    walkPhase: walk.walking ? walk.phase : undefined, // only a real walk carries the phase (the 3D routing reads it as "walking")
    wordTexts: g.wordTexts,
    wordTimes: g.wordTimes,
    beatT: g.beatT,
    hostBody: true,
    subject: true,
    figureTag: 'pb-side-host',
    parallax: true,
    pointAt: opts.pointAt ? { ...opts.pointAt, strength: 1 } : undefined,
    prop: opts.prop && resolveProp(String(g.s.sceneKey), opts.prop, true) ? opts.prop : undefined,
    holdCardData: opts.holdCardData,
  }, seed);
  registerFigure(String(g.s.sceneKey), 'side-host', (opts.pointAt || opts.prop) ? 'participant' : 'marker', rig, H, !!(opts.pointAt || opts.prop));
}

/** A glass ledger panel with a brass header rule — the scene's content
 *  card. `landT` drives the 2-frame settle; the header carries a small
 *  brass tab. */
export function pbPanel(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  title: string,
  t: number,
  opts: { landT?: number; tone?: 'gold' | 'up' | 'down' | 'neutral'; alpha?: number; kicker?: string } = {}
): { hx: number; hy: number; iw: number; ih: number } {
  const { landT = t, tone = 'gold', alpha = 1 } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  const sq = landIn(landT, 620, t);
  card(ctx, x, y, w, h, { r: 20, alpha: sq.alpha, settle: { t, landT } });
  // the header
  const hy = y + 64;
  // F-01 (December 2026 review): the title shrink-fits the space the
  // header actually has LEFT of its kicker — the yearbook's long title
  // ran through "THE NUMBER THAT SELLS ALL OF THIS".
  let kw = 0;
  if (opts.kicker) {
    setFont(ctx, 27, 600, FONT_UI);
    kw = ctx.measureText(opts.kicker.toUpperCase()).width + 40;
  }
  let ts = 40;
  setFont(ctx, ts, 700, FONT_DISPLAY);
  while (ctx.measureText(title).width > w - 72 - kw && ts > 28) { ts -= 2; setFont(ctx, ts, 700, FONT_DISPLAY); }
  ctx.fillStyle = rgba(PALETTE.inkDeep, 0.96);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, x + 36, y + 52);
  const tw = Math.min(ctx.measureText(title).width, w - 220);
  ctx.fillStyle = tone === 'down' ? PALETTE.down : tone === 'up' ? PALETTE.up : PALETTE.gold;
  roundRect(ctx, x + 36, y + 66, tw, 4, 2);
  ctx.fill();
  if (opts.kicker) {
    setFont(ctx, 27, 600, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.goldInk, 0.9);
    ctx.textAlign = 'right';
    ctx.fillText(opts.kicker.toUpperCase(), x + w - 36, y + 52);
    ctx.textAlign = 'left';
  }
  ctx.restore();
  return { hx: x + 36, hy: y + 96, iw: w - 72, ih: h - 130 };
}

/** A big numeral + label pair inside a panel — the playbook's stat voice. */
export function pbStat(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number,
  big: string, label: string,
  t: number,
  opts: { tone?: 'gold' | 'up' | 'down'; landT?: number; align?: CanvasTextAlign; bigSize?: number; numFont?: string } = {}
): void {
  const tone = opts.tone ?? 'gold';
  const sq = landIn(opts.landT ?? t, 620, t);
  ctx.save();
  ctx.globalAlpha = sq.alpha;
  ctx.translate(0, (1 - easeOutCubic(clamp01((t - (opts.landT ?? t)) / 620))) * 18);
  // ROUND-2 REVIEW (dealWave "person icons" over 4× / 74): Fraunces' 4 and 7
  // carry ball terminals that, alone on a line, read as a figure. A caller
  // can opt a numeral into the UI face (Inter) — see the dealWave rail.
  setFont(ctx, opts.bigSize ?? 92, 700, opts.numFont ?? FONT_DISPLAY);
  ctx.fillStyle = tone === 'down' ? PALETTE.down : tone === 'up' ? PALETTE.up : PALETTE.goldDisplay;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(big, x, y + sq.dy);
  const bw = ctx.measureText(big).width;
  setFont(ctx, 28, 600, FONT_UI);
  ctx.fillStyle = rgba(PALETTE.ink, 0.85);
  const rows = wrapText(ctx, label, w, 28, 600);
  rows.forEach((r, i) => ctx.fillText(r, x, y + sq.dy + 44 + i * 36));
  // the brass underline
  ctx.fillStyle = rgba(tone === 'down' ? PALETTE.down : tone === 'up' ? PALETTE.up : PALETTE.gold, 0.75);
  roundRect(ctx, opts.align === 'right' ? x - Math.min(bw, w) : x, y + sq.dy + 16, Math.min(bw, w), 3, 1.5);
  ctx.fill();
  ctx.restore();
}

/** A chip that must fit between x and maxRight: the font shrinks (to 22px)
 *  before the chip is allowed to cross the margin. */
export function fitChip(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, maxRight: number, size: number, tone: 'gold' | 'up' | 'down', landT: number): void {
  let s = size;
  while (s > 22 && x + chipWidth(ctx, label.toUpperCase(), { size: s, padX: 28 }) > maxRight) s -= 2;
  chip(ctx, label, x, y, { size: s, tone, landT });
}

/** The cream document plate — the playbook's paper world (the rulebook,
 *  the methodology). Aged cream with a brass pin header and ruled lines. */
export function pbDoc(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  t: number,
  opts: { landT?: number; alpha?: number; tilt?: number } = {}
): void {
  const sq = landIn(opts.landT ?? t, 700, t);
  registerRect(`pbDoc@${Math.round(x)},${Math.round(y)}`, x, y, w, h);
  ctx.save();
  ctx.globalAlpha = (opts.alpha ?? 1) * sq.alpha;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(opts.tilt ?? 0);
  ctx.translate(-w / 2, -h / 2);
  // the paper — aged cream with a soft edge shadow
  ctx.fillStyle = rgba(PALETTE.shadow, 0.35);
  roundRect(ctx, -6, 10, w, h, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.white;
  roundRect(ctx, 0, 0, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = rgba(PALETTE.gold, 0.55);
  ctx.lineWidth = 2;
  roundRect(ctx, 0, 0, w, h, 8);
  ctx.stroke();
  // the punched header band
  // ROUND-2 REVIEW (header rule on the sub-header's descenders): the band
  // ended at 86 while the sub-header line sits at 96 — the rule ran through
  // the text. The band deepens to carry both header lines (30px title at
  // 54, 26px sub-header at 96) and the rule drops below them.
  const bandH = 122;
  ctx.fillStyle = rgba('#0C261E', 0.06);
  ctx.fillRect(0, 0, w, bandH);
  ctx.strokeStyle = rgba(PALETTE.gold, 0.35);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(28, bandH);
  ctx.lineTo(w - 28, bandH);
  ctx.stroke();
  ctx.restore();
}

// ── 1 · clauseDoc — the NFL rulebook paragraph (cold open + callback) ────────

const CLAUSE_LINES = [
  { id: 'p1', text: 'An approved fund may buy up to ten percent of a team.' },
  { id: 'p2', text: 'It must hold for at least six years.' },
  { id: 'p3', text: 'It receives no voting rights.' },
  { id: 'p4', text: 'The list of approved funds is set by three-quarters of the owners.' },
] as const;

export function clauseDocScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'gold', { furniture: false });
  lightVignette(ctx, W, H, 0.85);
  const callback = s.mode === 'callback';
  // ROUND-2 REVIEW (hook paper 22px from the frame edge, its top 16px under
  // the masthead): W*0.075 / H*0.135 sat inside the ch1 hero push's crop
  // (1.12). The paper starts at the 60px-margin line and below the masthead
  // band at that push.
  const dx = W * 0.10, dy = H * 0.155, dw = W * 0.485, dh = H * 0.555;
  // U-02 (December 2026 review — THE COLD OPEN LEADS WITH NUMBERS): the
  // film's first 2.4 s land the deal-wave numbers (50 → 192 deals, 74 teams)
  // in the statement register before the paper arrives — the swipe decision
  // meets a number, not a document. The script and the beat's length are
  // untouched: the paper simply arrives 2.25 s later on this one beat.
  const opening = !!s.opening && !callback;
  if (opening) {
    const nums: [number, string, string][] = [
      [250, '50', 'private-equity deals in sports, 2018'],
      [850, '192', 'the same count in 2025'],
      [1450, '74', 'teams now carry private-equity money'],
    ];
    const out = 1 - clamp01((g.stageT - 2350) / 320);
    nums.forEach(([at, big, label], i) => {
      const a = clamp01((g.stageT - at) / 220) * out;
      if (a <= 0) return;
      const strike = strikeScale(g.stageT - at, 180);
      // round-2 review ("50192" during the count-in): the landing strike
      // scaled "192" across the 106px gap onto "50" — the three numerals
      // space out so even the strike's overshoot keeps ≈140px between them
      const x = W * (0.115 + i * 0.215), y = H * 0.46;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(x, y);
      ctx.scale(strike.scale, strike.scale);
      setFont(ctx, 150, 700, FONT_DISPLAY);
      ctx.textAlign = 'center';
      ctx.fillStyle = i === 2 ? PALETTE.goldDisplay : PALETTE.ink;
      ctx.fillText(big, 0, 0);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = a;
      setFont(ctx, 30, 600, FONT_UI);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.inkSoft;
      const rows = wrapText(ctx, label, W * 0.15, 30, 600);
      rows.forEach((r, ri) => ctx.fillText(r, x, y + 46 + ri * 36));
      ctx.restore();
    });
    declareOnScreenHeadline('Fifty deals became a hundred and ninety-two. Seventy-four teams.');
  }
  const ap = clamp01((g.stageT - (opening ? 2400 : 150)) / 700);
  if (ap > 0) {
    ctx.save();
    ctx.globalAlpha = ap;
    ctx.translate(0, (1 - easeOutCubic(ap)) * 34);
    pbDoc(ctx, dx, dy, dw, dh, g.stageT, { landT: 0 });
    // the header
    setFont(ctx, 30, 700, FONT_UI);
    ctx.fillStyle = rgba('#17241D', 0.92);
    ctx.textAlign = 'left';
    ctx.fillText('NATIONAL FOOTBALL LEAGUE — OWNERSHIP POLICY', dx + 44, dy + 54);
    setFont(ctx, 26, 600, FONT_UI);
    ctx.fillStyle = rgba('#17241D', 0.6);
    // F-11 (December 2026 review): the header's two lines touched (baselines
    // 22px apart under a 30px cap). The sub drops to its own line and the
    // body starts below both.
    // round-2 review (sub-header 3.92:1): the ink rises to the body's register
    ctx.fillStyle = rgba('#17241D', 0.78);
    ctx.fillText('Private equity provisions · Adopted August 2024', dx + 44, dy + 96);
    // the body lines
    const hl = String(s.highlight ?? '');
    // round-2 review: the body starts below the deepened header band
    const bodyY = dy + 192;
    const lineH = 92;
    const innerW = dw - 80;
    CLAUSE_LINES.forEach((ln, i) => {
      const ly = bodyY + i * lineH;
      // B-12 (December 2026 review): a clause wider than the paper's
      // interior wraps to two lines inside it — nothing leaves the paper
      setFont(ctx, 34, 600, FONT_UI);
      const wrapped = ctx.measureText(ln.text).width > innerW ? wrapText(ctx, ln.text, innerW, 34, 600) : [ln.text];
      const active = !callback && hl !== '' && (ln.id === 'p1' && hl === 'ten' || ln.id === 'p3' && hl === 'vote' || ln.id === 'p4' && hl === 'approve');
      const la = clamp01((t - 200 - i * 240) / 480);
      if (la <= 0) return;
      ctx.save();
      ctx.globalAlpha = la;
      if (active || callback) {
        // the brass highlight bar behind the active clause
        setFont(ctx, 34, 600, FONT_UI);
        const widest = Math.max(...wrapped.map((w) => ctx.measureText(w).width));
        // ROUND-2 REVIEW (highlight box on the text): the bar was 40px past
        // the last line's baseline and 5px below a wrapped line's cap — its
        // foot sat on the next clause's ascenders and its top edge cut the
        // caps. The bar now hugs the clause: 30px above the first cap, 14px
        // past the last descender.
        const barTop = ly - (wrapped.length - 1) * 20 - 30;
        const barH = 44 + (wrapped.length - 1) * 40;
        const lw = Math.min(widest + 36, innerW);
        ctx.fillStyle = rgba(PALETTE.gold, active ? 0.22 : 0.14);
        roundRect(ctx, dx + 34, barTop, lw, barH, 10);
        ctx.fill();
        ctx.strokeStyle = rgba(PALETTE.gold, active ? 0.85 : 0.4);
        ctx.lineWidth = 2;
        roundRect(ctx, dx + 34, barTop, lw, barH, 10);
        ctx.stroke();
      }
      setFont(ctx, 34, 600, FONT_UI);
      ctx.fillStyle = rgba('#17241D', active || callback ? 0.96 : 0.78);
      const top0 = ly - (wrapped.length - 1) * 20;
      wrapped.forEach((wLine, wi) => ctx.fillText(wLine, dx + 54, top0 + wi * 40));
      ctx.restore();
      registerText(`clause:${ln.id}`, dx + 34, ly - 30 - (wrapped.length - 1) * 20, innerW, 58 + (wrapped.length - 1) * 40);
      if (active) {
        // the magnifier ring — the camera pushes the eye to the clause.
        // round-2 review: it sat at dx+60, ON the clause's first letters (read
        // as decor inside the highlight); it now straddles the bar's left
        // border, clear of the text column (which starts at dx+54)
        const ring = clamp01((t - 400) / 500);
        if (ring > 0) {
          ctx.save();
          ctx.globalAlpha = ring * 0.9;
          ctx.strokeStyle = rgba(PALETTE.goldDisplay, 0.9);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(dx + 34, ly - 12, 14 + 5 * (1 - ring), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    });
    // the callout chips — the price-of-admission reads
    const chipIn = clamp01((t - 900) / 500);
    if (chipIn > 0 && !callback) {
      ctx.save();
      ctx.globalAlpha = chipIn;
      const cxr = dx + dw - 10;
      chip(ctx, callback ? 'RE-READ' : 'THE PRICE OF ADMISSION', cxr + 44, dy + 40, { size: 27, tone: 'gold', landT: t - g.stageT + 300 });
      ctx.restore();
    }
    ctx.restore();
  }
  // the callback's worth badge
  if (callback) {
    const bIn = clamp01((t - 1200) / 600);
    if (bIn > 0) {
      ctx.save();
      ctx.globalAlpha = bIn;
      pbStat(ctx, dx + dw + 120, H * 0.32, W * 0.3, 'THE OTHER 90%', 'bought: economics, permissions, access — not agency', t, { landT: t - g.stageT + 300, tone: 'gold', bigSize: 64 });
      pbStat(ctx, dx + dw + 120, H * 0.62, W * 0.3, 'NOW YOU KNOW', 'what the paragraph is worth', t, { landT: t - g.stageT + 500, tone: 'up', bigSize: 58 });
      ctx.restore();
    }
    declareOnScreenHeadline('Ten percent. Six years. No vote.');
  }
  // the Analyst, reading at the desk — BESIDE the paper (his fingertip
  // lands on the clause column's near edge, his body never on the type)
  // round-2 review: the callback's stat column moved with the paper — its
  // presenter's mark moves out to keep the stats clear of his body core
  pbSideHost(g, callback ? W * 0.885 : dx + dw + 150, {
    gesture: callback ? 'present' : 'present',
    faceDir: 'left',
    walk: true,
    expression: 'serious',
    // during the number pre-roll there is no document to point at yet
    pointAt: callback || opening ? undefined : { x: dx, y: dy + 150, w: dw, h: dh - 190 },
    seed: 11,
  });
  sourceTag(ctx, W, 'NFL ownership policy — private equity provisions, adopted August 2024 (E01)', H - 54, clamp01((t - 800) / 400));
}

// ── 2 · dealWave — 50 → 192 deals, 74 teams ──────────────────────────────────

export function dealWaveScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'up');
  pbKicker(ctx, 'Act I · The gate', t);
  if (s.curves) {
    // the twin curves — billionaire wealth vs franchise values (2000-2025)
    const px2 = W * 0.05, py2 = H * 0.16, pw2 = W * 0.62, ph2 = H * 0.545;
    const inner = pbPanel(ctx, px2, py2, pw2, ph2, 'Wealth grew. Teams grew faster.', t, { landT: t - g.stageT, kicker: '2000 \u2192 2025', tone: 'up' });
    const cx0 = inner.hx + 90, cw0 = inner.iw - 140, cy0 = inner.hy + 30, ch0 = inner.ih - 110;
    const line = (pts: Array<[number, number]>, col: string, p: number, w: number): void => {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const n = Math.max(2, Math.floor(pts.length * p));
      pts.slice(0, n).forEach(([u, v], i) => {
        const x = cx0 + u * cw0;
        const y = cy0 + ch0 * (1 - v);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };
    const bil: Array<[number, number]> = [];
    for (let i = 0; i <= 50; i++) {
      const u = i / 50;
      bil.push([u, 0.10 + 0.36 * u + 0.035 * Math.sin(u * 14)]);
    }
    const fr: Array<[number, number]> = [];
    for (let i = 0; i <= 50; i++) {
      const u = i / 50;
      fr.push([u, 0.06 + 0.62 * Math.pow(u, 1.35) + 0.02 * Math.sin(u * 11 + 2)]);
    }
    const p1 = clamp01((g.stageT - 350) / 1200);
    const p2 = clamp01((g.stageT - 700) / 1200);
    line(bil, rgba(PALETTE.upVivid, 0.9), p1, 7);
    line(fr, PALETTE.goldDisplay, p2, 7);
    if (p1 > 0.9) {
      ctx.fillStyle = PALETTE.upVivid;
      ctx.beginPath();
      ctx.arc(cx0 + cw0, cy0 + ch0 * (1 - 0.46), 9, 0, Math.PI * 2);
      ctx.fill();
      setFont(ctx, 26, 700, FONT_UI);
      ctx.textAlign = 'right';
      ctx.fillStyle = rgba(PALETTE.upVivid, 0.95);
      ctx.fillText('902 billionaires', cx0 + cw0 - 6, cy0 + ch0 * (1 - 0.46) + 34);
    }
    if (p2 > 0.9) {
      ctx.fillStyle = PALETTE.goldDisplay;
      ctx.beginPath();
      ctx.arc(cx0 + cw0, cy0 + ch0 * (1 - 0.68), 9, 0, Math.PI * 2);
      ctx.fill();
      setFont(ctx, 26, 700, FONT_UI);
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.goldDisplay;
      ctx.fillText('~12%/yr franchises', cx0 + cw0 - 6, cy0 + ch0 * (1 - 0.68) - 18);
    }
    setFont(ctx, 26, 600, FONT_UI);
    ctx.textAlign = 'left';
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.8);
    ctx.fillText('2000', cx0 - 66, cy0 + ch0);
    ctx.fillText('2025', cx0 + cw0 - 20, cy0 + ch0 + 32);
    registerRect('dealWave:curves', cx0 - 70, cy0 - 20, cw0 + 90, ch0 + 60);
    if (s.faster) {
      const fa = clamp01((t - 900) / 550);
      if (fa > 0) {
        ctx.save();
        ctx.globalAlpha = fa;
        pbStat(ctx, px2 + pw2 + 90, H * 0.3, W * 0.24, '6 OF 8', 'largest team sales in history — since 2022', t, { landT: t - g.stageT + 300, tone: 'gold', bigSize: 56 });
        ctx.restore();
        declareOnScreenHeadline('Six of the eight largest team sales have occurred since 2022.');
      }
    }
  } else {
  const px = W * 0.055, py = H * 0.18, pw = W * 0.56, ph = H * 0.52;
  const inner = pbPanel(ctx, px, py, pw, ph, 'Private-equity deals in sports, per year', t, { landT: t - g.stageT, kicker: '2018 → 2025', tone: 'up' });
  // the wave — a hand-drawn rising bar field (50 → 192)
  const years = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
  const counts = [50, 62, 71, 88, 117, 143, 168, 192];
  const chartP = clamp01((g.stageT - 400) / 1400);
  const bx = inner.hx + 30, bw = inner.iw - 60, by = inner.hy + 60, bh = inner.ih - 90;
  const maxV = 200;
  counts.forEach((v, i) => {
    const la = clamp01(chartP * counts.length - i);
    if (la <= 0) return;
    const w = bw / counts.length * 0.62;
    const x = bx + (bw / counts.length) * i + (bw / counts.length - w) / 2;
    const h = (v / maxV) * bh * easeOutCubic(clamp01(la));
    const last = i === counts.length - 1;
    ctx.fillStyle = last ? PALETTE.upVivid : rgba(PALETTE.up, 0.55 + 0.45 * (i / counts.length));
    roundRect(ctx, x, by + bh - h, w, h, 6);
    ctx.fill();
    {
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.8);
      ctx.textAlign = 'center';
      ctx.fillText(String(v), x + w / 2, by + bh - h - 12);
    }
    if (last && la > 0.9) {
      const ring = clamp01((t - 400) / 500);
      if (ring > 0 && ring < 1) impactRing(ctx, x + w / 2, by + bh - h, t, t - 40, 120, 1.2, PALETTE.upVivid);
    }
    registerRect(`dealWave:${years[i]}`, x, by, w, bh);
  });
  // F-18 (December 2026 review — THE VALUE AXIS CARRIES ITS UNIT): the bar
  // field counted nothing a viewer could name; the axis is labelled.
  setFont(ctx, 24, 700, FONT_UI);
  ctx.textAlign = 'left';
  ctx.fillStyle = rgba(PALETTE.goldInk, 0.95);
  ctx.fillText('DEALS PER YEAR', bx, by - 14);
  ctx.strokeStyle = rgba(PALETTE.grid, 0.9);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(bx - 4, by + bh);
  ctx.lineTo(bx + bw + 4, by + bh);
  ctx.stroke();
  // year axis
  setFont(ctx, 26, 600, FONT_UI);
  ctx.fillStyle = rgba(PALETTE.inkSoft, 0.8);
  ctx.textAlign = 'center';
  years.forEach((yr, i) => {
    const x = bx + (bw / counts.length) * i + bw / counts.length / 2;
    ctx.fillText(String(yr), x, by + bh + 34);
  });
  }
  // teams mode — the 74-team chip field
  if (s.teams) {
    const tp = clamp01((t - 200) / 900);
    const tx = W * 0.66, ty = H * 0.22, tw = W * 0.28, th = H * 0.42;
    const teamInner = pbPanel(ctx, tx, ty, tw, th, 'Teams with PE in the chain', t, { landT: t - g.stageT + 100, kicker: 'Latest tally', tone: 'up' });
    const cols = 6, rows = 13, cell = Math.min(teamInner.iw / cols, (teamInner.ih - 30) / rows);
    for (let i = 0; i < 74; i++) {
      const ci = i % cols, ri = Math.floor(i / cols);
      const la = clamp01(tp * 74 - i);
      if (la <= 0) break;
      const x = teamInner.hx + ci * (teamInner.iw / cols);
      const y = teamInner.hy + 10 + ri * cell;
      ctx.fillStyle = la > 0.5 ? PALETTE.upVivid : rgba(PALETTE.up, 0.7);
      roundRect(ctx, x + 3, y, cell - 10, cell - 12, 4);
      ctx.fill();
    }
    setFont(ctx, 30, 700, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.inkDeep, 0.95);
    ctx.textAlign = 'left';
    const cnt = String(Math.round(Math.min(74, tp * 74)));
    ctx.fillText(cnt + ' teams', teamInner.hx, teamInner.hy + teamInner.ih + 40);
    // the industry line
    const ind = clamp01((t - 1400) / 500);
    if (ind > 0) {
      ctx.save();
      ctx.globalAlpha = ind;
      chip(ctx, 'It arrived as an industry', tx, ty + th + 26, { size: 30, tone: 'gold', landT: t - g.stageT + 300 });
      ctx.restore();
    }
    declareOnScreenHeadline('Seventy-four North American teams carry private equity.');
  } else {
    // the standalone stat rail
    const sp = clamp01((t - 1200) / 600);
    if (sp > 0) {
      ctx.save();
      ctx.globalAlpha = sp;
      // ROUND-2 REVIEW: Fraunces' ball-terminal 4 and 7 read as person icons
      // at this size (glyph sheet: evidence/round3/before/BEFORE_06_dealWave_glyphs.png);
      // these two numerals take the UI face, which carries no terminals
      pbStat(ctx, W * 0.66, H * 0.30, W * 0.20, '4×', 'more deals in seven years', t, { landT: t - g.stageT + 400, tone: 'up', numFont: FONT_UI });
      pbStat(ctx, W * 0.66, H * 0.50, W * 0.20, '74', 'teams with PE somewhere in the chain', t, { landT: t - g.stageT + 620, tone: 'gold', numFont: FONT_UI });
      ctx.restore();
    }
  }
  pbSideHost(g, W * 0.925, { gesture: 'present', faceDir: 'left', walk: true, seed: 21 });
  sourceTag(ctx, W, 'Sports Business Journal · PitchBook league deal tallies, 2018–2025 (E02, E03)', H - 54, clamp01((t - 900) / 400));
}

// ── 3 · rulebookTable — the league rulebook (the first hard payoff) ──────────

const RULEBOOK_ROWS = [
  { league: 'NFL', ticket: '10% per fund', hold: '6-yr min', votes: 'None', funds: '7 approved firms' },
  { league: 'MLB', ticket: '15% per fund', hold: '—', votes: '—', funds: 'No club limit' },
  { league: 'NBA', ticket: '20%', hold: '—', votes: '—', funds: '5-team cap (typical)' },
  { league: 'NHL', ticket: '30%', hold: '—', votes: '—', funds: '5-team cap (typical)' },
  { league: 'NWSL', ticket: 'Up to 100%', hold: '—', votes: 'Possible', funds: 'Majority allowed' },
] as const;

export function rulebookTableScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'gold');
  pbKicker(ctx, 'Act I · The sellers\u2019 rulebook', t);
  const px = W * 0.065, py = H * 0.16, pw = W * 0.60, ph = H * 0.53;
  pbPanel(ctx, px, py, pw, ph, 'What each league actually permits', t, { landT: t - g.stageT, kicker: 'The first hard payoff', tone: 'gold' });
  declareOnScreenHeadline('What you can buy is decided by the sellers\u2019 rulebook.');
  // the table
  const tx = px + 36, tw = pw - 72;
  const rowH = (ph - 190) / RULEBOOK_ROWS.length; // F-01: 36px of air between the last row and the Europe note
  const cols = [0.0, 0.30, 0.49, 0.64, 0.78]; // round-1 review: 30px+ between the VOTES and FUNDS cells
  const buildP = clamp01((g.stageT - 500) / 1200);
  const activeRow = String(s.row ?? 'nfl');
  // header
  const hy = py + 108;
  setFont(ctx, 26, 700, FONT_UI);
  ctx.fillStyle = rgba(PALETTE.goldInk, 0.95);
  ctx.textAlign = 'left';
  ['LEAGUE', 'TICKET', 'HOLD', 'VOTES', 'FUNDS'].forEach((h, i) => ctx.fillText(h, tx + tw * cols[i], hy));
  // rows
  RULEBOOK_ROWS.forEach((r, i) => {
    const ra = clamp01(buildP * RULEBOOK_ROWS.length - i);
    if (ra <= 0) return;
    const y = hy + 26 + i * rowH;
    const isActive = (r.league === 'NFL' && activeRow === 'nfl')
      || (r.league === 'MLB' && activeRow === 'nbanhl' && i === 1)
      || (r.league === 'NBA' && activeRow === 'nbanhl' && i === 2)
      || (r.league === 'NWSL' && activeRow === 'nwsl');
    ctx.save();
    ctx.globalAlpha = ra;
    if (isActive) {
      ctx.fillStyle = rgba(PALETTE.gold, 0.16);
      roundRect(ctx, tx - 8, y + 8, tw + 16, rowH - 14, 10);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.7);
      ctx.lineWidth = 1.6;
      roundRect(ctx, tx - 8, y + 8, tw + 16, rowH - 14, 10);
      ctx.stroke();
    }
    setFont(ctx, 34, 700, FONT_DISPLAY);
    ctx.fillStyle = rgba(PALETTE.inkDeep, 0.96);
    ctx.fillText(r.league, tx + tw * cols[0], y + rowH / 2 + 8);
    setFont(ctx, 28, 600, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.ink, isActive ? 0.95 : 0.75);
    ctx.fillText(r.ticket, tx + tw * cols[1], y + rowH / 2 + 8);
    ctx.fillText(r.hold, tx + tw * cols[2], y + rowH / 2 + 8);
    ctx.fillText(r.votes, tx + tw * cols[3], y + rowH / 2 + 8);
    // ROUND-2 REVIEW ("(typical)" on the panel border): the FUNDS cell is the
    // widest and ran to the panel's right edge — its face shrinks (to 24px)
    // until the whole cell sits 28px inside the border
    const fundsX = tx + tw * cols[4];
    let ffs = 28;
    setFont(ctx, ffs, 600, FONT_UI);
    while (ctx.measureText(r.funds).width > px + pw - 28 - fundsX && ffs > 24) { ffs -= 1; setFont(ctx, ffs, 600, FONT_UI); }
    ctx.fillText(r.funds, fundsX, y + rowH / 2 + 8);
    ctx.restore();
    registerRect(`rulebook:${r.league}`, tx - 8, y, tw + 16, rowH);
  });
  // the europe note row
  const ea = clamp01(buildP * 6 - 5);
  if (activeRow === 'nwsl' && ea > 0) {
    ctx.save();
    ctx.globalAlpha = ea;
    setFont(ctx, 26, 600, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.upVivid, 0.95);
    ctx.fillText('Europe: Ligue 1 & Serie A permit majority — even total ownership.', tx, py + ph - 22);
    ctx.restore();
    registerText('rulebook:europe', tx, py + ph - 50, tw, 40);
  }
  // the translation chips (per beat)
  const tr = clamp01((t - 700) / 500);
  if (tr > 0) {
    ctx.save();
    ctx.globalAlpha = tr;
    const label = activeRow === 'nfl' ? 'Seven firms, one door, no votes'
      : activeRow === 'nbanhl' ? 'Wider doors — five-team caps'
      : 'Total ownership, possible';
    // F-02 + round-1 review: the chip sits whole right of the table panel and
    // its right edge stays inside the camera-safe area (font fits, never clips)
    fitChip(ctx, label, px + pw + 44, H * 0.24, 1790, 30, 'gold', t - g.stageT + 400);
    ctx.restore();
  }
  pbSideHost(g, W * 0.885, {
    gesture: 'present', faceDir: 'left', walk: true, expression: 'serious',
    pointAt: { x: px, y: hy, w: pw, h: ph - 140 }, seed: 23,
  });
  sourceTag(ctx, W, 'League PE policy summaries — NFL · MLB · NBA · NHL · NWSL (E07–E09)', H - 54, clamp01((t - 800) / 400));
}

// ── 4 · keys — KKR buys Arctos: permissions, Europe, multi-club ──────────────

export function keysScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'up');
  pbKicker(ctx, 'Act I · Keys, not teams', t);
  if (s.permissions || (!s.europe && !s.mco && !s.lafc)) {
    // the key cabinet + the $1.4B stat
    const px = W * 0.05, py = H * 0.16, pw = W * 0.52, ph = H * 0.545;
    const inner = pbPanel(ctx, px, py, pw, ph, 'What the cheque actually buys', t, { landT: t - g.stageT, kicker: 'KKR → Arctos · Feb 2026', tone: 'gold' });
    // five league fobs — the permission keys
    const fobs = ['NFL', 'NBA', 'MLB', 'NHL', 'EUROPE'];
    const fw = (inner.iw - 4 * 24) / 5;
    fobs.forEach((f, i) => {
      const fa = clamp01((g.stageT - 500 - i * 220) / 480);
      if (fa <= 0) return;
      const x = inner.hx + i * (fw + 24);
      const y = inner.hy + 40;
      ctx.save();
      ctx.globalAlpha = fa;
      ctx.translate(0, (1 - easeOutCubic(fa)) * 22);
      // the fob — an ivory key tag (the scene's bright mass at the feed:
      // five cream tags read as the thing you are handed, the permission)
      ctx.fillStyle = '#F2ECDD';
      roundRect(ctx, x, y, fw, 150, 14);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.75);
      ctx.lineWidth = 2;
      roundRect(ctx, x, y, fw, 150, 14);
      ctx.stroke();
      // the key: bow + shaft + teeth (brass on paper)
      ctx.strokeStyle = '#B88A3C';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x + fw / 2, y + 52, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + fw / 2, y + 68);
      ctx.lineTo(x + fw / 2, y + 108);
      ctx.moveTo(x + fw / 2, y + 96);
      ctx.lineTo(x + fw / 2 + 10, y + 96);
      ctx.moveTo(x + fw / 2, y + 108);
      ctx.lineTo(x + fw / 2 + 8, y + 108);
      ctx.stroke();
      setFont(ctx, 26, 700, FONT_UI);
      ctx.fillStyle = '#17241D';
      ctx.textAlign = 'center';
      ctx.fillText(f, x + fw / 2, y + 136);
      ctx.restore();
      registerRect(`key:${f}`, x, y, fw, 150);
      if (fa > 0.7 && i === 4) sparkles(ctx, x + fw / 2, y + 52, t, t - 60, { count: 5, radius: 44 });
    });
    // the permission slip line
    const slip = clamp01((t - 1500) / 500);
    if (slip > 0) {
      ctx.save();
      ctx.globalAlpha = slip;
      setFont(ctx, 28, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.85);
      const rows = wrapText(ctx, 'A set of permissions: regulatory status that took years to accumulate, now convertible into permanent access.', inner.iw, 28, 600);
      rows.forEach((r, i) => ctx.fillText(r, inner.hx, inner.hy + 250 + i * 38));
      ctx.restore();
    }
    // the $1.4B stat card
    const sp = clamp01((t - 900) / 600);
    if (sp > 0) {
      ctx.save();
      ctx.globalAlpha = sp;
      // F-03: the card ends before the Analyst's corridor (x ≥ 1600)
      statCard(ctx, {
        x: W * 0.60, y: H * 0.2, w: W * 0.22, h: H * 0.26,
        big: '$1.4B', label: 'initial consideration — KKR acquires Arctos Partners',
        tone: 'gold', p: sp, t, landT: t - g.stageT + 200,
      });
      ctx.restore();
    }
    declareOnScreenHeadline('The smartest money stopped shopping for teams.');
  }
  if (s.europe) {
    // the Europe mode: a third of top-division takeovers
    const px = W * 0.06, py = H * 0.18, pw = W * 0.55, ph = H * 0.52;
    const inner = pbPanel(ctx, px, py, pw, ph, 'The same logic runs abroad', t, { landT: t - g.stageT, kicker: 'Top-division takeovers', tone: 'up' });
    const donut = clamp01((g.stageT - 400) / 1100);
    const cx = inner.hx + inner.iw * 0.32, cy = inner.hy + inner.ih * 0.52, r = Math.min(inner.ih * 0.34, 170);
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = rgba(PALETTE.track, 0.9);
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.upVivid;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 / 3) * donut);
    ctx.stroke();
    ctx.restore();
    setFont(ctx, 56, 700, FONT_DISPLAY);
    ctx.fillStyle = rgba(PALETTE.inkDeep, 0.96);
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(donut * 33)}%`, cx, cy + 18);
    pbStat(ctx, inner.hx + inner.iw * 0.58, inner.hy + 110, inner.iw * 0.4, '~1 in 3', 'top-division European club takeovers now involve American firms', t, { landT: t - g.stageT + 500, tone: 'up', bigSize: 64 });
    pbStat(ctx, inner.hx + inner.iw * 0.58, inner.hy + 260, inner.iw * 0.4, 'CONTROL', 'where the rules allow it — a passenger seat where they don\u2019t', t, { landT: t - g.stageT + 800, tone: 'gold', bigSize: 44 });
  }
  if (s.mco) {
    // multi-club ownership network
    const px = W * 0.06, py = H * 0.16, pw = W * 0.56, ph = H * 0.545;
    const inner = pbPanel(ctx, px, py, pw, ph, 'Multi-club ownership', t, { landT: t - g.stageT, kicker: s.trusts ? 'UEFA\u2019s line' : 'Europe permits it', tone: 'gold' });
    const nx = inner.hx + inner.iw * 0.30, ny = inner.hy + inner.ih * 0.55;
    const clubs = [
      { x: inner.hx + inner.iw * 0.72, y: inner.hy + 40, n: 'Club A' },
      { x: inner.hx + inner.iw * 0.82, y: inner.hy + inner.ih * 0.45, n: 'Club B' },
      { x: inner.hx + inner.iw * 0.66, y: inner.hy + inner.ih * 0.85, n: 'Club C' },
    ];
    const buildP = clamp01((g.stageT - 400) / 1000);
    // the links
    ctx.save();
    ctx.globalAlpha = buildP;
    ctx.strokeStyle = rgba(PALETTE.gold, 0.8);
    ctx.lineWidth = 3;
    ctx.setLineDash(s.trusts ? [10, 8] : []);
    clubs.forEach((c) => {
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    // the group hub
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.beginPath();
    ctx.arc(nx, ny, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.inkDeep, 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
    setFont(ctx, 26, 700, FONT_UI);
    ctx.fillStyle = rgba('#17241D', 0.95);
    ctx.textAlign = 'center';
    ctx.fillText('GROUP', nx, ny + 7);
    // the club nodes
    clubs.forEach((c, i) => {
      const ca = clamp01(buildP * 4 - i);
      if (ca <= 0) return;
      ctx.globalAlpha = ca;
      ctx.fillStyle = rgba(PALETTE.card, 0.95);
      roundRect(ctx, c.x - 62, c.y - 24, 124, 48, 10);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.7);
      ctx.lineWidth = 2;
      roundRect(ctx, c.x - 62, c.y - 24, 124, 48, 10);
      ctx.stroke();
      setFont(ctx, 26, 700, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.92);
      ctx.fillText(c.n, c.x, c.y + 8);
    });
    ctx.restore();
    if (s.trusts) {
      const ta = clamp01((t - 1200) / 500);
      if (ta > 0) {
        ctx.save();
        ctx.globalAlpha = ta;
        chip(ctx, 'The shares go into blind trusts — the paperwork learns to dance', px + 36, py + ph - 74, { size: 27, tone: 'gold', landT: t - g.stageT + 400 });
        ctx.restore();
      }
    }
  }
  if (s.lafc) {
    // LAFC → Grasshopper Club Zurich
    const px = W * 0.06, py = H * 0.18, pw = W * 0.62, ph = H * 0.52;
    const inner = pbPanel(ctx, px, py, pw, ph, 'An American club, owning a Swiss one', t, { landT: t - g.stageT, kicker: 'Try writing that under NFL rules', tone: 'gold' });
    const ax = inner.hx + 90, ay = inner.hy + inner.ih * 0.45;
    const gx = inner.hx + inner.iw - 120, gy = inner.hy + inner.ih * 0.45;
    const buildP = clamp01((g.stageT - 400) / 1000);
    ctx.save();
    ctx.globalAlpha = buildP;
    // the ownership arrow
    ctx.strokeStyle = rgba(PALETTE.gold, 0.85);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax + 130, ay);
    ctx.lineTo(gx - 130, gy);
    ctx.stroke();
    const ah = clamp01((t - 1100) / 400);
    ctx.translate(gx - 130, gy);
    ctx.rotate(buildP * 0);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-16, -9);
    ctx.moveTo(0, 0);
    ctx.lineTo(-16, 9);
    ctx.stroke();
    ctx.translate(-(gx - 130), -gy);
    // the two club plates
    const plate = (x: number, name: string, sub: string): void => {
      ctx.fillStyle = rgba(PALETTE.card, 0.95);
      roundRect(ctx, x - 110, gy - 66, 220, 132, 14);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.8);
      ctx.lineWidth = 2;
      roundRect(ctx, x - 110, gy - 66, 220, 132, 14);
      ctx.stroke();
      setFont(ctx, 30, 700, FONT_DISPLAY);
      ctx.fillStyle = rgba(PALETTE.inkDeep, 0.96);
      ctx.textAlign = 'center';
      ctx.fillText(name, x, gy - 12);
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.85);
      ctx.fillText(sub, x, gy + 26);
    };
    plate(ax, 'LAFC', 'Los Angeles FC');
    plate(gx, 'GC ZÜRICH', 'Grasshopper Club');
    ctx.restore();
    // the 96.5% badge
    const ba = clamp01((t - 1500) / 500);
    if (ba > 0) {
      ctx.save();
      ctx.globalAlpha = ba;
      chip(ctx, '96.5% owned outright', W * 0.4 - 120, py + ph - 74, { size: 32, tone: 'gold', landT: t - g.stageT + 300 });
      ctx.restore();
    }
    declareOnScreenHeadline('An American MLS club, owning a Swiss one, outright.');
  }
  pbSideHost(g, W * 0.88, { gesture: 'present', faceDir: 'left', walk: true, seed: 31 });
  sourceTag(ctx, W, 'KKR–Arctos announcement · UEFA MCO rules · club disclosures (E10, E11, E50, E51)', H - 54, clamp01((t - 800) / 400));
}

// ── 5 · yearbook — the RASFI index spread ────────────────────────────────────

export function yearbookScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'neutral');
  pbKicker(ctx, 'Act II · The yearbook', t);
  // ROUND-2 REVIEW (F-02 yearbook: card border 20px from the frame edge):
  // W*0.075 sat on the push's crop line; the panel starts at the margin line
  const px = W * 0.10, py = H * 0.15, pw = W * 0.60, ph = H * 0.55;
  const inner = pbPanel(ctx, px, py, pw, ph, 'The Ross-Arctos Sports Franchise Index', t, { landT: t - g.stageT, kicker: 'The number that sells all of this', tone: 'gold' });
  if (!s.vol && !s.s2008 && !s.bloomberg) {
    pbStat(ctx, inner.hx, inner.hy + 90, inner.iw * 0.5, '16%', 'annualized return, ten years ending Q1 2026', t, { landT: t - g.stageT + 200, tone: 'gold', bigSize: 128 });
    pbStat(ctx, inner.hx + inner.iw * 0.52, inner.hy + 90, inner.iw * 0.46, '13.09%', 'a year since 1961', t, { landT: t - g.stageT + 500, tone: 'up', bigSize: 96 });
    pbStat(ctx, inner.hx, inner.hy + 290, inner.iw * 0.5, '~12%', 'J.P. Morgan\u2019s independent estimate, since 2000', t, { landT: t - g.stageT + 800, tone: 'up', bigSize: 88 });
    declareOnScreenHeadline('The number that sells all of this is sixteen percent.');
  }
  if (s.vol) {
    // the risk columns — 8.47 vs 18.82
    const bx = inner.hx + 20, bw = inner.iw - 40, by = inner.hy + 40, bh = inner.ih - 100;
    const bars = [
      { label: 'Franchises', v: 8.47, tone: 'up' as const },
      { label: 'S&P 500', v: 18.82, tone: 'down' as const },
    ];
    const maxV = 20;
    bars.forEach((b, i) => {
      const la = clamp01((g.stageT - 300 - i * 350) / 600);
      if (la <= 0) return;
      const w = bw * 0.34;
      const x = bx + bw * 0.08 + i * bw * 0.42;
      const h = (b.v / maxV) * bh * easeOutCubic(clamp01(la));
      ctx.fillStyle = b.tone === 'up' ? PALETTE.upVivid : PALETTE.downVivid;
      roundRect(ctx, x, by + bh - h, w, h, 8);
      ctx.fill();
      setFont(ctx, 44, 700, FONT_DISPLAY);
      ctx.fillStyle = rgba(PALETTE.inkDeep, 0.96);
      ctx.textAlign = 'center';
      ctx.fillText(`${b.v}%`, x + w / 2, by + bh - h - 16);
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.85);
      ctx.fillText(b.label + ' volatility', x + w / 2, by + bh + 36);
      registerRect(`yearbook:${b.label}`, x, by, w, bh);
    });
    const corr = clamp01((t - 1300) / 500);
    if (corr > 0) {
      ctx.save();
      ctx.globalAlpha = corr;
      chip(ctx, 'Correlation to equities: near zero', bx + bw * 0.78, by + bh * 0.3, { size: 26, tone: 'gold', landT: t - g.stageT + 300 });
      ctx.restore();
    }
  }
  if (s.s2008) {
    pbStat(ctx, inner.hx, inner.hy + 100, inner.iw * 0.46, '+7.3%', 'franchise values, 2008', t, { landT: t - g.stageT + 150, tone: 'up', bigSize: 96 });
    pbStat(ctx, inner.hx + inner.iw * 0.52, inner.hy + 100, inner.iw * 0.46, '\u221238.5%', 'the S&P, the same year', t, { landT: t - g.stageT + 450, tone: 'down', bigSize: 96 });
    const held = clamp01((t - 1200) / 500);
    if (held > 0) {
      ctx.save();
      ctx.globalAlpha = held;
      chip(ctx, 'They held up again in 2022', inner.hx, inner.hy + inner.ih - 60, { size: 30, tone: 'up', landT: t - g.stageT + 400 });
      ctx.restore();
    }
  }
  if (s.bloomberg) {
    // the three columns — the third rarely makes the slide
    const cols = [
      { v: '12%', l: 'Franchises · 20 years', tone: 'up' as const },
      { v: '10%', l: 'S&P 500', tone: 'neutral' as const },
      { v: '~15%', l: 'Private equity as a whole', tone: 'gold' as const },
    ];
    const cw = (inner.iw - 2 * 30) / 3;
    cols.forEach((c, i) => {
      const ca = clamp01((g.stageT - 300 - i * 320) / 560);
      if (ca <= 0) return;
      const x = inner.hx + i * (cw + 30);
      ctx.save();
      ctx.globalAlpha = ca;
      ctx.translate(0, (1 - easeOutCubic(ca)) * 20);
      ctx.fillStyle = i === 2 ? rgba(PALETTE.gold, 0.2) : rgba(PALETTE.card, 0.9);
      roundRect(ctx, x, inner.hy + 20, cw, inner.ih - 100, 16);
      ctx.fill();
      ctx.strokeStyle = rgba(i === 2 ? PALETTE.gold : PALETTE.cardBorder, i === 2 ? 0.9 : 0.45);
      ctx.lineWidth = i === 2 ? 2.5 : 1.5;
      roundRect(ctx, x, inner.hy + 20, cw, inner.ih - 100, 16);
      ctx.stroke();
      setFont(ctx, 72, 700, FONT_DISPLAY);
      ctx.fillStyle = i === 2 ? PALETTE.goldDisplay : rgba(PALETTE.ink, 0.9);
      ctx.textAlign = 'center';
      ctx.fillText(c.v, x + cw / 2, inner.hy + 130);
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.8);
      const rows = wrapText(ctx, c.l, cw - 40, 26, 600);
      rows.forEach((r, ri) => ctx.fillText(r, x + cw / 2, inner.hy + 180 + ri * 32));
      if (i === 2) {
        setFont(ctx, 26, 700, FONT_UI);
        ctx.fillStyle = PALETTE.goldInk;
        ctx.fillText('THE THIRD COLUMN', x + cw / 2, inner.hy + inner.ih - 34);
      }
      ctx.restore();
      registerRect(`bloomberg:${i}`, x, inner.hy + 20, cw, inner.ih - 100);
    });
    declareOnScreenHeadline('Notice the third column.');
  }
  pbSideHost(g, W * 0.875, { gesture: 'present', faceDir: 'left', walk: true, seed: 41 });
  sourceTag(ctx, W, 'Ross-Arctos Sports Franchise Index · J.P. Morgan · Bloomberg (E12, E13, E04, E05)', H - 54, clamp01((t - 800) / 400));
}

// ── 6 · methodology — the document, the survivors, the supply, the calendar ──

export function methodologyScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'neutral');
  pbKicker(ctx, 'Act II · Read the methodology', t);
  if (s.supply || s.pool || s.doorfee || s.calendar) {
    // the supply/demand half of the act
    const px = W * 0.05, py = H * 0.16, pw = W * 0.55, ph = H * 0.545;
    const inner = pbPanel(ctx, px, py, pw, ph, 'Supply vs the buyer pool', t, { landT: t - g.stageT, kicker: '2000–2025', tone: 'up' });
    // four franchises dots vs the capital inflow curve
    const dotP = clamp01((g.stageT - 300) / 900);
    const dx0 = inner.hx + 10, dw0 = inner.iw * 0.5, dy0 = inner.hy + 50, dh0 = inner.ih - 120;
    setFont(ctx, 26, 600, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.ink, 0.85);
    ctx.textAlign = 'left';
    ctx.fillText('New franchises, 25 years', dx0, dy0 - 14);
    for (let i = 0; i < 4; i++) {
      const la = clamp01(dotP * 4 - i);
      if (la <= 0) break;
      const x = dx0 + (dw0 / 4) * i + dw0 / 8;
      ctx.fillStyle = PALETTE.upVivid;
      ctx.beginPath();
      ctx.arc(x, dy0 + dh0 / 2, 15 + 5 * la, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.ink, 0.5);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    setFont(ctx, 26, 600, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.85);
    ctx.fillText('FOUR in twenty-five years', dx0, dy0 + dh0 - 18);
    // the inflow bars
    const ix = inner.hx + inner.iw * 0.56, iw2 = inner.iw * 0.42;
    const inflow = [
      { l: 'Billionaires 2000', v: 243, tone: 'up' as const },
      { l: 'Billionaires 2025', v: 902, tone: 'gold' as const },
      { l: 'Funds, committed', v: 1000, tone: 'up' as const },
    ];
    const maxV = 1000;
    inflow.forEach((b, i) => {
      const la = clamp01((g.stageT - 500 - i * 260) / 500);
      if (la <= 0) return;
      const y = dy0 + i * 66;
      const w = (b.v / maxV) * iw2 * easeOutCubic(clamp01(la));
      ctx.fillStyle = b.tone === 'gold' ? PALETTE.goldDisplay : rgba(PALETTE.up, 0.8);
      roundRect(ctx, ix, y, w, 34, 6);
      ctx.fill();
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.8);
      ctx.textAlign = 'left';
      ctx.fillText(b.l, ix, y - 8);
      ctx.fillText(String(b.v), ix + w + 10, y + 24);
      registerRect(`inflow:${i}`, ix, y - 8, iw2 + 60, 44);
    });
    if (s.doorfee) {
      const dfa = clamp01((t - 1000) / 500);
      if (dfa > 0) {
        ctx.save();
        ctx.globalAlpha = dfa;
        chip(ctx, 'The door fee rising — not the building growing', px + 36, py + ph - 74, { size: 29, tone: 'down', landT: t - g.stageT + 300 });
        ctx.restore();
        declareOnScreenHeadline('The door fee rising, not the building growing.');
      }
    }
    if (s.calendar) {
      // the regime-event calendar
      const ca = clamp01((t - 800) / 600);
      const cx0 = W * 0.635, cy0 = H * 0.22, cw0 = W * 0.3, ch0 = H * 0.42;
      const cInner = pbPanel(ctx, cx0, cy0, cw0, ch0, 'The regime calendar', t, { landT: t - g.stageT + 400, kicker: 'You do not control it', tone: 'down' });
      const events = [
        { y: 0.22, label: 'Media-rights renewals', tone: 'down' as const },
        { y: 0.46, label: 'CBA negotiations', tone: 'down' as const },
        { y: 0.7, label: 'The whole league reprices at once', tone: 'gold' as const },
      ];
      events.forEach((e, i) => {
        const ea = clamp01(ca * 3 - i);
        if (ea <= 0) return;
        const y = cInner.hy + cInner.ih * e.y;
        ctx.save();
        ctx.globalAlpha = ea;
        ctx.fillStyle = rgba(e.tone === 'gold' ? PALETTE.gold : PALETTE.down, 0.2);
        roundRect(ctx, cInner.hx, y - 30, cInner.iw, 56, 10);
        ctx.fill();
        ctx.strokeStyle = rgba(e.tone === 'gold' ? PALETTE.gold : PALETTE.down, 0.7);
        ctx.lineWidth = 1.6;
        roundRect(ctx, cInner.hx, y - 30, cInner.iw, 56, 10);
        ctx.stroke();
        setFont(ctx, 26, 600, FONT_UI);
        ctx.fillStyle = rgba(PALETTE.ink, 0.9);
        ctx.textAlign = 'left';
        const rows = wrapText(ctx, e.label, cInner.iw - 90, 26, 600);
        rows.forEach((r, ri) => ctx.fillText(r, cInner.hx + 22, y - 2 + ri * 28));
        ctx.restore();
        registerRect(`calendar:${i}`, cInner.hx, y - 30, cInner.iw, 56);
      });
      declareOnScreenHeadline('Regime changes — on a calendar you do not control.');
    }
  } else {
    // the methodology document
    const dx = W * 0.07, dy = H * 0.13, dw = W * 0.505, dh = H * 0.55;
    ctx.save();
    ctx.globalAlpha = clamp01((g.stageT - 150) / 600);
    ctx.translate(0, (1 - easeOutCubic(clamp01((g.stageT - 150) / 600))) * 30);
    pbDoc(ctx, dx, dy, dw, dh, g.stageT, { landT: 0 });
    setFont(ctx, 30, 700, FONT_UI);
    ctx.fillStyle = rgba('#17241D', 0.92);
    ctx.textAlign = 'left';
    ctx.fillText('RASFI — METHODOLOGY', dx + 44, dy + 54);
    setFont(ctx, 26, 600, FONT_UI);
    ctx.fillStyle = rgba('#17241D', 0.6);
    ctx.fillText('Constructed from transaction data', dx + 44, dy + 82);
    const paras = [
      { text: 'Built from transactions — sales, stakes, marks.', hl: false },
      { text: 'Photographs the teams that sold, at the prices buyers chose to pay.', hl: false },
      { text: s.survivors ? 'A record of survivors — the failed sale is not in the frame.' : '', hl: true, show: !!s.survivors },
      { text: s.concede ? 'The models carry sources of error; results are not indicative of future performance.' : '', hl: true, show: !!s.concede },
    ];
    // round-2 review: the body starts below the deepened header band
    let yy = dy + 166;
    paras.forEach((p, i) => {
      if (!p.text) { yy += 96; return; }
      const la = clamp01((t - 200 - i * 300) / 480);
      if (la <= 0) return;
      ctx.save();
      ctx.globalAlpha = la;
      if (p.hl) {
        setFont(ctx, 26, 600, FONT_UI);
        const rows = wrapText(ctx, p.text, dw - 100, 26, 600);
        const bh = rows.length * 36 + 24;
        ctx.fillStyle = rgba(PALETTE.gold, 0.2);
        roundRect(ctx, dx + 34, yy - 32, dw - 68, bh, 8);
        ctx.fill();
        ctx.strokeStyle = rgba(PALETTE.gold, 0.7);
        ctx.lineWidth = 1.6;
        roundRect(ctx, dx + 34, yy - 32, dw - 68, bh, 8);
        ctx.stroke();
        ctx.fillStyle = rgba('#17241D', 0.95);
        rows.forEach((r, ri) => ctx.fillText(r, dx + 56, yy + ri * 36));
        yy += bh + 34;
      } else {
        setFont(ctx, 27, 600, FONT_UI);
        ctx.fillStyle = rgba('#17241D', 0.8);
        const rows = wrapText(ctx, p.text, dw - 100, 27, 600);
        rows.forEach((r, ri) => ctx.fillText(r, dx + 56, yy + ri * 38));
        yy += rows.length * 38 + 30;
      }
      ctx.restore();
      registerText(`methodology:${i}`, dx + 34, yy - 40, dw - 68, 90);
    });
    ctx.restore();
    // the survivor callout
    if (s.survivors) {
      const ca = clamp01((t - 1100) / 500);
      if (ca > 0) {
        ctx.save();
        ctx.globalAlpha = ca;
        pbStat(ctx, dx + dw + 100, H * 0.34, W * 0.3, 'SURVIVORS', 'an index built from sales photographs the teams that sold', t, { landT: t - g.stageT + 400, tone: 'gold', bigSize: 58 });
        ctx.restore();
      }
    }
    if (s.concede) {
      const ca = clamp01((t - 1000) / 500);
      if (ca > 0) {
        ctx.save();
        ctx.globalAlpha = ca;
        pbStat(ctx, dx + dw + 100, H * 0.32, W * 0.3, 'IN THE DOCUMENT', 'rarely in the pitch', t, { landT: t - g.stageT + 400, tone: 'down', bigSize: 52 });
        ctx.restore();
        declareOnScreenHeadline('That sentence is in the document. It is rarely in the pitch.');
      }
    }
  }
  pbSideHost(g, W * 0.875, { gesture: 'present', faceDir: 'left', walk: true, expression: 'serious', seed: 43 });
  sourceTag(ctx, W, 'RASFI methodology · sources-of-error disclosure (E14, E15) · league expansion records (E16)', H - 54, clamp01((t - 800) / 400));
}

// ── 7 · appraisal — the flat line vs the market line ─────────────────────────

export function appraisalScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'neutral');
  pbKicker(ctx, 'Act II · The self-correction', t);
  if (s.house) {
    // the once-a-decade appraisal step line vs the continuous market
    const px = W * 0.05, py = H * 0.16, pw = W * 0.6, ph = H * 0.545;
    const inner = pbPanel(ctx, px, py, pw, ph, 'A house appraised once a decade', t, { landT: t - g.stageT, kicker: 'Stability, manufactured', tone: 'gold' });
    const cx0 = inner.hx + 20, cw0 = inner.iw - 40, cy0 = inner.hy + 30, ch0 = inner.ih - 90;
    const drawLine = (pts: Array<[number, number]>, col: string, p: number, w: number): void => {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const n = Math.max(2, Math.floor(pts.length * p));
      pts.slice(0, n).forEach(([u, v], i) => {
        const x = cx0 + u * cw0, y = cy0 + ch0 * (1 - v);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };
    // the appraisal steps (flat, jumps at sales)
    const steps: Array<[number, number]> = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const v = 0.45 + 0.045 * Math.floor(u * 5) + (Math.floor(u * 5) >= 4 ? 0.03 : 0);
      steps.push([u, v]);
    }
    // the market line (continuous wiggle, same endpoint)
    const mkt: Array<[number, number]> = [];
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      const v = 0.5 + 0.16 * Math.sin(u * 9 + 1) * (0.4 + u) + 0.05 * Math.sin(u * 23) + u * 0.08;
      mkt.push([u, Math.max(0.06, Math.min(0.95, v))]);
    }
    const p1 = clamp01((g.stageT - 300) / 1000);
    const p2 = clamp01((g.stageT - 700) / 1000);
    drawLine(mkt, rgba(PALETTE.downVivid, 0.9), p2, 6);
    drawLine(steps, PALETTE.upVivid, p1, 7);
    setFont(ctx, 26, 600, FONT_UI);
    ctx.textAlign = 'left';
    ctx.fillStyle = rgba(PALETTE.upVivid, 0.95);
    ctx.fillText('The appraisal — flat between sales', cx0, cy0 + 10);
    ctx.fillStyle = rgba(PALETTE.downVivid, 0.95);
    ctx.fillText('The market — repriced every day', cx0, cy0 + 44);
    // the punch
    const punch = clamp01((t - 1500) / 500);
    if (punch > 0) {
      ctx.save();
      ctx.globalAlpha = punch;
      chip(ctx, 'The absence of quotations is not the absence of risk', px + 36, py + ph - 74, { size: 29, tone: 'gold', landT: t - g.stageT + 300 });
      ctx.restore();
    }
    declareOnScreenHeadline('The stability is manufactured by the absence of quotations.');
  } else {
    // the claim + the arithmetic
    const px = W * 0.05, py = H * 0.15, pw = W * 0.6, ph = H * 0.50;
    const inner = pbPanel(ctx, px, py, pw, ph, 'The claim, and its correction', t, { landT: t - g.stageT, kicker: 'L9 · Self-correction', tone: 'gold' });
    // the claim chip
    const qa = clamp01((g.stageT - 200) / 500);
    if (qa > 0) {
      ctx.save();
      ctx.globalAlpha = qa;
      setFont(ctx, 42, 700, FONT_DISPLAY);
      ctx.fillStyle = rgba(PALETTE.inkDeep, 0.96);
      ctx.textAlign = 'left';
      const rows = wrapText(ctx, '\u201cSports teams are a low-volatility asset.\u201d', inner.iw, 42, 700);
      rows.forEach((r, i) => ctx.fillText(r, inner.hx, inner.hy + 60 + i * 54));
      ctx.restore();
    }
    if (s.arithmetic) {
      const aa = clamp01((t - 800) / 500);
      if (aa > 0) {
        ctx.save();
        ctx.globalAlpha = aa;
        pbStat(ctx, inner.hx, inner.hy + 240, inner.iw * 0.42, '8.47%', 'real arithmetic — computed from valuations that update only when a team actually sells', t, { landT: t - g.stageT + 500, tone: 'gold', bigSize: 76 });
        pbStat(ctx, inner.hx + inner.iw * 0.52, inner.hy + 240, inner.iw * 0.44, 'NO PRICE', 'between sales the price does not move — because there is no price', t, { landT: t - g.stageT + 800, tone: 'down', bigSize: 62 });
        ctx.restore();
        declareOnScreenHeadline('Between sales, the price does not move because there is no price.');
      }
    } else {
      const ca = clamp01((t - 700) / 500);
      if (ca > 0) {
        ctx.save();
        ctx.globalAlpha = ca;
        chip(ctx, 'It circulates in every sports-fund presentation', inner.hx, py + ph - 74, { size: 28, tone: 'gold', landT: t - g.stageT + 400 });
        ctx.restore();
      }
    }
  }
  pbSideHost(g, W * 0.875, { gesture: 'present', faceDir: 'left', walk: true, expression: 'serious', seed: 47 });
  sourceTag(ctx, W, 'RASFI methodology — volatility computed from transaction-date valuations (E14, E15)', H - 54, clamp01((t - 800) / 400));
}

// ── 8 · controlSplit — control vs minority ───────────────────────────────────

export function controlSplitScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'down');
  pbKicker(ctx, 'Act III · Control, or a slice', t);
  const px = W * 0.05, py = H * 0.15, pw = W * 0.64, ph = H * 0.545;
  pbPanel(ctx, px, py, pw, ph, 'Every sports investment is one of two animals', t, { landT: t - g.stageT, kicker: 'The rights bundle', tone: 'down' });
  const colW = (pw - 108) / 2;
  const colY = py + 110;
  const colH = ph - 150;
  const cols = [
    {
      x: px + 36, title: 'CONTROL', tone: 'gold' as const,
      rows: ['The board, the management, the strategy', 'Billions — often debt-financed', 'Team-specific execution risk', 'Exit needs league + owner approval'],
      highlight: !s.minority,
    },
    {
      x: px + 36 + colW + 36, title: 'MINORITY (10–30%)', tone: 'down' as const,
      rows: ['No vote — influence by contract', 'Caps: 10% NFL · 20% NBA · 30% NHL', 'League-wide risk: media + labor', 'Drag-along exposure'],
      highlight: !!s.minority,
    },
  ];
  cols.forEach((c, ci) => {
    const ca = clamp01((g.stageT - 300 - ci * 320) / 560);
    if (ca <= 0) return;
    ctx.save();
    ctx.globalAlpha = ca;
    ctx.translate(0, (1 - easeOutCubic(ca)) * 24);
    ctx.fillStyle = rgba(c.highlight ? PALETTE.gold : PALETTE.card, c.highlight ? 0.24 : 0.9);
    roundRect(ctx, c.x, colY, colW, colH, 16);
    ctx.fill();
    ctx.strokeStyle = rgba(c.tone === 'gold' ? PALETTE.gold : PALETTE.down, c.highlight ? 0.85 : 0.5);
    ctx.lineWidth = c.highlight ? 2.4 : 1.5;
    roundRect(ctx, c.x, colY, colW, colH, 16);
    ctx.stroke();
    setFont(ctx, 36, 700, FONT_DISPLAY);
    ctx.fillStyle = c.tone === 'gold' ? PALETTE.goldDisplay : PALETTE.downVivid;
    ctx.textAlign = 'left';
    ctx.fillText(c.title, c.x + 26, colY + 52);
    c.rows.forEach((r, ri) => {
      const ra = clamp01((t - 600 - (ci * 4 + ri) * 180) / 420);
      if (ra <= 0) return;
      ctx.globalAlpha = ca * ra;
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.88);
      const rows = wrapText(ctx, r, colW - 60, 26, 600);
      const ry = colY + 110 + ri * 92;
      rows.forEach((rr, rri) => ctx.fillText(rr, c.x + 26, ry + rri * 32));
      // the row tick
      ctx.fillStyle = rgba(c.tone === 'gold' ? PALETTE.gold : PALETTE.down, 0.8);
      roundRect(ctx, c.x + 26, ry + 24, 44, 3, 1.5);
      ctx.fill();
    });
    ctx.restore();
    registerRect(`controlSplit:${c.title}`, c.x, colY, colW, colH);
  });
  if (s.job) {
    const ja = clamp01((t - 1000) / 500);
    if (ja > 0) {
      ctx.save();
      ctx.globalAlpha = ja;
      chip(ctx, 'Andlauer · Ottawa Senators, ~$1B — \u201che bought a job\u201d', px + 36, py + ph - 74, { size: 28, tone: 'gold', landT: t - g.stageT + 300 });
      ctx.restore();
      declareOnScreenHeadline('Control is a fitness test, a debt package, and an operating responsibility.');
    }
  }
  pbSideHost(g, W * 0.875, { gesture: 'present', faceDir: 'left', walk: true, expression: 'serious', seed: 53 });
  sourceTag(ctx, W, 'League fitness-to-own rules · fund term sheets (E17, E18)', H - 54, clamp01((t - 800) / 400));
}

// ── 9 · threeClauses — drag-along · look-through · suitability ───────────────

const CLAUSE_CARDS = [
  { id: 'drag', name: 'DRAG-ALONG', plain: 'When the controlling owner sells, you sell.', detail: 'Your timing, your tax year, your plans — subordinated to theirs.' },
  { id: 'look', name: 'LOOK-THROUGH', plain: 'The league may examine your entire ownership chain.', detail: 'Affiliates, co-investors — the people behind your people.' },
  { id: 'suit', name: 'SUITABILITY', plain: 'A forced transfer, if an investor is deemed unsuitable.', detail: 'Your family\u2019s conduct is now a financial asset — or a liability.' },
] as const;

export function threeClausesScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'down');
  pbKicker(ctx, 'Act III · The quiet work', t);
  const active = String(s.clause ?? 'drag');
  // round-2 review (the 60 px safe area): the push-in reaches 1.126 by the
  // clip's end — a card at 0.065W landed ~12 px from the left edge; 0.085W
  // keeps its border ≥ 70 px inside the frame for the whole move
  const px = W * 0.085, py = H * 0.16, pw = W * 0.60, ph = H * 0.53;
  pbPanel(ctx, px, py, pw, ph, 'Three clauses do the quiet work', t, { landT: t - g.stageT, kicker: 'The stylized term sheet', tone: 'down' });
  CLAUSE_CARDS.forEach((c, i) => {
    const ca = clamp01((g.stageT - 400 - i * 280) / 520);
    if (ca <= 0) return;
    const y = py + 116 + i * (ph - 170) / 3;
    const is = c.id === active;
    ctx.save();
    ctx.globalAlpha = ca;
    ctx.translate(0, (1 - easeOutCubic(ca)) * 20);
    ctx.fillStyle = rgba(is ? PALETTE.gold : PALETTE.card, is ? 0.22 : 0.9);
    roundRect(ctx, px + 36, y, pw - 72, (ph - 190) / 3, 14);
    ctx.fill();
    ctx.strokeStyle = rgba(is ? PALETTE.gold : PALETTE.cardBorder, is ? 0.9 : 0.5);
    ctx.lineWidth = is ? 2.4 : 1.5;
    roundRect(ctx, px + 36, y, pw - 72, (ph - 190) / 3, 14);
    ctx.stroke();
    setFont(ctx, 32, 700, FONT_DISPLAY);
    ctx.fillStyle = is ? PALETTE.goldDisplay : rgba(PALETTE.ink, 0.9);
    ctx.textAlign = 'left';
    ctx.fillText(c.name, px + 62, y + 48);
    if (is) {
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.88);
      const rows = wrapText(ctx, c.plain + ' ' + c.detail, pw - 160, 26, 600);
      rows.forEach((r, ri) => ctx.fillText(r, px + 62, y + 86 + ri * 34));
    }
    ctx.restore();
    registerRect(`clauseCard:${c.id}`, px + 36, y, pw - 72, (ph - 190) / 3);
    if (is) {
      const ring = clamp01((t - 500) / 450);
      if (ring > 0 && ring < 1) impactRing(ctx, px + 62, y + 30, t, t - 100, 100, 1, PALETTE.gold);
    }
  });
  // the plain-English translation
  const ta = clamp01((t - 900) / 500);
  if (ta > 0) {
    ctx.save();
    ctx.globalAlpha = ta;
    const act = CLAUSE_CARDS.find((c) => c.id === active)!;
    pbStat(ctx, px + pw + 90, H * 0.205, W * 0.21, act.name.split('-')[0], act.plain, t, { landT: t - g.stageT + 400, tone: 'down', bigSize: 52 });
    ctx.restore();
  }
  pbSideHost(g, W * 0.925, { gesture: 'present', faceDir: 'left', walk: true, expression: 'serious', pointAt: { x: px, y: py + 100, w: pw, h: ph - 150 }, seed: 57 });
  sourceTag(ctx, W, 'League ownership-term summaries · fund subscription documents (E18, E20)', H - 54, clamp01((t - 800) / 400));
}

// ── 10 · twoPrices — the Dolphins slice vs the whole ─────────────────────────

export function twoPricesScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'down');
  pbKicker(ctx, 'Act III · Two prices', t);
  // F-08 (December 2026 review): the invert beat's headline stat sat in the
  // caption zone. The rooms shorten on that beat so the stat owns a band of
  // its own ABOVE the captions (bottom ≤ 790).
  // ROUND-2 REVIEW: 0.40H still put the headline's subline on the floor's back
  // edge (design y≈728); 0.36H leaves the whole stat block above it.
  const py = H * 0.2, ph = H * (!!s.invert ? 0.34 : 0.52);
  const rooms = [
    { x: W * 0.075, w: W * 0.38, title: 'THE SLICE ROOM', big: '$12.5B', sub: 'implied enterprise value — a minority sale, struck by seven competing funds', tone: 'gold' as const },
    { x: W * 0.485, w: W * 0.38, title: 'THE WHOLE ROOM', big: '~$11B', sub: 'standalone franchise estimate — the whole, priced for control', tone: 'up' as const },
  ];
  rooms.forEach((r, i) => {
    const ra = clamp01((g.stageT - 300 - i * 380) / 620);
    if (ra <= 0) return;
    ctx.save();
    ctx.globalAlpha = ra;
    ctx.translate(0, (1 - easeOutCubic(ra)) * 26);
    ctx.fillStyle = rgba(PALETTE.card, 0.92);
    roundRect(ctx, r.x, py, r.w, ph, 20);
    ctx.fill();
    ctx.strokeStyle = rgba(r.tone === 'gold' ? PALETTE.gold : PALETTE.up, 0.7);
    ctx.lineWidth = 2;
    roundRect(ctx, r.x, py, r.w, ph, 20);
    ctx.stroke();
    setFont(ctx, 30, 700, FONT_UI);
    ctx.fillStyle = rgba(r.tone === 'gold' ? PALETTE.goldInk : PALETTE.upVivid, 0.95);
    ctx.textAlign = 'left';
    ctx.fillText(r.title, r.x + 36, py + 56);
    setFont(ctx, 118, 700, FONT_DISPLAY);
    ctx.fillStyle = r.tone === 'gold' ? PALETTE.goldDisplay : PALETTE.up;
    ctx.fillText(r.big, r.x + 36, py + 200);
    setFont(ctx, 26, 600, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.ink, 0.82);
    const rows = wrapText(ctx, r.sub, r.w - 72, 26, 600);
    rows.forEach((row, ri) => ctx.fillText(row, r.x + 36, py + 250 + ri * 34));
    ctx.restore();
    registerRect(`room:${i}`, r.x, py, r.w, ph);
  });
  // the gap arrow
  const ga = clamp01((g.stageT - 1100) / 500);
  if (ga > 0) {
    ctx.save();
    ctx.globalAlpha = ga;
    const gy = py + ph / 2 + 12;
    ctx.strokeStyle = rgba(PALETTE.goldDisplay, 0.9);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rooms[0].x + rooms[0].w + 14, gy);
    ctx.lineTo(rooms[1].x - 14, gy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rooms[1].x - 14, gy);
    ctx.lineTo(rooms[1].x - 34, gy - 10);
    ctx.moveTo(rooms[1].x - 14, gy);
    ctx.lineTo(rooms[1].x - 34, gy + 10);
    ctx.stroke();
    setFont(ctx, 30, 700, FONT_UI);
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.textAlign = 'center';
    // F-06: the label drops BELOW the arrow — the rooms' own stat labels
    // own the band above it
    // ROUND-2 REVIEW ("DIFFERENT ROOMS" straddles both card borders): the
    // rooms are 57px apart, far less than the 290px label, so any label on
    // the arrow's line crossed a border. The label now sits ABOVE the pair,
    // centred over the gap — the comparison's title, clear of every edge.
    ctx.fillText('DIFFERENT ROOMS', (rooms[0].x + rooms[0].w + rooms[1].x) / 2, py - 22);
    ctx.restore();
  }
  if (s.invert) {
    const ia = clamp01((t - 900) / 550);
    if (ia > 0) {
      ctx.save();
      ctx.globalAlpha = ia;
      // round-1 review: the invert stat sits BELOW the rooms (never on their
      // bottom border) and inside the camera-safe left margin
      // ROUND-2 REVIEW: W*0.075 landed the headline at x=19 under the push
      // (inside the 60px margin) and H*0.70 put its subline on the floor's
      // back edge — the block starts at the margin line and rides just
      // under the shortened rooms
      pbStat(ctx, W * 0.10, H * 0.59, W * 0.5, 'THE DISCOUNT INVERTS', 'when seven approved funds compete for ten percent of a scarce asset', t, { landT: t - g.stageT + 400, tone: 'gold', bigSize: 44 });
      ctx.restore();
      declareOnScreenHeadline('The slice and the whole are priced in different rooms.');
    }
  }
  pbSideHost(g, W * 0.925, { gesture: 'present', faceDir: 'left', walk: true, seed: 61 });
  sourceTag(ctx, W, 'Miami Dolphins minority sale reports · franchise estimates (E21)', H - 54, clamp01((t - 800) / 400));
}
