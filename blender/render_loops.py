"""render_loops.py — render THE ANALYST as a reusable 3D loop bank (transparent PNGs).

The film's engine composites these frames as its subject layer (src/lib/engine/
stickman3d.ts). Every loop is rendered once, offline, with Cycles; the per-frame
hand position is written to public/loops3d/manifest.json so the 2D engine can
land the hand ON a datum (contact) instead of near it.

  blender -b --factory-startup --python blender/render_loops.py -- \
      --out public/loops3d --res 640 800 --samples 24 [--only walk,present]

Loops (24 fps):
  walk (24, cycle)  present (24)  talk (24)  think (24)  wave (24)
  shock (18, one-shot)  hold_card (12)
  point_low / point_mid / point_high: *_strike (14, one-shot) + *_hold (12, cycle)
"""
import argparse
import json
import math
import os
import sys
import time

import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from style_tokens import LIGHTING, hex_to_linear_rgb   # noqa: E402
from analyst_rig import Analyst, make_material, MOTION  # noqa: E402

FPS = 24
YAW = 40.0            # facing screen-left (toward the data)
CAM_LOC = (0.0, -3.6, 1.22)
CAM_AIM = (0.0, 0.0, 0.96)
POINT_X, POINT_Y = -0.62, -0.10


def clear():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)


def aim(ob, at):
    ob.rotation_euler = (Vector(at) - ob.location).to_track_quat('-Z', 'Y').to_euler()


def build_lights():
    def area(name, loc, energy, size, color, at=(0, 0, 1.1)):
        ld = bpy.data.lights.new(name, 'AREA'); ld.energy = energy; ld.size = size
        ld.color = hex_to_linear_rgb(color)
        ob = bpy.data.objects.new(name, ld); bpy.context.scene.collection.objects.link(ob)
        ob.location = loc; aim(ob, at)
    L = LIGHTING
    area('Key', L['key']['loc'], L['key']['energy'] * 0.55, L['key']['size'], L['key']['color'])
    area('Fill', L['fill']['loc'], L['fill']['energy'] * 0.55, L['fill']['size'], L['fill']['color'])
    rim = bpy.data.lights.new('Rim', 'SPOT'); rim.energy = L['rim']['energy'] * 0.6
    rim.color = hex_to_linear_rgb(L['rim']['color']); rim.spot_size = math.radians(70)
    ro = bpy.data.objects.new('Rim', rim); bpy.context.scene.collection.objects.link(ro)
    ro.location = L['rim']['loc']; aim(ro, (0, 0, 1.3))
    w = bpy.data.worlds.new("World"); bpy.context.scene.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (*hex_to_linear_rgb(L['world_color']), 1.0)
    bg.inputs['Strength'].default_value = L['world_strength']


def build_camera(res):
    cd = bpy.data.cameras.new('Cam'); cd.lens = 50
    cam = bpy.data.objects.new('Cam', cd); bpy.context.scene.collection.objects.link(cam)
    cam.location = CAM_LOC; aim(cam, CAM_AIM)
    bpy.context.scene.camera = cam
    return cam


def project(cam, p):
    co = world_to_camera_view(bpy.context.scene, cam, Vector(p))
    return [round(co.x * bpy.context.scene.render.resolution_x, 1),
            round((1 - co.y) * bpy.context.scene.render.resolution_y, 1)]


# ── the pose of every loop as a pure function of its local time ──
def pose(a, name, t):
    a.reset()
    a.place(0, 0, YAW)
    cam_pt = (CAM_LOC[0], CAM_LOC[1], CAM_LOC[2])
    words = [0.05 + i * 0.24 for i in range(12)]
    if name == 'walk':
        # round-2 review: the gaze follows the path (screen-left, level) — the
        # old target below the head read as a bowed neck with the face up
        a.walk(t, 1.0, speed=1.15); a.look((-1.4, -0.3, 1.58)); a.tie_follow_through(t, swing=1.0)
    elif name == 'present':
        # the presenter looks AT what he presents (screen-left, where the data
        # column lives) — the market panel read the camera-look as "face
        # pointing away from the data"
        a.stand(); a.point_at(t + 10, (POINT_X * 0.8, POINT_Y - 0.12, 1.18), 0.0, side='R')
        a.idle(t); a.look((-1.6, -0.6, 1.25)); a.blink(t); a.tie_follow_through(t)
    elif name == 'talk':
        a.stand(); a.point_at(t + 10, (POINT_X * 0.55, POINT_Y - 0.18, 1.05), 0.0, side='R')
        # round-2 review (the 4–6 s frozen presenter): the free hand explains at
        # chest height — two open-palm beats per loop on the word clock — so
        # the loop carries a visible arm change every 0.5 s
        beat = 0.5 - 0.5 * math.cos(2 * math.pi * t / 0.5)
        a.ik['hand_ik.L'].location = a._world((0.30, -0.26 - 0.05 * beat, 1.02 + 0.16 * beat))
        a.idle(t); a.talk(t, words); a.look((-1.4, -0.7, 1.3)); a.blink(t); a.tie_follow_through(t)
    elif name == 'think':
        a.stand(); a.hold('R', (-0.10, -0.24, 1.56)); a._rot('head', x=-9, z=-6)
        a.idle(t); a.look((-0.6, -0.4, 1.2)); a.blink(t); a.tie_follow_through(t)
    elif name == 'wave':
        a.stand(); a.hold('R', (-0.58 + 0.07 * math.sin(2 * math.pi * 2.0 * t), -0.16, 1.86))
        a.idle(t); a.look(cam_pt); a.blink(t); a.tie_follow_through(t)
    elif name == 'shock':
        a.stand(); a.react(t, 0.25, strength=1.0); a.look(cam_pt); a.tie_follow_through(t)
    elif name == 'hold_card':
        a.stand(); a.hold('L', (-0.44, -0.30, 1.14)); a.idle(t); a.look(cam_pt); a.blink(t); a.tie_follow_through(t)
    elif name.startswith('point_'):
        z = {'low': 0.85, 'mid': 1.25, 'high': 1.65}[name.split('_')[1]]
        a.stand(); a.point_at(t, (POINT_X, POINT_Y, z), 0.0, side='R')
        # round-2 review (frozen point pose): the pointing figure TALKS — mouth
        # and word nods on the clock, the free hand explains at the chest —
        # while the pointing hand keeps its contact (the manifest hand anchor
        # is the R tip, unchanged). The beat period equals the hold window
        # (0.46 s = 12 frames) so the cycling loop seams cleanly.
        a.ik['hand_ik.L'].location = a._world((0.30, -0.26 - 0.03 * _beat(t), 1.04 + 0.10 * _beat(t)))
        a.talk(t, words); a.look((-1.4, -0.1, z)); a.idle(t); a.blink(t); a.tie_follow_through(t)
    a.update(t)


def _beat(t, period=0.46):
    """0 → 1 → 0 over one loop window (0 at both ends, so the cycle seams)."""
    return 0.5 - 0.5 * math.cos(2 * math.pi * ((t % period) / period))


LOOPS = {
    'walk': {'frames': 24, 't0': 0.0, 't1': 1.0, 'cycle': True, 'hand': False},
    'present': {'frames': 24, 't0': 0.0, 't1': 1.0, 'cycle': True, 'hand': True},
    'talk': {'frames': 24, 't0': 0.0, 't1': 1.0, 'cycle': True, 'hand': True},
    'think': {'frames': 24, 't0': 0.0, 't1': 1.0, 'cycle': True, 'hand': False},
    'wave': {'frames': 24, 't0': 0.0, 't1': 1.0, 'cycle': True, 'hand': True},
    'shock': {'frames': 18, 't0': 0.0, 't1': 0.75, 'cycle': False, 'hand': False},
    'hold_card': {'frames': 12, 't0': 0.0, 't1': 0.5, 'cycle': True, 'hand': 'L'},
    'point_low_strike': {'frames': 14, 't0': -0.20, 't1': 0.36, 'cycle': False, 'hand': True, 'pose': 'point_low'},
    'point_low_hold': {'frames': 12, 't0': 0.80, 't1': 1.26, 'cycle': True, 'hand': True, 'pose': 'point_low'},
    'point_mid_strike': {'frames': 14, 't0': -0.20, 't1': 0.36, 'cycle': False, 'hand': True, 'pose': 'point_mid'},
    'point_mid_hold': {'frames': 12, 't0': 0.80, 't1': 1.26, 'cycle': True, 'hand': True, 'pose': 'point_mid'},
    'point_high_strike': {'frames': 14, 't0': -0.20, 't1': 0.36, 'cycle': False, 'hand': True, 'pose': 'point_high'},
    'point_high_hold': {'frames': 12, 't0': 0.80, 't1': 1.26, 'cycle': True, 'hand': True, 'pose': 'point_high'},
}


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=os.path.join(HERE, '..', 'public', 'loops3d'))
    ap.add_argument('--res', type=int, nargs=2, default=[640, 800])
    ap.add_argument('--samples', type=int, default=24)
    ap.add_argument('--only', default='')
    args = ap.parse_args(argv)
    out = os.path.abspath(args.out)
    os.makedirs(out, exist_ok=True)

    clear()
    build_lights()
    cam = build_camera(tuple(args.res))
    a = Analyst()
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.samples = args.samples; sc.cycles.use_denoising = True; sc.cycles.use_adaptive_sampling = True
    sc.render.resolution_x, sc.render.resolution_y = args.res; sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.compression = 60
    sc.view_settings.view_transform = 'AgX'
    try:
        sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception:
        pass
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        for backend in ('OPTIX', 'CUDA'):
            try:
                prefs.compute_device_type = backend; prefs.get_devices()
                if any(d.type == backend for d in prefs.devices):
                    for d in prefs.devices:
                        d.use = d.type == backend
                    sc.cycles.device = 'GPU'; break
            except Exception:
                continue
    except Exception:
        pass

    manifest = {'fps': FPS, 'w': args.res[0], 'h': args.res[1], 'yaw': YAW,
                'render': f'Blender {bpy.app.version_string} headless, Cycles, {args.samples} spp + OIDN, transparent film',
                'character': 'The Analyst (blender/analyst_rig.py)', 'loops': []}
    # geometry of the figure in frame: feet / head top / hand anchors
    a.reset(); a.place(0, 0, YAW); a.stand(); a.update(0)
    feet = project(cam, (0, 0, 0.0)); head = project(cam, (0, 0, 1.81))
    manifest['feet'] = feet; manifest['head'] = head
    manifest['figH'] = round(feet[1] - head[1], 1)
    t_all = time.time()
    for name, spec in LOOPS.items():
        if args.only and name not in args.only.split(','):
            continue
        d = os.path.join(out, name); os.makedirs(d, exist_ok=True)
        hands = []
        t0 = time.time()
        n = spec['frames']
        for f in range(n):
            t = spec['t0'] + (spec['t1'] - spec['t0']) * (f / n if spec['cycle'] else f / max(1, n - 1))
            pose(a, spec.get('pose', name), t)
            side = spec['hand'] if isinstance(spec['hand'], str) else ('R' if spec['hand'] else None)
            if side:
                hb = a.arm.pose.bones[f'hand.{side}']
                tip = a.arm.matrix_world @ (hb.tail + (hb.tail - hb.head) * 0.40)
                hands.append({'R' if side == 'R' else 'L': project(cam, tip)})
            else:
                hands.append({})
            sc.render.filepath = os.path.join(d, f'f{f:04d}.png')
            bpy.ops.render.render(write_still=True)
            print(f'[loops] {name} {f + 1}/{n}  ({(time.time() - t0) / (f + 1):.1f}s/frame)', flush=True)
        manifest['loops'].append({'name': name, 'frames': n, 'fps': FPS, 'cycle': spec['cycle'],
                                  'pose': spec.get('pose', name), 'hands': hands})
        json.dump(manifest, open(os.path.join(out, 'manifest.json'), 'w'), indent=1)
    print(f'[loops] done in {(time.time() - t_all) / 60:.1f} min -> {out}')


if __name__ == '__main__':
    main()
