/**
 * THE PLAYBOOK SCENES — part 2 (the clocks, the exit, the reversal, the
 * edges, the engine room, the verdict, and the artifact — the Five Doors
 * Matrix). Ten bespoke scene families authored for "Owning a Piece of a
 * Sports Team", on the Club Level design system.
 */

import { clamp01, easeOutCubic, easeOutBack, hashStr } from './easing';
import {
  PALETTE, rgba, roundRect, card, chip, setFont, FONT_DISPLAY, FONT_UI,
} from './theme';
import { wrapText, statCard, sourceTag } from './charts';
import { registerRect, registerText } from './collision';
import { impactRing, subjectHalo, lightVignette, sparkles, microShake } from './effects';
import { SceneCtx, declareOnScreenHeadline } from './scene-context';
import { pbBg, pbKicker, pbSideHost, pbPanel, pbStat, pbDoc } from './scenes-playbook';

// ── 11 · clocks — the three clocks + evergreen ───────────────────────────────

function analogClock(
  ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number,
  label: string, sub: string, spanYears: number, t: number, delay: number,
  tone: 'gold' | 'up' | 'down'
): void {
  const a = clamp01((t - delay) / 600);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(0, (1 - easeOutCubic(a)) * 22);
  // the face
  ctx.fillStyle = rgba(PALETTE.card, 0.94);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(tone === 'down' ? PALETTE.down : tone === 'up' ? PALETTE.up : PALETTE.gold, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the ticks
  ctx.strokeStyle = rgba(PALETTE.ink, 0.5);
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const x0 = cx + Math.sin(ang) * (r - 12), y0 = cy - Math.cos(ang) * (r - 12);
    const x1 = cx + Math.sin(ang) * (r - 22), y1 = cy - Math.cos(ang) * (r - 22);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  // the hand — one slow revolution over the span, scrub-safe
  const rev = ((t / 1000) / 9) % 1;
  const ang = rev * Math.PI * 2;
  ctx.strokeStyle = rgba(tone === 'down' ? PALETTE.downVivid : tone === 'up' ? PALETTE.upVivid : PALETTE.goldDisplay, 0.95);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(ang) * (r - 34), cy - Math.cos(ang) * (r - 34));
  ctx.stroke();
  // the hub
  ctx.fillStyle = PALETTE.inkDeep;
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();
  // the label + span
  setFont(ctx, 27, 700, FONT_UI);
  ctx.fillStyle = rgba(PALETTE.inkDeep, 0.94);
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + r + 44);
  setFont(ctx, 26, 600, FONT_UI);
  ctx.fillStyle = rgba(PALETTE.inkSoft, 0.85);
  ctx.fillText(sub, cx, cy + r + 76);
  ctx.restore();
  registerRect(`clock:${label}`, cx - r, cy - r, r * 2, r * 2 + 90);
}

export function clocksScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'down');
  pbKicker(ctx, 'Act III · The clocks', t);
  const cy = H * 0.42, r = Math.min(H * 0.155, 150);
  analogClock(ctx, W * 0.22, cy, r, 'THE FUND', 'lives 5–7 years', 6, t, t - g.stageT, 'gold');
  analogClock(ctx, W * 0.5, cy, r, 'THE NFL HOLD', '6-year minimum', 6, t, t - g.stageT + 260, 'up');
  analogClock(ctx, W * 0.78, cy, r, 'MEDIA DEALS', 'run 7–10 years', 8.5, t, t - g.stageT + 520, 'down');
  const sa = clamp01((g.stageT - 1300) / 500);
  if (sa > 0) {
    ctx.save();
    ctx.globalAlpha = sa;
    setFont(ctx, 40, 700, FONT_DISPLAY);
    ctx.fillStyle = rgba(PALETTE.inkDeep, 0.96);
    ctx.textAlign = 'center';
    ctx.fillText('The asset outlives the vehicle.', W * 0.5, H * 0.78);
    ctx.restore();
    declareOnScreenHeadline('The asset outlives the vehicle.');
  }
  if (s.evergreen) {
    const ea = clamp01((t - 700) / 550);
    if (ea > 0) {
      ctx.save();
      ctx.globalAlpha = ea;
      // the ∞ badges over the clocks that never end
      [[W * 0.22, 'EVERGREEN'], [W * 0.78, 'PERMANENT']].forEach(([bx, label], i) => {
        chip(ctx, String(label), Number(bx) - 90, cy - r - 56, { size: 26, tone: 'gold', landT: t - g.stageT + 300 - i * 150 });
      });
      // F-08-class: the chip rides above the caption row and clear of the Analyst's feet
      chip(ctx, 'KKR: the fund\u2019s duration aligned with the asset\u2019s', W * 0.34, H * 0.755, { size: 27, tone: 'up', landT: t - g.stageT + 500 });
      ctx.restore();
    }
  }
  if (s.shortVersion) {
    const qa = clamp01((t - 400) / 500);
    if (qa > 0) {
      ctx.save();
      ctx.globalAlpha = qa;
      pbStat(ctx, W * 0.18, H * 0.78, W * 0.64, '\u201cNO END DATE\u201d', 'a feature for the manager — a question for you', t, { landT: t - g.stageT + 300, tone: 'down', bigSize: 60 });
      ctx.restore();
      declareOnScreenHeadline('No end date is a feature for the manager and a question for you.');
    }
  }
  pbSideHost(g, W * 0.945, { gesture: 'present', faceDir: 'left', walk: true, seed: 67, rig: 1.35 });
  sourceTag(ctx, W, 'Fund lives · NFL 6-year hold · media terms (E25, E26)', H - 54, clamp01((t - 800) / 400));
}

// ── 12 · exitLock — no secondary market ──────────────────────────────────────

export function exitLockScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'down');
  pbKicker(ctx, 'Act III · The exit', t);
  // ROUND-2 REVIEW (left card flush with the frame edge): W*0.06 = 115 is
  // inside the camera's worst-case crop (the 1.12 push with the truck clamp
  // lands x=125 ON the edge). The panel starts at the 60px-margin line.
  const px = W * 0.095, py = H * 0.16, pw = W * 0.42, ph = H * 0.545;
  const inner = pbPanel(ctx, px, py, pw, ph, 'The sports exit', t, { landT: t - g.stageT, kicker: 'No established secondary market', tone: 'down' });
  // the lock — the club crest gate: a door with three approval plates
  const la = clamp01((g.stageT - 400) / 800);
  if (la > 0) {
    ctx.save();
    ctx.globalAlpha = la;
    // ROUND-2 REVIEW (labels overflow their icon box): the door is sized to
    // its longest plate ("THE COMMISSIONER" at 26px/700 ≈ 265px) and tall
    // enough for the keyhole over three stacked plates — the old 220×239 box
    // carried labels 60px past its sides and 45px past its foot
    const dw = 320, dh = inner.ih - 150;
    const dx = inner.hx + inner.iw * 0.5 - dw / 2, dy = inner.hy + 30;
    ctx.fillStyle = rgba(PALETTE.card, 0.95);
    roundRect(ctx, dx, dy, dw, dh, 18);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.8);
    ctx.lineWidth = 2.5;
    roundRect(ctx, dx, dy, dw, dh, 18);
    ctx.stroke();
    // the keyhole — the brand door
    ctx.strokeStyle = rgba(PALETTE.goldDisplay, 0.95);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(dx + dw / 2, dy + dh * 0.22, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dx + dw / 2, dy + dh * 0.22 + 22);
    ctx.lineTo(dx + dw / 2, dy + dh * 0.44);
    ctx.stroke();
    // the approval plates
    ['THE LEAGUE', 'THE COMMISSIONER', 'THE DRAG-ALONG'].forEach((p, i) => {
      const pa = clamp01((g.stageT - 800 - i * 240) / 420);
      if (pa <= 0) return;
      ctx.save();
      ctx.globalAlpha = pa;
      const plateY = dy + dh * 0.52 + i * 44;
      ctx.fillStyle = rgba(PALETTE.down, 0.18);
      roundRect(ctx, dx + 24, plateY, dw - 48, 34, 8);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.down, 0.7);
      ctx.lineWidth = 1.4;
      roundRect(ctx, dx + 24, plateY, dw - 48, 34, 8);
      ctx.stroke();
      setFont(ctx, 26, 700, FONT_UI);
      // the label never leaves its plate: shrink to fit the 272px interior
      let fs = 26;
      while (ctx.measureText(p).width > dw - 64 && fs > 20) { fs -= 1; setFont(ctx, fs, 700, FONT_UI); }
      ctx.fillStyle = rgba(PALETTE.ink, 0.9);
      ctx.textAlign = 'center';
      ctx.fillText(p, dx + dw / 2, plateY + 24);
      ctx.restore();
    });
    ctx.restore();
    registerRect('exitLock:door', dx, dy, dw, dh);
  }
  if (s.vc) {
    // the pressure-valve comparison: VC secondaries 71% vs sports 0%
    // ROUND-2 REVIEW (presenter inside the right card): the card ends at
    // x≈1613 design, clear of the side host's body core (x ≥ 1660)
    // round-3 review: the right card ends 60+ px short of the presenter's column
    const px2 = W * 0.52, py2 = H * 0.16, pw2 = W * 0.30, ph2 = H * 0.545;
    const inner2 = pbPanel(ctx, px2, py2, pw2, ph2, 'The pressure valve', t, { landT: t - g.stageT + 300, kicker: 'Exit dollars, 2024', tone: 'gold' });
    const bars = [
      { label: 'Venture capital — secondaries', v: 71, tone: 'up' as const },
      { label: 'Sports — no such valve', v: 0, tone: 'down' as const },
    ];
    const bx = inner2.hx + 10, bw = inner2.iw - 100, by = inner2.hy + 50, bh = inner2.ih - 130;
    bars.forEach((b, i) => {
      const ba = clamp01((t - 500 - i * 350) / 550);
      if (ba <= 0) return;
      const y = by + i * (bh / 2);
      const w = (b.v / 100) * bw * easeOutCubic(clamp01(ba));
      ctx.fillStyle = b.tone === 'up' ? PALETTE.upVivid : rgba(PALETTE.down, 0.85);
      roundRect(ctx, bx, y, Math.max(w, 6), 44, 8);
      ctx.fill();
      setFont(ctx, 34, 700, FONT_DISPLAY);
      ctx.fillStyle = rgba(PALETTE.inkDeep, 0.95);
      ctx.textAlign = 'left';
      ctx.fillText(b.v > 0 ? `${b.v}%` : '0%', bx + Math.max(w, 6) + 16, y + 34);
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.82);
      ctx.fillText(b.label, bx, y - 12);
      registerRect(`valve:${i}`, bx, y - 12, bw + 90, 64);
    });
    const fa = clamp01((t - 1300) / 500);
    if (fa > 0) {
      ctx.save();
      ctx.globalAlpha = fa;
      // F-03/F-01: the condition chip sits in the LEFT panel's empty lower
      // half — clear of the Analyst's corridor at the right panel's edge
      chip(ctx, 'You leave when the league, the owner, and the drag-along agree', px + 36, py + ph - 70, { size: 22, tone: 'down', landT: t - g.stageT + 400 });
      ctx.restore();
      declareOnScreenHeadline('You leave when the league, the owner, and the drag-along agree you leave.');
    }
  } else {
    const na = clamp01((t - 900) / 500);
    if (na > 0) {
      ctx.save();
      ctx.globalAlpha = na;
      pbStat(ctx, px + pw + 110, H * 0.36, W * 0.36, 'EVERY SALE', 'needs approval from the league and the commissioner', t, { landT: t - g.stageT + 400, tone: 'down', bigSize: 46 });
      ctx.restore();
    }
  }
  pbSideHost(g, W * 0.945, { gesture: 'present', faceDir: 'left', walk: true, seed: 71, rig: 1.35 });
  sourceTag(ctx, W, 'Industry secondaries estimate (E27) · league approval rules (E28)', H - 54, clamp01((t - 800) / 400));
}

// ── 13 · liberty — the reversal case arc ─────────────────────────────────────

export function libertyScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'up');
  pbKicker(ctx, 'Act IV · The reversal', t);
  const py = H * 0.22, ph = H * 0.46;
  // 2019 card
  const a1 = clamp01((g.stageT - 300) / 650);
  if (a1 > 0) {
    ctx.save();
    ctx.globalAlpha = a1;
    ctx.translate(0, (1 - easeOutCubic(a1)) * 26);
    ctx.fillStyle = rgba(PALETTE.card, 0.92);
    roundRect(ctx, W * 0.06, py, W * 0.36, ph, 20);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.cardBorder, 0.6);
    ctx.lineWidth = 1.5;
    roundRect(ctx, W * 0.06, py, W * 0.36, ph, 20);
    ctx.stroke();
    setFont(ctx, 28, 700, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.9);
    ctx.textAlign = 'left';
    ctx.fillText('2019 — THE SALE', W * 0.06 + 36, py + 56);
    setFont(ctx, 92, 700, FONT_DISPLAY);
    ctx.fillStyle = rgba(PALETTE.ink, 0.92);
    ctx.fillText('$12–14M', W * 0.06 + 36, py + 170);
    setFont(ctx, 26, 600, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.ink, 0.8);
    const rows = wrapText(ctx, 'The New York Liberty — sold after $100M+ of losses. \u201cPriced below a good apartment.\u201d', W * 0.36 - 72, 25, 600);
    rows.forEach((r, i) => ctx.fillText(r, W * 0.06 + 36, py + 220 + i * 34));
    ctx.restore();
    registerRect('liberty:2019', W * 0.06, py, W * 0.36, ph);
  }
  // the pivot — the media contract
  const pa = clamp01((g.stageT - 1000) / 550);
  if (pa > 0) {
    ctx.save();
    ctx.globalAlpha = pa;
    const mx = W * 0.44, my = py + ph / 2;
    ctx.strokeStyle = rgba(PALETTE.goldDisplay, 0.95);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(W * 0.435, my);
    ctx.lineTo(W * 0.555, my);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W * 0.555, my);
    ctx.lineTo(W * 0.535, my - 12);
    ctx.moveTo(W * 0.555, my);
    ctx.lineTo(W * 0.535, my + 12);
    ctx.stroke();
    setFont(ctx, 26, 700, FONT_UI);
    ctx.fillStyle = PALETTE.goldDisplay;
    ctx.textAlign = 'center';
    const rows = wrapText(ctx, 'THE CONTRACT CHANGED', 320, 26, 700);
    rows.forEach((r, i) => ctx.fillText(r, W * 0.5, my - 40 - (rows.length - 1 - i) * 34));
    ctx.restore();
    registerRect('liberty:pivot', W * 0.43, my - 90, W * 0.13, 180);
    sparkles(ctx, W * 0.5, my - 60, t, g.stageT - 60, { count: 6, radius: 70 });
  }
  // 2025 card — in the beat before the reveal the slot shows its FRAME (dashed,
  // label only) so the pivot arrow lands on a target, never on bare wall
  if (!s.now && !s.wnba) {
    const fa = clamp01((g.stageT - 1000) / 550);
    if (fa > 0) {
      ctx.save();
      ctx.globalAlpha = fa * 0.9;
      ctx.setLineDash([14, 10]);
      ctx.strokeStyle = rgba(PALETTE.gold, 0.75);
      ctx.lineWidth = 2.5;
      // round-2 review: the 2025 card narrows to W*0.24 — at W*0.36 it ran
      // under the side host's mark and his head sat on its right border
      roundRect(ctx, W * 0.58, py, W * 0.24, ph, 20);
      ctx.stroke();
      ctx.setLineDash([]);
      setFont(ctx, 28, 700, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.goldInk, 0.95);
      ctx.textAlign = 'left';
      ctx.fillText('2025 — THE MARK', W * 0.58 + 36, py + 56);
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.75);
      const rows = wrapText(ctx, 'The same franchise, repriced by a signature on a distribution deal.', W * 0.24 - 72, 25, 600);
      rows.forEach((r, i) => ctx.fillText(r, W * 0.58 + 36, py + 100 + i * 34));
      ctx.restore();
      registerRect('liberty:2025frame', W * 0.58, py, W * 0.24, ph);
    }
  }
  // 2025 card
  if (s.now || s.wnba) {
    const a2 = clamp01((g.stageT - 1400) / 700);
    if (a2 > 0) {
      ctx.save();
      ctx.globalAlpha = a2;
      ctx.translate(0, (1 - easeOutCubic(a2)) * 26);
      ctx.fillStyle = rgba(PALETTE.gold, 0.22);
      roundRect(ctx, W * 0.58, py, W * 0.24, ph, 20);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.gold, 0.9);
      ctx.lineWidth = 2.5;
      roundRect(ctx, W * 0.58, py, W * 0.24, ph, 20);
      ctx.stroke();
      setFont(ctx, 28, 700, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.goldInk, 0.95);
      ctx.textAlign = 'left';
      ctx.fillText('2025 — THE MARK', W * 0.58 + 36, py + 56);
      const big = s.now ? '$450M' : '30×+';
      setFont(ctx, 96, 700, FONT_DISPLAY);
      ctx.fillStyle = PALETTE.goldDisplay;
      ctx.fillText(big, W * 0.58 + 36, py + 172);
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.85);
      const sub = s.now
        ? 'A minority stake in the same franchise — reportedly sold at a $450M valuation.'
        : 'The same franchise, repriced by a signature on a distribution deal.';
      const rows2 = wrapText(ctx, sub, W * 0.24 - 72, 25, 600);
      rows2.forEach((r, i) => ctx.fillText(r, W * 0.58 + 36, py + 220 + i * 34));
      if (a2 > 0.6 && s.now) {
        microShake(t, g.stageT + 200, 8);
      }
      ctx.restore();
      registerRect('liberty:2025', W * 0.58, py, W * 0.24, ph);
    }
  }
  // the WNBA deal banner
  if (s.wnba) {
    const wa = clamp01((t - 1800) / 600);
    if (wa > 0) {
      ctx.save();
      ctx.globalAlpha = wa;
      const bx = W * 0.06, by = py + ph - 74, bw = W * 0.88, bh = H * 0.13;
      ctx.fillStyle = rgba(PALETTE.upSoft, 0.9);
      roundRect(ctx, bx, by, bw, bh, 16);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.up, 0.6);
      ctx.lineWidth = 1.6;
      roundRect(ctx, bx, by, bw, bh, 16);
      ctx.stroke();
      pbStat(ctx, bx + 36, by + bh * 0.66, bw * 0.24, '$2.2B', '11-year national media deal — Disney · Amazon · NBCUniversal', t, { landT: t - g.stageT + 400, tone: 'up', bigSize: 56 });
      pbStat(ctx, bx + bw * 0.3, by + bh * 0.66, bw * 0.2, '22-YR', 'high attendance, 2024 season', t, { landT: t - g.stageT + 550, tone: 'up', bigSize: 46 });
      pbStat(ctx, bx + bw * 0.52, by + bh * 0.66, bw * 0.2, '$200M+', 'league-wide valuations', t, { landT: t - g.stageT + 700, tone: 'gold', bigSize: 46 });
      pbStat(ctx, bx + bw * 0.74, by + bh * 0.66, bw * 0.24, '$1B', 'projected franchise mark by 2030', t, { landT: t - g.stageT + 850, tone: 'gold', bigSize: 46 });
      ctx.restore();
      declareOnScreenHeadline('The WNBA signed an eleven-year, 2.2 billion dollar media deal.');
    }
  } else {
    const la = clamp01((t - 1200) / 500);
    if (la > 0) {
      ctx.save();
      ctx.globalAlpha = la;
      // round-2 review: the 900px chip straddled the 2019 card's borders —
      // the callout is now a wrapped rose box INSIDE that card's lower band
      const cbW = W * 0.36 - 48, cbX = W * 0.06 + 24, cbH = 118, cbY = py + ph - cbH - 24;
      ctx.fillStyle = rgba(PALETTE.down, 0.16);
      roundRect(ctx, cbX, cbY, cbW, cbH, 12);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.down, 0.7);
      ctx.lineWidth = 1.6;
      roundRect(ctx, cbX, cbY, cbW, cbH, 12);
      ctx.stroke();
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.92);
      ctx.textAlign = 'left';
      const cbRows = wrapText(ctx, 'He had lost over one hundred million dollars on the team', cbW - 48, 26, 600);
      cbRows.forEach((r, i) => ctx.fillText(r, cbX + 24, cbY + 40 + i * 32));
      ctx.restore();
      registerRect('liberty:callout', cbX, cbY, cbW, cbH);
    }
  }
  pbSideHost(g, W * 0.925, { gesture: 'present', faceDir: 'left', walk: true, seed: 73, rig: 1.3 });
  sourceTag(ctx, W, 'Liberty sale reports 2019 · 2025 minority mark · WNBA media deal (E29, E30, E31)', H - 54, clamp01((t - 800) / 400));
}

// ── 14 · womens — the edges: clubs, growth, supply, star risk ────────────────

export function womensScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'up');
  pbKicker(ctx, 'Act IV · The edges', t);
  if (s.risk) {
    // 9.3% vs 50% revenue share
    const px = W * 0.06, py = H * 0.18, pw = W * 0.55, ph = H * 0.52;
    const inner = pbPanel(ctx, px, py, pw, ph, 'Players\u2019 share of league revenue', t, { landT: t - g.stageT, kicker: 'The negotiation waiting to happen', tone: 'down' });
    const bars = [
      { label: 'WNBA', v: 9.3, tone: 'down' as const },
      { label: 'NBA', v: 50, tone: 'up' as const },
    ];
    const bx = inner.hx + 30, bw = inner.iw - 120, by = inner.hy + 50, bh = inner.ih - 120;
    const maxV = 55;
    bars.forEach((b, i) => {
      const ba = clamp01((g.stageT - 300 - i * 350) / 600);
      if (ba <= 0) return;
      const y = by + i * (bh / 2);
      const w = (b.v / maxV) * bw * easeOutCubic(clamp01(ba));
      ctx.fillStyle = b.tone === 'up' ? PALETTE.upVivid : PALETTE.downVivid;
      roundRect(ctx, bx, y, w, 46, 8);
      ctx.fill();
      setFont(ctx, 40, 700, FONT_DISPLAY);
      ctx.fillStyle = rgba(PALETTE.inkDeep, 0.95);
      ctx.textAlign = 'left';
      ctx.fillText(`${b.v}%`, bx + w + 18, y + 36);
      setFont(ctx, 27, 700, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.88);
      ctx.fillText(b.label, bx, y - 12);
      registerRect(`share:${b.label}`, bx, y - 12, bw + 100, 66);
    });
    const ga = clamp01((t - 1200) / 500);
    if (ga > 0) {
      ctx.save();
      ctx.globalAlpha = ga;
      chip(ctx, 'A CBA reprices a league overnight', bx, by + bh + 30, { size: 28, tone: 'down', landT: t - g.stageT + 400 });
      ctx.restore();
      declareOnScreenHeadline('Nine point three percent versus fifty.');
    }
  } else if (s.supply) {
    // the product roadmap
    const px = W * 0.06, py = H * 0.18, pw = W * 0.62, ph = H * 0.52;
    const inner = pbPanel(ctx, px, py, pw, ph, 'Even scarcity has a product roadmap', t, { landT: t - g.stageT, kicker: 'Expansion is revenue', tone: 'up' });
    const marks = [
      { x: 0.14, label: 'NWSL · 2 new franchises', sub: 'by 2026', tone: 'up' as const },
      { x: 0.42, label: 'NWSL · second division', sub: 'weighing', tone: 'up' as const },
      { x: 0.72, label: 'WNBA · five new teams', sub: 'by 2030', tone: 'gold' as const },
    ];
    // the rail
    ctx.strokeStyle = rgba(PALETTE.gold, 0.7);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(inner.hx + 20, inner.hy + inner.ih * 0.5);
    ctx.lineTo(inner.hx + inner.iw - 20, inner.hy + inner.ih * 0.5);
    ctx.stroke();
    marks.forEach((m, i) => {
      const ma = clamp01((g.stageT - 300 - i * 300) / 480);
      if (ma <= 0) return;
      const x = inner.hx + inner.iw * m.x;
      ctx.save();
      ctx.globalAlpha = ma;
      ctx.fillStyle = m.tone === 'gold' ? PALETTE.goldDisplay : PALETTE.upVivid;
      ctx.beginPath();
      ctx.arc(x, inner.hy + inner.ih * 0.5, 13, 0, Math.PI * 2);
      ctx.fill();
      setFont(ctx, 26, 700, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.inkDeep, 0.94);
      ctx.textAlign = 'center';
      const rows = wrapText(ctx, m.label, 300, 25, 700);
      rows.forEach((r, ri) => ctx.fillText(r, x, inner.hy + inner.ih * 0.28 + ri * 32));
      ctx.fillStyle = rgba(PALETTE.goldInk, 0.9);
      ctx.fillText(m.sub.toUpperCase(), x, inner.hy + inner.ih * 0.72);
      ctx.restore();
    });
    const fa = clamp01((t - 1200) / 500);
    if (fa > 0) {
      ctx.save();
      ctx.globalAlpha = fa;
      chip(ctx, 'Expansion fees are revenue', inner.hx, py + ph - 74, { size: 28, tone: 'gold', landT: t - g.stageT + 400 });
      ctx.restore();
      declareOnScreenHeadline('Even scarcity now has a product roadmap.');
    }
  } else if (s.star) {
    const px = W * 0.06, py = H * 0.2, pw = W * 0.5, ph = H * 0.48;
    pbPanel(ctx, px, py, pw, ph, 'The star-risk register', t, { landT: t - g.stageT, kicker: 'Both sides, shown', tone: 'gold' });
    const na = clamp01((t - 500) / 550);
    if (na > 0) {
      ctx.save();
      ctx.globalAlpha = na;
      pbStat(ctx, px + 36, py + 160, pw - 72, 'ARRIVES WITH A STAR', 'interest that arrives with a star can leave with one', t, { landT: t - g.stageT + 300, tone: 'down', bigSize: 44 });
      ctx.restore();
      declareOnScreenHeadline('Interest that arrives with a star can leave with one.');
    }
  } else {
    // the club cards
    const px = W * 0.055, py = H * 0.16, pw = W * 0.60, ph = H * 0.545;
    const inner = pbPanel(ctx, px, py, pw, ph, 'Where control is still for sale', t, { landT: t - g.stageT, kicker: 'Since 2024 — NWSL permits 100%', tone: 'up' });
    const clubs = [
      { n: 'BAY FC', d: 'Sixth Street · $125M launch' },
      { n: 'BAY COLLECTIVE', d: 'Sixth Street · multi-club platform' },
      { n: 'SEATTLE REIGN', d: 'Carlyle' },
      { n: 'ANGEL CITY', d: 'Monarch Collective' },
      { n: 'SAN DIEGO WAVE', d: 'Monarch Collective' },
      { n: 'BOS NATION', d: 'Monarch Collective' },
    ];
    const cw = (inner.iw - 2 * 26) / 3, chh = (inner.ih - 40) / 2;
    clubs.forEach((c, i) => {
      const ca = clamp01((g.stageT - 400 - i * 200) / 460);
      if (ca <= 0) return;
      const x = inner.hx + (i % 3) * (cw + 26);
      const y = inner.hy + 10 + Math.floor(i / 3) * (chh + 20);
      ctx.save();
      ctx.globalAlpha = ca;
      ctx.translate(0, (1 - easeOutCubic(ca)) * 18);
      ctx.fillStyle = rgba(PALETTE.card, 0.92);
      roundRect(ctx, x, y, cw, chh, 14);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.up, 0.55);
      ctx.lineWidth = 1.6;
      roundRect(ctx, x, y, cw, chh, 14);
      ctx.stroke();
      setFont(ctx, 28, 700, FONT_DISPLAY);
      ctx.fillStyle = rgba(PALETTE.inkDeep, 0.95);
      ctx.textAlign = 'left';
      ctx.fillText(c.n, x + 22, y + 46);
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.85);
      const rows = wrapText(ctx, c.d, cw - 44, 21, 600);
      rows.forEach((r, ri) => ctx.fillText(r, x + 22, y + 82 + ri * 28));
      ctx.restore();
      registerRect(`wclub:${i}`, x, y, cw, chh);
    });
  }
  // the growth rail (non-risk beats)
  if (!s.risk && !s.supply && !s.star) {
    const ga = clamp01((t - 1400) / 600);
    if (ga > 0) {
      ctx.save();
      ctx.globalAlpha = ga;
      pbStat(ctx, W * 0.685, H * 0.3, W * 0.17, '$2.35B', 'global revenue, women\u2019s elite sport · 2025', t, { landT: t - g.stageT + 300, tone: 'gold', bigSize: 58 });
      pbStat(ctx, W * 0.685, H * 0.58, W * 0.17, '$250M', 'Ariel Investments fund for women\u2019s sports', t, { landT: t - g.stageT + 550, tone: 'up', bigSize: 58 });
      ctx.restore();
    }
  }
  pbSideHost(g, W * 0.925, { gesture: 'present', faceDir: 'left', walk: true, seed: 79 });
  sourceTag(ctx, W, 'NWSL/WNBA ownership disclosures · Sixth Street · Carlyle · Monarch · Ariel (E09, E32, E33, E53)', H - 54, clamp01((t - 800) / 400));
}

// ── 15 · land — the arena, the district, the pipeline ────────────────────────

export function landScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'up');
  pbKicker(ctx, 'Act IV · The second edge is land', t);
  const px = W * 0.055, py = H * 0.155, pw = W * 0.58, ph = H * 0.545;
  const inner = pbPanel(ctx, px, py, pw, ph, s.pipeline ? 'The pipeline' : 'The arena and the district', t, { landT: t - g.stageT, kicker: 'The landlord captures the evening', tone: 'up' });
  if (s.pipeline) {
    const projects = [
      { n: 'SHAD KHAN · JACKSONVILLE', d: 'Shipyards — apartments + a medical-tourism hub' },
      { n: 'BOSTON RED SOX', d: '2.1M sq ft mixed-use project' },
      { n: 'ARTE MORENO · ANGELS', d: '8M sq ft planned around the stadium' },
    ];
    projects.forEach((p, i) => {
      const pa = clamp01((g.stageT - 300 - i * 280) / 480);
      if (pa <= 0) return;
      const y = inner.hy + 30 + i * (inner.ih - 80) / 3;
      ctx.save();
      ctx.globalAlpha = pa;
      ctx.translate(0, (1 - easeOutCubic(pa)) * 18);
      ctx.fillStyle = rgba(PALETTE.card, 0.92);
      roundRect(ctx, inner.hx, y, inner.iw, (inner.ih - 100) / 3, 14);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.up, 0.55);
      ctx.lineWidth = 1.6;
      roundRect(ctx, inner.hx, y, inner.iw, (inner.ih - 100) / 3, 14);
      ctx.stroke();
      setFont(ctx, 29, 700, FONT_DISPLAY);
      ctx.fillStyle = rgba(PALETTE.inkDeep, 0.95);
      ctx.textAlign = 'left';
      ctx.fillText(p.n, inner.hx + 26, y + 48);
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.85);
      ctx.fillText(p.d, inner.hx + 26, y + 84);
      ctx.restore();
      registerRect(`pipeline:${i}`, inner.hx, y, inner.iw, (inner.ih - 100) / 3);
    });
    declareOnScreenHeadline('Fans want the evening, not just the event.');
  } else {
    // the stadium bowl + the district blocks
    const cx = inner.hx + inner.iw * 0.36, cy = inner.hy + inner.ih * 0.62;
    const buildP = clamp01((g.stageT - 300) / 1000);
    // the bowl — two concentric arcs
    ctx.save();
    ctx.globalAlpha = buildP;
    ctx.strokeStyle = rgba(PALETTE.upVivid, 0.9);
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 120, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = rgba(PALETTE.up, 0.6);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 88, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    // the pitch
    ctx.fillStyle = rgba(PALETTE.up, 0.35);
    roundRect(ctx, cx - 62, cy - 14, 124, 20, 4);
    ctx.fill();
    ctx.restore();
    // the district blocks — The Battery
    if (!s.chase) {
      const blocks = 8;
      for (let i = 0; i < blocks; i++) {
        const ba = clamp01((g.stageT - 700 - i * 160) / 400);
        if (ba <= 0) break;
        const bx = cx + 150 + (i % 2) * 74;
        const by = cy - 110 + Math.floor(i / 2) * 44;
        ctx.save();
        ctx.globalAlpha = ba;
        ctx.fillStyle = i === 0 ? PALETTE.goldDisplay : rgba(PALETTE.gold, 0.7);
        roundRect(ctx, bx, by, 60, 32, 6);
        ctx.fill();
        ctx.restore();
      }
      const va = clamp01((t - 1500) / 550);
      if (va > 0) {
        ctx.save();
        ctx.globalAlpha = va;
        pbStat(ctx, inner.hx + inner.iw * 0.6, inner.hy + 100, inner.iw * 0.4, '+$636M', 'The Battery added to the Braves\u2019 value — Gabelli estimate', t, { landT: t - g.stageT + 400, tone: 'gold', bigSize: 62 });
        pbStat(ctx, inner.hx + inner.iw * 0.6, inner.hy + 240, inner.iw * 0.4, '2M SQ FT', 'mixed-use district around the park', t, { landT: t - g.stageT + 700, tone: 'up', bigSize: 48 });
        ctx.restore();
        declareOnScreenHeadline('The team is the anchor tenant. The district is the business.');
      }
    }
    // Chase Center mode
    if (s.chase) {
      // the towers
      for (let i = 0; i < 2; i++) {
        const ta = clamp01((g.stageT - 700 - i * 220) / 420);
        if (ta <= 0) break;
        ctx.save();
        ctx.globalAlpha = ta;
        const tx = cx + 150 + i * 84;
        const th2 = 150 + i * 40;
        ctx.fillStyle = rgba(PALETTE.gold, 0.75);
        roundRect(ctx, tx, cy - th2, 58, th2, 6);
        ctx.fill();
        ctx.strokeStyle = rgba(PALETTE.goldDisplay, 0.9);
        ctx.lineWidth = 2;
        roundRect(ctx, tx, cy - th2, 58, th2, 6);
        ctx.stroke();
        ctx.restore();
      }
      const va = clamp01((t - 1300) / 550);
      if (va > 0) {
        ctx.save();
        ctx.globalAlpha = va;
        pbStat(ctx, inner.hx + inner.iw * 0.58, inner.hy + 90, inner.iw * 0.4, '586K SQ FT', 'Thrive City retail + two office towers, leased to Uber', t, { landT: t - g.stageT + 400, tone: 'gold', bigSize: 54 });
        pbStat(ctx, inner.hx + inner.iw * 0.58, inner.hy + 220, inner.iw * 0.4, '$0 PUBLIC', 'how a billion-dollar arena gets built without public money', t, { landT: t - g.stageT + 700, tone: 'up', bigSize: 52 });
        ctx.restore();
        declareOnScreenHeadline('Chase Center — built without public money.');
      }
    }
  }
  pbSideHost(g, W * 0.885, { gesture: 'present', faceDir: 'left', walk: true, seed: 83 });
  sourceTag(ctx, W, 'The Battery / Gabelli estimate · Chase Center disclosures · project filings (E35, E36)', H - 54, clamp01((t - 800) / 400));
}

// ── 16 · engine — revenue anatomy: the bond with a logo ──────────────────────

export function engineScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'down');
  pbKicker(ctx, 'Act V · The engine room', t);
  if (s.scale) {
    // the $110B / £6.7B scale cards
    const px = W * 0.06, py = H * 0.18, pw = W * 0.56, ph = H * 0.52;
    const inner = pbPanel(ctx, px, py, pw, ph, 'The scale is worth sitting with', t, { landT: t - g.stageT, kicker: 'The asset underneath the asset', tone: 'down' });
    pbStat(ctx, inner.hx, inner.hy + 110, inner.iw * 0.46, '$110B+', 'the NFL\u2019s domestic deals, across their terms', t, { landT: t - g.stageT + 200, tone: 'down', bigSize: 84 });
    pbStat(ctx, inner.hx + inner.iw * 0.5, inner.hy + 110, inner.iw * 0.46, '\u00A36.7B', 'the Premier League\u2019s UK rights alone, three seasons', t, { landT: t - g.stageT + 500, tone: 'gold', bigSize: 84 });
    const fa = clamp01((t - 1300) / 500);
    if (fa > 0) {
      ctx.save();
      ctx.globalAlpha = fa;
      chip(ctx, 'This is the asset underneath the asset', inner.hx, inner.hy + inner.ih - 40, { size: 30, tone: 'gold', landT: t - g.stageT + 300 });
      ctx.restore();
    }
  } else {
    // the donut — media 40–60% of revenue
    const px = W * 0.055, py = H * 0.16, pw = W * 0.5, ph = H * 0.545;
    const inner = pbPanel(ctx, px, py, pw, ph, 'Revenue anatomy of a major-league team', t, { landT: t - g.stageT, kicker: 'Media = 40–60%', tone: 'down' });
    const donutP = clamp01((g.stageT - 300) / 1100);
    const cx = inner.hx + inner.iw * 0.4, cy = inner.hy + inner.ih * 0.52, r = Math.min(inner.ih * 0.32, 165);
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = rgba(PALETTE.track, 0.95);
    ctx.lineWidth = 40;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    // the media wedge — 40-60% band pulled out along its bisector
    const sweep = Math.PI * 2 * 0.5 * donutP;
    ctx.strokeStyle = PALETTE.downVivid;
    ctx.lineWidth = 40;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + sweep);
    ctx.stroke();
    ctx.restore();
    setFont(ctx, 46, 700, FONT_DISPLAY);
    ctx.fillStyle = rgba(PALETTE.inkDeep, 0.96);
    ctx.textAlign = 'center';
    ctx.fillText(`40\u201360%`, cx, cy + 6);
    setFont(ctx, 26, 600, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.85);
    ctx.fillText('media rights of revenue', cx, cy + 36);
    // the NFL specifics
    const na = clamp01((t - 1100) / 550);
    if (na > 0) {
      ctx.save();
      ctx.globalAlpha = na;
      pbStat(ctx, px + pw + 100, H * 0.28, W * 0.34, '$281M', 'per club, per year — national media, before a single ticket', t, { landT: t - g.stageT + 300, tone: 'gold', bigSize: 72 });
      pbStat(ctx, px + pw + 100, H * 0.52, W * 0.34, '$9B / YR', 'national deals through 2033', t, { landT: t - g.stageT + 600, tone: 'down', bigSize: 56 });
      ctx.restore();
      declareOnScreenHeadline('Each club collects about 281 million dollars a year.');
    }
  }
  pbSideHost(g, W * 0.945, { gesture: 'present', faceDir: 'left', walk: true, seed: 89, rig: 1.3 });
  sourceTag(ctx, W, 'League media disclosures · NFL national deals through 2033 (E37, E38, E55)', H - 54, clamp01((t - 800) / 400));
}

// ── 17 · diamond — the RSN era, the cliff, the haircuts, the future ──────────

export function diamondScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'down');
  pbKicker(ctx, 'Act V · The engine runs backwards', t);
  const px = W * 0.05, py = H * 0.17, pw = W * 0.6, ph = H * 0.545;
  const inner = pbPanel(ctx, px, py, pw, ph, 'The local half of the money', t, { landT: t - g.stageT, kicker: 'Diamond Sports Group', tone: 'down' });
  if (s.haircuts) {
    // the haircut bars
    const bars = [
      { label: 'NBA teams', v: 35, range: '30–40% cuts', tone: 'down' as const },
      { label: 'Seven NHL partners', v: 20, range: '~20% cuts', tone: 'down' as const },
      { label: 'Affected local rights', v: 45, range: '30–60% below pre-bankruptcy', tone: 'gold' as const },
    ];
    const bx = inner.hx + 20, bw = inner.iw - 130, by = inner.hy + 40, bh = inner.ih - 130;
    const maxV = 60;
    bars.forEach((b, i) => {
      const ba = clamp01((g.stageT - 300 - i * 320) / 550);
      if (ba <= 0) return;
      const y = by + i * (bh / 3);
      const w = (b.v / maxV) * bw * easeOutCubic(clamp01(ba));
      ctx.fillStyle = b.tone === 'gold' ? PALETTE.goldDisplay : PALETTE.downVivid;
      roundRect(ctx, bx, y, w, 44, 8);
      ctx.fill();
      setFont(ctx, 32, 700, FONT_DISPLAY);
      ctx.fillStyle = rgba(PALETTE.inkDeep, 0.95);
      ctx.textAlign = 'left';
      ctx.fillText(b.range, bx + w + 16, y + 32);
      setFont(ctx, 26, 700, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.88);
      ctx.fillText(b.label, bx, y - 12);
      registerRect(`haircut:${i}`, bx, y - 12, bw + 120, 64);
    });
    const ca = clamp01((t - 1500) / 500);
    if (ca > 0) {
      ctx.save();
      ctx.globalAlpha = ca;
      chip(ctx, 'A negotiation with a bankrupt counterparty', bx, by + bh + 26, { size: 28, tone: 'down', landT: t - g.stageT + 400 });
      ctx.restore();
      declareOnScreenHeadline('The \u201cguaranteed\u201d line was a negotiation with a bankrupt counterparty.');
    }
  } else if (s.future || s.ctv) {
    // the fragmented market + the rent→royalty split
    const bx = inner.hx + 20, bw = inner.iw - 40, by = inner.hy + 40, bh = inner.ih - 120;
    const cards = s.ctv
      ? [
        { v: '+14%', l: 'connected-TV ad spend, 2025', tone: 'up' as const },
        { v: '\u221214.5%', l: 'linear contracts, declining', tone: 'down' as const },
        { v: '84%', l: 'of connected-TV ads bought programmatically', tone: 'gold' as const },
      ]
      : [
        { v: 'MLB', l: 'producing its own local broadcasts', tone: 'up' as const },
        { v: 'SCRIPPS', l: 'games on free over-the-air television', tone: 'up' as const },
        { v: 'DTC', l: 'teams running their own streaming services', tone: 'gold' as const },
      ];
    cards.forEach((c, i) => {
      const ca = clamp01((g.stageT - 300 - i * 300) / 500);
      if (ca <= 0) return;
      const y = by + i * (bh / 3);
      ctx.save();
      ctx.globalAlpha = ca;
      ctx.translate(0, (1 - easeOutCubic(ca)) * 18);
      ctx.fillStyle = rgba(PALETTE.card, 0.92);
      roundRect(ctx, bx, y, bw, (bh - 60) / 3, 14);
      ctx.fill();
      ctx.strokeStyle = rgba(c.tone === 'gold' ? PALETTE.gold : c.tone === 'up' ? PALETTE.up : PALETTE.down, 0.6);
      ctx.lineWidth = 1.6;
      roundRect(ctx, bx, y, bw, (bh - 60) / 3, 14);
      ctx.stroke();
      setFont(ctx, 40, 700, FONT_DISPLAY);
      ctx.fillStyle = c.tone === 'gold' ? PALETTE.goldDisplay : c.tone === 'up' ? PALETTE.upVivid : PALETTE.downVivid;
      ctx.textAlign = 'left';
      ctx.fillText(c.v, bx + 26, y + 56);
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.85);
      const rows = wrapText(ctx, c.l, bw - 200, 24, 600);
      rows.forEach((r, ri) => ctx.fillText(r, bx + 190, y + 40 + ri * 32));
      ctx.restore();
      registerRect(`future:${i}`, bx, y, bw, (bh - 60) / 3);
    });
    if (s.ctv) declareOnScreenHeadline('The money shifts from guaranteed cash to participation in advertising.');
  } else {
    // the RSN era line + the March 2023 cliff
    const bx = inner.hx + 20, bw = inner.iw - 40, by = inner.hy + 40, bh = inner.ih - 130;
    // the fixed-fee line, flat, then the cliff
    const p = clamp01((g.stageT - 300) / 1200);
    const cliffU = 0.62;
    ctx.save();
    ctx.strokeStyle = rgba(PALETTE.up, 0.85);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const n = Math.max(2, Math.floor(60 * p));
    for (let i = 0; i < n; i++) {
      const u = i / 59;
      const y = u < cliffU ? by + bh * 0.3 : by + bh * (0.3 + (u - cliffU) * 1.5);
      const x = bx + u * bw;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
    // the axes (report S2 — units and baselines): years along x, the fee
    // baseline along y; the cliff tick lands on March 2023
    ctx.save();
    ctx.strokeStyle = rgba(PALETTE.grid, 0.8);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx - 6, by + bh * 0.98);
    ctx.lineTo(bx + bw, by + bh * 0.98);
    ctx.stroke();
    setFont(ctx, 22, 600, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.inkSoft, 0.85);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ([['2016', 0.0], ['2019', 0.31], ['MAR 2023', cliffU], ['2025', 1]] as Array<[string, number]>).forEach(([lab, u]) => {
      ctx.fillText(lab, bx + bw * Number(u) + (Number(u) === 1 ? -30 : Number(u) === 0 ? 30 : 0), by + bh * 0.98 + 10);
    });
    ctx.textAlign = 'left';
    ctx.fillText('$0', bx + 8, by + bh * 0.98 - 32);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
    // the labels
    setFont(ctx, 26, 600, FONT_UI);
    ctx.textAlign = 'left';
    ctx.fillStyle = rgba(PALETTE.ink, 0.85);
    ctx.fillText('RSN era — fixed fees, year after year', bx, by + bh * 0.3 - 20);
    const ca = clamp01((t - 1000) / 500);
    if (ca > 0) {
      ctx.save();
      ctx.globalAlpha = ca;
      setFont(ctx, 26, 700, FONT_UI);
      ctx.fillStyle = PALETTE.downVivid;
      // F-01 (December 2026 review): the chapter label sat INSIDE the docket
      // card's lower band, on top of its own text — it moves to the card's
      // top edge, where a label belongs
      // round-1 review: the label sits right-aligned ABOVE the line at the cliff
      // point; the docket card sits in the lower-left, under the flat line,
      // where the descending line never runs
      ctx.textAlign = 'right';
      ctx.fillText('MARCH 2023 — CHAPTER 11', bx + bw * cliffU + 10, by + bh * 0.3 - 56);
      // a tick from the label down to the cliff point
      ctx.strokeStyle = rgba(PALETTE.downVivid, 0.8);
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(bx + bw * cliffU, by + bh * 0.3 - 46);
      ctx.lineTo(bx + bw * cliffU, by + bh * 0.98);
      ctx.stroke();
      ctx.setLineDash([]);
      // the docket card
      // ROUND-2 REVIEW ("$0" struck by the card's corner): the card's foot
      // (0.92·bh) sat 4px past the "$0" axis label's cap — it shortens to
      // 0.36·bh so the label owns the band above the axis alone
      const dcW = bw * 0.50, dcH = bh * 0.36, dcX = bx, dcY = by + bh * 0.52;
      ctx.fillStyle = rgba(PALETTE.down, 0.16);
      roundRect(ctx, dcX, dcY, dcW, dcH, 12);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.down, 0.7);
      ctx.lineWidth = 1.6;
      roundRect(ctx, dcX, dcY, dcW, dcH, 12);
      ctx.stroke();
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.88);
      ctx.textAlign = 'left';
      const rows = wrapText(ctx, 'Unable to meet nearly $1B of upcoming rights payments. NBA, MLB and NHL teams left without a local partner.', dcW - 40, 24, 600);
      rows.forEach((r, ri) => ctx.fillText(r, dcX + 20, dcY + 36 + ri * 28));
      ctx.restore();
      registerRect('diamond:docket', dcX, dcY, dcW, dcH);
      declareOnScreenHeadline('In March 2023, Diamond Sports Group filed for Chapter 11.');
    }
  }
  pbSideHost(g, W * 0.885, { gesture: 'present', faceDir: 'left', walk: true, expression: 'serious', seed: 97 });
  sourceTag(ctx, W, 'Diamond Sports Group Chapter 11 docket · industry CTV data (E39, E40, E41)', H - 54, clamp01((t - 800) / 400));
}

// ── 18 · fence — the 1961 fence, Sunday Ticket, the 2029 opt-outs ────────────

export function fenceScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'down');
  pbKicker(ctx, 'Act V · The legal fence', t);
  if (s.sunday || s.verdict || s.appeal || s.optout) {
    // the Sunday Ticket timeline
    const px = W * 0.05, py = H * 0.16, pw = W * 0.66, ph = H * 0.545;
    const inner = pbPanel(ctx, px, py, pw, ph, 'The fence is being tested — Sunday Ticket', t, { landT: t - g.stageT, kicker: s.optout ? '2029 opt-outs' : '$2B/yr from YouTube', tone: 'down' });
    const marks = [
      { x: 0.1, label: '2023', sub: 'Class action filed', tone: 'up' as const, show: true },
      { x: 0.32, label: 'JUN 2024', sub: 'Jury: ~$4.7B damages', tone: 'up' as const, show: true },
      { x: 0.52, label: 'AUG 2024', sub: 'Judge throws the verdict out', tone: 'down' as const, show: true },
      { x: 0.74, label: 'OCT 2026', sub: 'Liability reinstated — new trial on damages', tone: 'gold' as const, show: true },
      { x: 0.94, label: '2029', sub: 'League opt-outs', tone: 'down' as const, show: !!s.optout },
    ];
    const railY = inner.hy + inner.ih * 0.42;
    ctx.strokeStyle = rgba(PALETTE.gold, 0.75);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(inner.hx + 20, railY);
    ctx.lineTo(inner.hx + inner.iw - 20, railY);
    ctx.stroke();
    marks.forEach((m, i) => {
      if (!m.show) return;
      const ma = clamp01((g.stageT - 300 - i * 320) / 480);
      if (ma <= 0) return;
      const x = inner.hx + 20 + (inner.iw - 40) * m.x;
      ctx.save();
      ctx.globalAlpha = ma;
      ctx.fillStyle = m.tone === 'gold' ? PALETTE.goldDisplay : m.tone === 'up' ? PALETTE.upVivid : PALETTE.downVivid;
      ctx.beginPath();
      ctx.arc(x, railY, 14, 0, Math.PI * 2);
      ctx.fill();
      setFont(ctx, 26, 700, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.inkDeep, 0.95);
      ctx.textAlign = 'center';
      ctx.fillText(m.label, x, railY - 44);
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.inkSoft, 0.88);
      const rows = wrapText(ctx, m.sub, 240, 22, 600);
      rows.forEach((r, ri) => ctx.fillText(r, x, railY + 44 + ri * 30));
      ctx.restore();
      if (ma > 0.6) registerRect(`fence:${i}`, x - 60, railY - 70, 140, 150);
      if (m.label === 'OCT 2026' && ma > 0.5) sparkles(ctx, x, railY, t, g.stageT - 40, { count: 6, radius: 60 });
    });
    const claim = clamp01((t - 1200) / 500);
    if (claim > 0) {
      ctx.save();
      ctx.globalAlpha = claim;
      chip(ctx, 'Fans overcharged by a bundle they were not allowed to unbundle', inner.hx, inner.hy + inner.ih - 34, { size: 27, tone: 'gold', landT: t - g.stageT + 400 });
      ctx.restore();
      declareOnScreenHeadline('Fans were overcharged by a bundle they were not allowed to unbundle.');
    }
  } else {
    // the 1961 fence diagram
    const px = W * 0.05, py = H * 0.15, pw = W * 0.6, ph = H * 0.55;
    const inner = pbPanel(ctx, px, py, pw, ph, 'The pooling fence, built for 1961 television', t, { landT: t - g.stageT, kicker: 'Sports Broadcasting Act of 1961', tone: 'down' });
    const buildP = clamp01((g.stageT - 300) / 1000);
    const fx = inner.hx + 30, fy = inner.hy + 40, fw = inner.iw * 0.52, fh = inner.ih - 100;
    // the fence
    ctx.save();
    ctx.globalAlpha = buildP;
    ctx.strokeStyle = rgba(PALETTE.up, 0.85);
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]);
    roundRect(ctx, fx, fy, fw, fh, 16);
    ctx.stroke();
    ctx.setLineDash([]);
    setFont(ctx, 26, 700, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.upVivid, 0.95);
    ctx.textAlign = 'left';
    ctx.fillText('INSIDE — LEGAL', fx + 22, fy + 40);
    setFont(ctx, 26, 600, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.ink, 0.85);
    ctx.fillText('Collective sale of broadcast rights', fx + 22, fy + 90);
    ctx.fillText('The big four leagues, pooled', fx + 22, fy + 126);
    ctx.restore();
    // outside the fence
    const oa = clamp01((g.stageT - 900) / 500);
    if (oa > 0) {
      ctx.save();
      ctx.globalAlpha = oa;
      setFont(ctx, 26, 700, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.downVivid, 0.95);
      ctx.textAlign = 'left';
      ctx.fillText('OUTSIDE — EXPOSED', fx + fw + 60, fy + 40);
      const outs = ['Pay television', 'Streaming', 'Most of the money now lives here'];
      outs.forEach((o, i) => {
        setFont(ctx, 26, 600, FONT_UI);
        ctx.fillStyle = rgba(PALETTE.ink, 0.85);
        ctx.fillText(o, fx + fw + 60, fy + 90 + i * 40);
      });
      ctx.restore();
      registerText('fence:outside', fx + fw + 40, fy + 20, inner.iw - fw - 60, 160);
    }
    const na = clamp01((t - 1500) / 500);
    if (na > 0) {
      ctx.save();
      ctx.globalAlpha = na;
      pbStat(ctx, px + pw + 90, H * 0.32, W * 0.28, '2010', 'American Needle v. NFL — a league is not a single entity', t, { landT: t - g.stageT + 400, tone: 'gold', bigSize: 64 });
      ctx.restore();
      declareOnScreenHeadline('Most of the money now lives outside the fence.');
    }
  }
  pbSideHost(g, W * 0.9, { gesture: 'present', faceDir: 'left', walk: true, expression: 'serious', seed: 101 });
  sourceTag(ctx, W, 'Sports Broadcasting Act 1961 · American Needle v. NFL · Sunday Ticket docket (E42–E46)', H - 54, clamp01((t - 800) / 400));
}

// ── 19 · bullLedger — the steelman, argued to win ────────────────────────────

export function bullLedgerScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'gold');
  pbKicker(ctx, 'Act VI · The case against sitting this out', t);
  // F-02/F-03 (December 2026 review): the panel sits inside the camera-safe
  // area; the right column and the Analyst no longer share a band — the stats
  // stack high, he stands below them.
  // ROUND-2 REVIEW (card flush with the frame edge): W*0.06 = 115 sat ON the
  // worst-case crop line (x=125 at the 1.12 push). The panel starts at the
  // 60px-margin line and narrows so the stat column still ends clear of the
  // side host's body core; its top drops to H*0.17 so the act chip (foot 160)
  // keeps 24px of air above the corner.
  const px = W * 0.095, py = H * 0.17, pw = W * 0.56, ph = H * 0.55;
  const inner = pbPanel(ctx, px, py, pw, ph, 'The bull ledger', t, { landT: t - g.stageT, kicker: 'Argued to win', tone: 'gold' });
  const entries = [
    { l: 'SUPPLY CANNOT RESPOND — four franchises in 25 years', tone: 'gold' as const, k: 'opening' },
    { l: 'TEAMS REVERSED A NEGATIVE COST OF CARRY — structurally profitable now', tone: 'up' as const, k: 'carry' },
    { l: '2008 — values rose while the S&P fell by more than a third', tone: 'up' as const, k: 'record' },
    { l: '$65.8B — global media rights, a record, 2026', tone: 'gold' as const, k: 'record' },
    { l: 'KKR — $1.4B for permanent access, vesting through 2033', tone: 'gold' as const, k: 'record' },
    { l: 'WOMEN\u2019S LEAGUES + STADIUM LAND — real cash flow at the edges', tone: 'up' as const, k: 'edges' },
    { l: 'WAIT FOREVER = COMPOUNDING DONATED TO SOMEONE ELSE', tone: 'down' as const, k: 'wait' },
  ];
  const showKeys: Record<string, boolean> = {
    opening: true,
    carry: !!(s.carry || s.record || s.edges || s.wait),
    record: !!(s.record || s.edges || s.wait),
    edges: !!(s.edges || s.wait),
    wait: !!s.wait,
  };
  const rh = (inner.ih - 40) / entries.length;
  entries.forEach((e, i) => {
    const visible = showKeys[e.k] && (i === 0 ? true : showKeys[entries[i - 1].k]);
    if (!visible) return;
    const ea = clamp01((g.stageT - 300 - i * 260) / 460);
    if (ea <= 0) return;
    const y = inner.hy + 20 + i * rh;
    ctx.save();
    ctx.globalAlpha = ea;
    ctx.translate(0, (1 - easeOutCubic(ea)) * 14);
    // the ledger line
    ctx.strokeStyle = rgba(PALETTE.grid, 0.7);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(inner.hx, y);
    ctx.lineTo(inner.hx + inner.iw, y);
    ctx.stroke();
    // the check mark
    ctx.strokeStyle = rgba(e.tone === 'down' ? PALETTE.down : e.tone === 'up' ? PALETTE.up : PALETTE.gold, 0.95);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(inner.hx + 8, y + rh * 0.42);
    ctx.lineTo(inner.hx + 20, y + rh * 0.58);
    ctx.lineTo(inner.hx + 42, y + rh * 0.22);
    ctx.stroke();
    setFont(ctx, 26, 600, FONT_UI);
    ctx.fillStyle = rgba(PALETTE.ink, 0.9);
    ctx.textAlign = 'left';
    const rows = wrapText(ctx, e.l, inner.iw - 90, 24, 600);
    rows.forEach((r, ri) => ctx.fillText(r, inner.hx + 60, y + rh * 0.42 + ri * 30));
    ctx.restore();
    registerRect(`bull:${i}`, inner.hx, y - 6, inner.iw, rh);
  });
  if (s.wait) {
    const wa = clamp01((t - 1400) / 550);
    if (wa > 0) {
      ctx.save();
      ctx.globalAlpha = wa;
      pbStat(ctx, px + pw + 36, H * 0.19, W * 0.17, 'WAIT FOREVER', 'if you wait for sports to look cheap', t, { landT: t - g.stageT + 400, tone: 'down', bigSize: 44 });
      pbStat(ctx, px + pw + 36, H * 0.40, W * 0.17, '2 DECADES', 'the asset class has outrun public equities', t, { landT: t - g.stageT + 700, tone: 'gold', bigSize: 48 });
      ctx.restore();
      declareOnScreenHeadline('Every year of waiting was compounding you donated to someone else.');
    }
  }
  // ROUND-2 REVIEW (presenter clipped by the right frame edge for the whole
  // clip): the W*0.925 mark rode the camera's rightward drift + parallax to
  // x≈1850-1920 on screen. The mark moves in to W*0.885 so the whole figure
  // stays inside the frame at the drift's extreme; the stat column above was
  // narrowed to keep its clear of his head.
  // round-2 review: at 0.885W the figure's guard band overlapped the recorded
  // box of "outrun public equities"; the side-host cap clears it, and the
  // safe-area clamp in stickman3d keeps his free hand ≥ 60 px inside the edge
  pbSideHost(g, W * 0.925, { gesture: 'present', faceDir: 'left', walk: true, expression: 'serious', seed: 103, groundY: H * 0.74, rig: 1.3 });
  sourceTag(ctx, W, 'League expansion records · Arctos cost-of-carry · 2026 media-rights record (E16, E47, E48, E10)', H - 54, clamp01((t - 800) / 400));
}

// ── 20 · fiveDoors — THE ARTIFACT: the 5×5 matrix ────────────────────────────

const DOOR_ROWS = [
  { name: 'NORTH AMERICAN CONTROL', cells: ['Billions + debt', 'Everything', 'Cash flow + appreciation', 'Needs league approval', 'League fitness rules'] },
  { name: 'EUROPEAN CONTROL', cells: ['Majority ticket', 'Most decisions', 'Club revenue', 'Open market', 'Relegation + UEFA'] },
  { name: 'SINGLE-TEAM MINORITY', cells: ['10–30%', 'Nothing — contract only', 'The league\u2019s economics', 'Drag-along decides', 'Look-through + suitability'] },
  { name: 'DIVERSIFIED SPORTS FUND', cells: ['A commitment, not a team', 'None at team level', 'A portfolio of minority marks', 'Evergreen — no secondary', 'Look-through + suitability'] },
  { name: 'EMERGING VERTICALS', cells: ['$125M launches', 'Operator decisions', 'Land + expansion fees', 'You choose', 'CBA + star risk'] },
] as const;

const DOOR_COLS = ['THE TICKET', 'WHAT YOU GOVERN', 'WHAT PAYS YOU', 'HOW YOU EXIT', 'WHAT FORCES YOU OUT'] as const;

export function fiveDoorsScene(g: SceneCtx): void {
  const { ctx, W, H, t, s } = g;
  pbBg(g, 'gold', { furniture: false });
  pbKicker(ctx, 'The artifact · The Five Doors Matrix', t);
  declareOnScreenHeadline('The Five Doors Matrix — the page to keep beside the term sheet.');
  // the matrix plate
  const mx = W * 0.055, my = H * 0.17, mw = W * 0.78, mh = H * 0.565;
  const build = String(s.build ?? 'rows');
  const colBuildP = build === 'rows' ? clamp01((g.stageT - 800) / 500) : clamp01((g.stageT - 200) / 600);
  const headerA = clamp01((g.stageT - 150) / 500);
  // column headers
  if (headerA > 0) {
    ctx.save();
    ctx.globalAlpha = headerA;
    DOOR_COLS.forEach((c, i) => {
      const x = mx + 300 + (mw - 300) * (i / 5);
      const pitch = (mw - 300) / 5;
      // round-1 review: every header fits ITS column (shrink to 20px before it may touch the next)
      // fit at ≥ 23px; a header still too wide wraps onto a second line at
      // the space nearest its middle — no header may touch the next column
      let hs = 26;
      setFont(ctx, hs, 700, FONT_UI);
      while (hs > 23 && ctx.measureText(c).width > pitch - 44) { hs -= 1; setFont(ctx, hs, 700, FONT_UI); }
      let lines: string[] = [c];
      if (ctx.measureText(c).width > pitch - 44) {
        const words = c.split(' ');
        let best = 1, bestDiff = 1e9;
        for (let k = 1; k < words.length; k++) {
          const d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length);
          if (d < bestDiff) { bestDiff = d; best = k; }
        }
        lines = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
      }
      ctx.fillStyle = i === 4 ? rgba(PALETTE.downVivid, 0.95) : rgba(PALETTE.goldInk, 0.92);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      if (lines.length === 1) ctx.fillText(c, x + 8, my + 34);
      else lines.forEach((ln, li) => ctx.fillText(ln, x + 8, my + 18 + li * (hs + 2)));
    });
    ctx.restore();
  }
  // rows
  const rowY0 = my + 56;
  const rowH = (mh - 72) / 5;
  DOOR_ROWS.forEach((r, ri) => {
    const ra = clamp01((g.stageT - 250 - ri * 260) / 460);
    if (ra <= 0) return;
    const y = rowY0 + ri * rowH;
    // the row name plate
    ctx.save();
    ctx.globalAlpha = ra;
    ctx.fillStyle = rgba(PALETTE.card, 0.94);
    roundRect(ctx, mx, y + 6, 280, rowH - 14, 12);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.6);
    ctx.lineWidth = 1.6;
    roundRect(ctx, mx, y + 6, 280, rowH - 14, 12);
    ctx.stroke();
    setFont(ctx, 26, 700, FONT_DISPLAY);
    ctx.fillStyle = rgba(PALETTE.inkDeep, 0.95);
    ctx.textAlign = 'left';
    const nameRows = wrapText(ctx, r.name, 244, 25, 700);
    nameRows.forEach((nr, ni) => ctx.fillText(nr, mx + 22, y + rowH / 2 - 10 + ni * 32));
    ctx.restore();
    // the cells
    r.cells.forEach((c, ci) => {
      const ca = build === 'rows' ? clamp01(ra - 0.2) : clamp01(colBuildP * 5 - ci);
      if (ca <= 0) return;
      const x = mx + 300 + (mw - 300) * (ci / 5);
      const cw2 = (mw - 300) / 5 - 10;
      ctx.save();
      ctx.globalAlpha = ca;
      ctx.fillStyle = ci === 4 ? rgba(PALETTE.down, 0.14) : rgba(PALETTE.card, 0.75);
      roundRect(ctx, x + 4, y + 6, cw2, rowH - 14, 10);
      ctx.fill();
      ctx.strokeStyle = rgba(ci === 4 ? PALETTE.down : PALETTE.cardBorder, 0.55);
      ctx.lineWidth = 1.3;
      roundRect(ctx, x + 4, y + 6, cw2, rowH - 14, 10);
      ctx.stroke();
      setFont(ctx, 26, 600, FONT_UI);
      ctx.fillStyle = rgba(PALETTE.ink, 0.88);
      ctx.textAlign = 'left';
      const rows = wrapText(ctx, c, cw2 - 24, 26, 600);
      const startY = y + rowH / 2 - (rows.length - 1) * 13;
      rows.forEach((cr, cri) => ctx.fillText(cr, x + 18, startY + cri * 27));
      ctx.restore();
    });
  });
  // the protocol overlays
  if (build === 'protocol') {
    const pa = clamp01((t - 1200) / 600);
    if (pa > 0) {
      ctx.save();
      ctx.globalAlpha = pa;
      // the circle on the force-out column
      const cx = mx + 300 + (mw - 300) * (4.5 / 5);
      const cy = rowY0 + mh / 2 - 30;
      ctx.strokeStyle = PALETTE.downVivid;
      ctx.lineWidth = 6;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, (mw - 300) / 10 + 6, mh * 0.4, 0, 0, Math.PI * 2);
      ctx.stroke();
      setFont(ctx, 26, 700, FONT_UI);
      ctx.fillStyle = PALETTE.downVivid;
      ctx.textAlign = 'left';
      ctx.fillText('CIRCLE THE COLUMN YOU CANNOT LIVE WITH', mx + 300, my - 12);
      ctx.restore();
    }
    const steps = clamp01((t - 1900) / 500);
    if (steps > 0) {
      ctx.save();
      ctx.globalAlpha = steps;
      chip(ctx, 'Cross out every door that contains it — most families finish with one or two', mx, my + mh + 16, { size: 27, tone: 'gold', landT: t - g.stageT + 400 });
      ctx.restore();
    }
  }
  // the worked row
  if (build === 'row' || build === 'close') {
    const ri = 3; // the fund row
    const y = rowY0 + ri * rowH;
    const wa = clamp01((t - 700) / 550);
    if (wa > 0) {
      ctx.save();
      ctx.globalAlpha = wa;
      ctx.strokeStyle = PALETTE.goldDisplay;
      ctx.lineWidth = 5;
      roundRect(ctx, mx - 8, y + 2, mw + 16, rowH - 6, 14);
      ctx.stroke();
      ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.16);
      roundRect(ctx, mx - 8, y + 2, mw + 16, rowH - 6, 14);
      ctx.fill();
      setFont(ctx, 27, 700, FONT_UI);
      ctx.fillStyle = PALETTE.goldDisplay;
      ctx.textAlign = 'left';
      ctx.fillText('RUN THIS ROW — THE FUND', mx, my - 12);
      ctx.restore();
      declareOnScreenHeadline('Run one row with me. The fund row.');
    }
    if (build === 'close') {
      const ca = clamp01((t - 1200) / 550);
      if (ca > 0) {
        ctx.save();
        ctx.globalAlpha = ca;
        // the two crossed-out doors (minority + fund share the column)
        const cx = mx + 300 + (mw - 300) * (4.5 / 5);
        const cy = rowY0 + mh / 2 - 30;
        ctx.strokeStyle = PALETTE.downVivid;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(cx, cy, (mw - 300) / 10 + 6, mh * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();
        pbStat(ctx, mx + mw + 40, H * 0.34, W * 0.13, 'TWO DOORS', 'just closed', t, { landT: t - g.stageT + 500, tone: 'down', bigSize: 40 });
        ctx.restore();
        declareOnScreenHeadline('Two doors just closed.');
      }
    }
  }
  pbSideHost(g, W * 0.94, { gesture: 'present', faceDir: 'left', walk: true, expression: 'serious', pointAt: { x: mx, y: my, w: mw, h: mh }, seed: 107, rig: 1.35 });
  sourceTag(ctx, W, 'The Five Doors Matrix — every cell sourced in the description (E49)', H - 54, clamp01((t - 800) / 400));
}
