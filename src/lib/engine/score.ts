/**
 * The score, as DATA — single source of truth for the three bed renderers:
 * the deterministic DSP fallback in audio.ts, the MIDI exporter
 * (midi-export.ts), and the offline soundfont bed render (sf2.ts +
 * scripts/render-bed.ts).
 *
 * IIP — THE PLAYBOOK SCORE. The previous film ran 76 BPM D-minor/F-major
 * with the descending "Resilience descent". This series is a different
 * instrument: 88 BPM, an E-flat-minor / G-flat-major world (a fourth away
 * in both color and register — darker, rounder, more motion), the same
 * five voices but re-voiced (piano plays a plucked ostinato with swing,
 * bass doubles in a syncopated push), and a NEW brand motif — the
 * four-note "Five Doors rise" (E♭4 - G♭4 - B♭4 - E♭5) that opens the
 * cold open, returns under the matrix reveal and resolves at the end
 * screen. A rising figure: doors opening, access granted.
 *
 * Pure data + pure functions. No browser APIs, no audio buffers — runs
 * identically in the studio page, the render harness, and node scripts.
 */

import { seededRandom } from './easing';

export const SR_BGM = 24000;
export const BPM = 88;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
export const LOOP_BARS = 4;
export const LOOP_DUR = BAR * LOOP_BARS; // ≈ 10.9 s
export const LOOP_LEN = Math.round(LOOP_DUR * SR_BGM);

// ── Note vocabulary ──────────────────────────────────────────────────────

const NOTE_VALUES: Record<string, number> = {
  C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5,
  'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11,
};

/** 'C3' → MIDI 48 (C4 = 60). Unknown names fall back to 60. */
export function midiOf(note: string): number {
  const m = note.match(/^([A-G]#?)(-?\d)$/);
  if (!m) return 60;
  return NOTE_VALUES[m[1]] + (Number(m[2]) + 1) * 12;
}

/** IIP: the E♭-minor / G♭-major vocabulary — lush, extended, one step
 *  rounder than the navy film's D-minor book. 'D#' spelling = E♭. */
export const CHORDS: Record<string, { root: string; notes: string[] }> = {
  Ebm9:    { root: 'D#2', notes: ['D#3', 'A#3', 'F#4', 'F4'] },
  EbmAdd9: { root: 'D#2', notes: ['D#3', 'A#3', 'F#4', 'F4'] },
  Gbmaj9:  { root: 'F#2', notes: ['F#3', 'C#4', 'A#4', 'G#4'] },
  Dbmaj9:  { root: 'C#2', notes: ['C#3', 'F3', 'G#4', 'A#3'] },
  Bbm7:    { root: 'A#1', notes: ['A#2', 'F3', 'D#4', 'C#4'] },
  Abmaj9:  { root: 'G#2', notes: ['G#3', 'C4', 'D#4', 'A#4'] },
  Bb7sus:  { root: 'A#1', notes: ['A#2', 'F3', 'D#4', 'G#3'] },
  Cm7b5:   { root: 'C2',  notes: ['C3', 'D#3', 'F#3', 'A#3'] },
};

/** IIP: the seven moods of the playbook journey. */
export type Mood = 'lobby' | 'gate' | 'ledger' | 'clause' | 'engine' | 'turn' | 'verdict';

export const PROGRESSIONS: Record<Mood, string[]> = {
  lobby:   ['Ebm9', 'Bbm7', 'Gbmaj9', 'Bb7sus'],
  gate:    ['Gbmaj9', 'Abmaj9', 'Bbm7', 'Dbmaj9'],
  ledger:  ['Dbmaj9', 'Bbm7', 'Gbmaj9', 'Bb7sus'],
  clause:  ['Cm7b5', 'Ebm9', 'Bbm7', 'Bb7sus'],
  engine:  ['Ebm9', 'Gbmaj9', 'Dbmaj9', 'Bb7sus'],
  turn:    ['Gbmaj9', 'Dbmaj9', 'Abmaj9', 'Bbm7'],
  verdict: ['Bbm7', 'Bb7sus', 'Ebm9', 'EbmAdd9'],
};

/** All distinct moods used by the chapter map (bed render covers these). */
export const MOODS: Mood[] = ['lobby', 'gate', 'ledger', 'clause', 'engine', 'turn', 'verdict'];

/** IIP: seven chapters — clause lobby, gate surge, ledger precision,
 *  clause tension, engine momentum, steelman turn, verdict apex. */
export const CHAPTER_MOODS: Mood[] = [
  'lobby', 'gate', 'ledger', 'clause', 'engine', 'turn', 'verdict',
];

export function levelFor(mood: Mood, vol: number): number {
  const base = 0.5 * vol;
  switch (mood) {
    // IIP: the mood arc — the softest chapter sits low, the verdict apex
    // lifts ~5 dB over it; the clause mood ducks under the payoff lines.
    case 'lobby':   return base * 0.50;
    case 'clause':  return base * 0.76;
    case 'ledger':  return base * 0.88;
    case 'engine':  return base * 0.96;
    case 'gate':    return base * 1.04;
    case 'turn':    return base * 1.10;
    case 'verdict': return base * 1.20;
  }
}

// ── The score ────────────────────────────────────────────────────────────

export type VoiceName = 'pad' | 'piano' | 'bass' | 'shaker' | 'kick';

/**
 * One played note. `vel`/`pan` are the DSP score's values (rendered 1:1 by
 * the fallback); `midiVelocityFor()` maps them to musical MIDI velocities
 * for the soundfont/MIDI renderers.
 */
export interface ScoreNote {
  voice: VoiceName;
  midi: number;
  startSec: number;
  durSec: number;
  vel: number;
  pan: number;
}

/**
 * General MIDI mapping for the soundfont render: string pad → String
 * Ensemble, plucked ostinato → Electric Piano, sub bass → Fingered
 * Electric Bass, DSP shaker/kick → the GM drum kit (bank 128).
 */
export const GM_MAP: Record<VoiceName, { bank: number; program: number; drum: boolean }> = {
  pad:   { bank: 0,   program: 48, drum: false }, // String Ensemble 1
  piano: { bank: 0,   program: 4,  drum: false }, // Electric Piano (the pluck)
  bass:  { bank: 0,   program: 33, drum: false }, // Electric Bass (finger)
  shaker:{ bank: 128, program: 0,  drum: true  }, // GM kit · closed hi-hat (key 42)
  kick:  { bank: 128, program: 0,  drum: true  }, // GM kit · bass drum 1 (key 36)
};

/** Percussion keys for the drum voices (ignored for melodic voices). */
export const DRUM_KEYS: Record<'shaker' | 'kick', number> = {
  shaker: 42, // Closed Hi-Hat
  kick: 36,   // Bass Drum 1
};

/** DSP score velocity → musical MIDI velocity (1..127), per voice. */
export function midiVelocityFor(n: ScoreNote): number {
  let v: number;
  switch (n.voice) {
    case 'pad':    v = 30 + n.vel * 90;  break; // soft string bed
    case 'piano':  v = 40 + n.vel * 260; break; // expressive pluck ostinato
    case 'bass':   v = 45 + n.vel * 180; break;
    case 'shaker': v = 25 + n.vel * 350; break;
    case 'kick':   v = 50 + n.vel * 200; break;
  }
  return Math.max(1, Math.min(127, Math.round(v)));
}

/**
 * One 4-bar loop of a mood as note events. Deterministic per
 * (mood, variant) — the seeded stream is consumed in a fixed order so the
 * ostinatos roll identically in every renderer.
 */
export function moodScore(mood: Mood, variant: number): ScoreNote[] {
  const notes: ScoreNote[] = [];
  const rng = seededRandom(variant * 977 + mood.length * 131 + 29);
  const prog = PROGRESSIONS[mood];
  const eighth = BEAT * 0.5;
  const sixteenth = BEAT * 0.25;

  // the DSP renderer draws its shaker noise from the same seeded stream;
  // burn those draws here in the same order so the rolls below see the
  // identical stream state.
  const NOISE_DRAWS_PER_HIT = Math.round(0.12 * SR_BGM);
  const burnShakerNoise = (hits: number) => {
    for (let h = 0; h < hits; h++) for (let i = 0; i < NOISE_DRAWS_PER_HIT; i++) rng();
  };

  for (let bar = 0; bar < LOOP_BARS; bar++) {
    const barT = bar * BAR;
    const chordName = prog[bar % 4];
    const chord = CHORDS[chordName];

    // pad — full bar, every chord tone
    chord.notes.forEach((n) => {
      notes.push({ voice: 'pad', midi: midiOf(n), startSec: barT, durSec: BAR * 1.02, vel: 0.34, pan: 0 });
    });
    // bass — the root on the ONE, and the PLAYBOOK PUSH: an off-beat fifth
    // on 2.5 and an octave answer on 4 (the syncopated heartbeat the old
    // film's downbeat-only bass never had)
    notes.push({ voice: 'bass', midi: midiOf(chord.root), startSec: barT, durSec: BAR * 0.55, vel: 0.42, pan: 0 });
    notes.push({ voice: 'bass', midi: midiOf(chord.root) + 7, startSec: barT + BEAT * 2.5, durSec: BAR * 0.22, vel: 0.26, pan: 0 });
    notes.push({ voice: 'bass', midi: midiOf(chord.root) + 12, startSec: barT + BEAT * 3.5, durSec: BAR * 0.30, vel: 0.22, pan: 0.1 });

    // drum bed per mood
    if (mood === 'engine' || mood === 'gate' || mood === 'verdict') {
      notes.push({ voice: 'kick', midi: DRUM_KEYS.kick, startSec: barT, durSec: 0.3, vel: 0.36, pan: 0 });
      notes.push({ voice: 'kick', midi: DRUM_KEYS.kick, startSec: barT + BEAT * 2.5, durSec: 0.3, vel: 0.26, pan: 0 });
      for (let e = 0; e < 8; e++) {
        const accent = e % 2 === 0 ? 0.85 : 0.45;
        notes.push({ voice: 'shaker', midi: DRUM_KEYS.shaker, startSec: barT + e * eighth, durSec: 0.12, vel: 0.30 * accent, pan: 0 });
      }
      burnShakerNoise(8);
    } else if (mood === 'clause') {
      // the tension register — a low pulse on the bar, one dry brush
      notes.push({ voice: 'kick', midi: DRUM_KEYS.kick, startSec: barT, durSec: 0.3, vel: 0.24, pan: 0 });
      notes.push({ voice: 'shaker', midi: DRUM_KEYS.shaker, startSec: barT + BEAT * 2.5, durSec: 0.12, vel: 0.20, pan: 0 });
      burnShakerNoise(1);
    } else if (mood === 'ledger' || mood === 'turn') {
      // the ticking register — off-beat eighths, no kick
      for (let e = 1; e < 8; e += 2) {
        notes.push({ voice: 'shaker', midi: DRUM_KEYS.shaker, startSec: barT + e * eighth, durSec: 0.12, vel: 0.22, pan: 0 });
      }
      burnShakerNoise(4);
    }

    // plucked ostinato — the melody of the bed. IIP: the playbook rolls
    // FORWARD — a semi-fixed 16th ostinato on the chord's upper tones with
    // swing, not the old film's slow random arpeggio. Density is a mood
    // character: lobby sparse, engine/turn rolling.
    const ost = [...chord.notes.slice(1), chord.notes[2]];
    const density = mood === 'lobby' ? 0.30 : mood === 'clause' ? 0.46 : mood === 'ledger' ? 0.62 : 0.82;
    for (let step = 0; step < 16; step++) {
      if (step % 2 === 1 && rng() > density * 0.55) continue; // off-16ths thinner
      if (rng() > density * (step % 4 === 0 ? 1.25 : 1)) continue;
      const ni = (step + bar * 2 + variant) % ost.length;
      let note = ost[ni];
      if (rng() < 0.10) {
        note = note.replace(/(\d)$/, (d) => String(Number(d) + 1));
      }
      const swing = (rng() - 0.5) * 0.024;
      const vel = 0.36 + rng() * 0.22;
      const pan = (rng() - 0.5) * 1.3;
      const startSec = Math.max(0, barT + step * sixteenth + swing);
      notes.push({ voice: 'piano', midi: midiOf(note), startSec, durSec: 1.6, vel, pan });
    }
  }

  return notes;
}

/** Absolute DSP velocities for a mood loop at a given mix volume. */
export function scaledScore(mood: Mood, variant: number, vol: number): ScoreNote[] {
  const lv = levelFor(mood, vol);
  return moodScore(mood, variant).map((n) => ({ ...n, vel: n.vel * lv }));
}

// ── IIP: THE SHOW THEME — 8 bars, stated three times ────────────────────
// The "Five Doors theme". Where the navy film descended (A4 F4 D4 A3),
// this one RISES — E♭4 G♭4 B♭4 E♭5 — four door-hinges opening in turn,
// the last an octave lift: access granted. Same key and chord language as
// the beds (E♭-minor relative / G♭-major), 88 BPM, fully deterministic.

export const THEME_BARS = 8;
export const THEME_DUR = BAR * THEME_BARS; // ≈ 21.8 s

/** The theme's own progression — minor-question → major answer. */
const THEME_PROGRESSION = ['Ebm9', 'Gbmaj9', 'Dbmaj9', 'Bbm7', 'Ebm9', 'Gbmaj9', 'Abmaj9', 'EbmAdd9'];

/** [midi, bar, beat, durBeats, vel, pan] — the melody, phrase by phrase. */

const THEME_MELODY_DATA: Array<[number, number, number, number, number, number]> = [
  // phrase 1 — the Five Doors rise, calm: E♭4 G♭4
  [63, 0, 0, 2, 0.46, -0.15],
  [66, 0, 2, 2, 0.42, 0.20],
  // phrase 1 answer — the rise completes, then settles: B♭4 G♭4 F4
  [70, 1, 0, 1.5, 0.48, 0.10],
  [66, 1, 1.5, 1, 0.36, -0.20],
  [65, 1, 2.5, 1.5, 0.42, 0.15],
  // phrase 2 — the question returns higher: E♭5 D♭5
  [75, 2, 0, 1.5, 0.44, -0.10],
  [73, 2, 1.5, 1, 0.40, 0.20],
  [70, 2, 2.5, 1.5, 0.38, 0.00],
  // settles: B♭4 F4
  [70, 3, 0, 2, 0.42, -0.20],
  [65, 3, 2, 1, 0.36, 0.10],
  // lift into the second half: G♭4 B♭4
  [66, 3, 3, 1, 0.38, 0.20],
  // phrase 3 — the rise an octave up: E♭5 G♭5 B♭4
  [75, 4, 0, 1.5, 0.46, -0.10],
  [78, 4, 1.5, 1.5, 0.42, 0.20],
  [70, 4, 3, 1, 0.40, -0.15],
  // the held question: F5 E♭5
  [77, 5, 0, 2, 0.44, 0.10],
  [75, 5, 2, 2, 0.38, -0.20],
  // phrase 4 — the walk home: D♭5 ... G♭4 A♭4
  [73, 6, 0, 2, 0.42, 0.00],
  [66, 6, 2, 0.5, 0.36, 0.20],
  [68, 6, 2.5, 0.5, 0.38, 0.25],
  // resolution — E♭5 held over E♭m(add9): the rise's first note, at rest
  [75, 7, 0, 4, 0.50, 0.00],
];

/**
 * The theme as note events, truncated to `bars` (2 = the rise quote,
 * 4 = the A-phrase statement, 8 = the full arc). Melody in the pluck
 * voice, soft pad chords, syncopated bass, off-beat shaker in the back
 * half only — the theme is a foreground gesture over the bed, never a
 * second bed.
 */
export function themeScore(bars: number = THEME_BARS): ScoreNote[] {
  const notes: ScoreNote[] = [];
  const nBars = Math.max(1, Math.min(THEME_BARS, bars));
  for (let bar = 0; bar < nBars; bar++) {
    const barT = bar * BAR;
    const chord = CHORDS[THEME_PROGRESSION[bar]];
    // pad — chord tones, one bar, soft support
    chord.notes.forEach((n) => {
      notes.push({ voice: 'pad', midi: midiOf(n), startSec: barT, durSec: BAR * 1.02, vel: 0.10, pan: 0 });
    });
    // bass — the root + the push
    notes.push({ voice: 'bass', midi: midiOf(chord.root), startSec: barT, durSec: BAR * 0.55, vel: 0.18, pan: 0 });
    notes.push({ voice: 'bass', midi: midiOf(chord.root) + 7, startSec: barT + BEAT * 2.5, durSec: BAR * 0.2, vel: 0.12, pan: 0 });
    // shaker — bars 5-8 only, off-beats, light
    if (bar >= 4) {
      notes.push({ voice: 'shaker', midi: DRUM_KEYS.shaker, startSec: barT + BEAT * 1.5, durSec: 0.12, vel: 0.16, pan: 0 });
      notes.push({ voice: 'shaker', midi: DRUM_KEYS.shaker, startSec: barT + BEAT * 3.5, durSec: 0.12, vel: 0.12, pan: 0 });
    }
  }
  // melody — the phrases, cut at the requested bar count
  for (const [midi, bar, beat, durBeats, vel, pan] of THEME_MELODY_DATA) {
    const startSec = bar * BAR + beat * BEAT;
    if (startSec >= nBars * BAR - 0.05) continue;
    notes.push({ voice: 'piano', midi, startSec, durSec: durBeats * BEAT, vel, pan });
  }
  return notes;
}

/** The coda — bar 8 alone (the held E♭5 over E♭m add9): appended after a
 *  4-bar statement so the end screen both quotes the theme AND resolves it. */
export function themeCoda(): ScoreNote[] {
  return themeScore(THEME_BARS).filter((n) => n.startSec >= 7 * BAR - 0.05)
    .map((n) => ({ ...n, startSec: n.startSec - 7 * BAR }));
}
