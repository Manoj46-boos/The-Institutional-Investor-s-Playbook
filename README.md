# 🏛 The Playbook — Video Studio

Renders **"Owning a Piece of a Sports Team"** — *The Institutional Investor's Playbook, Episode 7* — as a premium, club-green stick-man documentary, **frame by frame**, and saves a YouTube-ready MP4 straight to your laptop.

- **~30 minutes** of finished video at 1080p/30 — the full script, all 7 chapters, 119 beats
- **Human-like neural voiceover** (free Microsoft Edge voices — Andrew by default)
- **Original score** composed by code (royalty-free, fully monetizable) with automatic ducking under the voice
- **Karaoke captions** synced word-by-word to the voice
- **"Club Level" design** — a deep racing-green members'-stand world (never black): polished-brass architecture, chalk-ivory ink, jade for "growth", burnt sienna for "risk", aged-cream documents, glass cards with brass hairlines, twin floodlight blooms and a chalk pitch-grid
- **The Analyst** — the suited stick-man presenter (charcoal wool suit, brass tie, gold-rim spectacles, side-part hair), a deliberately different silhouette from the previous film's capped Architect
- **20 bespoke scenes built for this script** — the NFL rulebook document with the three highlighted clauses, the 50→192 deal wave, the league rulebook table (the first hard payoff), the five key fobs of KKR→Arctos, the RASFI yearbook spread, the methodology page and the volatility-of-the-appraisal correction, control-vs-minority, the three quiet clauses, the Dolphins' two prices, the three clocks, the exit lock, the New York Liberty reversal ($12–14M → $450M), the women's-sports edge, the stadium-land build, the revenue donut (a bond with a logo), the Diamond Sports cliff and haircuts, the 1961 legal fence and Sunday Ticket timeline, the bull ledger, and the artifact — **the Five Doors Matrix** with the ten-minute protocol
- Chapter cards with the **gate-P brand letterform**, the brass floodlight washes, the end screen with WATCH NEXT, and a **thumbnail generator** (6 variants — YOU DON'T OWN A TEAM / THE FIVE DOORS OF SPORTS / …)
- **Offline render QA harness** — `node tools/render-check.mjs` renders representative frames of every scene with the not-black / racing-green register gates, and `node tools/clip-preview.mjs` renders a few seconds of any window to MP4 for the "render and judge" pass
- Built for an **8 GB office laptop**: frames render one at a time and stream directly to disk

---

## 1 · One-time setup (Windows / macOS / Linux, 8 GB RAM — fine)

You only need **Node.js** and **Chrome or Edge**. Nothing else.

1. Install **Node.js LTS** from <https://nodejs.org>.
2. Copy this project folder anywhere, e.g. `C:\playbook-video-studio`.
3. Open a terminal in that folder and run:

   ```
   npm install
   ```

4. Start the studio:

   ```
   npm run dev
   ```

5. Open <http://localhost:3000> in **Chrome or Edge** (WebCodecs video encoding needs a Chromium browser).

> ⚡ If your network blocks the voice service, run it from a home / phone-hotspot network for the voice step. Once generated, the voice lines are cached on disk — the video itself renders 100% offline.

## 2 · Making the video (3 clicks)

| Step | What you click | What happens | Time |
|---|---|---|---|
| 1 | **Prepare project** | Generates all voice clips (cached — re-runs are instant), measures them, builds the frame-accurate timeline, composes the score and mixes the audio | ~3–5 min first time |
| 2 | *(optional)* **▶ Play** in the preview | Watch the whole video before committing | real time |
| 3 | **Render full MP4** → choose where to save | Renders **frame by frame** and streams the MP4 to that folder | **45–120 min** — let it run |

Then **upload the MP4 to YouTube**. Use the **Upload kit** panel (description, chapters, tags, pinned comment — chapter timestamps are computed from your actual render) and the **Thumbnail** button (1280×720 PNG, six variants built to the episode's packaging notes).

### Tips for the render

- Keep the tab visible and the laptop plugged in (the studio grabs a screen wake-lock automatically).
- Watch the live progress: current scene, frame counter, render fps, ETA, MB written.
- Run **Test render · 6s** first if you want to confirm everything works before the full render.
- On a very tired laptop, switch **Resolution → 720p** in *Look & sound*.

## 3 · Make it yours

Everything is editable in the left panel, no code:

- **Voice** — 8 premium narrators (Andrew recommended) + a *Hear this voice* preview button
- **Speaking pace** — `-10%` (measured) to `+6%` (brisk); slower pace = longer video
- **Score volume**, **captions** (karaoke / simple / off), **watermark**, **progress bar**
- **Channel name** (intro + watermark + end screen) and **next video title**
- Changing pace or voice → click **Prepare project** again (voice re-generates only for new settings)

## 4 · The music

The underscore is **score-as-data** (`src/lib/engine/score.ts`): an **88 BPM E♭-minor / G♭-major** world — string pad, plucked 16th ostinato, syncopated sub bass, brush tick and low kick — with a new signature motif, **the Five Doors rise (E♭4 – G♭4 – B♭4 – E♭5)**, stated at the cold open, under the matrix reveal and at the end screen. Seven moods track the chapters: lobby → gate → ledger → clause → engine → turn → verdict.

```bash
# optional (or after any score.ts edit) — renders the soundfont beds in ~2 s:
node scripts/render-bed.mjs            # downloads GeneralUser GS if missing
```

- `public/beds/sf2-<mood>-<v>.wav` — the beds the mix loads automatically
- No soundfont handy? The mix silently falls back to the DSP bed — the repo renders identically either way.

## 5 · The render-and-judge loop (this repo's working method)

```bash
node tools/clip-preview.mjs --out /tmp/judge.mp4 --win 0:16 --win 154:11 --win 1667:16
node tools/frame-dump.mjs --scene fiveDoors --nth 0 --frac 0.55 --out f.png --feed
node tools/frame-dump.mjs --thumb 0 --out public/thumbnail.png
node tools/render-check.mjs          # the full-frame QA harness + register gates
node tools/frame-dump.mjs --sweep 12000 --out-dir evidence/   # the collision sweep
```

The harness gates: **not-black** (the room must read lifted racing-green, mean green leads blue), phone-feed legibility (320px twins), face-semantic floors, figure scale-law, prop ledger, and the collision sweep. First build on the new script: the visual register and phone gates pass; the collision sweep and the font-floor lint still carry first-pass debt in the new bespoke scenes (165 sweep flags / ~1.5k sub-26px assignments) — run the sweep, fix the flagged elements per scene, re-run until clean before the final upload render.

## 6 · Headless render on Kaggle → Hugging Face (free)

The same engine renders without the browser. On a Kaggle notebook (CPU is enough; a GPU only speeds up the loop bank):

```bash
# 1. the 3D Analyst loop bank (once; ~40 min on CPU, minutes on a GPU). The rendered frames ship in public/loops3d/.
blender -b --factory-startup --python blender/render_loops.py -- --out public/loops3d --res 640 800 --samples 24

# 2. the full film (default), with the free neural voice-over, 1920×1080 @ 30 fps
node tools/render-kaggle.mjs --with-voice --out film.mp4

# 3. publish — the token comes from the environment ONLY (never from code)
HF_TOKEN=… node tools/render-kaggle.mjs --with-voice --out film.mp4 --hf-repo datasets/<user>/<name>
```

`--hf-repo user/model` publishes to a model repo, `datasets/user/name` to a dataset, through the Hub's documented routes (`POST /api/{models|datasets}/<id>/upload/main/<path>`; the repo is created if missing). `--cut first` renders the short first-upload cut instead of the full film; `--from/--to` render a frame range; `--test 4` is a 4-second smoke render.

**The subject is one rigged 3D character.** `blender/analyst_rig.py` builds the Analyst (skinned armature, 2-bone IK arms and legs, tie bones, face rig) and `blender/render_loops.py` bakes the loop bank (walk, present, talk, think, wave, shock, hold-card and three point bands, each with a strike and a hold) to transparent PNGs plus `public/loops3d/manifest.json`, which records the measured feet, head and fingertip of every frame. `src/lib/engine/stickman3d.ts` composites those frames as the film's subject layer at every figure position, lands the fingertip ON the scene's datum (contact is solved, not guessed) and keeps the 2D rig only as a fallback when the bank is absent.

**Quality gate.** `node tools/qa-rubric.mjs --mode after --repo . --evidence evidence` renders the rubric's BEFORE/AFTER frames (one measurable check per reviewed flaw and upgrade: text overlaps, text off-frame, figure-on-text, hand contact, spoken numbers, repetition, 3D subject, shading, pipeline probes) and writes `rubric-after.md` with PASS/FAIL per check and per-role scores. `--mp4 film.mp4` adds the encoded-output probe (resolution, fps, full length, no black or frozen stretches).

## 7 · What's inside (for the curious)

```
src/app/page.tsx                ← the Studio UI (Next.js + shadcn/ui)
src/app/api/tts/…               ← free neural voiceover service (Edge TTS) + disk cache
src/lib/engine/script-data.ts   ← the complete Episode 7 script, 119 beats
src/lib/engine/director.ts      ← draws any frame at any time (the "camera")
src/lib/engine/scenes-playbook*.ts ← the 20 bespoke scenes for this script
src/lib/engine/scenes-host.ts   ← the host stage, charts and statement scenes
src/lib/engine/stickman-v2.ts   ← the 2D fallback rig (skeleton, suit, spectacles, gestures, visemes)
src/lib/engine/stickman3d.ts   ← the rigged 3D Analyst loop bank as the film's subject layer
src/lib/engine/narration.ts    ← spoken-number tags + per-clause key phrases (retention pacing)
src/lib/engine/theme.ts         ← the Club Level design system
src/lib/engine/score.ts         ← the 88 BPM E♭-minor score as data
src/lib/engine/audio.ts         ← the DSP composer + mixer with ducking
src/lib/engine/encode.ts        ← WebCodecs H.264 + MP4 muxing, streamed to disk
src/lib/engine/timeline.ts      ← audio-driven, frame-accurate edit decision list
```

**Every visual and every sound is generated by code** — stick man, charts, score, captions. Zero copyrighted assets: the video is fully monetizable from day one.

---

*Educational content only — not investment, legal or tax advice. The disclaimer is in the video itself, exactly as the script specifies.*
