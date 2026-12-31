"""analyst_rig.py — THE SIGNATURE RIGGED 3D CHARACTER ("The Analyst").

Built 100% procedurally in Blender (no external assets, free tools only):

  * a real armature: hips / spine / chest / neck / head, two 2-bone IK arms
    (hand targets), two 2-bone IK legs (foot targets), and a 3-bone tie chain
    for overlap;
  * a skinned mesh: capsule limbs, tapered jacket, head, hair, brass-rimmed
    spectacles, eyes, mouth, tie, shoes — every part weighted to its bone;
  * a deterministic animation API (every pose is a pure function of time, so
    any frame can be rendered alone, in any order, on any machine):
      walk()         planted-foot stride with hip bob and arm swing
      point_at()     anticipation -> strike -> overshoot settle on the hand IK
      hold()         the hand IK parks on a prop (the scene glues the prop to it)
      react()        lean-back shock with tie overlap and a head tilt
      talk()/blink() viseme-style mouth + word nods + raised-cosine blinks
      squash()       squash & stretch on the whole figure (feet stay planted)

Usage (inside Blender):   from analyst_rig import Analyst; a = Analyst()
"""
import math
import bpy
import bmesh
from mathutils import Vector, Matrix
from style_tokens import MATERIALS, MOTION, hex_to_linear_rgb

D2R = math.pi / 180.0


# ───────────────────────── easing (one dialect for the whole film) ─────────────────────────
def clamp01(x):
    return 0.0 if x < 0 else 1.0 if x > 1 else x


def ease_out_cubic(x):
    x = clamp01(x); return 1 - (1 - x) ** 3


def ease_in_out(x):
    x = clamp01(x); return x * x * (3 - 2 * x)


def ease_out_back(x, s=1.4):
    x = clamp01(x); return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2


def impulse(t, t0, dur):
    """Raised-cosine impulse: 0 at t0 and t0+dur, 1 in the middle."""
    if t < t0 or t > t0 + dur:
        return 0.0
    return math.sin(math.pi * (t - t0) / dur)


# ───────────────────────── materials ─────────────────────────
def make_material(name, spec):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    col = hex_to_linear_rgb(spec["color"])
    bsdf.inputs["Base Color"].default_value = (*col, 1.0)
    bsdf.inputs["Roughness"].default_value = spec.get("roughness", 0.5)
    bsdf.inputs["Metallic"].default_value = spec.get("metallic", 0.0)
    bsdf.inputs["Subsurface Weight"].default_value = spec.get("subsurface", 0.0)
    bsdf.inputs["Sheen Weight"].default_value = spec.get("sheen", 0.0)
    bsdf.inputs["Coat Weight"].default_value = spec.get("coat", 0.0)
    bsdf.inputs["Transmission Weight"].default_value = spec.get("transmission", 0.0)
    bsdf.inputs["IOR"].default_value = spec.get("ior", 1.45)
    if "emission" in spec:
        bsdf.inputs["Emission Color"].default_value = (*col, 1.0)
        bsdf.inputs["Emission Strength"].default_value = spec["emission"]
    return m


# ───────────────────────── mesh helpers ─────────────────────────
def _capsule(bm, p0, p1, r0, r1, segs=18):
    """Tapered capsule from p0 to p1 added into bm (only ITS verts are moved)."""
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    L = max(1e-4, d.length)
    before = set(bm.verts)
    bmesh.ops.create_cone(bm, cap_ends=False, segments=segs, radius1=r0, radius2=r1, depth=L)
    s0 = bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=max(6, segs // 2), radius=r0)
    bmesh.ops.translate(bm, verts=s0["verts"], vec=(0, 0, -L / 2))
    s1 = bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=max(6, segs // 2), radius=r1)
    bmesh.ops.translate(bm, verts=s1["verts"], vec=(0, 0, L / 2))
    mine = [v for v in bm.verts if v not in before]
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation((p0 + p1) / 2) @ rot, verts=mine)
    for f in bm.faces:
        f.smooth = True


def _sphere(bm, c, r, segs=24, scale=(1, 1, 1)):
    ret = bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=max(6, segs // 2), radius=r)
    bmesh.ops.scale(bm, verts=ret["verts"], vec=Vector(scale))
    bmesh.ops.translate(bm, verts=ret["verts"], vec=Vector(c))
    for f in bm.faces:
        f.smooth = True


def _box(bm, c, size):
    ret = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, verts=ret["verts"], vec=Vector(size))
    bmesh.ops.translate(bm, verts=ret["verts"], vec=Vector(c))


def _mesh_object(name, bm, mat, collection, origin=None):
    """Create a mesh object. If `origin` is given the mesh is re-centred on it
    (so object-level scale — blinks, mouth — pivots on the right point)."""
    if origin is not None:
        bmesh.ops.translate(bm, verts=bm.verts, vec=-Vector(origin))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    collection.objects.link(ob)
    ob.data.materials.append(mat)
    if origin is not None:
        ob.location = Vector(origin)
    return ob


def _bind(ob, arm, weights):
    """weights(co) -> {bone_name: weight}; rigid or blended skinning."""
    groups = {}
    for v in ob.data.vertices:
        for bone, w in weights(v.co).items():
            g = groups.get(bone)
            if g is None:
                g = ob.vertex_groups.new(name=bone)
                groups[bone] = g
            g.add([v.index], w, 'REPLACE')
    mod = ob.modifiers.new("Armature", 'ARMATURE')
    mod.object = arm
    ob.parent = arm


# ───────────────────────── the skeleton ─────────────────────────
def skeleton():
    """(name, head, tail, parent, connected) — facing -Y, Z up, 1.80 m tall."""
    B = []
    def add(n, h, t, p=None, c=False):
        B.append((n, h, t, p, c))
    add('hips', (0, 0, 0.95), (0, 0, 1.05))
    add('spine', (0, 0, 1.05), (0, 0, 1.25), 'hips', True)
    add('chest', (0, 0, 1.25), (0, 0, 1.45), 'spine', True)
    add('neck', (0, 0, 1.45), (0, 0, 1.52), 'chest', True)
    add('head', (0, 0, 1.52), (0, 0, 1.80), 'neck', True)
    for s, sx in (('L', 1), ('R', -1)):
        add(f'shoulder.{s}', (sx * 0.04, 0, 1.42), (sx * 0.20, 0, 1.42), 'chest')
        add(f'upper_arm.{s}', (sx * 0.20, 0, 1.42), (sx * 0.22, 0.07, 1.17), f'shoulder.{s}', True)
        add(f'forearm.{s}', (sx * 0.22, 0.07, 1.17), (sx * 0.24, -0.02, 0.93), f'upper_arm.{s}', True)
        add(f'hand.{s}', (sx * 0.24, -0.02, 0.93), (sx * 0.24, -0.05, 0.84), f'forearm.{s}', True)
        add(f'thigh.{s}', (sx * 0.10, 0, 0.92), (sx * 0.10, -0.05, 0.50), 'hips')
        add(f'shin.{s}', (sx * 0.10, -0.05, 0.50), (sx * 0.10, 0, 0.08), f'thigh.{s}', True)
        add(f'foot.{s}', (sx * 0.10, 0, 0.08), (sx * 0.10, -0.17, 0.03), f'shin.{s}', True)
    add('tie1', (0, -0.115, 1.42), (0, -0.125, 1.30), 'chest')
    add('tie2', (0, -0.125, 1.30), (0, -0.125, 1.18), 'tie1', True)
    add('tie3', (0, -0.125, 1.18), (0, -0.12, 1.04), 'tie2', True)
    return B


REST = {n: (Vector(h), Vector(t)) for n, h, t, p, c in skeleton()}


# ───────────────────────── the character ─────────────────────────
class Analyst:
    EYE_L = (0.062, -0.150, 1.672)
    EYE_R = (-0.062, -0.150, 1.672)
    MOUTH = (0, -0.160, 1.602)

    def __init__(self, collection=None):
        self.col = collection or bpy.context.scene.collection
        self.mat = {k: make_material("Analyst_" + k, MATERIALS[k]) for k in MATERIALS}
        self.root = Vector((0, 0, 0))
        self.yaw = 0.0
        self._acc = {}
        self._look_target = None
        self._build_armature()
        self._calibrate_axes()
        self._build_mesh()
        self._build_ik()

    # ---- armature ----
    def _build_armature(self):
        ad = bpy.data.armatures.new("AnalystRig")
        arm = bpy.data.objects.new("Analyst", ad)
        self.col.objects.link(arm)
        bpy.context.view_layer.objects.active = arm
        arm.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        eb = {}
        for n, h, t, p, c in skeleton():
            b = ad.edit_bones.new(n)
            b.head, b.tail = Vector(h), Vector(t)
            if p:
                b.parent = eb[p]
                b.use_connect = c
            eb[n] = b
        bpy.ops.object.mode_set(mode='OBJECT')
        arm.select_set(False)
        arm.rotation_mode = 'XYZ'
        for pb in arm.pose.bones:
            pb.rotation_mode = 'XYZ'
        self.arm = arm

    def _calibrate_axes(self):
        """Blender bone-local axes depend on roll; measure them instead of guessing.
        For a vertical bone: which local axis pitches the tail toward +Y (back)?
        Which one rolls it toward +X? Which one is the twist (bone axis)?"""
        def probe(bone, rot):
            pb = self.arm.pose.bones[bone]
            pb.rotation_euler = rot
            bpy.context.view_layer.update()
            tail = pb.tail.copy()
            pb.rotation_euler = (0, 0, 0)
            return tail
        out = {}
        for bone in ('spine', 'tie1'):
            base = self.arm.pose.bones[bone].tail.copy()
            res = {}
            for i, name in enumerate(('x', 'y', 'z')):
                rot = [0.0, 0.0, 0.0]; rot[i] = 0.3
                d = probe(bone, rot) - base
                res[name] = d
            # pitch axis = the one that moves the tail most in Y; roll = most in X; twist = least movement
            pitch = max(res, key=lambda k: abs(res[k].y))
            roll = max(res, key=lambda k: abs(res[k].x))
            twist = min(res, key=lambda k: res[k].length)
            out[bone] = {
                'pitch': (pitch, 1.0 if res[pitch].y > 0 else -1.0),   # +x = lean BACK (+Y)
                'roll': (roll, 1.0 if res[roll].x > 0 else -1.0),       # +z = tilt toward +X
                'twist': (twist, 1.0),
            }
        self.axis_up = out['spine']
        self.axis_down = out['tie1']

    # ---- mesh ----
    def _build_mesh(self):
        R, m, col = REST, self.mat, self.col
        arm = self.arm

        def limb(name, r0, r1, mat):
            bm = bmesh.new()
            _capsule(bm, R[name][0], R[name][1], r0, r1)
            ob = _mesh_object("Analyst_" + name, bm, mat, col)
            _bind(ob, arm, lambda co, b=name: {b: 1.0})

        for s in ('L', 'R'):
            limb(f'upper_arm.{s}', 0.042, 0.038, m['suit'])
            limb(f'forearm.{s}', 0.038, 0.034, m['skin'])
            h0, h1 = R[f'hand.{s}']
            bm = bmesh.new()
            _sphere(bm, h0, 0.046)
            # round-1 review ("cone fingertips"): the index is shorter and
            # thicker with a rounded tip, and a thumb closes the mitten
            _capsule(bm, h0, h1 + (h1 - h0) * 0.40, 0.021, 0.018, 12)   # index finger
            side_v = Vector((0.0, 0.0, 1.0)).cross(h1 - h0).normalized() * (0.03 if s == 'L' else -0.03)
            _capsule(bm, h0 + side_v * 0.6, h0 + (h1 - h0) * 0.55 + side_v, 0.017, 0.015, 10)  # thumb
            ob = _mesh_object(f'Analyst_hand.{s}', bm, m['skin'], col)
            _bind(ob, arm, lambda co, b=f'hand.{s}': {b: 1.0})
            limb(f'thigh.{s}', 0.062, 0.052, m['suit_dark'])
            limb(f'shin.{s}', 0.052, 0.044, m['suit_dark'])
            f0, f1 = R[f'foot.{s}']
            bm = bmesh.new()
            _sphere(bm, (f0 + f1) / 2 + Vector((0, -0.02, -0.045)), 0.065, 20, (1.0, 1.55, 0.62))
            ob = _mesh_object(f'Analyst_shoe.{s}', bm, m['hair'], col)
            _bind(ob, arm, lambda co, b=f'foot.{s}': {b: 1.0})

        # torso: tapered jacket + shoulders, blended hips -> spine -> chest
        bm = bmesh.new()
        _capsule(bm, (0, 0, 0.98), (0, 0, 1.44), 0.135, 0.185, 28)
        _capsule(bm, (0.05, 0, 1.44), (0.19, 0, 1.44), 0.075, 0.06, 18)
        _capsule(bm, (-0.05, 0, 1.44), (-0.19, 0, 1.44), 0.075, 0.06, 18)
        torso = _mesh_object("Analyst_torso", bm, m['suit'], col)

        def torso_w(co):
            z = co.z
            if z < 1.08:
                return {'hips': 1.0}
            if z < 1.30:
                k = (z - 1.08) / 0.22; return {'hips': 1 - k, 'spine': k}
            k = clamp01((z - 1.30) / 0.12); return {'spine': 1 - k, 'chest': k}
        _bind(torso, arm, torso_w)

        bm = bmesh.new(); _box(bm, (0, -0.180, 1.395), (0.07, 0.02, 0.10))          # cream shirt notch
        _bind(_mesh_object("Analyst_shirt", bm, m['paper'], col), arm, lambda co: {'chest': 1.0})
        bm = bmesh.new(); _box(bm, (-0.11, -0.172, 1.36), (0.04, 0.02, 0.03))       # brass pocket square
        _bind(_mesh_object("Analyst_pocket", bm, m['tie'], col), arm, lambda co: {'chest': 1.0})

        bm = bmesh.new(); _capsule(bm, R['neck'][0], R['neck'][1] + Vector((0, 0, 0.03)), 0.045, 0.05, 14)
        _bind(_mesh_object("Analyst_neck", bm, m['skin'], col), arm, lambda co: {'neck': 1.0})

        hc = Vector((0, 0, 1.655))
        bm = bmesh.new(); _sphere(bm, hc, 0.155, 32, (0.92, 0.95, 1.05))
        _bind(_mesh_object("Analyst_head", bm, m['skin'], col), arm, lambda co: {'head': 1.0})

        # hair cap: upper/back half of a slightly larger sphere
        bm = bmesh.new(); _sphere(bm, hc + Vector((0, 0.03, 0.05)), 0.157, 32, (0.95, 0.96, 0.86))
        kill = [v for v in bm.verts if v.co.z < hc.z + 0.03 and v.co.y < hc.y + 0.03]
        bmesh.ops.delete(bm, geom=kill, context='VERTS')
        _bind(_mesh_object("Analyst_hair", bm, m['hair'], col), arm, lambda co: {'head': 1.0})

        # eyes + mouth (origins on their own centres so scale = blink / viseme)
        ec = ((self.EYE_L[0] + self.EYE_R[0]) / 2, self.EYE_L[1], self.EYE_L[2])
        bm = bmesh.new(); _sphere(bm, self.EYE_L, 0.019, 14); _sphere(bm, self.EYE_R, 0.019, 14)
        self.eyes = _mesh_object("Analyst_eyes", bm, m['hair'], col, origin=ec)
        _bind(self.eyes, arm, lambda co: {'head': 1.0})
        bm = bmesh.new(); _sphere(bm, self.MOUTH, 0.028, 14, (1.0, 0.55, 0.6))
        self.mouth = _mesh_object("Analyst_mouth", bm, m['hair'], col, origin=self.MOUTH)
        _bind(self.mouth, arm, lambda co: {'head': 1.0})

        # brass-rimmed spectacles: ring edges (skin modifier) + bridge/temples (capsules)
        bm = bmesh.new()
        for e in (self.EYE_L, self.EYE_R):
            ret = bmesh.ops.create_circle(bm, cap_ends=False, segments=28, radius=0.042)
            verts = ret['verts']
            bmesh.ops.rotate(bm, verts=verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'X'), cent=(0, 0, 0))
            bmesh.ops.translate(bm, verts=verts, vec=Vector((e[0], e[1] - 0.006, e[2])))
        rings = _mesh_object("Analyst_glass_rings", bm, m['brass'], col)
        sk = rings.modifiers.new("Skin", 'SKIN')
        for v in rings.data.vertices:
            rings.data.skin_vertices[0].data[v.index].radius = (0.0045, 0.0045)
        sub = rings.modifiers.new("Sub", 'SUBSURF'); sub.levels = 2; sub.render_levels = 2
        _bind(rings, arm, lambda co: {'head': 1.0})
        bm = bmesh.new()
        _capsule(bm, (0.024, -0.156, self.EYE_L[2]), (-0.024, -0.156, self.EYE_R[2]), 0.005, 0.005, 8)
        _capsule(bm, (0.103, -0.152, self.EYE_L[2]), (0.150, -0.06, self.EYE_L[2] + 0.01), 0.005, 0.005, 8)
        _capsule(bm, (-0.103, -0.152, self.EYE_R[2]), (-0.150, -0.06, self.EYE_R[2] + 0.01), 0.005, 0.005, 8)
        _bind(_mesh_object("Analyst_glass_frame", bm, m['brass'], col), arm, lambda co: {'head': 1.0})

        # the tie: three tapered segments on the tie bones (overlap chain)
        for i, (r0, r1) in enumerate(((0.030, 0.034), (0.034, 0.030), (0.030, 0.012)), start=1):
            bm = bmesh.new(); _capsule(bm, R[f'tie{i}'][0], R[f'tie{i}'][1], r0, r1, 12)
            ob = _mesh_object(f'Analyst_tie{i}', bm, m['tie'], col)
            _bind(ob, arm, lambda co, n=f'tie{i}': {n: 1.0})

    # ---- IK targets (world-space empties; the animation API drives these) ----
    def _build_ik(self):
        def empty(n):
            e = bpy.data.objects.new(n, None)
            e.empty_display_size = 0.05
            self.col.objects.link(e)
            return e
        self.ik = {n: empty(n) for n in ('hand_ik.L', 'hand_ik.R', 'foot_ik.L', 'foot_ik.R')}
        for s in ('L', 'R'):
            c = self.arm.pose.bones[f'forearm.{s}'].constraints.new('IK')
            c.target = self.ik[f'hand_ik.{s}']; c.chain_count = 2
            c = self.arm.pose.bones[f'shin.{s}'].constraints.new('IK')
            c.target = self.ik[f'foot_ik.{s}']; c.chain_count = 2

    # ---- pose plumbing: rotations ACCUMULATE per frame, applied once ----
    def reset(self):
        """Call at the top of every frame."""
        self._acc = {}
        for pb in self.arm.pose.bones:
            pb.rotation_euler = (0, 0, 0)
        self.arm.scale = (1, 1, 1)
        self.eyes.scale = (1, 1, 1)
        self.mouth.scale = (1, 1, 1)
        self._look_target = None
        self._chest_pitch_fn = lambda t: 0.0

    def _rot(self, bone, x=0.0, y=0.0, z=0.0):
        """Degrees. x = pitch (positive leans BACK), y = twist, z = roll (toward +X)."""
        ax = self.axis_down if bone.startswith('tie') else self.axis_up
        acc = self._acc.setdefault(bone, [0.0, 0.0, 0.0])
        acc[0] += x * ax['pitch'][1]; acc[1] += y; acc[2] += z * ax['roll'][1]

    def _apply_rot(self):
        ax = self.axis_down
        for bone, (x, y, z) in self._acc.items():
            a = ax if bone.startswith('tie') else self.axis_up
            e = [0.0, 0.0, 0.0]
            e['xyz'.index(a['pitch'][0])] = x * D2R
            e['xyz'.index(a['twist'][0])] = y * D2R
            e['xyz'.index(a['roll'][0])] = z * D2R
            self.arm.pose.bones[bone].rotation_euler = e

    def hand_matrix(self, side='L'):
        """World matrix of the hand bone (props glue to this)."""
        return self.arm.matrix_world @ self.arm.pose.bones[f'hand.{side}'].matrix

    # ---- placement ----
    def place(self, x=0.0, y=0.0, yaw_deg=0.0, z=0.0):
        """Root position (ground) and facing (0 = facing the camera at -Y)."""
        self.root = Vector((x, y, z))
        self.yaw = yaw_deg * D2R
        self.arm.location = self.root
        self.arm.rotation_euler = (0, 0, self.yaw)

    def _dir(self, v):
        c, s = math.cos(self.yaw), math.sin(self.yaw)
        return Vector((v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]))

    def _world(self, local):
        return self.root + self._dir(local)

    def rest_hand(self, side):
        return self._world((0.24 if side == 'L' else -0.24, -0.02, 0.93))

    # ---- walk: planted feet, hip bob, arm swing ----
    def walk(self, t, moving=1.0, speed=1.15, gesturing=()):
        """Walks toward world −X (screen-left in the loop bank's camera — the
        film's side hosts enter from the right edge; the engine mirrors the
        sprite for a left-to-right walk, which flips the stride with it).
        Round-2 review: the planted foot is now stationary on the GROUND while
        the body passes over it (it lands 0.31·stride ahead and lifts 0.31·stride
        behind, where the old cycle only shuffled from under the body to
        behind), the torso stands upright, and the arms swing along the travel
        axis, each opposite to the leg on the same side."""
        T = MOTION['walk_cycle_ms'] / 1000.0
        stride = speed * T
        for i, s in enumerate(('L', 'R')):
            lat = 0.10 if s == 'L' else -0.10
            ph = ((t / T) + i * 0.5) % 1.0
            u = clamp01((ph - 0.62) / 0.38)
            # q = position along the travel axis relative to the root
            q = (0.31 - ph) * stride if ph < 0.62 else (-0.31 + 0.62 * ease_in_out(u)) * stride
            lift = 0.11 * math.sin(math.pi * u)
            # the stride runs along world X (travel = −X); lateral offset follows the facing
            stride_pos = self.root + self._dir((lat, 0.0, 0.08 + lift)) + Vector((-q, 0, 0))
            stand = self._world((lat, 0.0, 0.08))
            self.ik[f'foot_ik.{s}'].location = stand.lerp(stride_pos, moving)
        self.arm.location.z = self.root.z - 0.025 * (1 - abs(math.sin(2 * math.pi * t / T))) * moving
        # round-2 review (upright torso): the chest stays over the hips — a 1°
        # forward trim instead of the old 4.5° bow that read as a stoop
        self._rot('chest', x=-1.0 * moving)
        self._chest_pitch_fn = lambda tt: -1.0 * moving
        for s in ('L', 'R'):
            if s in gesturing:
                continue
            rest = self.rest_hand(s)
            ph_a = ((t / T) + (0.0 if s == 'L' else 0.5)) % 1.0
            qa = -0.26 * moving * math.cos(2 * math.pi * ph_a)      # forward (+) opposite the same-side leg
            self.ik[f'hand_ik.{s}'].location = rest + Vector((-qa, 0.0, 0.03 * moving + 0.05 * moving * max(0.0, qa / 0.26)))

    def stand(self):
        for s, lat in (('L', 0.10), ('R', -0.10)):
            self.ik[f'foot_ik.{s}'].location = self._world((lat, 0.0, 0.08))

    # ---- gestures ----
    def point_at(self, t, target, t_start, side='R'):
        """Anticipation (pull back) -> strike -> overshoot settle; returns 0..1 contact."""
        pre = MOTION['anticipation_ms'] / 1000.0
        strike = MOTION['strike_ms'] / 1000.0
        settle = MOTION['settle_ms'] / 1000.0
        rest = self.rest_hand(side)
        windup = rest + self._dir((0, 0.16, 0.14))
        tgt = Vector(target)
        ik = self.ik[f'hand_ik.{side}']
        if t < t_start - pre:
            ik.location = rest; return 0.0
        if t < t_start:
            ik.location = rest.lerp(windup, ease_in_out((t - t_start + pre) / pre)); return 0.0
        if t < t_start + strike:
            ik.location = windup.lerp(tgt, ease_out_cubic((t - t_start) / strike)); return 0.6
        k = ease_out_back((t - t_start - strike) / settle, 1.1)
        tremor = Vector((0.004 * math.sin(t * 9.0), 0.0, 0.004 * math.cos(t * 7.0)))
        ik.location = windup.lerp(tgt, k) + tremor
        return 1.0

    def hold(self, side, target):
        self.ik[f'hand_ik.{side}'].location = Vector(target)
        return 1.0

    def present(self, t, side='L', k=1.0):
        """Open palm presentation toward the camera (the host's default gesture)."""
        rest = self.rest_hand(side)
        up = self._world((0.46 if side == 'L' else -0.46, -0.30, 1.18))
        self.ik[f'hand_ik.{side}'].location = rest.lerp(up, k)

    def react(self, t, t0, strength=1.0):
        """Lean-back shock with a small anticipation coil; tie lags the chest."""
        pre = MOTION['anticipation_ms'] / 1000.0
        if t < t0 - pre or t > t0 + 1.8:
            return 0.0
        if t < t0:
            k = ease_in_out((t - t0 + pre) / pre) * 0.3
            self._rot('chest', x=-5 * k); self._rot('head', x=-4 * k)
            self._chest_pitch_fn = lambda tt: (-5 if tt < t0 else 0) * clamp01((tt - t0 + pre) / pre) * 0.3
            return 0.0
        k = ease_out_back((t - t0) / 0.45, 1.5)
        if t > t0 + 1.2:
            k = 1 - ease_in_out((t - t0 - 1.2) / 0.6)
        k *= strength

        def pitch_fn(tt):
            if tt < t0:
                return -5 * 0.3 * clamp01((tt - t0 + pre) / pre)
            kk = ease_out_back((tt - t0) / 0.45, 1.5) * strength
            if tt > t0 + 1.2:
                kk *= 1 - ease_in_out((tt - t0 - 1.2) / 0.6)
            return -16 * kk
        self._chest_pitch_fn = pitch_fn
        self._rot('spine', x=-8 * k); self._rot('chest', x=-8 * k); self._rot('head', x=-9 * k)
        self.arm.location += self._dir((0, 0.12, 0)) * k
        for s, sgn in (('L', 1), ('R', -1)):
            up = self._world((sgn * 0.36, -0.28, 1.28))
            self.ik[f'hand_ik.{s}'].location = self.rest_hand(s).lerp(up, k)
        return k

    def idle(self, t):
        br = math.sin(2 * math.pi * t / 3.6)
        self._rot('chest', x=-1.5 + 1.2 * br)
        self._rot('spine', z=0.6 * math.sin(2 * math.pi * t / 5.1))
        self.arm.location.z += 0.004 * br

    def look(self, target):
        self._look_target = Vector(target)

    def talk(self, t, word_times, energy=1.0):
        o = 0.0
        for wt in word_times:
            a = t - wt
            if -0.03 <= a <= 0.26:
                o = max(o, (a + 0.03) / 0.03 if a < 0 else 1 - a / 0.26)
        o *= energy
        self.mouth.scale = (1.0 + 0.4 * o, 1.0, 0.35 + 1.4 * o)
        nod = max([impulse(t, wt, 0.24) for wt in word_times] or [0.0])
        self._rot('head', x=-2.5 * nod * energy)

    def blink(self, t):
        period = MOTION['blink_every_ms'] / 1000.0
        ph = (t + 0.9) % period
        if ph < 0.13:
            self.eyes.scale = (1.0, 1.0, max(0.08, 1 - math.sin(math.pi * ph / 0.13)))

    def squash(self, amount):
        """Squash (>0) or stretch (<0) the whole figure; feet stay planted."""
        self.arm.scale = (1 + 0.45 * amount, 1 + 0.45 * amount, 1 - amount)

    def tie_follow_through(self, t, swing=0.0):
        """The tie lags the chest by the overlap token and swings with the steps."""
        ms = MOTION['overlap_ms'] / 1000.0
        fn = self._chest_pitch_fn
        vel = (fn(t) - fn(t - ms)) / ms                      # deg/s of chest pitch
        for i, mul in enumerate((0.7, 1.0, 1.3), start=1):
            lag_deg = max(-30, min(30, vel * 0.05 * mul)) + swing * mul * 7
            self._rot(f'tie{i}', x=4 + lag_deg)

    # ---- finish the frame ----
    def update(self, t=0.0):
        if self._look_target is not None:
            hc = self.arm.matrix_world @ Vector((0, 0, 1.70))
            d = self._look_target - hc
            yaw_w = math.atan2(d.x, -d.y)
            yaw = (yaw_w - self.yaw + math.pi) % (2 * math.pi) - math.pi
            pitch = math.atan2(d.z, math.hypot(d.x, d.y))
            # round-2 review (idle gaze away from the data): the pitch sign was
            # inverted (a target BELOW the head tilted the face UP) and the yaw
            # was applied to the ROLL axis (a sideways tilt instead of a turn).
            # Pitch: negative = target below = the face tips DOWN. Yaw: the
            # bone's twist axis (its own length axis) turns the face toward
            # the target (+ = toward +X, the same handedness as yaw_w).
            self._rot('head', x=max(-0.5, min(0.5, pitch)) / D2R, y=max(-1.1, min(1.1, yaw)) / D2R)
        self._apply_rot()
        bpy.context.view_layer.update()
