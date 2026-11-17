"""Builds the base 3D pet as a .blend file, to the 3D model contract.

Run once per species, then refine the art by hand in Blender:

    blender --background --factory-startup --python scripts/blender/build_base.py -- dog art/blender/dog.blend

It refuses to overwrite an existing file (hand edits live there); pass
--force as the last argument to rebuild from scratch. The names it creates
are the contract in src/lib/avatar/model-contract.ts, which
check-model.test.ts checks after every export.

Units are metres. In Blender the pet faces -Y with Z up; the glTF export
turns that into facing +Z with Y up. Its left side is +X (".L").

How the parts stay on the pet: the body is one fused surface, and
everything that sits on it (eyes, nose, mouth, collar, bandana, charms,
bandages) is fitted to that surface by casting rays at it, then rides
it. A riding vertex takes its bone weights and its shape-key movement
from the nearest point of the body's skin, so it bends, grows and
fluffs up exactly as the skin under it does and can never sink in.
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.interpolate import poly_3d_calc

ARGS = sys.argv[sys.argv.index("--") + 1 :]
SPECIES, OUT = ARGS[0], os.path.abspath(ARGS[1])
FORCE = "--force" in ARGS

if SPECIES not in ("dog", "cat"):
    sys.exit(f"build_base.py: no pet called {SPECIES!r}; build dog or cat")
if os.path.exists(OUT) and not FORCE:
    sys.exit(f"build_base.py: {OUT} exists; it may hold hand edits. Pass --force to rebuild it.")

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24
scene.unit_settings.system = "METRIC"

# Ear and tail styles by variant number, as in AVATAR_EARS / AVATAR_TAILS
# (src/lib/types/pet.ts). The contract test catches any drift.
EARS = {
    "dog": ["floppy", "pointy", "button", "folded", "hound", "rounded", "tufted", "earTipped"],
    "cat": ["pointy", "folded", "button", "floppy", "hound", "rounded", "tufted", "earTipped"],
}[SPECIES]
TAILS = {
    "dog": ["straight", "curled", "plume", "bobtail", "kinked", "whip"],
    "cat": ["straight", "bobtail", "plume", "curled", "kinked", "whip"],
}[SPECIES]
# BODY_REGIONS order (src/lib/types/body-regions.ts): the region values
# are one-hot, channel n of _REGIONSk is region 4k + n.
REGIONS = [
    "head", "eyes", "ears", "mouth", "chest", "belly", "back",
    "front_left_leg", "front_right_leg", "back_left_leg", "back_right_leg", "tail",
]

# --- Anatomy -------------------------------------------------------------------
# Cute proportions (the rules for every species are in
# docs/design-system.md#building-the-3d-pets): a big, wide, bean-shaped
# head with full cheeks; large eyes set low and close together, with big
# pupils; a tiny nose right between them and a small mouth just under it;
# a small round body and short, chubby legs with big paws.
V = Vector
HEAD = V((0, -0.25, 0.7))
HEAD_R = V((0.35, 0.29, 0.27))
CHEEKS = V((0, -0.37, 0.6))
CHEEKS_R = V((0.27, 0.13, 0.14))
MUZZLE = V((0, -0.5, 0.57))
MUZZLE_R = V((0.115, 0.105, 0.085))
NECK_BLOB = V((0, -0.19, 0.47))
CHEST = V((0, -0.11, 0.37))
TORSO = V((0, 0.05, 0.33))
TORSO_R = V((0.215, 0.25, 0.185))
LEG_TOP = 0.24
LEGS = {
    "front_left_leg": (0.115, -0.12),
    "front_right_leg": (-0.115, -0.12),
    "back_left_leg": (0.125, 0.21),
    "back_right_leg": (-0.125, 0.21),
}
TAIL_ROOT = V((0, 0.285, 0.41))
# The face, measured on the front of the head (x across, z up).
EYE_X, EYE_Z = 0.128, 0.715
EYE_RX, EYE_RZ = 0.084, 0.1
NOSE_Z = 0.622
MOUTH_Z = 0.582
# Where the ears grow from: up and to the side of the head, a little back.
EAR_DIR = V((0.72, 0.16, 0.68)).normalized()
CHEST_R = V((0.2, 0.16, 0.18))
LEG_R = (0.074, 0.078)  # front, back
PAW_R = V((0.082, 0.095, 0.05))
NOSE_R = V((0.0375, 0.025, 0.026))
NOSE_POINT = 0.38  # how much the nose narrows below: a rounded triangle
MOUTH_W = 0.042
TAIL_GROW, TAIL_THIN = 1.0, 1.0

if SPECIES == "cat":
    # The same cute rules, cat-shaped: an even rounder, wider head with
    # full cheeks and almost no snout; bigger eyes; a small pink nose and
    # a little "ω" mouth; ears set higher, broad and triangular; a slimmer
    # body on lighter legs, and longer, thinner tails.
    HEAD_R = V((0.36, 0.3, 0.285))
    CHEEKS = V((0, -0.36, 0.6))
    CHEEKS_R = V((0.29, 0.13, 0.135))
    MUZZLE = V((0, -0.5, 0.585))
    MUZZLE_R = V((0.08, 0.075, 0.062))
    TORSO_R = V((0.19, 0.25, 0.17))
    CHEST_R = V((0.18, 0.15, 0.17))
    LEG_R = (0.064, 0.068)
    PAW_R = V((0.072, 0.085, 0.045))
    EYE_X, EYE_Z = 0.135, 0.72
    EYE_RX, EYE_RZ = 0.09, 0.104
    NOSE_Z = 0.632
    MOUTH_Z = 0.598
    NOSE_R = V((0.03, 0.02, 0.019))
    NOSE_POINT = 0.55
    MOUTH_W = 0.034
    EAR_DIR = V((0.6, 0.12, 0.79)).normalized()
    TAIL_GROW, TAIL_THIN = 1.3, 0.78


# --- Materials ---------------------------------------------------------------


def srgb(hexcode):
    def lin(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return tuple(lin(int(hexcode[i : i + 2], 16)) for i in (0, 2, 4))


def material(name, hexcode):
    mat = bpy.data.materials.new(name)
    if mat.node_tree is None:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*srgb(hexcode), 1)
    bsdf.inputs["Roughness"].default_value = 1.0
    mat.diffuse_color = (*srgb(hexcode), 1)
    return mat


# Preview colours only: the app colours the coat, irises and accessories.
MAT = {
    "Coat": material("Coat", "D9A35B"),
    "Eye": material("Eye", "FFFFFF"),
    "Iris_L": material("Iris_L", "6B4A2E"),
    "Iris_R": material("Iris_R", "6B4A2E"),
    "Ink": material("Ink", "2B2840"),
    "Tongue": material("Tongue", "F07C7C"),
    "Collar": material("Collar", "6B4FCB"),
    "Charm": material("Charm", "FFC23D"),
    "Bandana": material("Bandana", "FF8A5B"),
    "Cone": material("Cone", "F4F1FB"),
    "Bandage": material("Bandage", "FFFFFF"),
    "Hit": material("Hit", "FF00FF"),
}


def collection(name):
    col = bpy.data.collections.new(name)
    scene.collection.children.link(col)
    return col


COL = {name: collection(name) for name in ("Pet", "Ears", "Tails", "Accessories", "Bandages", "Hits")}

# --- Geometry helpers ----------------------------------------------------------


def ellipsoid(bm, center, radii, rot=(0, 0, 0), segments=(24, 12)):
    geom = bmesh.ops.create_uvsphere(bm, u_segments=segments[0], v_segments=segments[1], radius=1)
    m = Matrix.Translation(center) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*radii, 1))
    bmesh.ops.transform(bm, matrix=m, verts=geom["verts"])
    return geom["verts"]


def chain(bm, points, radii, segments=(16, 8)):
    """Spheres along a polyline, close enough to fuse into a tube."""
    pts = [V(p) for p in points]
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        steps = max(2, int((b - a).length / 0.012))
        for s in range(steps):
            t = s / steps
            r = radii[i] + (radii[i + 1] - radii[i]) * t
            ellipsoid(bm, a.lerp(b, t), (r, r, r), segments=segments)
    ellipsoid(bm, pts[-1], (radii[-1],) * 3, segments=segments)


def fused(name, build, voxel, target_tris, smooth=4, quads=False, symmetric=True):
    """Builds overlapping shapes, fuses them into one clean surface (voxel
    remesh), smooths and decimates it to the triangle target."""
    bm = bmesh.new()
    build(bm)
    raw = bpy.data.meshes.new(name + "_raw")
    bm.to_mesh(raw)
    bm.free()
    obj = bpy.data.objects.new(name, raw)
    scene.collection.objects.link(obj)
    rem = obj.modifiers.new("Remesh", "REMESH")
    rem.mode = "VOXEL"
    rem.voxel_size = voxel
    if smooth:
        sm = obj.modifiers.new("Smooth", "SMOOTH")
        sm.iterations = smooth
        sm.factor = 0.5
    deps = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(deps))
    obj.modifiers.clear()
    obj.data = mesh
    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    if tris > target_tris and quads:
        # Even quads give smooth normals, so the toon bands get clean
        # edges; a decimated mesh's long thin triangles make them blotchy.
        mesh.use_mirror_x = symmetric
        before, area = mesh, sum(p.area for p in mesh.polygons)
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        try:
            result = bpy.ops.object.quadriflow_remesh(
                target_faces=target_tris // 2, use_mesh_symmetry=symmetric, use_preserve_sharp=False, use_preserve_boundary=False, smooth_normals=True, seed=7
            )
        except RuntimeError:
            # QuadriFlow gives up on some small shapes; decimate those.
            result = {"CANCELLED"}
        obj.select_set(False)
        if "FINISHED" in result and sum(p.area for p in obj.data.polygons) < area * 0.75:
            # QuadriFlow sometimes "finishes" with a shrunken, twisted
            # shape (a thin tuft can do it): keep the fused one instead.
            obj.data = before
            result = {"CANCELLED"}
        if "FINISHED" in result:
            mesh = obj.data
            tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    if tris > target_tris * 1.05:
        dec = obj.modifiers.new("Decimate", "DECIMATE")
        dec.ratio = target_tris / tris
        deps = bpy.context.evaluated_depsgraph_get()
        mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(deps))
        obj.modifiers.clear()
        obj.data = mesh
    bpy.data.meshes.remove(raw)
    # The mirrored halves share their middle vertices; merge them, or the
    # seam splits open when a shape key pushes along the normals.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bm.to_mesh(mesh)
    bm.free()
    mesh.name = name
    for p in mesh.polygons:
        p.use_smooth = True
    scene.collection.objects.unlink(obj)
    return obj


def plain(name, build, closed=True):
    bm = bmesh.new()
    build(bm)
    if closed:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    return bpy.data.objects.new(name, mesh)


def place(obj, col, mat=None):
    col.objects.link(obj)
    if mat is not None:
        obj.data.materials.append(mat)
    return obj


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def falloff(co, center, radius):
    d = (co - V(center)).length
    return max(0.0, 1 - d / radius) ** 2


def grid(bm, rings, segs, r0=0.0, r1=1.0, closed_center=True):
    """A disc (or ring) of vertices in unit-disc coordinates, joined into
    faces. Positions are filled in later from each vertex's (u, v).

    Returns the verts and their (u, v)."""
    verts, uv = [], []
    rows = []
    first = 0 if r0 > 0 or not closed_center else 1
    if first == 1:
        c = bm.verts.new((0, 0, 0))
        verts.append(c)
        uv.append((0.0, 0.0))
    for k in range(first, rings + 1):
        r = r0 + (r1 - r0) * k / rings
        row = []
        for j in range(segs):
            a = 2 * math.pi * j / segs
            v = bm.verts.new((0, 0, 0))
            row.append(v)
            verts.append(v)
            uv.append((r * math.cos(a), r * math.sin(a)))
        rows.append(row)
    if first == 1:
        for j in range(segs):
            bm.faces.new((c, rows[0][j], rows[0][(j + 1) % segs]))
    for a, b in zip(rows, rows[1:]):
        for j in range(segs):
            bm.faces.new((a[j], b[j], b[(j + 1) % segs], a[(j + 1) % segs]))
    return verts, uv


def ring_tube(bm, rings_pts):
    """Joins rings of points (each the same length, closed loops) into a
    tube; the rings themselves close each loop."""
    rows = [[bm.verts.new(p) for p in ring] for ring in rings_pts]
    n = len(rows[0])
    for i in range(len(rows)):
        a, b = rows[i], rows[(i + 1) % len(rows)]
        for j in range(n):
            bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    return [v for row in rows for v in row]


# --- Body ----------------------------------------------------------------------


def build_body(bm):
    ellipsoid(bm, TORSO, TORSO_R)
    ellipsoid(bm, CHEST, CHEST_R)
    ellipsoid(bm, NECK_BLOB, (0.135, 0.12, 0.12))
    ellipsoid(bm, HEAD, HEAD_R)
    ellipsoid(bm, CHEEKS, CHEEKS_R)
    ellipsoid(bm, MUZZLE, MUZZLE_R)
    for name, (x, y) in LEGS.items():
        r = LEG_R[0] if "front" in name else LEG_R[1]
        chain(bm, [(x, y, LEG_TOP + 0.04), (x, y - 0.005, 0.075)], [r, r * 0.96])
        ellipsoid(bm, (x * 1.03, y - 0.03, PAW_R.z - 0.003), PAW_R)  # paw


body = fused("Body", build_body, voxel=0.0075, target_tris=6800, smooth=8, quads=True)
place(body, COL["Pet"])
body.data.materials.append(MAT["Coat"])
COAT_VERTS = len(body.data.vertices)
COAT_CO = [v.co.copy() for v in body.data.vertices]
COAT_NO = [v.normal.copy() for v in body.data.vertices]
COAT_POLYS = [list(p.vertices) for p in body.data.polygons]
SKIN = BVHTree.FromPolygons(COAT_CO, COAT_POLYS)


def hit(origin, direction, far=4.0):
    """Where a ray meets the skin: (point, normal), or (None, None)."""
    loc, nrm, _, _ = SKIN.ray_cast(V(origin), V(direction).normalized(), far)
    return loc, nrm


def front(x, z):
    """The skin's front-most point at (x, z), seen from in front."""
    # Nudged off the exact middle: the mirrored halves meet there, and a
    # ray down the seam can slip through to the back of the head.
    return hit((x + 1e-4, -3, z), (0, 1, 0))


def anchor(co):
    """The nearest point of the skin, as weights on the skin's vertices."""
    loc, _, index, _ = SKIN.find_nearest(V(co))
    poly = COAT_POLYS[index]
    weights = poly_3d_calc([COAT_CO[i] for i in poly], loc)
    return [(i, w) for i, w in zip(poly, weights) if w > 1e-6]


def ear_frame(s):
    """An ear's root on the skin and the directions it grows in: `up`
    (toward its tip, leaning out from the head), `fwd` (across its width)
    and `side` (through its thickness)."""
    d = V((s * EAR_DIR.x, EAR_DIR.y, EAR_DIR.z))
    root, n = hit(HEAD + d * 1.2, -d)
    up = (V((0, 0, 1)) + n * 0.45).normalized()
    fwd = V((0, -1, 0))
    fwd = (fwd - up * fwd.dot(up)).normalized()
    side = up.cross(fwd).normalized()
    return root, n, up, fwd, side


EAR = {s: ear_frame(s) for s in (1, -1)}

# --- Rig -----------------------------------------------------------------------
arm = bpy.data.armatures.new("Rig")
rig = bpy.data.objects.new("Rig", arm)
COL["Pet"].objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")


def bone(name, head, tail, parent=None, connect=False):
    b = arm.edit_bones.new(name)
    b.head, b.tail = head, tail
    b.roll = 0
    if parent:
        b.parent = arm.edit_bones[parent]
        b.use_connect = connect


bone("root", (0, 0, 0), (0, 0, 0.15))
bone("hips", (0, 0.22, 0.35), (0, 0.03, 0.36), "root")
bone("spine", (0, 0.03, 0.36), (0, -0.09, 0.38), "hips", True)
bone("chest", (0, -0.09, 0.38), (0, -0.17, 0.44), "spine", True)
bone("neck", (0, -0.17, 0.44), (0, -0.23, 0.58), "chest", True)
bone("head", (0, -0.23, 0.58), (0, -0.25, 0.98), "neck", True)
bone("jaw", (0, -0.4, 0.585), (0, -0.6, 0.56), "head")
MOUTH_AT, MOUTH_N = front(0, MOUTH_Z - 0.012)
# The mouth bone pushes the dark mouth opening out through the skin; the
# tongue rides on it. Both point forward, out of the face.
bone("mouth", MOUTH_AT - MOUTH_N * 0.03, MOUTH_AT + MOUTH_N * 0.03, "head")
bone("tongue", MOUTH_AT - MOUTH_N * 0.03 + V((0, 0, -0.01)), MOUTH_AT + MOUTH_N * 0.03 + V((0, 0, -0.016)), "mouth")
for s, side in ((1, "L"), (-1, "R")):
    bone(f"ear.{side}", EAR[s][0], EAR[s][0] + EAR[s][2] * 0.15, "head")
    x, y = LEGS[f"front_{'left' if s > 0 else 'right'}_leg"]
    bone(f"leg_front_upper.{side}", (x, y + 0.01, LEG_TOP + 0.06), (x, y, 0.18), "chest")
    bone(f"leg_front_lower.{side}", (x, y, 0.18), (x, y - 0.005, 0.06), f"leg_front_upper.{side}", True)
    bone(f"paw_front.{side}", (x, y - 0.005, 0.06), (x, y - 0.07, 0.03), f"leg_front_lower.{side}", True)
    x, y = LEGS[f"back_{'left' if s > 0 else 'right'}_leg"]
    bone(f"leg_back_upper.{side}", (x, y, LEG_TOP + 0.07), (x, y + 0.01, 0.18), "hips")
    bone(f"leg_back_lower.{side}", (x, y + 0.01, 0.18), (x, y, 0.06), f"leg_back_upper.{side}", True)
    bone(f"paw_back.{side}", (x, y, 0.06), (x, y - 0.06, 0.03), f"leg_back_lower.{side}", True)
tail_points = [TAIL_ROOT, TAIL_ROOT + V((0, 0.05, 0.07)), TAIL_ROOT + V((0, 0.09, 0.15)), TAIL_ROOT + V((0, 0.12, 0.23)), TAIL_ROOT + V((0, 0.14, 0.31))]
for i in range(4):
    bone(f"tail{i + 1}", tail_points[i], tail_points[i + 1], "hips" if i == 0 else f"tail{i}", i > 0)
bpy.ops.object.mode_set(mode="OBJECT")

# Ears, tails and the tongue are separate meshes, so their bones mustn't
# pull on the body's surface during automatic weighting.
NO_BODY = [b.name for b in arm.bones if b.name.startswith(("ear.", "tail", "tongue", "mouth"))]
for name in NO_BODY:
    arm.bones[name].use_deform = False
bpy.ops.object.select_all(action="DESELECT")
body.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type="ARMATURE_AUTO")
for name in NO_BODY:
    arm.bones[name].use_deform = True


def limit_weights(obj, most=4):
    for v in obj.data.vertices:
        groups = sorted(v.groups, key=lambda g: g.weight, reverse=True)
        for g in groups[most:]:
            obj.vertex_groups[g.group].remove([v.index])
        total = sum(g.weight for g in v.groups)
        if total > 0:
            for g in v.groups:
                g.weight /= total


limit_weights(body)
GROUP_NAMES = {g.index: g.name for g in body.vertex_groups}
SKIN_WEIGHTS = [{GROUP_NAMES[g.group]: g.weight for g in v.groups} for v in body.data.vertices]


def riding_weights(anchors):
    """A riding vertex's bone weights: the skin's under it, top four."""
    total = {}
    for i, w in anchors:
        for name, g in SKIN_WEIGHTS[i].items():
            total[name] = total.get(name, 0.0) + g * w
    best = sorted(total.items(), key=lambda kv: kv[1], reverse=True)[:4]
    s = sum(w for _, w in best) or 1.0
    return {name: w / s for name, w in best}


def bind(obj, weights_for):
    """Parents a mesh to the rig with weights from weights_for(co)."""
    obj.parent = rig
    mod = obj.modifiers.new("Rig", "ARMATURE")
    mod.object = rig
    groups = {}
    for v in obj.data.vertices:
        for name, w in weights_for(v.co).items():
            if name not in groups:
                groups[name] = obj.vertex_groups.new(name=name)
            groups[name].add([v.index], w, "REPLACE")


def one_bone(name):
    return lambda co: {name: 1.0}


# Every riding mesh, with its vertices' anchors (filled in as built).
RIDERS = {}


def ride(obj, anchors=None):
    """Binds a mesh that sits on the skin: weights and (later) shape keys
    from the skin under each vertex."""
    anchors = anchors or [anchor(v.co) for v in obj.data.vertices]
    RIDERS[obj.name] = anchors
    weights = [riding_weights(a) for a in anchors]
    bind(obj, lambda co, it=iter(weights): next(it))


# --- Face: eyes, nose and mouth, fitted to the skin ------------------------------
# Each eye is a stack of shallow domes laid on the skin: the white, a thin
# ink rim, the iris, the pupil and two shines. They're placed in the eye's
# own disc coordinates (u across, v up; the white is the unit disc), so the
# expression keys reshape the eye there and lay it on the skin again.


def eye_frame(s):
    p, n = front(s * EYE_X, EYE_Z)
    x = V((0, 0, 1)).cross(n).normalized()
    y = n.cross(x).normalized()
    return p, n, x, y


EYES = {s: eye_frame(s) for s in (1, -1)}


def white_height(r):
    # A shallow dome whose rim tucks just under the skin.
    return -0.004 + 0.017 * math.sqrt(max(0.0, 1 - r * r))


IRIS_AT = lambda s: (-s * 0.04, -0.04)  # a touch inward and down: a sweet look
LAYERS = {
    # name: (centre fn(s), radii, rings, segments, ring start, material slot fn(s))
    "white": (lambda s: (0, 0), (1.0, 1.0), 5, 24, 0.0, lambda s: 1),
    "rim": (lambda s: (0, 0), (1.0, 1.0), 2, 28, 0.9, lambda s: 4),
    # Big irises and pupils, with a clear ring of white around them so the
    # eye reads on any coat.
    "iris": (IRIS_AT, (0.72, 0.76), 4, 24, 0.0, lambda s: 2 if s > 0 else 3),
    "pupil": (IRIS_AT, (0.5, 0.54), 3, 18, 0.0, lambda s: 4),
    # Shines sit up and to the viewer's right on both eyes, toward the key light.
    "shine": (lambda s: (0.26, 0.3), (0.27, 0.29), 2, 14, 0.0, lambda s: 1),
    "shine_small": (lambda s: (-0.26, -0.33), (0.09, 0.1), 1, 10, 0.0, lambda s: 1),
}
RIM_OUT = 1.06
# The rim is thicker along the top: an upper lid line.
LID_IN, LID_OUT = 0.12, 0.04


def eye_point(s, layer, u, v, top=0.0, bottom=0.0, tilt=0.0):
    """One eye vertex, from its layer's unit-disc (u, v), with the lids
    closed by `top` and `bottom` (0 open, 1 shut). `tilt` lowers the
    upper lid more toward the outer corner: a sad, worried eye."""
    (cu, cv), (ru, rv) = LAYERS[layer][0](s), LAYERS[layer][1]
    if layer == "rim":
        # The rim runs from 0.9 to just past the white's edge, further in
        # and out along the top.
        r = math.hypot(u, v)
        top_edge = max(0.0, v / max(r, 1e-6)) ** 1.5
        inner = 0.9 - LID_IN * top_edge
        outer = RIM_OUT + LID_OUT * top_edge
        scale = (inner + (r - 0.9) / 0.1 * (outer - inner)) / max(r, 1e-6) if r > 0 else 0
        a, b = u * scale, v * scale
    else:
        a, b = cu + ru * u, cv + rv * v
    r_eye = math.hypot(a, b)
    height = white_height(min(r_eye, 1.0))
    if layer == "rim":
        height = white_height(min(r_eye, 1.0)) + 0.0012
    elif layer in ("iris", "pupil"):
        iris = LAYERS["iris"][1]
        ri = math.hypot(u * ru / iris[0], v * rv / iris[1]) if layer == "pupil" else math.hypot(u, v)
        height += 0.0016 + 0.0015 * math.sqrt(max(0.0, 1 - min(ri, 1.0) ** 2))
        if layer == "pupil":
            height += 0.0012
    elif layer.startswith("shine"):
        height = white_height(0) + 0.0016 + 0.0015 + 0.0026
    # Lids: squash the eye toward a line a little below its middle.
    if layer.startswith("shine"):
        amount = top if cv > 0 else bottom
        if top and bottom:
            amount = max(top, bottom)
        k = 1 - amount
        top_t = min(0.95, max(0.0, top * (1 + tilt * s * cu)))
        b = squash_v(cv, top_t, bottom, cu) + rv * v * k
        a = cu + ru * u * k
    else:
        # A sloped lid: shut more toward the outer corner (s * a > 0).
        top_t = top if (top and bottom) else min(0.95, max(0.0, top * (1 + tilt * s * a)))
        b = squash_v(b, top_t, bottom, a)
    p, n, x, y = EYES[s]
    q = p + x * (EYE_RX * a) + y * (EYE_RZ * b)
    loc, nrm = hit(q + n * 0.2, -n)
    if loc is None:
        loc, nrm = q, n
    return loc + nrm * height


def squash_v(b, top, bottom, a=0.0):
    if top and bottom:
        line = -0.2
        amount = max(top, bottom)
        return b + (line - b) * amount
    if b > 0:
        return b * (1 - top)
    # The lower lid rises most in the middle: a happy eye curves up into
    # a smiling crescent.
    return b * (1 - bottom) - b * bottom * 0.8 * max(0.0, 1 - a * a)


# The nose: a soft rounded triangle, half sunk into the snout, with a shine.
NOSE_AT, NOSE_N = front(0, NOSE_Z)
NOSE_C = NOSE_AT + NOSE_N * 0.006 + V((0, 0, 0.004))


def nose_shape(bm):
    verts = ellipsoid(bm, NOSE_C, NOSE_R, segments=(16, 8))
    for v in verts:
        dz = v.co.z - NOSE_C.z
        if dz < 0:
            v.co.x = v.co.x * (1 - NOSE_POINT * min(1.0, -dz / (NOSE_R.z * 1.35)))
    return verts


def nose_shine():
    """The nose's shine: a flat highlight laid on its upper surface, toward
    the key light, sunk in a little so it reads as part of the nose. Returns
    ellipsoid() arguments: centre, radii, rotation and segments."""
    d = V((0.45, -0.8, 0.55)).normalized()
    on = NOSE_C + V((NOSE_R.x * d.x, NOSE_R.y * d.y, NOSE_R.z * d.z))
    n = V((d.x / NOSE_R.x, d.y / NOSE_R.y, d.z / NOSE_R.z)).normalized()
    x = V((0, 0, 1)).cross(n).normalized()
    y = n.cross(x).normalized()
    rot = Matrix((x, y, n)).transposed().to_euler()
    return on - n * 0.0012, (0.009, 0.0062, 0.0022), rot, (10, 5)


# The mouth: a short line down from the nose and a soft "w" under it. Its
# shape eases with the expression: `smile` 1 happy, 0 calm, below 0 sad.
def mouth_paths(smile=0.0):
    """The mouth's strokes as (x, z) points on the face; always the same
    number of points, so every expression has the same vertices."""
    dip = 0.012 + 0.006 * smile
    corner = 0.004 + 0.009 * smile
    paths = []
    top = NOSE_C.z - 0.03
    bottom = MOUTH_Z + 0.006
    paths.append([(0, top + (bottom - top) * k / 4) for k in range(5)])
    for s in (1, -1):
        pts = []
        for i in range(11):
            t = i / 10
            x = s * MOUTH_W * t
            z = MOUTH_Z + 0.004 * (1 - t) - dip * math.sin(math.pi * t) + corner * t * t
            pts.append((x, z))
        paths.append(pts)
    return paths


def surface_path(points, lift):
    out = []
    for x, z in points:
        loc, nrm = front(x, z)
        out.append((loc + nrm * lift, nrm))
    return out


# The mouth is a flat stroke laid on the skin, tapering at its ends like a
# brush line. Flat, it gets no ink outline of its own (a tube did, and its
# line looked doubled).
MOUTH_R = 0.0068


def mouth_rings(smile=0.0):
    """Every ring of every mouth stroke, in build order."""
    rings = []
    for path in mouth_paths(smile):
        pts = surface_path(path, 0.0015)
        for i, (p, n) in enumerate(pts):
            ahead = pts[min(i + 1, len(pts) - 1)][0] - pts[max(i - 1, 0)][0]
            ahead = ahead.normalized() if ahead.length > 1e-9 else V((1, 0, 0))
            side = ahead.cross(n).normalized()
            t = i / max(1, len(pts) - 1)
            w = MOUTH_R * (0.55 + 0.45 * math.sin(math.pi * t))
            rings.append([p - side * w, p + side * w])
        rings.append(None)  # end of a stroke
    return rings


def whisker_rows():
    """A cat's whiskers: three short, tapering strokes on each cheek, laid
    flat on the skin like the mouth. Each is a list of (left, right)
    vertex pairs along the stroke."""
    strokes = []
    if SPECIES != "cat":
        return strokes
    for s_ in (1, -1):
        for z0, dz in ((0.612, 0.018), (0.594, 0.0), (0.576, -0.018)):
            path = [(s_ * (0.085 + 0.11 * t), z0 + dz * t) for t in (k / 6 for k in range(7))]
            pts = surface_path(path, 0.0015)
            rows = []
            for i, (p, n) in enumerate(pts):
                ahead = pts[min(i + 1, len(pts) - 1)][0] - pts[max(i - 1, 0)][0]
                side = ahead.normalized().cross(n).normalized()
                w = 0.0032 * (1 - 0.6 * i / (len(pts) - 1))
                rows.append([p - side * w, p + side * w])
            strokes.append(rows)
    return strokes


FACE = []  # one record per face vertex, in index order


def add_face():
    bm = bmesh.new()
    bm.from_mesh(body.data)
    first = len(bm.verts)
    new = []

    def tag(verts, mat_index, records):
        for f in {f for v in verts for f in v.link_faces}:
            f.material_index = mat_index
            f.smooth = True
        new.extend(zip(verts, records))

    for s in (1, -1):
        for layer, (_, _, rings, segs, r0, slot) in LAYERS.items():
            if layer == "rim":
                verts, uv = grid(bm, rings, segs, r0=0.9, r1=1.0)
            else:
                verts, uv = grid(bm, rings, segs)
            tag(verts, slot(s), [("eye", s, layer, u, v) for u, v in uv])
    # The nose and its shine.
    verts = nose_shape(bm)
    tag(verts, NOSE_SLOT, [("nose", None, None, None, None)] * len(verts))
    verts = ellipsoid(bm, *nose_shine())
    tag(verts, 1, [("nose", None, None, None, None)] * len(verts))
    # The mouth strokes, facing out of the skin. Each vertex remembers its
    # place in the strokes: bmesh reuses freed slots (the nose sphere frees
    # some), so vertex order isn't creation order.
    stroke, placed = [], 0
    for k, ring in enumerate(mouth_rings() + []):
        if ring is None:
            rows = [[bm.verts.new(p) for p in r] for r in stroke]
            for a, b in zip(rows, rows[1:]):
                f = bm.faces.new((a[0], a[1], b[1], b[0]))
                f.normal_update()
                _, out = hit((a[0].co + b[1].co) / 2 + V((0, -0.2, 0)), V((0, 1, 0)))
                if out is not None and f.normal.dot(out) < 0:
                    f.normal_flip()
            flat = [v for row in rows for v in row]
            tag(flat, 4, [("mouth", placed + j, None, None, None) for j in range(len(flat))])
            placed += len(flat)
            stroke = []
        else:
            stroke.append(ring)
    for rows_ in whisker_rows():
        rows = [[bm.verts.new(p) for p in r] for r in rows_]
        for a, b in zip(rows, rows[1:]):
            f = bm.faces.new((a[0], a[1], b[1], b[0]))
            f.normal_update()
            _, out = hit((a[0].co + b[1].co) / 2 + V((0, -0.2, 0)), V((0, 1, 0)))
            if out is not None and f.normal.dot(out) < 0:
                f.normal_flip()
        flat = [v for row in rows for v in row]
        tag(flat, 4, [("whisker", None, None, None, None)] * len(flat))

    # Positions: eyes laid on the skin now.
    for v, rec in new:
        if rec[0] == "eye":
            v.co = eye_point(rec[1], rec[2], rec[3], rec[4])
    bm.verts.index_update()
    deform = bm.verts.layers.deform.verify()
    groups = {g.name: g.index for g in body.vertex_groups}
    for v, rec in new:
        weights = riding_weights(anchor(v.co))
        v[deform].clear()
        for name, w in weights.items():
            v[deform][groups[name]] = w
    order = sorted(new, key=lambda vr: vr[0].index)
    bm.to_mesh(body.data)
    bm.free()
    for _, rec in order:
        FACE.append(rec)
    return first


for name in ("Eye", "Iris_L", "Iris_R", "Ink"):
    body.data.materials.append(MAT[name])
# A cat's nose is pink: the tongue's colour.
if SPECIES == "cat":
    body.data.materials.append(MAT["Tongue"])
NOSE_SLOT = 5 if SPECIES == "cat" else 4
FACE_START = add_face()
assert len(body.data.vertices) == FACE_START + len(FACE)
FACE_ANCHORS = [anchor(body.data.vertices[FACE_START + i].co) for i in range(len(FACE))]

# The open mouth and tongue: a dark oval and a tongue tucked just under
# the skin below the smile, out of sight until a clip slides the mouth
# bone forward (the cartoon way to open a mouth on one fused surface).
TONGUE_PARTS = {}


def tongue_shape(bm):
    inward = -MOUTH_N
    cavity = ellipsoid(bm, MOUTH_AT + inward * 0.018, (0.036, 0.01, 0.027), segments=(16, 8))
    c = MOUTH_AT + inward * 0.052 + V((0, 0, -0.012))
    tongue_v = ellipsoid(bm, c, (0.026, 0.04, 0.009), segments=(14, 7))
    for v in tongue_v:
        # A soft groove down the middle.
        if v.co.z > c.z:
            v.co.z -= 0.003 * math.exp(-((v.co.x / 0.007) ** 2))
    TONGUE_PARTS["cavity"] = {v.index for v in cavity}
    for f in {f for v in cavity for f in v.link_faces}:
        f.material_index = 1
    bm.verts.index_update()
    TONGUE_PARTS["cavity"] = {v.index for v in cavity}


tongue = plain("Tongue", tongue_shape)
place(tongue, COL["Pet"], MAT["Tongue"])
tongue.data.materials.append(MAT["Ink"])
bind(tongue, lambda co, it=iter(range(10**6)): {"mouth" if next(it) in TONGUE_PARTS["cavity"] else "tongue": 1.0})

# --- Ears ----------------------------------------------------------------------
# Each ear is a soft, flat shape grown from its root on the skin: flattened
# spheres along a path, fused into one smooth surface (like the tails).
# Then it's fitted to the head: the root sinks into the skull, so there's
# no gap where the ear meets the head, and the rest of the ear is kept just
# clear of the skin, so a hanging ear rests against the head without
# cutting into it.


def leaf(bm, points, widths, thick, across):
    """Flattened spheres along a path: `widths` across (`across`), `thick`
    through, close enough to fuse into one flat, rounded shape."""
    pts = [V(p) for p in points]

    def put(c, d, w, th):
        x = (across - d * across.dot(d)).normalized()
        y = d.cross(x).normalized()
        m = Matrix((x * w, y * th, d * 0.012)).transposed().to_4x4()
        geom = bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=6, radius=1)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ m, verts=geom["verts"])

    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        d = (b - a).normalized()
        steps = max(2, int((b - a).length / 0.006))
        for k in range(steps):
            t = k / steps
            put(a.lerp(b, t), d, widths[i] + (widths[i + 1] - widths[i]) * t, thick[i] + (thick[i + 1] - thick[i]) * t)
    put(pts[-1], (pts[-1] - pts[-2]).normalized(), widths[-1], thick[-1])


def drape(length, lift):
    """A path from the left ear's root down over the side of the head,
    `lift` off the skin, `length` long: where a hanging ear lies."""
    R, n, up, fwd, side = EAR[1]
    # From the root's side of the head, turning a little forward as it
    # goes down, to hang beside the cheeks.
    start = V((EAR_DIR.x, EAR_DIR.y, 0)).normalized()
    end = V((EAR_DIR.x, -0.18, 0)).normalized()
    pts, run = [R - n * 0.02], 0.0
    el0 = el = math.asin(EAR_DIR.z)
    # Over the head down to its widest point; below that, hang free.
    while run < length and el > 0.05:
        el -= 0.04
        flat = start.lerp(end, 1 - el / el0).normalized()
        d = flat * math.cos(el) + V((0, 0, math.sin(el)))
        loc, nrm = hit(HEAD + d * 1.2, -d)
        if loc is None:
            break
        p = loc + nrm * lift
        run += (p - pts[-1]).length
        pts.append(p)
    while run < length:
        pts.append(pts[-1] + V((0.003, -0.002, -0.02)))
        run += 0.0203
    keep = [pts[0]] + pts[1::3]
    if keep[-1] != pts[-1]:
        keep.append(pts[-1])
    return keep


def ear_parts(style):
    """The left ear's shape: (path, widths, thicknesses, across) for each
    part. Upright ears face forward (wide from side to side); hanging ears
    lie against the side of the head (wide from front to back)."""
    R, n, up, fwd, side = EAR[1]
    base = R - up * 0.035
    if style in ("floppy", "hound"):
        long = 0.42 if style == "hound" else 0.3
        pts = drape(long, 0.03)
        k = len(pts)
        # Narrow at the root, widest two thirds down, rounded at the end.
        widths = [0.05 + 0.05 * math.sin(math.pi * min(1.0, i / (k - 1) * 0.75 + 0.1)) for i in range(k)]
        widths[-1] *= 0.7
        thick = [0.022] * (k - 1) + [0.016]
        return [(pts, widths, thick, fwd)]
    across = side
    if SPECIES == "cat" and style in ("pointy", "tufted", "earTipped", "folded", "button"):
        return cat_ear(style, R, n, up, fwd, base, across)
    if style == "rounded":
        pts = [base, R + up * 0.035, R + up * 0.085, R + up * 0.12]
        return [(pts, [0.06, 0.085, 0.08, 0.035], [0.028, 0.026, 0.024, 0.018], across)]
    tip = R + up * 0.19 + fwd * 0.01
    pointy = ([base, R + up * 0.06, R + up * 0.125, tip], [0.085, 0.075, 0.045, 0.012], [0.03, 0.026, 0.02, 0.01], across)
    if style == "pointy":
        return [pointy]
    if style == "tufted":
        return [pointy, ([tip - up * 0.02, tip + up * 0.05 + n * 0.012], [0.014, 0.004], [0.01, 0.004], across)]
    if style == "earTipped":
        # Stands up, and the top third tips forward.
        return [([base, R + up * 0.06, R + up * 0.12, R + up * 0.15 + fwd * 0.035, R + up * 0.14 + fwd * 0.075], [0.085, 0.075, 0.05, 0.03, 0.012], [0.03, 0.026, 0.02, 0.016, 0.01], across)]
    if style == "button":
        # Short, its top folded forward and down.
        return [([base, R + up * 0.05, R + up * 0.085 + fwd * 0.025, R + up * 0.065 + fwd * 0.065], [0.08, 0.072, 0.05, 0.022], [0.028, 0.025, 0.02, 0.012], across)]
    if style == "folded":
        # Small and folded right over.
        return [([base, R + up * 0.035, R + up * 0.05 + fwd * 0.04, R + up * 0.025 + fwd * 0.075], [0.075, 0.066, 0.048, 0.022], [0.028, 0.025, 0.02, 0.012], across)]
    raise ValueError(style)


def cat_ear(style, R, n, up, fwd, base, across):
    """A cat's ear: a broad triangle, wider at the base and shorter than a
    dog's pointed ear."""
    tip = R + up * 0.165 + fwd * 0.01
    pointy = ([base, R + up * 0.05, R + up * 0.11, tip], [0.11, 0.095, 0.055, 0.012], [0.03, 0.026, 0.02, 0.01], across)
    if style == "pointy":
        return [pointy]
    if style == "tufted":
        return [pointy, ([tip - up * 0.03, tip + up * 0.045 + n * 0.012], [0.02, 0.006], [0.012, 0.005], across)]
    if style == "earTipped":
        return [([base, R + up * 0.05, R + up * 0.105, R + up * 0.13 + fwd * 0.035, R + up * 0.12 + fwd * 0.07], [0.11, 0.095, 0.06, 0.035, 0.012], [0.03, 0.026, 0.02, 0.016, 0.01], across)]
    if style == "button":
        return [([base, R + up * 0.045, R + up * 0.075 + fwd * 0.025, R + up * 0.06 + fwd * 0.06], [0.1, 0.085, 0.058, 0.025], [0.028, 0.025, 0.02, 0.012], across)]
    # Folded flat forward, like a Scottish Fold's.
    return [([base, R + up * 0.03, R + up * 0.045 + fwd * 0.035, R + up * 0.02 + fwd * 0.065], [0.09, 0.078, 0.056, 0.025], [0.028, 0.025, 0.02, 0.012], across)]


def mirror_into(bm):
    """Adds the right ear: a mirror copy of the left one."""
    dup = bmesh.ops.duplicate(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:])
    verts = [g for g in dup["geom"] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.scale(bm, vec=(-1, 1, 1), verts=verts)
    bmesh.ops.reverse_faces(bm, faces=[g for g in dup["geom"] if isinstance(g, bmesh.types.BMFace)])


def build_ear(bm, style):
    for pts, widths, thick, across in ear_parts(style):
        leaf(bm, pts, widths, thick, across)


EAR_SINK, EAR_CLEAR = 0.022, 0.005


def fit_ears(obj):
    """Sinks each ear's root into the skull and keeps the rest just clear
    of the skin."""
    for v in obj.data.vertices:
        R = EAR[1 if v.co.x > 0 else -1][0]
        loc, nrm, _, _ = SKIN.find_nearest(v.co)
        out = (v.co - loc).dot(nrm)
        # Near the root and near the skin: sink in. Elsewhere: stay clear.
        root = smooth(0.045, 0.015, (v.co - R).length) * smooth(0.035, 0.01, out)
        target = max(out, EAR_CLEAR) * (1 - root) - EAR_SINK * root
        v.co = v.co + nrm * (target - out)
    obj.data.update()


ear_objects = []
for i, style in enumerate(EARS):
    # One ear is fused and rebuilt as even quads on its own, then mirrored.
    obj = fused(f"Ears_{i}", lambda bm, st=style: build_ear(bm, st), voxel=0.005, target_tris=320, smooth=3, quads=True, symmetric=False)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    mirror_into(bm)
    bm.to_mesh(obj.data)
    bm.free()
    fit_ears(obj)
    place(obj, COL["Ears"], MAT["Coat"])
    bind(obj, lambda co: {"ear.L" if co.x > 0 else "ear.R": 1.0})
    ear_objects.append(obj)

# --- Tails ---------------------------------------------------------------------


def tail_path(style):
    """A tail's path and radii, grown longer and thinner for a cat."""
    pts, radii = dog_tail_path(style)
    if style == "bobtail":
        return pts, radii
    return [TAIL_ROOT + (q - TAIL_ROOT) * TAIL_GROW for q in pts], [r * TAIL_THIN for r in radii]


def dog_tail_path(style):
    r = TAIL_ROOT
    if style == "straight":
        return [r, r + V((0, 0.1, 0.1)), r + V((0, 0.2, 0.18)), r + V((0, 0.29, 0.25))], [0.042, 0.036, 0.028, 0.016]
    if style == "curled":
        pts = [r + V((0, 0.11 * math.sin(a), 0.1 + 0.11 * -math.cos(a) + 0.04 * a)) for a in [i * 0.55 for i in range(10)]]
        return pts, [0.042 - i * 0.0028 for i in range(10)]
    if style == "plume":
        return [r, r + V((0, 0.06, 0.1)), r + V((0, 0.1, 0.2)), r + V((0, 0.08, 0.3)), r + V((0, 0.02, 0.36))], [0.04, 0.07, 0.085, 0.07, 0.035]
    if style == "bobtail":
        return [r, r + V((0, 0.04, 0.03))], [0.05, 0.045]
    if style == "kinked":
        return [r, r + V((0, 0.1, 0.1)), r + V((0, 0.17, 0.18)), r + V((0, 0.13, 0.27))], [0.04, 0.034, 0.028, 0.018]
    if style == "whip":
        return [r, r + V((0, 0.13, 0.05)), r + V((0, 0.26, 0.04)), r + V((0, 0.37, -0.02))], [0.032, 0.024, 0.016, 0.008]
    raise ValueError(style)


def tail_weights(points):
    """Weights along the tail: its length is split across tail1–tail4."""
    lengths = [0.0]
    for a, b in zip(points, points[1:]):
        lengths.append(lengths[-1] + (b - a).length)
    total = lengths[-1] or 1

    def weights(co):
        best, t = 1e9, 0.0
        for i, (a, b) in enumerate(zip(points, points[1:])):
            ab = b - a
            u = max(0.0, min(1.0, (co - a).dot(ab) / max(ab.length_squared, 1e-9)))
            d = (a + ab * u - co).length
            if d < best:
                best, t = d, (lengths[i] + u * ab.length) / total
        x = t * 3
        i = min(2, int(x))
        f = x - i
        return {f"tail{i + 1}": 1 - f, f"tail{i + 2}": f} if f > 0.001 else {f"tail{i + 1}": 1.0}

    return weights


tail_objects = []
for i, style in enumerate(TAILS):
    points, radii = tail_path(style)
    obj = fused(f"Tail_{i}", lambda bm: chain(bm, points, radii, (14, 7)), voxel=0.008, target_tris=700, smooth=3, quads=True)
    place(obj, COL["Tails"], MAT["Coat"])
    bind(obj, tail_weights(points))
    tail_objects.append(obj)

# --- Fitted rings: collar, bandage wraps -------------------------------------------


def basis(axis):
    axis = V(axis).normalized()
    side = V((1, 0, 0))
    up = axis.cross(side).normalized()
    side = up.cross(axis).normalized()
    return axis, side, up


def fit_ring(center, axis, offsets, count, trees=(SKIN,), reach=0.45):
    """How far the surface is from an axis, around it: for each offset
    along the axis and each of `count` angles, the distance out to the
    first surface met going out from the axis (the farthest, over several
    surfaces). Smoothed around the ring."""
    axis, side, up = basis(axis)
    table = []
    for off in offsets:
        c = V(center) + axis * off
        row = []
        for i in range(count):
            a = 2 * math.pi * i / count
            d = side * math.cos(a) + up * math.sin(a)
            best = 0.0
            for tree in trees:
                # From the axis out, so a neighbouring leg or the chin
                # can't get in the way.
                loc, _, _, _ = tree.ray_cast(c, d, reach)
                if loc is not None:
                    best = max(best, (loc - c).length)
            row.append(best)
        smoothed = [(row[i - 1] + 2 * row[i] + row[(i + 1) % count]) / 4 for i in range(count)]
        table.append(smoothed)
    return table


def band(name, center, axis, width, inner, thickness, count=40, trees=(SKIN,), profile=6, reach=0.45):
    """A strap fitted around the surface: a flat band whose inside follows
    the surface `inner` metres out (negative sinks into the fur) and is
    `thickness` thick, with rounded edges."""
    axis_n, side, up = basis(axis)
    edges = [-width / 2, width / 2]
    fit = fit_ring(center, axis_n, edges, count, trees, reach)
    # A rounded-rectangle cross-section: (along axis -1..1, out 0..1).
    section = []
    for k in range(profile):
        a = 2 * math.pi * k / profile + math.pi / profile
        section.append((max(-1, min(1, 1.25 * math.cos(a))), 0.5 + 0.5 * max(-1, min(1, 1.25 * math.sin(a)))))
    rings = []
    for i in range(count):
        a = 2 * math.pi * i / count
        d = side * math.cos(a) + up * math.sin(a)
        ring = []
        for along, out in section:
            t = (along + 1) / 2
            r = fit[0][i] * (1 - t) + fit[1][i] * t
            ring.append(V(center) + axis_n * (along * width / 2) + d * (r + inner + out * thickness))
        rings.append(ring)

    def build(bm):
        ring_tube(bm, rings)

    return plain(name, build), fit


# --- Accessories -----------------------------------------------------------------
# The collar sits where the neck meets the chest, tipped forward with the
# neck, a little proud of the fur so it reads from the front.
COLLAR_AT = V((0, -0.2, 0.455))
COLLAR_AXIS = V((0, -0.5, 1)).normalized()
collar, COLLAR_FIT = band("Collar", COLLAR_AT, COLLAR_AXIS, 0.058, -0.002, 0.02, count=44)
place(collar, COL["Accessories"], MAT["Collar"])
ride(collar)
_, C_SIDE, C_UP = basis(COLLAR_AXIS)


def collar_point(angle, out=0.0, along=0.0):
    i = round(angle / (2 * math.pi) * 44) % 44
    d = C_SIDE * math.cos(angle) + C_UP * math.sin(angle)
    r = (COLLAR_FIT[0][i] + COLLAR_FIT[1][i]) / 2
    return COLLAR_AT + COLLAR_AXIS * along + d * (r + out)


# The front of the collar faces -Y: the angle whose direction is most -Y.
FRONT_ANGLE = max((2 * math.pi * i / 44 for i in range(44)), key=lambda a: -(C_SIDE * math.cos(a) + C_UP * math.sin(a)).y)
CHARM_AT = collar_point(FRONT_ANGLE, out=0.02, along=-0.016) + V((0, -0.006, -0.032))


def charm(name, build):
    obj = place(plain(name, build), COL["Accessories"], MAT["Charm"])
    ride(obj)
    return obj


def charm_ring(bm):
    """The little ring a charm hangs from."""
    loop, wire = 0.011, 0.0035
    top = CHARM_AT + V((0, 0, 0.034))
    rings = []
    for k in range(10):
        a = 2 * math.pi * k / 10
        centre = top + V((0, loop * math.cos(a), loop * math.sin(a)))
        out = V((0, math.cos(a), math.sin(a)))
        rings.append([centre + (out * math.cos(b) + V((1, 0, 0)) * math.sin(b)) * wire for b in (2 * math.pi * j / 4 for j in range(4))])
    ring_tube(bm, rings)


charm("Charm_tag", lambda bm: (ellipsoid(bm, CHARM_AT, (0.034, 0.008, 0.034), (math.radians(-12), 0, 0), (16, 4)), charm_ring(bm)))


def heart(bm):
    for s in (1, -1):
        ellipsoid(bm, CHARM_AT + V((s * 0.016, 0, 0.012)), (0.02, 0.008, 0.02), segments=(12, 4))
    geom = bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=0.03, radius2=0.001, depth=0.04)
    m = Matrix.Translation(CHARM_AT + V((0, 0, -0.008))) @ Euler((math.pi, 0, math.pi / 4)).to_matrix().to_4x4() @ Matrix.Diagonal((1, 0.27, 1, 1))
    bmesh.ops.transform(bm, matrix=m, verts=geom["verts"])
    charm_ring(bm)


def star(bm):
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        r = 0.04 if i % 2 == 0 else 0.017
        pts.append(CHARM_AT + V((r * math.cos(a), 0, r * math.sin(a))))
    front_v = [bm.verts.new(p + V((0, -0.007, 0))) for p in pts]
    back_v = [bm.verts.new(p + V((0, 0.007, 0))) for p in pts]
    bm.faces.new(front_v)
    bm.faces.new(list(reversed(back_v)))
    for i in range(10):
        j = (i + 1) % 10
        bm.faces.new((front_v[i], back_v[i], back_v[j], front_v[j]))
    charm_ring(bm)


charm("Charm_heart", heart)
charm("Charm_star", star)


def bandana(bm):
    """A scarf laid on the chest under the collar: a triangle of cloth that
    follows the chest down to a point, with a little thickness."""
    cols, rows = 13, 7
    span = math.radians(80)
    top = COLLAR_AT + COLLAR_AXIS * -0.02
    grid_pts = []
    for r in range(rows + 1):
        t = r / rows
        row = []
        for c in range(cols + 1):
            u = (c / cols) * 2 - 1
            a = FRONT_ANGLE + u * span * (1 - t) ** 0.8
            d = C_SIDE * math.cos(a) + C_UP * math.sin(a)
            o = top - V((0, 0, 0.17 * t)) + V((0, -0.02 * t, 0))
            loc, nrm, _, _ = SKIN.ray_cast(o, d, 0.45)
            if loc is None:
                loc, nrm = o + d * 0.15, d
            row.append((loc, nrm))
        grid_pts.append(row)
    layers = []
    for lift in (0.007, 0.0115):
        layers.append([[bm.verts.new(p + n * lift) for p, n in row] for row in grid_pts])
    under, over = layers
    for r in range(rows):
        for c in range(cols):
            over_face = (over[r][c], over[r + 1][c], over[r + 1][c + 1], over[r][c + 1])
            bm.faces.new(over_face)
            bm.faces.new(tuple(reversed((under[r][c], under[r + 1][c], under[r + 1][c + 1], under[r][c + 1]))))
    border = [(0, c) for c in range(cols + 1)] + [(r, cols) for r in range(1, rows + 1)] + [(rows, c) for c in range(cols - 1, -1, -1)] + [(r, 0) for r in range(rows - 1, 0, -1)]
    for (r0, c0), (r1, c1) in zip(border, border[1:] + border[:1]):
        bm.faces.new((under[r0][c0], under[r1][c1], over[r1][c1], over[r0][c0]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0004)


band_obj = place(plain("Bandana", bandana), COL["Accessories"], MAT["Bandana"])
ride(band_obj)


def cone_collar(bm):
    """A recovery cone: snug over the collar, opening forward past the nose."""
    r0 = max(max(row) for row in COLLAR_FIT) + 0.03
    axis = V((0, -math.sin(math.radians(58)), math.cos(math.radians(58))))
    geom = bmesh.ops.create_cone(bm, cap_ends=False, segments=32, radius1=r0, radius2=0.4, depth=0.5)
    m = Matrix.Translation(COLLAR_AT + axis * 0.25) @ Euler((math.radians(58), 0, 0)).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=m, verts=geom["verts"])
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.006)


cone = place(plain("RecoveryCone", cone_collar), COL["Accessories"], MAT["Cone"])
# The cone rides the collar's skin as a whole: every vertex moves with the
# nearest point of the collar's inside.
COLLAR_INNER = [anchor(v.co) for v in collar.data.vertices]
_collar_co = [v.co.copy() for v in collar.data.vertices]
ride(cone, [COLLAR_INNER[min(range(len(_collar_co)), key=lambda i: (_collar_co[i] - v.co).length)] for v in cone.data.vertices])

# --- Bandages and tap areas, one per body region ----------------------------------
REGION_BONE = {
    "head": "head", "eyes": "head", "ears": "head", "mouth": "head",
    "chest": "chest", "belly": "spine", "back": "spine", "tail": "tail1",
    "front_left_leg": "leg_front_lower.L", "front_right_leg": "leg_front_lower.R",
    "back_left_leg": "leg_back_lower.L", "back_right_leg": "leg_back_lower.R",
}


# How each bandage shrinks as the pet heals (the `bandage_heal` key): a
# wrap toward the middle of its band, a patch toward its centre.
HEAL = {}


def patch(name, center_ray, size, lift, rot=0.0):
    """A padded plaster laid on the skin: a shallow dome with its rim
    tucked in, rounded-square, centred where `center_ray` meets the skin."""
    origin, direction = center_ray
    p, n = hit(origin, direction)
    HEAL[name] = ("patch", p.copy(), n.copy())
    x = V((0, 0, 1)).cross(n)
    if x.length < 1e-6:
        x = V((1, 0, 0))
    x.normalize()
    y = n.cross(x).normalized()
    x, y = x * math.cos(rot) + y * math.sin(rot), y * math.cos(rot) - x * math.sin(rot)

    def build(bm):
        verts, uv = grid(bm, 4, 20)
        for v, (u, w) in zip(verts, uv):
            # Squircle: square-ish with soft corners.
            r = math.hypot(u, w)
            a = math.atan2(w, u)
            k = (abs(math.cos(a)) ** 4 + abs(math.sin(a)) ** 4) ** -0.25
            q = p + x * (size[0] * r * k * math.cos(a)) + y * (size[1] * r * k * math.sin(a))
            loc, nrm = hit(q + n * 0.2, -n)
            if loc is None:
                loc, nrm = q, n
            v.co = loc + nrm * (lift - 0.003 + 0.007 * math.sqrt(max(0.0, 1 - r * r)))

    return plain(name, build, closed=False)


def wrap(name, center, axis, width, trees=(SKIN,), reach=0.45):
    HEAL[name] = ("wrap", V(center), V(axis).normalized())
    obj, _ = band(name, center, axis, width, 0.001, 0.012, count=32, trees=trees, profile=6, reach=reach)
    return obj


TAIL_TREES = []
for obj in tail_objects:
    TAIL_TREES.append(BVHTree.FromPolygons([v.co for v in obj.data.vertices], [list(p.vertices) for p in obj.data.polygons]))


def bandage(region):
    if region.endswith("leg"):
        x, y = LEGS[region]
        return wrap(f"Bandage_{region}", (x * 1.0, y - 0.004, 0.145), (0, 0, 1), 0.05, reach=0.12)
    if region == "tail":
        return wrap("Bandage_tail", TAIL_ROOT + V((0, 0.035, 0.035)), (0, 0.7, 0.7), 0.035, trees=TAIL_TREES, reach=0.1)
    if region == "belly":
        return wrap("Bandage_belly", TORSO + V((0, 0.02, 0)), (0, 1, 0), 0.085)
    if region == "head":
        return wrap("Bandage_head", HEAD + V((0, 0.05, 0.13)), (0, 0.4, 1), 0.05)
    eye = EYES[1][0]
    rays = {
        "eyes": ((eye.x, -3, eye.z), (0, 1, 0)),
        # On the head just in front of the left ear's root.
        "ears": (tuple(EAR[1][0] + EAR[1][3] * 0.085 + EAR[1][1] * 0.4), tuple(-EAR[1][1])),
        "mouth": ((0.1, -3, MOUTH_Z + 0.02), (0, 1, 0)),
        "chest": ((0.07, -3, 0.36), (0, 1, 0)),
        "back": ((0.05, 0.08, 2), (0, 0, -1)),
    }
    sizes = {"eyes": (0.1, 0.11), "ears": (0.065, 0.05), "mouth": (0.05, 0.03), "chest": (0.065, 0.035), "back": (0.075, 0.045)}
    lifts = {"eyes": 0.016}
    rots = {"mouth": -0.5, "chest": 0.35, "ears": 0.6, "back": 0.4}
    return patch(f"Bandage_{region}", rays[region], sizes[region], lifts.get(region, 0.004), rots.get(region, 0.0))


for region in REGIONS:
    obj = place(bandage(region), COL["Bandages"], MAT["Bandage"])
    if region == "tail":
        bind(obj, one_bone("tail1"))
    else:
        ride(obj)

HITS = {
    "head": (HEAD + V((0, 0.03, 0.05)), (0.33, 0.29, 0.26)),
    "eyes": (V((0, -0.56, EYE_Z)), (0.23, 0.06, 0.1)),
    "ears": (V((0, EAR[1][0].y, EAR[1][0].z + 0.07)), (abs(EAR[1][0].x) + 0.13, 0.15, 0.2)),
    "mouth": (MUZZLE + V((0, -0.05, -0.01)), (0.15, 0.12, 0.11)),
    "chest": (V((0, -0.27, 0.4)), (0.18, 0.1, 0.15)),
    "belly": (V((0, 0.05, 0.22)), (0.17, 0.24, 0.08)),
    "back": (V((0, 0.06, 0.45)), (0.2, 0.28, 0.1)),
    "tail": (TAIL_ROOT + V((0, 0.16, 0.12)), (0.12, 0.2, 0.2)),
}
for region, (x, y) in LEGS.items():
    HITS[region] = (V((x, y, 0.14)), (0.08, 0.095, 0.15))
for region in REGIONS:
    center, radii = HITS[region]
    obj = place(plain(f"Hit_{region}", lambda bm, c=center, r=radii: ellipsoid(bm, c, r, segments=(12, 6))), COL["Hits"], MAT["Hit"])
    bind(obj, one_bone(REGION_BONE[region]))
    obj.display_type = "WIRE"
    obj.hide_render = True

# --- Shape keys ------------------------------------------------------------------
# Body and coat keys are functions of position on the skin, ears, tails
# and tap areas. Riding meshes (the face, accessories, bandages) take the
# skin's movement under them, so they can't drift off it or sink in. The
# face keys reshape the eyes and mouth themselves.


def torso(co):
    """1 for the torso and legs, fading to 0 across the neck and the face."""
    return smooth(0.56, 0.46, co.z) * smooth(-0.42, -0.3, co.y)


def scale_torso(kx, ky):
    def f(co, n):
        w = torso(co)
        return V((co.x * (1 + (kx - 1) * w), TORSO.y + (co.y - TORSO.y) * (1 + (ky - 1) * w), co.z))

    return f


def compose(*fs):
    def f(co, n):
        for g in fs:
            co = g(co, n)
        return co

    return f


def legs(k):
    """Legs at k times their length; everything above them follows."""
    top = LEG_TOP - 0.01

    def f(co, n):
        z = co.z * k if co.z < top else co.z + top * (k - 1)
        return V((co.x, co.y, z))

    return f


def muzzle(move=V(), sx=1.0):
    def f(co, n):
        w = falloff(co, MUZZLE + V((0, -0.05, 0)), 0.19) if co.y < -0.43 else 0.0
        return V((co.x * (1 + (sx - 1) * w), co.y, co.z)) + move * w

    return f


def bearded(co, n):
    w = falloff(co, MUZZLE + V((0, -0.04, -0.07)), 0.16) if co.y < -0.46 else 0.0
    return co + V((0, -0.015, -0.05)) * w + n * 0.02 * w


EYE_POINTS = [EYES[s][0] for s in (1, -1)]


def face_calm(co):
    """1 away from the eyes and nose, 0 on them: the fur stays short there."""
    d = min([(co - e).length for e in EYE_POINTS] + [(co - NOSE_C).length * 1.3])
    return smooth(0.06, 0.15, d)


def fluff(amount, freq, spiky=0.0):
    def f(co, n):
        k = noise.noise(co * freq)
        bump = amount * (0.55 + 0.45 * k)
        if spiky:
            bump += spiky * max(0.0, noise.noise(co * freq * 3.1))
        return co + n * bump * face_calm(co)

    return f


def brows_up(co, n):
    w = 0.0
    for s in (1, -1):
        w = max(w, falloff(co, EYES[s][0] + V((-s * 0.02, -0.02, 0.1)), 0.09))
    return co + V((0, 0, 0.03 * w))


BODY_KEYS = {
    "build_small": compose(scale_torso(0.84, 0.86), legs(0.84)),
    "build_large": compose(scale_torso(1.22, 1.16), legs(1.16)),
    "figure_stocky": scale_torso(1.36, 0.96),
    "figure_slender": compose(scale_torso(0.76, 1.1), legs(1.12)),
    "figure_shortLegs": legs(0.58),
    "muzzle_snub": muzzle(V((0, 0.085, 0.006))),
    "muzzle_long": muzzle(V((0, -0.13, -0.02))),
    "muzzle_broad": muzzle(sx=1.5),
    "muzzle_bearded": bearded,
}
COAT_KEYS = {
    "coat_fluffy": fluff(0.024, 8),
    "coat_curly": fluff(0.014, 24),
    "coat_wire": fluff(0.006, 16, spiky=0.022),
}
# How each expression sets the face: lids (top, bottom) and the mouth's smile.
FACE_KEYS = {
    "face_happy": {"lids": (0.0, 0.55), "smile": 1.0},
    "face_worried": {"lids": (0.3, 0.0), "smile": -0.7, "brow": True, "tilt": 0.9},
    "face_unwell": {"lids": (0.55, 0.0), "smile": -0.4, "tilt": 0.54},
    "blink": {"lids": (0.93, 0.93), "smile": 0.0},
}
SHAPE_ORDER = list(BODY_KEYS) + list(COAT_KEYS) + list(FACE_KEYS)


def skin_key(name):
    """Every skin vertex under one key."""
    out = []
    for co, n in zip(COAT_CO, COAT_NO):
        if name in BODY_KEYS:
            out.append(BODY_KEYS[name](co.copy(), n))
        elif name in COAT_KEYS:
            out.append(COAT_KEYS[name](co.copy(), n))
        elif FACE_KEYS[name].get("brow"):
            out.append(brows_up(co.copy(), n))
        else:
            out.append(co.copy())
    return out


SKIN_KEYS = {name: skin_key(name) for name in SHAPE_ORDER}


def carried(anchors, name):
    """How far the skin under a riding vertex moves for one key."""
    keyed = SKIN_KEYS[name]
    d = V()
    for i, w in anchors:
        d += (keyed[i] - COAT_CO[i]) * w
    return d


def face_rest(rec, name=None):
    """A face vertex as the expression `name` shapes it (None: at rest)."""
    face = FACE_KEYS.get(name, {"lids": (0.0, 0.0), "smile": 0.0})
    kind = rec[0]
    if kind == "eye":
        top, bottom = face["lids"]
        return eye_point(rec[1], rec[2], rec[3], rec[4], top, bottom, face.get("tilt", 0.0))
    return None


def set_key(key, base, positions):
    for i, (p, co) in enumerate(zip(positions, base)):
        # Movements under 0.3 mm are invisible; zero lets the export store
        # the key sparsely.
        key.data[i].co = p if (p - co).length >= 0.0003 else co


def key_body():
    mesh = body.data
    base = [v.co.copy() for v in mesh.vertices]
    # A muzzle key reshapes the skin round the nose and mouth unevenly; each
    # point of the thin smile (and the nose) riding its own patch would
    # smear it into a big dark oval. So for those keys the nose and mouth
    # move as one piece, with the skin under their centres.
    whole = {"mouth": anchor(MOUTH_AT), "nose": anchor(NOSE_AT)}
    body.shape_key_add(name="Basis", from_mix=False)
    for name in SHAPE_ORDER:
        key = body.shape_key_add(name=name, from_mix=False)
        positions = list(SKIN_KEYS[name])
        mouth = None
        if name in FACE_KEYS:
            rings = [r for r in mouth_rings(FACE_KEYS[name]["smile"]) if r is not None]
            mouth = [p for ring in rings for p in ring]
        for i, rec in enumerate(FACE):
            shaped = face_rest(rec, name)
            if shaped is None:
                shaped = base[FACE_START + i]
            if rec[0] == "mouth" and mouth is not None:
                shaped = mouth[rec[1]]
            ride = whole[rec[0]] if name.startswith("muzzle_") and rec[0] in whole else FACE_ANCHORS[i]
            positions.append(shaped + carried(ride, name))
        set_key(key, base, positions)


def key_by_function(obj, coat=False, every_key=False, muzzle_anchor=None):
    """Keys a mesh by the body and coat functions at its own points. With
    `muzzle_anchor`, the muzzle keys move it as one piece with the skin at
    that anchor instead."""
    mesh = obj.data
    mesh.update()
    base = [v.co.copy() for v in mesh.vertices]
    normals = [v.normal.copy() for v in mesh.vertices]
    obj.shape_key_add(name="Basis", from_mix=False)
    for name in SHAPE_ORDER:
        key = obj.shape_key_add(name=name, from_mix=False)
        if muzzle_anchor is not None and name.startswith("muzzle_"):
            delta = carried(muzzle_anchor, name)
            positions = [co + delta for co in base]
        elif name in BODY_KEYS:
            positions = [BODY_KEYS[name](co.copy(), n) for co, n in zip(base, normals)]
        elif name in COAT_KEYS and coat:
            positions = [COAT_KEYS[name](co.copy(), n) for co, n in zip(base, normals)]
        else:
            positions = base
        set_key(key, base, positions)
        # The contract needs every key on the body, ears and tails; other
        # meshes keep only the keys that move them, which keeps the file small.
        if not every_key and max((key.data[i].co - base[i]).length for i in range(len(base))) < 1e-6:
            obj.shape_key_remove(key)
    if not every_key and len(mesh.shape_keys.key_blocks) == 1:
        obj.shape_key_clear()


def key_by_riding(obj, anchors):
    base = [v.co.copy() for v in obj.data.vertices]
    obj.shape_key_add(name="Basis", from_mix=False)
    for name in SHAPE_ORDER:
        key = obj.shape_key_add(name=name, from_mix=False)
        set_key(key, base, [co + carried(a, name) for co, a in zip(base, anchors)])
        if max((key.data[i].co - base[i]).length for i in range(len(base))) < 1e-6:
            obj.shape_key_remove(key)
    if len(obj.data.shape_keys.key_blocks) == 1:
        obj.shape_key_clear()


def key_ears(obj):
    """Ears move with the skin under their root for every key, and their
    own fur fluffs up too."""
    mesh = obj.data
    base = [v.co.copy() for v in mesh.vertices]
    normals = [v.normal.copy() for v in mesh.vertices]
    anchors = [anchor(co) for co in base]
    obj.shape_key_add(name="Basis", from_mix=False)
    for name in SHAPE_ORDER:
        key = obj.shape_key_add(name=name, from_mix=False)
        positions = []
        for co, nrm, a in zip(base, normals, anchors):
            p = co + carried(a, name)
            if name in COAT_KEYS:
                p += (COAT_KEYS[name](co.copy(), nrm) - co) * 0.6
            positions.append(p)
        set_key(key, base, positions)


key_body()
for obj in ear_objects:
    key_ears(obj)
for obj in tail_objects:
    key_by_function(obj, coat=True, every_key=True)
for col in ("Accessories", "Bandages", "Hits"):
    for obj in COL[col].objects:
        if obj.name in RIDERS:
            key_by_riding(obj, RIDERS[obj.name])
        else:
            key_by_function(obj)
# The heal key on every bandage: a wrap narrows to 40% of its band,
# a patch shrinks to 45% of its size, its rim tucking under the skin.
for obj in COL["Bandages"].objects:
    kind, c, d = HEAL[obj.name]
    base = [v.co.copy() for v in obj.data.vertices]
    if not obj.data.shape_keys:
        obj.shape_key_add(name="Basis", from_mix=False)
    key = obj.shape_key_add(name="bandage_heal", from_mix=False)
    for i, co in enumerate(base):
        if kind == "wrap":
            key.data[i].co = co - d * ((co - c).dot(d) * 0.6)
        else:
            off = co - c
            up = d * off.dot(d)
            key.data[i].co = c + up + (off - up) * 0.45

# The open mouth moves with the smile on a muzzle key, as one piece, so it
# stays just under the skin; keyed point by point, a long muzzle stretched
# the skin past it and the dark oval showed through.
key_by_function(tongue, muzzle_anchor=anchor(MOUTH_AT))

# --- Coat patterns and markings, per vertex ---------------------------------------
# Values: 0 coat, 0.5 second colour, 1 accent. See the contract.


def n(co, f, seed=0.0):
    return noise.noise(co * f + V((seed, seed * 1.7, seed * 0.3)))


def soft(x, edge, width=0.08):
    return smooth(edge - width, edge + width, x)


def region_points(co):
    return {
        "belly": soft(-co.z, -0.26, 0.05) * smooth(-0.35, -0.1, -abs(co.x) * 1.5),
        "chest": falloff(co, (0, -0.29, 0.39), 0.2),
        "muzzle": falloff(co, MUZZLE + V((0, -0.04, 0)), 0.17) if co.y < -0.43 else 0.0,
        "paws": smooth(0.13, 0.09, co.z),
        "ears": smooth(0.9, 0.94, co.z) * smooth(0.13, 0.18, abs(co.x)) if co.z > 0.88 else 0.0,
        "tail": smooth(0.26, 0.31, co.y) * smooth(0.37, 0.41, co.z),
        "back": smooth(0.43, 0.49, co.z) * smooth(0.28, 0.1, abs(co.y - 0.05)) * (1.0 if co.z < 0.56 else 0.0),
    }


def tabby(co, r):
    """A tabby's stripes, as they lie on a real cat: bands down the sides
    of the body, rings round the legs and tail, and on the head lines up
    the forehead and over the crown (the tabby's M) with the face below
    the eyes plain. Bands along the body would wrap the face in rings, a
    hood round it, because the head faces forward."""
    q = co - HEAD
    head = (q.x / HEAD_R.x) ** 2 + (q.y / HEAD_R.y) ** 2 + (q.z / HEAD_R.z) ** 2 < 1.3 and co.y < HEAD.y + 0.22
    if head:
        lines = math.sin(co.x * 42 + n(co, 3.5) * 1.2) * 0.5 + 0.5
        return 0.5 * soft(lines, 0.7, 0.16) * smooth(EYE_Z + 0.04, EYE_Z + 0.1, co.z)
    if co.z < 0.22:
        rings = math.sin(co.z * 40 + n(co, 3.5)) * 0.5 + 0.5
        return 0.5 * soft(rings, 0.72, 0.16) * (1 - r["paws"])
    stripes = math.sin(co.y * 26 + n(co, 3.5) * 1.8) * 0.5 + 0.5
    return 0.5 * soft(stripes, 0.68, 0.2) * (1 - soft(r["belly"], 0.5))


def face_mask(co, r):
    """A dark face mask, as on a pug, a shepherd or a Siamese: the muzzle
    and the front of the face up to just above the eyes, never the crown
    (a dark crown reads as a hood)."""
    # An oval on the front of the face, from under the muzzle to just above
    # the eyes.
    front = smooth(-0.06, -0.16, co.y - HEAD.y)
    mid = (MUZZLE.z + EYE_Z) / 2
    oval = (co.x / 0.19) ** 2 + ((co.z - mid) / 0.125) ** 2
    return max(soft(r["muzzle"], 0.15), front * soft(1 - oval, 0.12, 0.08))


def patterns(co, part):
    r = region_points(co)
    ears = 1.0 if part == "ears" else r["ears"]
    tail = 1.0 if part == "tail" else r["tail"]
    stripes = math.sin(co.y * 26 + n(co, 3.5) * 1.8) * 0.5 + 0.5
    v = {
        "patches": 0.5 * soft(n(co, 3.6, 1.3), 0.12, 0.16),
        "tabby": tabby(co, r),
        "brindle": 0.5 * soft(math.sin(co.y * 40 + n(co, 4, 2) * 3) * 0.5 + 0.5, 0.68, 0.18) * (1 - soft(r["belly"], 0.5)),
        "merle": max(0.5 * soft(n(co, 5, 3), 0.2, 0.14), 1.0 * soft(n(co, 9, 4), 0.42, 0.12)),
        "tuxedo": 0.5 * max(soft(r["chest"], 0.25), soft(r["belly"], 0.5), r["paws"], soft(r["muzzle"], 0.35)),
        "pointed": 0.5 * max(face_mask(co, r), ears, tail, r["paws"]),
        "calico": max(0.5 * soft(n(co, 3.4, 5), 0.15, 0.14), 1.0 * soft(n(co, 3.8, 9), 0.25, 0.14)),
        "saddle": 0.5 * r["back"],
        "spotted": 0.5 * soft(n(co, 8, 6), 0.4, 0.12),
        "mask": 0.5 * max(face_mask(co, r), ears),
        "custom": max(1.0 * soft(math.sin(co.y * 14 + co.z * 6) * 0.5 + 0.5, 0.84, 0.12) * (1 - soft(r["belly"], 0.5)), 0.5 * r["paws"]),
    }
    return [min(1.0, max(0.0, v[name])) for name in
            ("patches", "tabby", "brindle", "merle", "tuxedo", "pointed", "calico", "saddle", "spotted", "mask", "custom")]


def markings(co):
    brow = 0.0
    for s in (1, -1):
        brow = max(brow, falloff(co, EYES[s][0] + V((-s * 0.015, -0.025, 0.115)), 0.045) * 1.6)
    blaze = smooth(0.05, 0.02, abs(co.x)) * smooth(0.62, 0.68, co.z) * (1.0 if co.y < -0.25 else 0.0)
    return [
        min(1.0, brow),
        min(1.0, falloff(co, MUZZLE + V((0, -0.05, -0.01)), 0.22) * 1.8) if co.y < -0.36 else 0.0,
        blaze,
        smooth(0.13, 0.09, co.z),
    ]


BLUSH_AT = {s: front(s * 0.2, 0.635)[0] for s in (1, -1)}


def blush(co):
    """How pink the cheek is here, 0–1: a soft oval under each eye. Kept in
    the spare 12th pattern channel (`_PATTERNS2` alpha); the app blends it
    in softly, never as a hard edge."""
    best = 0.0
    for c in BLUSH_AT.values():
        if co.y > c.y + 0.06:
            continue
        d = ((co.x - c.x) / 0.06) ** 2 + ((co.z - c.z) / 0.042) ** 2 + ((co.y - c.y) / 0.08) ** 2
        best = max(best, math.exp(-d * 1.4))
    return best


def add_coat_values(obj, part, coat_count=None):
    mesh = obj.data
    layers = [mesh.color_attributes.new(f"_PATTERNS{k}", "FLOAT_COLOR", "POINT") for k in range(3)]
    marks = mesh.color_attributes.new("_MARKINGS", "FLOAT_COLOR", "POINT")
    for i, v in enumerate(mesh.vertices):
        if coat_count is not None and i >= coat_count:
            values, mk = [0.0] * 12, [0.0] * 4
        else:
            values = patterns(v.co, part) + [blush(v.co) if part == "body" else 0.0]
            mk = markings(v.co)
        for k in range(3):
            layers[k].data[i].color = values[k * 4 : k * 4 + 4]
        marks.data[i].color = mk


add_coat_values(body, "body", COAT_VERTS)
for obj in ear_objects:
    add_coat_values(obj, "ears")
if SPECIES == "cat":
    # A cat's upright ears are pink inside: the front face, away from the
    # root and the edges, in the blush channel (so it fades on dark coats).
    for style, obj in zip(EARS, ear_objects):
        if style in ("floppy", "hound"):
            continue
        layer = obj.data.color_attributes["_PATTERNS2"]
        for i, v in enumerate(obj.data.vertices):
            R = EAR[1 if v.co.x > 0 else -1][0]
            facing = smooth(0.35, 0.75, -v.normal.y)
            height = smooth(0.03, 0.06, (v.co - R).dot(EAR[1][2]))
            c = layer.data[i].color
            layer.data[i].color = (c[0], c[1], c[2], facing * height)
for obj in tail_objects:
    add_coat_values(obj, "tail")

# --- Body regions, per vertex ------------------------------------------------------
# One-hot: the region a vertex belongs to holds 1, the rest 0. The app
# lights up the region the owner picked, right on the pet's surface.


def ellipsoid_norm(co, center, radii):
    d = co - center
    return math.sqrt((d.x / radii.x) ** 2 + (d.y / radii.y) ** 2 + (d.z / radii.z) ** 2)


def skin_region(co, normal):
    for name, (x, y) in LEGS.items():
        if co.z < LEG_TOP + 0.01 and math.hypot(co.x - x, co.y - y + 0.015) < 0.11:
            return name
    head = (
        ellipsoid_norm(co, HEAD, HEAD_R * 1.08) < 1
        or ellipsoid_norm(co, CHEEKS, CHEEKS_R * 1.15) < 1
        or ellipsoid_norm(co, MUZZLE, MUZZLE_R * 1.25) < 1
    )
    if head and (co.z > 0.5 or co.y < -0.36):
        for s in (1, -1):
            e = EYES[s][0]
            if math.hypot((co.x - e.x) / (EYE_RX * 1.02), (co.z - e.z) / (EYE_RZ * 1.02)) < 1 and co.y < HEAD.y:
                return "eyes"
        if (co - (MUZZLE + V((0, -0.03, -0.01)))).length < 0.15 and co.y < -0.44 and co.z < EYE_Z - EYE_RZ:
            return "mouth"
        return "head"
    if normal.z < -0.3 and co.z < TORSO.z:
        return "belly"
    if co.y < -0.12:
        return "chest"
    return "back"


def add_regions(obj, region_of):
    mesh = obj.data
    layers = [mesh.color_attributes.new(f"_REGIONS{k}", "FLOAT_COLOR", "POINT") for k in range(3)]
    for i, v in enumerate(mesh.vertices):
        values = [0.0] * 12
        values[REGIONS.index(region_of(i, v))] = 1.0
        for k in range(3):
            layers[k].data[i].color = values[k * 4 : k * 4 + 4]


def body_region(i, v):
    if i >= COAT_VERTS:
        return "eyes" if FACE[i - COAT_VERTS][0] == "eye" else "mouth"
    return skin_region(v.co, v.normal)


add_regions(body, body_region)
for obj in ear_objects:
    add_regions(obj, lambda i, v: "ears")
for obj in tail_objects:
    add_regions(obj, lambda i, v: "tail")

# --- Animation clips ----------------------------------------------------------------
# Rotations are in each bone's own axes: X bends a bone forward and back
# (for the upright head and neck, +X looks down, -X looks up),
# Z swings it side to side, Y twists it (for the upright head, Y turns it
# left and right).
for pb in rig.pose.bones:
    pb.rotation_mode = "XYZ"
rig.animation_data_create()
LAYER = {"head", "neck", "chest", "jaw", "mouth", "tongue", "ear.L", "ear.R", "tail1", "tail2", "tail3", "tail4"}


def reset_pose():
    for pb in rig.pose.bones:
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)


def clip(name, frames, keyfn, layer, loop=True):
    # loop marks clips the app repeats; one-offs play once. Kept for readers.
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    rig.animation_data.action = act
    bones = LAYER if layer else {pb.name for pb in rig.pose.bones}
    for f in frames:
        reset_pose()
        pose = keyfn(f / (frames[-1] or 1))
        for bname in bones:
            pb = rig.pose.bones[bname]
            entry = pose.get(bname, ((0, 0, 0), None))
            rot, loc = entry[0], entry[1]
            pb.rotation_euler = rot
            pb.keyframe_insert("rotation_euler", frame=f + 1)
            if bname in ("root", "mouth", "tongue") or loc is not None:
                pb.location = loc or (0, 0, 0)
                pb.keyframe_insert("location", frame=f + 1)
            if bname == "mouth":
                # The mouth opens wider by scaling (a yawn); 1 elsewhere.
                pb.scale = entry[2] if len(entry) > 2 else (1, 1, 1)
                pb.keyframe_insert("scale", frame=f + 1)
    track = rig.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name, 1, act)
    track.mute = True
    rig.animation_data.action = None


def wave(t, cycles=1, phase=0.0):
    return math.sin(2 * math.pi * (t * cycles + phase))


def tail_pose(amount, speed, lift=0.0, t=0.0):
    return {f"tail{i + 1}": ((lift, 0, amount * wave(t, speed, -i * 0.12)), None) for i in range(4)}


def merge(*poses):
    out = {}
    for p in poses:
        out.update(p)
    return out


def r(x=0.0, y=0.0, z=0.0):
    return ((x, y, z), None)


STAND = {}
SIT = {
    "root": ((0, 0, 0), (0, 0, -0.03)),
    "hips": r(x=-0.62), "spine": r(x=0.12), "chest": r(x=0.18), "neck": r(x=0.1), "head": r(x=0.2),
    "leg_back_upper.L": r(x=-0.95), "leg_back_upper.R": r(x=-0.95),
    "leg_back_lower.L": r(x=1.55), "leg_back_lower.R": r(x=1.55),
    "paw_back.L": r(x=-0.6), "paw_back.R": r(x=-0.6),
    "leg_front_upper.L": r(x=0.45), "leg_front_upper.R": r(x=0.45),
    "leg_front_lower.L": r(x=-0.05), "leg_front_lower.R": r(x=-0.05),
}
LIE = {
    "root": ((0, 0, 0), (0, 0, -0.13)),
    "head": r(x=-0.1), "neck": r(x=-0.15),
    "leg_front_upper.L": r(x=-1.2), "leg_front_upper.R": r(x=-1.2),
    "leg_front_lower.L": r(x=0.2), "leg_front_lower.R": r(x=0.2),
    "paw_front.L": r(x=0.9), "paw_front.R": r(x=0.9),
    "leg_back_upper.L": r(x=1.0, z=0.3), "leg_back_upper.R": r(x=1.0, z=-0.3),
    "leg_back_lower.L": r(x=-1.6), "leg_back_lower.R": r(x=-1.6),
}


def blend(a, b, t):
    out = {}
    for name in set(a) | set(b):
        ra, la = a.get(name, ((0, 0, 0), None))
        rb, lb = b.get(name, ((0, 0, 0), None))
        rot = tuple(x + (y - x) * t for x, y in zip(ra, rb))
        loc = None
        if la is not None or lb is not None:
            la, lb = la or (0, 0, 0), lb or (0, 0, 0)
            loc = tuple(x + (y - x) * t for x, y in zip(la, lb))
        out[name] = (rot, loc)
    return out


def ease(t):
    return t * t * (3 - 2 * t)


def hold(t, rise=0.2, fall=0.2):
    """0 → 1, held, → 0 over a one-off: an eased rise and fall."""
    if t < rise:
        return ease(t / rise)
    if t > 1 - fall:
        return ease((1 - t) / fall)
    return 1.0


def breath(t, amount=0.025, cycles=1):
    return {"chest": r(x=amount * wave(t, cycles))}


def loop_frames(seconds):
    return list(range(0, int(seconds * 24) + 1, 2))


# The mouth opens by sliding out along its bone (local Y), scaled wider
# and taller for a yawn; the tongue slides out further and droops.
def mouth(open_, tongue_out=0.0, droop=0.0, size=(1, 1, 1)):
    return {
        "mouth": ((0, 0, 0), (0, 0.016 * open_, 0), tuple(1 + (k - 1) * open_ for k in size)),
        "tongue": ((droop, 0, 0), (0, tongue_out, 0)),
    }


# Poses: whole body, held.
clip("pose_stand", [0, 1], lambda t: STAND, layer=False)
clip("pose_sit", [0, 1], lambda t: SIT, layer=False)
clip("pose_lie", [0, 1], lambda t: LIE, layer=False)

# Moods: head, ears, tail and chest only, looping.
clip("idle_happy", loop_frames(2), lambda t: merge(breath(t, 0.03, 2), tail_pose(0.55, 4, 0.25, t), {
    "head": r(x=0.04 * wave(t, 1), z=0.08 * wave(t, 1, 0.25)), "ear.L": r(z=0.1 * wave(t, 2)), "ear.R": r(z=-0.1 * wave(t, 2, 0.2))}), layer=True)
clip("idle_neutral", loop_frames(3), lambda t: merge(breath(t, 0.02, 1), tail_pose(0.2, 1, 0.05, t), {
    "head": r(z=0.04 * wave(t, 1, 0.3))}), layer=True)
clip("idle_worried", loop_frames(2.5), lambda t: merge(breath(t, 0.018, 2), tail_pose(0.08, 1, -0.45, t), {
    "head": r(x=0.16, z=0.03 * wave(t, 1)), "neck": r(x=0.06), "ear.L": r(x=0.25), "ear.R": r(x=0.25)}), layer=True)
clip("idle_unwell", loop_frames(4), lambda t: merge(breath(t, 0.015, 1), tail_pose(0.03, 1, -0.6, t), {
    "head": r(x=0.26), "neck": r(x=0.12), "ear.L": r(x=0.3, z=0.15), "ear.R": r(x=0.3, z=-0.15)}), layer=True)
clip("low_energy", loop_frames(4), lambda t: merge(breath(t, 0.012, 1), tail_pose(0.05, 1, -0.3, t), {
    "head": r(x=0.12), "ear.L": r(x=0.12), "ear.R": r(x=0.12)}), layer=True)
clip("examined", loop_frames(3), lambda t: merge(breath(t, 0.012, 1), tail_pose(0.04, 1, -0.1, t), {
    "head": r(x=-0.1)}), layer=True)
clip("still", [0, 1], lambda t: {}, layer=True)

# One-off actions: head, ears, tail and chest only.
clip("celebrate", loop_frames(1.2), lambda t: merge(tail_pose(0.6, 5, 0.35, t), {
    "head": r(x=-0.25 * math.sin(math.pi * t), z=0.1 * wave(t, 2)), "chest": r(x=-0.12 * math.sin(math.pi * t)),
    "ear.L": r(z=0.3 * wave(t, 3)), "ear.R": r(z=-0.3 * wave(t, 3))}), layer=True, loop=False)
clip("eat", loop_frames(1.5), lambda t: merge(tail_pose(0.25, 2, 0.1, t), {
    "neck": r(x=0.45 * math.sin(math.pi * t)), "head": r(x=0.3 * math.sin(math.pi * t)),
    "jaw": r(x=0.18 * max(0.0, wave(t, 3)))}), layer=True, loop=False)
clip("wave", loop_frames(1.2), lambda t: merge(tail_pose(0.5, 3, 0.2, t), {
    "head": r(z=0.18 * wave(t, 1.5)), "ear.L": r(z=0.2 * wave(t, 3)), "ear.R": r(z=-0.2 * wave(t, 3, 0.3))}), layer=True, loop=False)


def gait(t, cycles, swing, bounce):
    legs_pose = {}
    for name, phase in (("leg_front_upper.L", 0), ("leg_back_upper.R", 0), ("leg_front_upper.R", 0.5), ("leg_back_upper.L", 0.5)):
        legs_pose[name] = r(x=swing * wave(t, cycles, phase))
        lower = name.replace("upper", "lower")
        legs_pose[lower] = r(x=swing * 0.8 * max(0.0, wave(t, cycles, phase + 0.25)) * (1 if "back" in name else -1))
    return merge(legs_pose, {"root": ((0, 0, 0), (0, 0, bounce * abs(wave(t, cycles * 2))))}, tail_pose(0.25, cycles, 0.15, t),
                 {"head": r(x=0.04 * wave(t, cycles * 2))})


# Movement: the whole body. Walking and trotting play in place; the room
# moves the pet along its path.
clip("walk", loop_frames(1), lambda t: gait(t, 1, 0.35, 0.012), layer=False)
clip("trot", loop_frames(0.6), lambda t: gait(t, 1, 0.55, 0.025), layer=False)
clip("sit_down", loop_frames(0.8), lambda t: blend(STAND, SIT, ease(t)), layer=False, loop=False)
clip("stand_up", loop_frames(0.8), lambda t: blend(SIT, STAND, ease(t)), layer=False, loop=False)
clip("lie_down", loop_frames(1.2), lambda t: blend(STAND, LIE, ease(t)), layer=False, loop=False)
clip("sleep", loop_frames(4), lambda t: merge(LIE, breath(t, 0.02, 1), {"head": r(x=0.35), "neck": r(x=0.3)}, tail_pose(0, 1, -0.5, t)), layer=False)
STRETCH = {
    "root": ((0, 0, 0), (0, 0, -0.03)),
    "hips": r(x=0.25), "chest": r(x=-0.2), "neck": r(x=0.25), "head": r(x=0.2),
    "leg_front_upper.L": r(x=-1.0), "leg_front_upper.R": r(x=-1.0),
    "leg_front_lower.L": r(x=0.3), "leg_front_lower.R": r(x=0.3),
}
clip("stretch", loop_frames(1.6), lambda t: blend(STAND, STRETCH, math.sin(math.pi * t)), layer=False, loop=False)
clip("play_bow", loop_frames(1.2), lambda t: merge(blend(STAND, STRETCH, math.sin(math.pi * t)), tail_pose(0.5, 4, 0.3, t)), layer=False, loop=False)

# Reactions: head, ears, tail and chest only.
clip("pat_head", loop_frames(1.2), lambda t: merge(tail_pose(0.45, 3, 0.2, t), {
    "head": r(x=0.2 * math.sin(math.pi * t), z=0.12 * math.sin(math.pi * t)), "neck": r(x=0.08 * math.sin(math.pi * t)),
    "ear.L": r(x=0.35 * math.sin(math.pi * t)), "ear.R": r(x=0.35 * math.sin(math.pi * t))}), layer=True, loop=False)
clip("glance_left", loop_frames(1.2), lambda t: {"head": r(y=0.45 * math.sin(math.pi * t)), "neck": r(y=0.12 * math.sin(math.pi * t))}, layer=True, loop=False)
clip("glance_right", loop_frames(1.2), lambda t: {"head": r(y=-0.45 * math.sin(math.pi * t)), "neck": r(y=-0.12 * math.sin(math.pi * t))}, layer=True, loop=False)

# Idles: the small things a content pet does on its own now and then.
# Head, ears, tail, chest, jaw and tongue only, so they play on any pose.
clip("pant", loop_frames(2.6), lambda t: merge(
    breath(t, 0.035 * hold(t), 7), tail_pose(0.4, 3, 0.2, t),
    mouth(hold(t, 0.15, 0.2), 0.056 * hold(t, 0.15, 0.2) + 0.004 * wave(t, 7) * hold(t), 0.5 * hold(t, 0.15, 0.2)),
    {"head": r(x=-0.04 * hold(t))}), layer=True, loop=False)
clip("head_tilt", loop_frames(1.8), lambda t: merge(tail_pose(0.25, 2, 0.1, t), {
    "head": r(z=0.32 * hold(t, 0.22, 0.25), x=-0.05 * hold(t, 0.22, 0.25)),
    "ear.L": r(x=-0.2 * hold(t, 0.22, 0.25)), "ear.R": r(x=-0.2 * hold(t, 0.22, 0.25))}), layer=True, loop=False)
clip("sniff", loop_frames(2.2), lambda t: merge(tail_pose(0.2, 2, 0.05, t), {
    "neck": r(x=0.18 * hold(t, 0.25, 0.25)),
    "head": r(x=0.2 * hold(t, 0.25, 0.25) + 0.03 * wave(t, 9) * hold(t, 0.3, 0.3), y=0.12 * wave(t, 1) * hold(t, 0.3, 0.3))}), layer=True, loop=False)
clip("yawn", loop_frames(2.2), lambda t: merge(tail_pose(0.05, 1, 0, t), mouth(hold(t, 0.3, 0.3), 0.032 * hold(t, 0.3, 0.3), 0.0, (1.3, 1, 1.9)), {
    "head": r(x=-0.22 * hold(t, 0.3, 0.3)), "neck": r(x=-0.08 * hold(t, 0.3, 0.3)),
    "chest": r(x=-0.06 * hold(t, 0.3, 0.3)),
    "ear.L": r(x=0.3 * hold(t, 0.3, 0.3)), "ear.R": r(x=0.3 * hold(t, 0.3, 0.3))}), layer=True, loop=False)
clip("ear_flick", loop_frames(0.9), lambda t: {
    "ear.L": r(x=-0.25 * math.sin(math.pi * min(1.0, t * 3)) + -0.2 * math.sin(math.pi * max(0.0, min(1.0, t * 3 - 1.2)))),
    "head": r(z=0.04 * math.sin(math.pi * t))}, layer=True, loop=False)

reset_pose()

# --- What shows by default in Blender -----------------------------------------------
for obj in ear_objects[1:] + tail_objects[1:]:
    obj.hide_set(True)
for col in ("Bandages", "Hits"):
    for obj in COL[col].objects:
        obj.hide_set(True)
for name in ("Bandana", "RecoveryCone", "Charm_heart", "Charm_star"):
    bpy.data.objects[name].hide_set(True)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
# No .blend1 backup next to the file: git keeps the history.
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == "MESH"}
print("BUILD_BASE", {
    "body_tris": tris["Body"],
    "largest_ear": max(tris[f"Ears_{i}"] for i in range(len(EARS))),
    "largest_tail": max(tris[f"Tail_{i}"] for i in range(len(TAILS))),
    "accessories": sum(tris[n] for n in ("Collar", "Bandana", "RecoveryCone", "Charm_tag", "Charm_heart", "Charm_star")),
    "largest_bandage": max(tris[f"Bandage_{r}"] for r in REGIONS),
    "tongue": tris["Tongue"],
    "bones": len(arm.bones),
    "clips": len(bpy.data.actions),
})
