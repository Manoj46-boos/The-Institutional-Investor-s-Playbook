# The Analyst — rigged 3D character (Blender, free)

One character for the whole film. `analyst_rig.py` builds him in code (no external assets): a skinned
armature with 2-bone IK arms and legs, tie bones with follow-through, a face rig (brow, lids, mouth
visemes, glasses), and materials from `style_tokens.py` (the film's palette, motion and lighting tokens).

`render_loops.py` bakes the reusable loop bank the 2D engine composites as its subject layer:

```bash
blender -b --factory-startup --python blender/render_loops.py -- --out public/loops3d --res 640 800 --samples 24
```

13 loops (24 fps, transparent film, Cycles): `walk`, `present`, `talk`, `think`, `wave`, `shock` (one-shot),
`hold_card`, and `point_low|mid|high` each as a `_strike` (anticipation → hit) and a `_hold` (cycle).
`public/loops3d/manifest.json` records the measured feet/head position and the fingertip of every frame,
so the engine can land the hand ON a datum instead of near it.

Re-render the bank only when the rig or the tokens change; the frames ship with the repo.
