#!/usr/bin/env bash
# kaggle_run.sh — render the FULL film on a free Kaggle notebook and save the MP4
# to Hugging Face. One notebook cell:
#
#   !git clone https://github.com/Manoj46-boos/The-Institutional-Investor-s-Playbook /kaggle/working/repo
#   !bash /kaggle/working/repo/tools/kaggle_run.sh
#
# Secrets: add HF_TOKEN under Add-ons → Secrets (a Hub write token). No token is
# ever written in code or to disk; the renderer reads it from the environment.
#
# Environment knobs (all optional):
#   HF_REPO=datasets/<user>/<name> | <user>/<model>   publish target (empty = no upload)
#   FROM=0 TO=18000     render a frame range only (chunked sessions), no upload
#   CONCAT=1            concatenate /kaggle/working/chunks/*.mp4 → film.mp4 and upload
#   REBUILD_LOOPS=1     re-render the 3D Analyst loop bank first (needs Blender; the
#                       rendered bank ships in public/loops3d, so this is off by default)
#   VOICE="en-US-AndrewMultilingualNeural"  the free Edge TTS voice (cached per sentence)
#
# The render is a pure function of the frame index, so a long film can be rendered
# in chunks across sessions and concatenated without any frame depending on another.
set -euo pipefail
cd "$(dirname "$0")/.."
export HF_REPO="${HF_REPO:-}" FROM="${FROM:-0}" TO="${TO:-}" CONCAT="${CONCAT:-}" REBUILD_LOOPS="${REBUILD_LOOPS:-}" VOICE="${VOICE:-en-US-AndrewMultilingualNeural}"
OUT="${OUT:-/kaggle/working/film.mp4}"

if [ "$CONCAT" = "1" ]; then
  ls /kaggle/working/chunks/*.mp4 | sort > /tmp/chunks.txt
  ffmpeg -y -loglevel error -f concat -safe 0 -i /tmp/chunks.txt -c copy "$OUT"
else
  echo "[1/3] Node dependencies (node-canvas is rebuilt for this machine)"
  npm ci --ignore-scripts
  npm rebuild canvas

  if [ "$REBUILD_LOOPS" = "1" ]; then
    echo "[optional] Re-rendering the 3D Analyst loop bank (Cycles, ~40 min on CPU)"
    if [ ! -x /tmp/blender/blender ]; then
      curl -L --retry 3 -o /tmp/blender.tar.xz "https://download.blender.org/release/Blender4.5/blender-4.5.3-linux-x64.tar.xz"
      mkdir -p /tmp/blender && tar -xf /tmp/blender.tar.xz -C /tmp/blender --strip-components=1
    fi
    /tmp/blender/blender -b --factory-startup --python blender/render_loops.py -- --out public/loops3d --res 640 800 --samples 24
  fi

  echo "[2/3] Render (full film, 1920x1080 @ 30 fps, free neural voice-over)"
  ARGS=(--with-voice --voice "$VOICE" --out "$OUT")
  [ -n "$FROM" ] && ARGS+=(--from "$FROM")
  [ -n "$TO" ] && ARGS+=(--to "$TO")
  if [ -n "$HF_REPO" ] && [ -z "$TO" ]; then ARGS+=(--hf-repo "$HF_REPO"); fi
  node tools/render-kaggle.mjs "${ARGS[@]}"
fi

if [ -n "$HF_REPO" ] && { [ "$CONCAT" = "1" ] || [ -z "$TO" ]; }; then
  echo "[3/3] Publish to Hugging Face (${HF_REPO}) — token from the HF_TOKEN secret"
  HF_TOKEN="${HF_TOKEN:?add HF_TOKEN as a Kaggle secret}" node tools/hf-upload.mjs --file "$OUT" --repo "$HF_REPO"
else
  echo "[3/3] No upload requested (set HF_REPO to publish)"
fi
echo "done -> $OUT"
