/**
 * NARRATION TAGS — the spoken-number law and the per-sentence key phrase
 * (December 2026 review, Part 3 — RETENTION PACING + SPOKEN NUMBERS).
 *
 * Two event families, both drawn by the director in SCREEN space inside the
 * caption-clearance band (the band every scene keeps clear above the
 * caption pill), both pure functions of (tl, t):
 *
 *  • NUMBER — every number the voice speaks lands as a tag the moment its
 *    phrase is spoken (word timings from the timeline), holds 2.5 s (the
 *    MOTION.max_gap token) and fades. A number the scene already shows is
 *    NOT repeated (the dedup law the captions already obey).
 *  • KEY PHRASE — the most informative non-numeric word of each sentence
 *    (longest content word, never a stopword) lands as an outlined tag on
 *    its own word onset. One content event per sentence: the frame changes
 *    when the voice changes thought — the "visual change every 2.5–4 s"
 *    pacing the retention research in the review asks for.
 */
import type { Timeline, TimelineBeat } from './timeline';
import { PALETTE, rgba, roundRect, setFont, FONT_DISPLAY, FONT_UI } from './theme';

const ONES: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const SCALES: Record<string, number> = { hundred: 100, thousand: 1e3, millions: 1e6, million: 1e6, billions: 1e9, billion: 1e9 };

const norm = (w: string): string => w.toLowerCase().replace(/^[^\w$%]+|[^\w%]+$/g, '').replace(/[’']/g, '');

export interface NumberEvent { value: string; startMs: number; endMs: number; word: string }
export interface PhraseEvent { text: string; startMs: number; endMs: number }

/** tokens that may sit inside a number phrase */
const isNumWord = (p: string): boolean => p in ONES || p in TENS || p in SCALES || /^\d/.test(p);
const isUnitWord = (p: string): boolean => /^(percent|per-cent|%|years?|year|x|fold|basis-points?|bps|half|quarter|third|quarters?)$/.test(p);
const split = (w: string): string[] => norm(w).split('-').filter(Boolean);

/** parse one sentence's words into number phrases with their spoken window */
export function numberEvents(beat: TimelineBeat): NumberEvent[] {
  const out: NumberEvent[] = [];
  for (const s of beat.sentences) {
    const ws = s.words;
    const spans: { value: string; i0: number; j0: number; startMs: number; endMs: number; word: string }[] = [];
    let i = 0;
    while (i < ws.length) {
      const p0 = split(ws[i].w)[0] || '';
      const p1 = split(ws[i].w)[1] || '';
      const next0 = ws[i + 1] ? (split(ws[i + 1].w)[0] || '') : '';
      const prev0 = i > 0 ? (split(ws[i - 1].w)[0] || '') : '';
      // round-2 review (a "7 yrs" plate beside the 6-year clock): "a six-year
      // hold" opened on the article and summed to 1 + 6 = 7. An article only
      // opens a number before a SCALE or FRACTION word ("a hundred", "a
      // half", "a point four") — never before a plain digit word.
      const starts = isNumWord(p0)
        || ((p0 === 'a' || p0 === 'an') && (/^(half|quarter|third|point|hundred|thousand|million|billion)$/.test(p1) || /^(half|quarter|third|point|hundred|thousand|million|billion)$/.test(next0)))
        || (/^(half|quarter|third)$/.test(p0) && /^(a|an|one)$/.test(prev0))
        || p0 === 'point';
      if (!starts) { i++; continue; }
      let j = i; const parts: string[] = [];
      let prevNum = false;
      while (j < ws.length) {
        const toks = split(ws[j].w);
        let ok = true;
        for (const p of toks) {
          if (isNumWord(p) || p === 'point') { parts.push(p); prevNum = true; }
          else if (p === 'and' && prevNum && j + 1 < ws.length && (isNumWord(split(ws[j + 1].w)[0] || '') || /^(a|an|one|half|quarter|third)$/.test(split(ws[j + 1].w)[0] || ''))) { parts.push(p); }
          else if ((p === 'a' || p === 'an') && (parts.length === 0 || parts[parts.length - 1] === 'and')) { parts.push(parts.length === 0 ? 'one' : 'a'); prevNum = true; }
          else if (isUnitWord(p)) { parts.push(p); }
          else { ok = false; break; }
        }
        if (!ok) break;
        j++;
        // a sentence boundary ends the phrase ("forty percent. Seven NHL")
        if (/[.!?;]$/.test(ws[j - 1].w.trim()) && ws[j - 1].w.trim().length > 1) break;
        // a unit word ends the phrase unless another number word follows directly
        const last = parts[parts.length - 1];
        if (isUnitWord(last) && !(j < ws.length && isNumWord(split(ws[j].w)[0] || ''))) break;
      }
      if (!parts.length) { i++; continue; }
      const value = phraseToValue(parts, i > 0 ? norm(ws[i - 1].w) : '', j < ws.length ? norm(ws[j].w) : '');
      if (value) spans.push({ value, i0: i, j0: j, startMs: s.startMs + ws[i].t, endMs: s.startMs + ws[j - 1].t + ws[j - 1].d, word: parts.join(' ') });
      i = Math.max(j, i + 1);
    }
    // round-2 review ("7" and "10" plates beside a clock that reads "7–10
    // years"): a spoken RANGE — "seven to ten years" — is ONE datum. The two
    // events merge into a single "7–10 yrs" plate whose dedup needle then
    // matches the range the scene shows, so the tag stands down.
    for (let k = 0; k + 1 < spans.length; k++) {
      const a = spans[k], b = spans[k + 1];
      const between = ws.slice(a.j0, b.i0).map((w) => norm(w.w));
      if (/^\d+(\.\d+)?$/.test(a.value) && between.length === 1 && between[0] === 'to') {
        spans.splice(k, 2, { ...b, value: `${a.value}–${b.value}`, i0: a.i0, startMs: a.startMs, word: `${a.word} to ${b.word}` });
      }
    }
    out.push(...spans.map(({ value, startMs, endMs, word }) => ({ value, startMs, endMs, word })));
  }
  return out;
}

/** words/numerals → the canonical display string ("16%", "$110b", "74", "13.09%", "6 yrs") */
export function phraseToValue(parts: string[], prev: string, next: string): string {
  let total = 0, cur = 0, frac: number | null = null, fracScale = 0.1, seen = false;
  let percent = false, scaleWord = '', years = false, dollars = false, folds = false, bps = false;
  if (prev.includes('$') || /^usd/.test(prev) || next.startsWith('dollar')) dollars = true;
  for (let k = 0; k < parts.length; k++) {
    const p = parts[k];
    if (p === 'point') { frac = 0; continue; }
    if (p === 'and') continue;
    if (p === 'percent' || p === 'per-cent' || p === '%') { percent = true; continue; }
    if (/^years?$/.test(p)) { years = true; continue; }
    if (p === 'x' || p === 'fold') { folds = true; continue; }
    if (p === 'basis-points' || p === 'basis-point' || p === 'bps') { bps = true; continue; }
    if (p === 'a') { if (!cur) cur = 1; seen = true; continue; }
    if (p === 'half' || p === 'quarter' || p === 'third' || p === 'quarters') {
      const f = p === 'half' ? 0.5 : p === 'third' ? 1 / 3 : 0.25;
      // "twelve and a half" → 12.5 (the half is ADDED after "and"); "a half"
      // alone → 0.5; "half of" a number → multiply
      if (parts.slice(0, k).includes('and') && (parts[k - 1] === 'a' || parts[k - 1] === 'one')) { frac = (frac ?? 0) + f; }
      else if (cur > 0) { cur = cur * f; } else { cur = f; }
      seen = true; continue;
    }
    if (p in SCALES) {
      if (frac !== null) fracScale /= 10;
      const sc = SCALES[p];
      if (p === 'hundred') { cur = (cur || 1) * 100; }
      else { total += (cur || 1) * sc; cur = 0; scaleWord = sc === 1e6 ? 'M' : sc === 1e9 ? 'B' : ''; }
      seen = true; continue;
    }
    let v: number | null = null;
    if (/^\d/.test(p)) {
      const m = /^(\d[\d,]*(?:\.\d+)?)/.exec(p.replace(/,/g, ''));
      if (m) v = parseFloat(m[1]);
      if (p.includes('%')) percent = true;
      if (p.includes('$')) dollars = true;
    } else if (p in ONES) v = ONES[p];
    else if (p in TENS) v = TENS[p];
    if (v === null) continue;
    seen = true;
    if (frac !== null) { frac = (frac ?? 0) + v * fracScale; fracScale /= 10; }
    else if (v < 10 && cur > 0 && cur < 100 && !(parts[k + 1] in SCALES) && !(parts[k - 1] in SCALES) && TENS[cur] !== undefined) { cur += v; }
    else { cur += v; }
  }
  if (!seen && frac === null) return '';
  let n = total + cur + (frac ?? 0);
  if (scaleWord === 'B') n = (total / 1e9) + cur + (frac ?? 0);
  if (scaleWord === 'M') n = (total / 1e6) + cur + (frac ?? 0);
  // bare years are narrative, not data
  if (!percent && !scaleWord && !years && !dollars && !folds && !bps && Number.isInteger(n) && n >= 1900 && n <= 2099 && parts.length === 1) return '';
  // round-2 review (an unlabelled "1" badge on the end card): a bare zero,
  // one or two with no unit is a rhetorical count ("one decision at a
  // time"), not a datum — it never earns a plate
  if (!percent && !scaleWord && !years && !dollars && !folds && !bps && !parts.includes('point') && Number.isInteger(n) && n <= 2) return '';
  let s = n >= 100 ? String(Math.round(n)) : String(Math.round(n * 100) / 100);
  if (scaleWord) s = String(Math.round(n * 10) / 10) + scaleWord.toLowerCase();
  if (bps) s = Math.round(n * 10000) + ' bps';
  if (percent) s += '%';
  if (years) s += ' yrs';
  if (folds) s += '×';
  if (dollars && !percent) s = '$' + s;
  return s;
}

const STOP = new Set(('the a an and or but of to in on for with at by from as is are was were be been it its this that these those those there here ' +
  'he she they we you your his her their our his him them us not no never ever has have had do does did will would can could should may might ' +
  'than then so such very more most less least one two about into over under up down out off again further once only own same too s t just don now ' +
  'what when where why who whom which while because until before after above below both each few all any most other some own s t can will just ' +
  'that its it\'s i\'ve i we\'re they\'re you\'re').split(/\s+/));

/** the key phrase of a sentence: the longest content word (≥ 6 letters, not a stopword) */
export function phraseEvents(beat: TimelineBeat): PhraseEvent[] {
  const out: PhraseEvent[] = [];
  for (const s of beat.sentences) {
    // one key phrase per CLAUSE (comma / semicolon / dash / colon boundaries):
    // a long sentence lands a tag each time the voice changes thought
    const clauses: { words: typeof s.words }[] = [{ words: [] }];
    for (const x of s.words) {
      const last = clauses[clauses.length - 1];
      last.words.push(x);
      if (/[;,—–:]$/.test(x.w) && x.w.length > 1) clauses.push({ words: [] });
    }
    for (const c of clauses) {
      const cands: { w: string; t: number; d: number; score: number }[] = [];
      for (const x of c.words) {
        const w = norm(x.w);
        if (w.length < 6 || STOP.has(w) || /^\d/.test(w)) continue;
        if (w in ONES || w in TENS || w in SCALES || isUnitWord(w)) continue;
        const score = w.length + (/^[A-Z]/.test(x.w.replace(/^[^A-Za-z]+/, '')) ? 3 : 0);
        cands.push({ w, t: x.t, d: x.d, score });
      }
      if (!cands.length) continue;
      cands.sort((a, b) => b.score - a.score);
      // a long clause (≥ 14 words) lands a second key phrase at its own onset
      const take = c.words.length >= 14 ? 2 : 1;
      cands.slice(0, take).forEach((b) => out.push({ text: b.w.toUpperCase(), startMs: s.startMs + b.t, endMs: s.startMs + b.t + b.d }));
    }
  }
  return out;
}

const HOLD_MS = 2500;
const cache = new Map<string, { nums: NumberEvent[]; phrases: PhraseEvent[] }>();
function eventsFor(beat: TimelineBeat): { nums: NumberEvent[]; phrases: PhraseEvent[] } {
  const key = `${beat.chapter}-${beat.beatIndex}-${beat.startMs}`;
  let e = cache.get(key);
  if (!e) { e = { nums: numberEvents(beat), phrases: phraseEvents(beat) }; cache.set(key, e); }
  return e;
}

/** what is live at t — used by the director AND by retention analysis */
export function liveEvents(beat: TimelineBeat, t: number): { nums: NumberEvent[]; phrases: PhraseEvent[] } {
  const e = eventsFor(beat);
  const live = <X extends { startMs: number; endMs: number }>(xs: X[]) => xs.filter((x) => t >= x.startMs && t <= x.endMs + HOLD_MS);
  return { nums: live(e.nums), phrases: live(e.phrases) };
}

/**
 * Draw the live tags in screen space. `onScreen(s)` answers whether the
 * scene already shows a string containing s (dedup law). Returns the
 * number of tags drawn (the retention sweep counts them as events).
 */
export function drawNarrationTags(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  beat: TimelineBeat,
  t: number,
  onScreen: (s: string) => boolean,
  pillTop: number,
  headlineHas: (s: string) => boolean = onScreen
): number {
  const { nums, phrases } = liveEvents(beat, t);
  let drawn = 0;
  // the caption ROW: the one band every scene keeps clear. The tags sit in
  // the row's free ends — numbers at the right of the pill, the key phrase
  // at its left — vertically centred on the pill's first row.
  const rowH = 66;
  const rowY = pillTop + 2;                 // the pill's first row
  // NUMBER tags — right end of the row, ivory plate, display ink
  // the dedup needle keeps the unit: a scene showing "12" has not shown "12%"
  const numsShown = nums.filter((n) => !onScreen(n.value.replace(/[^0-9a-z.%×]/gi, '').replace(/^\$/, '')))
    // round-1 review (two "1" plates stacked): one plate per distinct value
    .filter((n, i, arr) => arr.findIndex((m) => m.value === n.value) === i);
  numsShown.slice(0, 2).forEach((n, i) => {
    const age = t - n.startMs, left = n.endMs + HOLD_MS - t;
    // round-1 review (dim caption states): full ink for the whole hold; the
    // fade is a 140 ms exit, never a long half-transparent tail
    const a = Math.min(1, age / 120) * (left > 140 ? 1 : Math.max(0, left / 140));
    if (a <= 0) return;
    const punch = 1 + 0.12 * Math.sin(Math.min(1, age / 220) * Math.PI);
    ctx.save();
    ctx.globalAlpha = a;
    let fs = 44;
    setFont(ctx, fs, 700, FONT_DISPLAY);
    while (ctx.measureText(n.value).width > 176 && fs > 30) { fs -= 2; setFont(ctx, fs, 700, FONT_DISPLAY); }
    const tw = ctx.measureText(n.value).width;
    const pw = tw + 40, ph = rowH - 6;
    const x = W - 64 - pw, y = rowY + i * 0 - i * (ph + 8);
    ctx.translate(x + pw / 2, y + ph / 2);
    ctx.scale(punch, punch);
    ctx.translate(-(x + pw / 2), -(y + ph / 2));
    ctx.fillStyle = rgba(PALETTE.card, 0.97);
    roundRect(ctx, x, y, pw, ph, 12);
    ctx.fill();
    ctx.strokeStyle = rgba(PALETTE.gold, 0.9);
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, pw, ph, 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.inkDeep;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(n.value, x + pw / 2, y + ph / 2 + 2);
    ctx.restore();
    drawn++;
  });
  // KEY PHRASE tags — left end of the row, outlined, no plate
  // the NEWEST live key phrase owns the slot (the tag tracks the voice)
  const ph = [...phrases].reverse().find((p) => !headlineHas(p.text));
  if (ph) {
    // round-2 review (clocks "ENGINE" tag sampled at 2.04:1): the tag's
    // exit fade shortens 140 → 70 ms — two frames instead of four below 4.5:1
    const age = t - ph.startMs, left = ph.endMs + HOLD_MS - t;
    const a = Math.min(1, age / 50) * (left > 70 ? 1 : Math.max(0, left / 70));
    if (a > 0) {
      const slide = (1 - Math.min(1, age / 260)) * 18;
      ctx.save();
      ctx.globalAlpha = a;
      let fs = 32;
      setFont(ctx, fs, 700, FONT_UI);
      while (ctx.measureText(ph.text).width > 170 && fs > 24) { fs -= 2; setFont(ctx, fs, 700, FONT_UI); }
      const tw = ctx.measureText(ph.text).width;
      // round-2 review (key-tag text on the pill border for long words):
      // the pill had 36px on the dot's side and 4px past the text — the
      // right pad is now a real 20px
      const pw = tw + 36 + 20, phh = rowH - 12;
      const x = 64 - slide, y = rowY + 6;
      ctx.strokeStyle = rgba(PALETTE.goldDisplay, 0.95);
      ctx.lineWidth = 2.5;
      roundRect(ctx, x, y, pw, phh, 27);
      ctx.stroke();
      ctx.fillStyle = rgba(PALETTE.goldDisplay, 0.95);
      ctx.beginPath();
      ctx.arc(x + 20, y + phh / 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(ph.text, x + 36, y + phh / 2 + 2);
      ctx.restore();
      drawn++;
    }
  }
  void H;
  return drawn;
}
