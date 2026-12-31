/**
 * Thumbnail generator — "poster logic", Club Level edition.
 *
 * ONE hero object: the brass gate-P, oversized, on a deep racing-green
 * world with twin floodlight blooms (never black). ONE 3-5 word punchline,
 * solid chalk at 128-150px with a heavy ink stroke. ONE plated number
 * badge. The Analyst, worried, hands up, on the light side — the silhouette
 * the feed can name (side-part hair, brass spectacles, brass tie).
 *
 * Six variants for YouTube Test & Compare.
 */

import { PALETTE, FONT_UI, FONT_DISPLAY, rgba, roundRect, setFont } from './theme';
import { POSES } from './stickman';
import { drawStickmanV2 } from './stickman-v2';
import { drawAnalyst, loops3dReady } from './stickman3d';
import { drawK } from './effects';

export interface ThumbVariant {
  /** punchline lines (rendered top-to-bottom, left-aligned) */
  punch: string[];
  /** the 3-word consequence under the badge */
  sub?: string;
  /** plated number badge */
  badge: { big: string; label: string };
}

export const THUMB_VARIANTS: ThumbVariant[] = [
  { punch: ['YOU DON\u2019T OWN', 'A TEAM'], sub: 'you own a clause', badge: { big: '10%', label: 'and no vote' } },
  { punch: ['THE FIVE DOORS', 'OF SPORTS'], sub: 'which one are you offered?', badge: { big: '$1.4B', label: 'for the keys' } },
  { punch: ['A PRICE OF', 'ADMISSION'], sub: 'written by the sellers', badge: { big: '6 YRS', label: 'locked in' } },
  { punch: ['BUY THE SLICE?'], sub: 'read the clauses first', badge: { big: '0', label: 'votes' } },
  { punch: ['THE RULEBOOK', 'DECIDES'], sub: 'no two leagues agree', badge: { big: '5', label: 'doors' } },
  { punch: ['PRICED OUT', 'OF CONTROL'], sub: 'not by a crash — by a queue', badge: { big: '192', label: 'deals / year' } },
];

/** The Club Level poster background: wall gradient + twin floodlight
 *  blooms + chalk horizon + the pitch center-circle hint. */
function paintPosterBg(ctx: CanvasRenderingContext2D, W: number, H: number, split = 0.56): void {
  const wall = ctx.createLinearGradient(0, 0, 0, H);
  wall.addColorStop(0, PALETTE.bgTop);
  wall.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, H);
  // the floodlights
  for (const [fx, fy, fr, col] of [
    [W * 0.18, H * 0.02, W * 0.42, PALETTE.goldDisplay],
    [W * 0.86, H * 0.06, W * 0.34, PALETTE.gold],
  ] as Array<[number, number, number, string]>) {
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
    g.addColorStop(0, rgba(col, 0.35));
    g.addColorStop(0.5, rgba(col, 0.12));
    g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  // the split — a deeper sienna pool on the right for the badge zone
  const pool = ctx.createRadialGradient(W * (1 - split / 2), H * 0.75, 0, W * (1 - split / 2), H * 0.75, W * 0.55);
  pool.addColorStop(0, rgba(PALETTE.down, 0.16));
  pool.addColorStop(1, rgba(PALETTE.down, 0));
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, W, H);
  // the chalk center-circle
  ctx.strokeStyle = rgba('#C9D6BC', 0.22);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 1.3, H * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  // the horizon glow
  const hg = ctx.createLinearGradient(0, H, 0, H * 0.55);
  hg.addColorStop(0, rgba(PALETTE.goldDisplay, 0.22));
  hg.addColorStop(1, rgba(PALETTE.gold, 0));
  ctx.fillStyle = hg;
  ctx.fillRect(0, H * 0.55, W, H * 0.45);
}

export function drawThumbnail(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  variant = 0
): void {
  const v = THUMB_VARIANTS[Math.max(0, Math.min(THUMB_VARIANTS.length - 1, variant))];
  paintPosterBg(ctx, W, H);
  // the gate-P — the hero object, left, oversized
  drawK(ctx, W * 0.115, H * 0.44, W * 0.115, W * 0.052, PALETTE.ink, 1);
  drawK(ctx, W * 0.115, H * 0.44, W * 0.115, W * 0.045, PALETTE.goldDisplay, 1);
  // the keyhole glint
  ctx.fillStyle = rgba('#FFFFFF', 0.85);
  ctx.beginPath();
  ctx.arc(W * 0.115 + W * 0.056, H * 0.44 - W * 0.046, W * 0.009, 0, Math.PI * 2);
  ctx.fill();
  // the punchline — chalk with a heavy ink stroke, crop-safe
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // round-1 review (the headline met the frame edge and the presenter): the
  // punchline fits ITS column (x 0.30W → 0.69W) — the font shrinks before any
  // line may run under the presenter or past the safe area
  let size = W * 0.082;
  const maxW = W * 0.39;
  for (const ln of v.punch) {
    ctx.font = `700 ${size}px ${FONT_DISPLAY}`;
    while (size > W * 0.05 && ctx.measureText(ln).width > maxW) { size -= 2; ctx.font = `700 ${size}px ${FONT_DISPLAY}`; }
  }
  const y0 = H * 0.335;
  v.punch.forEach((ln, i) => {
    const y = y0 + i * size * 1.12;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = rgba('#04150E', 0.92);
    ctx.lineWidth = size * 0.16;
    ctx.strokeText(ln, W * 0.30, y);
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.fillText(ln, W * 0.30, y);
  });
  // the sub — brass, under the punch
  if (v.sub) {
    ctx.font = `600 ${W * 0.030}px ${FONT_UI}`;
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.fillText(v.sub.toUpperCase(), W * 0.302, y0 + v.punch.length * size * 1.12 + W * 0.014);
  }
  // the badge — cream plate, deep number
  const bx = W * 0.055, by = H * 0.7, bw = W * 0.24, bh = H * 0.2;
  ctx.fillStyle = rgba(PALETTE.white, 0.96);
  roundRect(ctx, bx, by, bw, bh, W * 0.018);
  ctx.fill();
  ctx.strokeStyle = rgba(PALETTE.gold, 0.9);
  ctx.lineWidth = 5;
  roundRect(ctx, bx, by, bw, bh, W * 0.018);
  ctx.stroke();
  setFont(ctx, W * 0.085, 700, FONT_DISPLAY);
  ctx.fillStyle = '#17241D';
  ctx.textAlign = 'left';
  ctx.fillText(v.badge.big, bx + W * 0.018, by + bh * 0.56);
  setFont(ctx, W * 0.026, 600, FONT_UI);
  ctx.fillStyle = rgba('#17241D', 0.8);
  ctx.fillText(v.badge.label.toUpperCase(), bx + W * 0.018, by + bh * 0.82);
  // the Analyst — the 3D shock pose (lean-back, hands up), on the light side
  if (loops3dReady() > 0 && drawAnalyst(ctx as never, 'thumb', W * 0.86, H * 0.87, W / 1920 * 2.3, 1200, { rig: W / 1920 * 2.3, alpha: 1, faceDir: 'left', loop: 'shock', seed: 5 })) return;
  drawStickmanV2(ctx, W * 0.845, H * 0.86, W / 1920 * 2.6, 1200, {
    pose: POSES.shock,
    alpha: 1,
    look: -0.8,
    shadow: 0.8,
    scarf: true,
  }, 5);
}
