"""Builds the base 3D pet as a .blend file, to the 3D model contract.

Run once per species, then refine the art by hand in Blender:

    blender --background --factory-startup --python scripts/blender/build_base.py -- dog art/blender/dog.blend

It refuses to overwrite an existing file (hand edits live there); pass
--force as the last argument to rebuild from scratch. The names it creates
are the contract in src/lib/avatar/model-contract.ts, which
check-model.test.ts checks after every export.

Units are metres. In Blender the pet faces -Y with Z up; the glTF export
turns that into facing +Z with Y up. Its left side is +X (".L").
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector, noise

ARGS = sys.argv[sys.argv.index("--") + 1 :]
SPECIES, OUT = ARGS[0], os.path.abspath(ARGS[1])
FORCE = "--force" in ARGS

if SPECIES != "dog":
    sys.exit(f"build_base.py: only the dog is built so far, not {SPECIES!r}")
if os.path.exists(OUT) and not FORCE:
    sys.exit(f"build_base.py: {OUT} exists; it may hold hand edits. Pass --force to rebuild it.")

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24
scene.unit_settings.system = "METRIC"

# Ear and tail styles by variant number, as in AVATAR_EARS / AVATAR_TAILS
# (src/lib/types/pet.ts). The contract test catches any drift.
EARS = ["floppy", "pointy", "button", "folded", "hound", "rounded", "tufted", "earTipped"]
TAILS = ["straight", "curled", "plume", "bobtail", "kinked", "whip"]
REGIONS = [
    "head", "eyes", "ears", "mouth", "chest", "belly", "back",
    "front_left_leg", "front_right_leg", "back_left_leg", "back_right_leg", "tail",
]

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
    pts = [Vector(p) for p in points]
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        steps = max(2, int((b - a).length / 0.012))
        for s in range(steps):
            t = s / steps
            r = radii[i] + (radii[i + 1] - radii[i]) * t
            ellipsoid(bm, a.lerp(b, t), (r, r, r), segments=segments)
    ellipsoid(bm, pts[-1], (radii[-1],) * 3, segments=segments)


def tube(bm, points, radius, sides=8, steps=6):
    """A smooth closed tube through the points (Catmull-Rom), with round ends."""
    pts = [Vector(p) for p in points]
    path = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for k in range(steps):
            t = k / steps
            path.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    path.append(pts[-1])
    rings = []
    for i, p in enumerate(path):
        forward = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        side = forward.cross(Vector((0, -1, 0))).normalized()
        up = side.cross(forward).normalized()
        rings.append([bm.verts.new(p + (side * math.cos(a) + up * math.sin(a)) * radius) for a in (2 * math.pi * j / sides for j in range(sides))])
    for a, b in zip(rings, rings[1:]):
        for j in range(sides):
            bm.faces.new((a[j], a[(j + 1) % sides], b[(j + 1) % sides], b[j]))
    caps = []
    for ring, end in ((rings[0], path[0]), (rings[-1], path[-1])):
        tip = bm.verts.new(end)
        for j in range(sides):
            bm.faces.new((ring[j], ring[(j + 1) % sides], tip) if ring is rings[-1] else (ring[(j + 1) % sides], ring[j], tip))
        caps.append(tip)
    return [v for ring in rings for v in ring] + caps


def fused(name, build, voxel, target_tris, smooth=4, quads=False):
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
        mesh.use_mirror_x = True
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        result = bpy.ops.object.quadriflow_remesh(
            target_faces=target_tris // 2, use_mesh_symmetry=True, use_preserve_sharp=False, use_preserve_boundary=False, smooth_normals=True, seed=7
        )
        obj.select_set(False)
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
    mesh.name = name
    for p in mesh.polygons:
        p.use_smooth = True
    scene.collection.objects.unlink(obj)
    return obj


def plain(name, build):
    bm = bmesh.new()
    build(bm)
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


# --- Body ----------------------------------------------------------------------
# Mascot proportions: a big round head, a short rounded body, short legs.
HEAD = Vector((0, -0.32, 0.74))
HEAD_R = Vector((0.29, 0.27, 0.26))
MUZZLE = Vector((0, -0.56, 0.66))
MUZZLE_R = Vector((0.13, 0.13, 0.095))
LEGS = {
    "front_left_leg": (0.1, -0.2),
    "front_right_leg": (-0.1, -0.2),
    "back_left_leg": (0.11, 0.23),
    "back_right_leg": (-0.11, 0.23),
}
TAIL_ROOT = Vector((0, 0.31, 0.43))


def build_body(bm):
    ellipsoid(bm, (0, 0.03, 0.36), (0.2, 0.32, 0.19))  # body
    ellipsoid(bm, (0, -0.17, 0.39), (0.19, 0.17, 0.19))  # chest
    ellipsoid(bm, (0, -0.26, 0.52), (0.13, 0.13, 0.15))  # neck
    ellipsoid(bm, HEAD, HEAD_R)
    ellipsoid(bm, (0, -0.42, 0.66), (0.2, 0.16, 0.13))  # cheeks
    ellipsoid(bm, MUZZLE, MUZZLE_R)
    for name, (x, y) in LEGS.items():
        r = 0.06 if "front" in name else 0.065
        chain(bm, [(x, y, 0.3), (x, y - 0.005, 0.07)], [r, r * 0.92])
        ellipsoid(bm, (x, y - 0.035, 0.04), (0.068, 0.085, 0.045))  # paw


body = fused("Body", build_body, voxel=0.0075, target_tris=7200, smooth=8, quads=True)
place(body, COL["Pet"])
body.data.materials.append(MAT["Coat"])
COAT_VERTS = len(body.data.vertices)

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
bone("hips", (0, 0.22, 0.38), (0, 0.02, 0.39), "root")
bone("spine", (0, 0.02, 0.39), (0, -0.14, 0.41), "hips", True)
bone("chest", (0, -0.14, 0.41), (0, -0.24, 0.46), "spine", True)
bone("neck", (0, -0.24, 0.46), (0, -0.3, 0.64), "chest", True)
bone("head", (0, -0.3, 0.64), (0, -0.33, 1.0), "neck", True)
bone("jaw", (0, -0.42, 0.65), (0, -0.66, 0.62), "head")
for s, side in ((1, "L"), (-1, "R")):
    bone(f"ear.{side}", (s * 0.19, -0.28, 0.9), (s * 0.27, -0.28, 0.74), "head")
    bone(f"leg_front_upper.{side}", (s * 0.1, -0.19, 0.36), (s * 0.1, -0.2, 0.2), "chest")
    bone(f"leg_front_lower.{side}", (s * 0.1, -0.2, 0.2), (s * 0.1, -0.205, 0.06), f"leg_front_upper.{side}", True)
    bone(f"paw_front.{side}", (s * 0.1, -0.205, 0.06), (s * 0.1, -0.27, 0.03), f"leg_front_lower.{side}", True)
    bone(f"leg_back_upper.{side}", (s * 0.11, 0.23, 0.36), (s * 0.11, 0.24, 0.2), "hips")
    bone(f"leg_back_lower.{side}", (s * 0.11, 0.24, 0.2), (s * 0.11, 0.23, 0.06), f"leg_back_upper.{side}", True)
    bone(f"paw_back.{side}", (s * 0.11, 0.23, 0.06), (s * 0.11, 0.17, 0.03), f"leg_back_lower.{side}", True)
tail_points = [TAIL_ROOT, Vector((0, 0.36, 0.5)), Vector((0, 0.4, 0.58)), Vector((0, 0.43, 0.66)), Vector((0, 0.45, 0.74))]
for i in range(4):
    bone(f"tail{i + 1}", tail_points[i], tail_points[i + 1], "hips" if i == 0 else f"tail{i}", i > 0)
bpy.ops.object.mode_set(mode="OBJECT")

# Ears and tails are separate meshes, so their bones mustn't pull on the
# body's surface during automatic weighting.
NO_BODY = [b.name for b in arm.bones if b.name.startswith(("ear.", "tail"))]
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


# --- Face: eyes, nose and mouth join the body, weighted to the head ----------
FACE = {"eye": [], "iris": [], "mouth": [], "nose": []}
EYE_CENTERS = {1: Vector((0.112, -0.53, 0.79)), -1: Vector((-0.112, -0.53, 0.79))}


def add_face():
    bm = bmesh.new()
    bm.from_mesh(body.data)
    deform = bm.verts.layers.deform.verify()
    head_group = body.vertex_groups["head"].index
    jaw_group = body.vertex_groups["jaw"].index if "jaw" in body.vertex_groups else head_group
    first_new = len(bm.verts)

    def tag(kind, mat_index, verts, group=head_group):
        verts = set(verts)
        for f in {f for v in verts for f in v.link_faces}:
            f.material_index = mat_index
            f.smooth = True
        for v in verts:
            v[deform].clear()
            v[deform][group] = 1.0
        FACE[kind].extend(verts)

    def part(kind, mat_index, center, radii, rot=(0, 0, 0), segs=(20, 10), group=head_group):
        tag(kind, mat_index, ellipsoid(bm, center, radii, rot, segs), group)

    for s in (1, -1):
        c = EYE_CENTERS[s]
        side = "L" if s > 0 else "R"
        turn = (0, 0, -s * 0.18)
        part("eye", 1, c, (0.075, 0.026, 0.085), turn, (16, 8))
        part("iris", 2 if side == "L" else 3, c + Vector((s * -0.004, -0.02, -0.005)), (0.05, 0.011, 0.058), turn, (14, 7))
        part("iris", 4, c + Vector((s * -0.004, -0.0275, -0.005)), (0.03, 0.006, 0.036), turn, (12, 6))
        part("eye", 1, c + Vector((s * -0.02, -0.032, 0.02)), (0.014, 0.004, 0.016), turn, (8, 4))
    part("nose", 4, (0, -0.684, 0.7), (0.046, 0.03, 0.032), segs=(12, 6))
    mouth = [(-0.052, -0.653, 0.634), (-0.026, -0.674, 0.617), (0, -0.681, 0.63), (0.026, -0.674, 0.617), (0.052, -0.653, 0.634)]
    tag("mouth", 4, tube(bm, mouth, 0.0085), jaw_group)
    bm.verts.index_update()
    for kind in FACE:
        FACE[kind] = sorted({v.index for v in FACE[kind]})
    bm.to_mesh(body.data)
    bm.free()
    return first_new


for name in ("Eye", "Iris_L", "Iris_R", "Ink"):
    body.data.materials.append(MAT[name])
FACE_START = add_face()

# --- Ears ----------------------------------------------------------------------


def ear_shape(style):
    """One ear's geometry, built on the left side (+X); mirrored for the right."""

    def cone(bm, base, height, radius, tilt, flat=0.42, segs=14):
        geom = bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=radius, radius2=0.004, depth=height)
        m = Matrix.Translation(base) @ Euler(tilt).to_matrix().to_4x4() @ Matrix.Diagonal((1, flat, 1, 1)) @ Matrix.Translation((0, 0, height / 2))
        bmesh.ops.transform(bm, matrix=m, verts=geom["verts"])
        return geom["verts"]

    def fold(verts, pivot_z, angle, axis="X"):
        for v in verts:
            if v.co.z > pivot_z:
                rel = v.co - Vector((v.co.x, v.co.y, pivot_z))
                rel.rotate(Matrix.Rotation(angle, 3, axis))
                v.co = Vector((v.co.x, v.co.y, pivot_z)) + rel

    up = (0, 0.25, -0.32)
    bm = bmesh.new()
    if style == "floppy":
        ellipsoid(bm, (0.268, -0.27, 0.7), (0.045, 0.09, 0.15), (0, 0.22, 0), (16, 8))
    elif style == "hound":
        ellipsoid(bm, (0.287, -0.25, 0.64), (0.048, 0.1, 0.25), (0, 0.18, 0), (16, 8))
    elif style == "pointy":
        cone(bm, (0.17, -0.27, 0.9), 0.21, 0.085, up)
    elif style == "tufted":
        cone(bm, (0.17, -0.27, 0.9), 0.21, 0.085, up)
        cone(bm, (0.218, -0.27, 1.085), 0.06, 0.018, (0, 0.5, -0.32), flat=1)
    elif style == "earTipped":
        verts = cone(bm, (0.17, -0.27, 0.9), 0.21, 0.085, up)
        fold(verts, 1.0, 1.1, "Y")
    elif style == "button":
        verts = cone(bm, (0.17, -0.27, 0.9), 0.19, 0.085, up)
        fold(verts, 0.99, -1.9)
    elif style == "folded":
        verts = cone(bm, (0.17, -0.25, 0.9), 0.16, 0.08, up)
        fold(verts, 0.96, 1.7)
    elif style == "rounded":
        ellipsoid(bm, (0.19, -0.26, 0.96), (0.08, 0.035, 0.08), (0, 0.2, 0), (16, 8))
    return bm


def mirror_into(bm):
    """Adds the right ear: a mirror copy of the left one."""
    dup = bmesh.ops.duplicate(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:])
    verts = [g for g in dup["geom"] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.scale(bm, vec=(-1, 1, 1), verts=verts)
    bmesh.ops.reverse_faces(bm, faces=[g for g in dup["geom"] if isinstance(g, bmesh.types.BMFace)])


ear_objects = []
for i, style in enumerate(EARS):
    bm = ear_shape(style)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    mirror_into(bm)
    mesh = bpy.data.meshes.new(f"Ears_{i}")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = place(bpy.data.objects.new(f"Ears_{i}", mesh), COL["Ears"], MAT["Coat"])
    bind(obj, lambda co: {"ear.L" if co.x > 0 else "ear.R": 1.0})
    ear_objects.append(obj)

# --- Tails ---------------------------------------------------------------------


def tail_path(style):
    r = TAIL_ROOT
    if style == "straight":
        return [r, r + Vector((0, 0.1, 0.1)), r + Vector((0, 0.2, 0.18)), r + Vector((0, 0.29, 0.25))], [0.042, 0.036, 0.028, 0.016]
    if style == "curled":
        pts = [r + Vector((0, 0.11 * math.sin(a), 0.1 + 0.11 * -math.cos(a) + 0.04 * a)) for a in [i * 0.55 for i in range(10)]]
        return pts, [0.042 - i * 0.0028 for i in range(10)]
    if style == "plume":
        return [r, r + Vector((0, 0.06, 0.1)), r + Vector((0, 0.1, 0.2)), r + Vector((0, 0.08, 0.3)), r + Vector((0, 0.02, 0.36))], [0.04, 0.07, 0.08, 0.065, 0.03]
    if style == "bobtail":
        return [r, r + Vector((0, 0.04, 0.03))], [0.05, 0.045]
    if style == "kinked":
        return [r, r + Vector((0, 0.1, 0.1)), r + Vector((0, 0.17, 0.18)), r + Vector((0, 0.13, 0.27))], [0.04, 0.034, 0.028, 0.018]
    if style == "whip":
        return [r, r + Vector((0, 0.13, 0.05)), r + Vector((0, 0.26, 0.04)), r + Vector((0, 0.37, -0.02))], [0.032, 0.024, 0.016, 0.008]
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

# --- Accessories -----------------------------------------------------------------
NECK = Vector((0, -0.27, 0.565))
# The neck leans forward about 18°; the collar sits a little lower in front.
NECK_TILT = Euler((math.radians(25), 0, 0))


def torus(name, center, major, minor, tilt, segs=(36, 10), scale=(1, 1, 1)):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    for i in range(segs[0]):
        a = 2 * math.pi * i / segs[0]
        for j in range(segs[1]):
            b = 2 * math.pi * j / segs[1]
            x = (major + minor * math.cos(b)) * math.cos(a)
            y = (major + minor * math.cos(b)) * math.sin(a)
            z = minor * math.sin(b)
            bm.verts.new((x * scale[0], y * scale[1], z * scale[2]))
    bm.verts.ensure_lookup_table()
    for i in range(segs[0]):
        for j in range(segs[1]):
            a = i * segs[1] + j
            b = ((i + 1) % segs[0]) * segs[1] + j
            c = ((i + 1) % segs[0]) * segs[1] + (j + 1) % segs[1]
            d = i * segs[1] + (j + 1) % segs[1]
            bm.faces.new((bm.verts[a], bm.verts[b], bm.verts[c], bm.verts[d]))
    bmesh.ops.transform(bm, matrix=Matrix.Translation(center) @ tilt.to_matrix().to_4x4(), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    return bpy.data.objects.new(name, mesh)


collar = place(torus("Collar", NECK, 0.142, 0.018, NECK_TILT, (32, 8), (1, 1.08, 1)), COL["Accessories"], MAT["Collar"])
bind(collar, one_bone("neck"))

CHARM_AT = Vector((0, -0.418, 0.468))


def charm(name, build):
    obj = place(plain(name, build), COL["Accessories"], MAT["Charm"])
    bind(obj, one_bone("neck"))
    return obj


charm("Charm_tag", lambda bm: ellipsoid(bm, CHARM_AT, (0.034, 0.008, 0.034), (math.radians(-20), 0, 0), (16, 4)))


def heart(bm):
    for s in (1, -1):
        ellipsoid(bm, CHARM_AT + Vector((s * 0.016, 0, 0.012)), (0.02, 0.008, 0.02), segments=(12, 4))
    geom = bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=0.03, radius2=0.001, depth=0.04)
    m = Matrix.Translation(CHARM_AT + Vector((0, 0, -0.008))) @ Euler((math.pi, 0, math.pi / 4)).to_matrix().to_4x4() @ Matrix.Diagonal((1, 0.27, 1, 1))
    bmesh.ops.transform(bm, matrix=m, verts=geom["verts"])


def star(bm):
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        r = 0.04 if i % 2 == 0 else 0.017
        pts.append(CHARM_AT + Vector((r * math.cos(a), 0, r * math.sin(a))))
    front = [bm.verts.new(p + Vector((0, -0.007, 0))) for p in pts]
    back = [bm.verts.new(p + Vector((0, 0.007, 0))) for p in pts]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    for i in range(10):
        j = (i + 1) % 10
        bm.faces.new((front[i], back[i], back[j], front[j]))


charm("Charm_heart", heart)
charm("Charm_star", star)


def bandana(bm):
    """A scarf: a flat three-sided cone hanging point-down under the collar."""
    geom = bmesh.ops.create_cone(bm, cap_ends=True, segments=3, radius1=0.15, radius2=0.004, depth=0.17)
    m = Matrix.Translation((0, -0.372, 0.43)) @ Euler((math.radians(-162), 0, math.radians(180))).to_matrix().to_4x4() @ Matrix.Diagonal((1, 0.22, 1, 1))
    bmesh.ops.transform(bm, matrix=m, verts=geom["verts"])


band = place(plain("Bandana", bandana), COL["Accessories"], MAT["Bandana"])
bind(band, lambda co: {"neck": 0.5, "chest": 0.5})


def cone_collar(bm):
    """A recovery cone: narrow at the collar, opening forward past the nose."""
    axis = Vector((0, -math.sin(math.radians(60)), math.cos(math.radians(60))))
    geom = bmesh.ops.create_cone(bm, cap_ends=False, segments=32, radius1=0.165, radius2=0.37, depth=0.5)
    m = Matrix.Translation(NECK + axis * 0.25) @ Euler((math.radians(60), 0, 0)).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=m, verts=geom["verts"])
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.006)


cone = place(plain("RecoveryCone", cone_collar), COL["Accessories"], MAT["Cone"])
bind(cone, one_bone("neck"))

# --- Bandages and tap areas, one per body region ----------------------------------
REGION_BONE = {
    "head": "head", "eyes": "head", "ears": "head", "mouth": "head",
    "chest": "chest", "belly": "spine", "back": "spine", "tail": "tail1",
    "front_left_leg": "leg_front_lower.L", "front_right_leg": "leg_front_lower.R",
    "back_left_leg": "leg_back_lower.L", "back_right_leg": "leg_back_lower.R",
}


def bandage(region):
    if region.endswith("leg"):
        x, y = LEGS[region]
        return torus(f"Bandage_{region}", Vector((x, y - 0.003, 0.15)), 0.064, 0.016, Euler((0, 0, 0)), (24, 8))
    if region == "tail":
        return torus("Bandage_tail", TAIL_ROOT + Vector((0, 0.04, 0.04)), 0.046, 0.013, Euler((math.radians(-40), 0, 0)), (20, 6))
    if region == "belly":
        return torus("Bandage_belly", Vector((0, 0.05, 0.36)), 0.2, 0.025, Euler((math.radians(90), 0, 0)), (32, 6), (1.04, 1, 0.98))
    if region == "head":
        return torus("Bandage_head", HEAD + Vector((0, 0.02, 0.07)), 0.275, 0.022, Euler((math.radians(-14), 0, 0)), (32, 6), (1.0, 0.93, 1))
    patches = {
        "eyes": (EYE_CENTERS[1] + Vector((0, -0.045, 0)), (0.095, 0.014, 0.1), (0, 0, -0.18)),
        "ears": (Vector((0.2, -0.24, 0.93)), (0.06, 0.05, 0.016), (0.5, 0.55, 0)),
        "mouth": (Vector((0.075, -0.63, 0.66)), (0.05, 0.014, 0.024), (0, 0, -0.6)),
        "chest": (Vector((0.07, -0.335, 0.42)), (0.06, 0.016, 0.028), (0.4, 0, 0.2)),
        "back": (Vector((0.05, 0.05, 0.545)), (0.07, 0.04, 0.012), (0, 0.15, 0.4)),
    }
    center, radii, rot = patches[region]
    return plain(f"Bandage_{region}", lambda bm: ellipsoid(bm, center, radii, rot, (20, 8)))


for region in REGIONS:
    obj = place(bandage(region), COL["Bandages"], MAT["Bandage"])
    bind(obj, one_bone(REGION_BONE[region]))

HITS = {
    "head": (HEAD + Vector((0, 0.03, 0.04)), (0.3, 0.27, 0.25)),
    "eyes": (Vector((0, -0.57, 0.79)), (0.21, 0.06, 0.08)),
    "ears": (Vector((0, -0.27, 0.86)), (0.36, 0.13, 0.17)),
    "mouth": (MUZZLE + Vector((0, -0.04, -0.01)), (0.14, 0.12, 0.1)),
    "chest": (Vector((0, -0.3, 0.42)), (0.17, 0.1, 0.15)),
    "belly": (Vector((0, 0.04, 0.24)), (0.17, 0.25, 0.08)),
    "back": (Vector((0, 0.05, 0.46)), (0.2, 0.3, 0.1)),
    "tail": (TAIL_ROOT + Vector((0, 0.16, 0.12)), (0.12, 0.2, 0.2)),
}
for region, (x, y) in LEGS.items():
    HITS[region] = (Vector((x, y, 0.15)), (0.075, 0.09, 0.16))
for region in REGIONS:
    center, radii = HITS[region]
    obj = place(plain(f"Hit_{region}", lambda bm, c=center, r=radii: ellipsoid(bm, c, r, segments=(12, 6))), COL["Hits"], MAT["Hit"])
    bind(obj, one_bone(REGION_BONE[region]))
    obj.display_type = "WIRE"
    obj.hide_render = True

# --- Shape keys ------------------------------------------------------------------
# Every key is a function of position, applied to every mesh, so ears,
# tails, accessories, bandages and tap areas move with the body. Coat keys
# only touch coat surfaces; face keys only the eyes, nose and mouth.


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def falloff(co, center, radius):
    d = (co - Vector(center)).length
    return max(0.0, 1 - d / radius) ** 2


def torso(co):
    """1 for the torso and legs, fading to 0 across the neck."""
    return smooth(0.6, 0.48, co.z)


def scale_torso(kx, ky):
    def f(co, n):
        w = torso(co)
        return Vector((co.x * (1 + (kx - 1) * w), 0.03 + (co.y - 0.03) * (1 + (ky - 1) * w), co.z))

    return f


def compose(*fs):
    def f(co, n):
        for g in fs:
            co = g(co, n)
        return co

    return f


def legs(k):
    """Legs at k times their length; everything above them follows."""

    def f(co, n):
        z = co.z * k if co.z < 0.29 else co.z + 0.29 * (k - 1)
        return Vector((co.x, co.y, z))

    return f


def short_legs(co, n):
    """Legs at 55% of their length; everything above them drops to meet them."""
    z = co.z * 0.55 if co.z < 0.29 else co.z - 0.29 * 0.45
    return Vector((co.x, co.y, z))


def muzzle(move=Vector(), sx=1.0):
    def f(co, n):
        w = falloff(co, MUZZLE + Vector((0, -0.05, 0)), 0.2) if co.y < -0.42 else 0.0
        return Vector((co.x * (1 + (sx - 1) * w), co.y, co.z)) + move * w

    return f


def bearded(co, n):
    w = falloff(co, MUZZLE + Vector((0, -0.04, -0.07)), 0.16) if co.y < -0.45 else 0.0
    return co + Vector((0, -0.015, -0.05)) * w + n * 0.02 * w


def fluff(amount, freq, spiky=0.0):
    def f(co, n):
        k = noise.noise(co * freq)
        bump = amount * (0.55 + 0.45 * k)
        if spiky:
            bump += spiky * max(0.0, noise.noise(co * freq * 3.1))
        return co + n * bump

    return f


def eye_squash(amount, from_top=False, from_bottom=False):
    def f(co, n):
        s = 1 if co.x > 0 else -1
        c = EYE_CENTERS[s]
        dz = co.z - c.z
        if from_top and dz > 0:
            dz *= 1 - amount
        elif from_bottom and dz < 0:
            dz *= 1 - amount
        elif not from_top and not from_bottom:
            dz *= 1 - amount
        return Vector((co.x, co.y, c.z + dz))

    return f


def mouth_corners(dz):
    def f(co, n):
        return co + Vector((0, 0, dz * smooth(0.0, 0.05, abs(co.x))))

    return f


def brows_up(co, n):
    w = 0.0
    for s in (1, -1):
        w = max(w, falloff(co, EYE_CENTERS[s] + Vector((-s * 0.02, -0.02, 0.1)), 0.09))
    return co + Vector((0, 0, 0.03 * w))


BODY_KEYS = {
    "build_small": compose(scale_torso(0.82, 0.84), legs(0.82)),
    "build_large": compose(scale_torso(1.24, 1.18), legs(1.18)),
    "figure_stocky": scale_torso(1.38, 0.95),
    "figure_slender": compose(scale_torso(0.74, 1.1), legs(1.1)),
    "figure_shortLegs": short_legs,
    "muzzle_snub": muzzle(Vector((0, 0.1, 0.008))),
    "muzzle_long": muzzle(Vector((0, -0.13, -0.02))),
    "muzzle_broad": muzzle(sx=1.55),
    "muzzle_bearded": bearded,
}
COAT_KEYS = {
    "coat_fluffy": fluff(0.024, 8),
    "coat_curly": fluff(0.014, 24),
    "coat_wire": fluff(0.006, 16, spiky=0.022),
}
FACE_KEYS = {
    "face_happy": {"eye": eye_squash(0.55, from_bottom=True), "iris": eye_squash(0.55, from_bottom=True), "mouth": mouth_corners(0.024)},
    "face_worried": {"eye": eye_squash(0.22, from_top=True), "iris": eye_squash(0.22, from_top=True), "mouth": mouth_corners(-0.02), "brow": brows_up},
    "face_unwell": {"eye": eye_squash(0.58, from_top=True), "iris": eye_squash(0.58, from_top=True), "mouth": mouth_corners(-0.012)},
    "blink": {"eye": eye_squash(0.93), "iris": eye_squash(0.93)},
}
SHAPE_ORDER = list(BODY_KEYS) + list(COAT_KEYS) + list(FACE_KEYS)


def add_keys(obj, coat=False, face=None, every_key=False):
    mesh = obj.data
    mesh.update()
    base = [v.co.copy() for v in mesh.vertices]
    normals = [v.normal.copy() for v in mesh.vertices]
    obj.shape_key_add(name="Basis", from_mix=False)
    coat_set = set(range(COAT_VERTS)) if face else None
    for name in SHAPE_ORDER:
        key = obj.shape_key_add(name=name, from_mix=False)
        for i, co in enumerate(base):
            if name in BODY_KEYS:
                p = BODY_KEYS[name](co.copy(), normals[i])
            elif name in COAT_KEYS:
                is_coat = coat and (coat_set is None or i in coat_set)
                p = COAT_KEYS[name](co.copy(), normals[i]) if is_coat else co
            else:
                p = co
                if face is not None:
                    for part, fn in FACE_KEYS[name].items():
                        if part == "brow":
                            if i < COAT_VERTS:
                                p = fn(p.copy(), normals[i])
                        elif i in face.get(part, ()):
                            p = fn(p.copy(), normals[i])
            # Movements under 0.3 mm are invisible; zero lets the export
            # store the key sparsely.
            key.data[i].co = p if (p - co).length >= 0.0003 else co
        # The contract needs every key on the body, ears and tails; other
        # meshes keep only the keys that move them, which keeps the file small.
        if not every_key and max((key.data[i].co - base[i]).length for i in range(len(base))) < 1e-6:
            obj.shape_key_remove(key)
    if not every_key and len(mesh.shape_keys.key_blocks) == 1:
        obj.shape_key_clear()


FACE_SETS = {"eye": set(FACE["eye"]), "iris": set(FACE["iris"]), "mouth": set(FACE["mouth"])}
add_keys(body, coat=True, face=FACE_SETS, every_key=True)
for obj in ear_objects + tail_objects:
    add_keys(obj, coat=True, every_key=True)
for col in ("Accessories", "Bandages", "Hits"):
    for obj in COL[col].objects:
        add_keys(obj)

# --- Coat patterns and markings, per vertex ---------------------------------------
# Values: 0 coat, 0.5 second colour, 1 accent. See the contract.


def n(co, f, seed=0.0):
    return noise.noise(co * f + Vector((seed, seed * 1.7, seed * 0.3)))


def soft(x, edge, width=0.08):
    return smooth(edge - width, edge + width, x)


def region_points(co):
    return {
        "belly": soft(-co.z, -0.3, 0.05) * smooth(-0.35, -0.1, -abs(co.x) * 1.5 - 0.0),
        "chest": falloff(co, (0, -0.36, 0.4), 0.2),
        "muzzle": falloff(co, MUZZLE + Vector((0, -0.04, 0)), 0.18) if co.y < -0.45 else 0.0,
        "paws": smooth(0.14, 0.09, co.z),
        "ears": smooth(0.86, 0.9, co.z) * smooth(0.12, 0.17, abs(co.x)) if co.z > 0.84 else 0.0,
        "tail": smooth(0.28, 0.33, co.y) * smooth(0.38, 0.42, co.z),
        "back": smooth(0.42, 0.5, co.z) * smooth(0.3, 0.1, abs(co.y - 0.04)) * (1.0 if co.z < 0.6 else 0.0),
    }


def patterns(co, part):
    r = region_points(co)
    ears = 1.0 if part == "ears" else r["ears"]
    tail = 1.0 if part == "tail" else r["tail"]
    stripes = math.sin(co.y * 26 + n(co, 3.5) * 1.8) * 0.5 + 0.5
    face_band = 1.0 if co.z > 0.62 else 0.0
    v = {
        "patches": 0.5 * soft(n(co, 3.6, 1.3), 0.12, 0.16),
        "tabby": 0.5 * soft(stripes, 0.68, 0.2) * (1 - soft(r["belly"], 0.5)),
        "brindle": 0.5 * soft(math.sin(co.y * 40 + n(co, 4, 2) * 3) * 0.5 + 0.5, 0.68, 0.18) * (1 - soft(r["belly"], 0.5)),
        "merle": max(0.5 * soft(n(co, 5, 3), 0.2, 0.14), 1.0 * soft(n(co, 9, 4), 0.42, 0.12)),
        "tuxedo": 0.5 * max(soft(r["chest"], 0.25), soft(r["belly"], 0.5), r["paws"], soft(r["muzzle"], 0.35)),
        "pointed": 0.5 * max(soft(r["muzzle"], 0.15), ears, tail, r["paws"]),
        "calico": max(0.5 * soft(n(co, 3.4, 5), 0.15, 0.14), 1.0 * soft(n(co, 3.8, 9), 0.25, 0.14)),
        "saddle": 0.5 * r["back"],
        "spotted": 0.5 * soft(n(co, 8, 6), 0.4, 0.12),
        "mask": 0.5 * max(smooth(0.78, 0.84, co.z) * face_band * (1 - soft(r["muzzle"], 0.1)), ears, r["back"], tail),
        "custom": max(1.0 * soft(math.sin(co.y * 14 + co.z * 6) * 0.5 + 0.5, 0.84, 0.12) * (1 - soft(r["belly"], 0.5)), 0.5 * r["paws"]),
    }
    return [min(1.0, max(0.0, v[name])) for name in
            ("patches", "tabby", "brindle", "merle", "tuxedo", "pointed", "calico", "saddle", "spotted", "mask", "custom")]


def markings(co):
    brow = 0.0
    for s in (1, -1):
        brow = max(brow, falloff(co, EYE_CENTERS[s] + Vector((-s * 0.02, -0.03, 0.105)), 0.045) * 1.6)
    blaze = smooth(0.05, 0.02, abs(co.x)) * smooth(0.6, 0.66, co.z) * (1.0 if co.y < -0.3 else 0.0)
    return [
        min(1.0, brow),
        min(1.0, falloff(co, MUZZLE + Vector((0, -0.05, 0)), 0.17) * 1.8 if co.y < -0.45 else 0.0),
        blaze,
        smooth(0.13, 0.09, co.z),
    ]


def add_coat_values(obj, part, coat_count=None):
    mesh = obj.data
    layers = [mesh.color_attributes.new(f"_PATTERNS{k}", "FLOAT_COLOR", "POINT") for k in range(3)]
    marks = mesh.color_attributes.new("_MARKINGS", "FLOAT_COLOR", "POINT")
    for i, v in enumerate(mesh.vertices):
        if coat_count is not None and i >= coat_count:
            values, mk = [0.0] * 12, [0.0] * 4
        else:
            values = patterns(v.co, part) + [0.0]
            mk = markings(v.co)
        for k in range(3):
            layers[k].data[i].color = values[k * 4 : k * 4 + 4]
        marks.data[i].color = mk


add_coat_values(body, "body", COAT_VERTS)
for obj in ear_objects:
    add_coat_values(obj, "ears")
for obj in tail_objects:
    add_coat_values(obj, "tail")

# --- Animation clips ----------------------------------------------------------------
# Rotations are in each bone's own axes: X bends a bone forward and back
# (for the upright head and neck, +X looks down, -X looks up),
# Z swings it side to side, Y twists it (for the upright head, Y turns it
# left and right).
for pb in rig.pose.bones:
    pb.rotation_mode = "XYZ"
rig.animation_data_create()
LAYER = {"head", "neck", "chest", "jaw", "ear.L", "ear.R", "tail1", "tail2", "tail3", "tail4"}


def reset_pose():
    for pb in rig.pose.bones:
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)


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
            rot, loc = pose.get(bname, ((0, 0, 0), None))
            pb.rotation_euler = rot
            pb.keyframe_insert("rotation_euler", frame=f + 1)
            if bname == "root" or loc is not None:
                pb.location = loc or (0, 0, 0)
                pb.keyframe_insert("location", frame=f + 1)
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
    "root": ((0, 0, 0), (0, 0, -0.035)),
    "hips": r(x=-0.62), "spine": r(x=0.12), "chest": r(x=0.18), "neck": r(x=0.1), "head": r(x=0.2),
    "leg_back_upper.L": r(x=-0.95), "leg_back_upper.R": r(x=-0.95),
    "leg_back_lower.L": r(x=1.55), "leg_back_lower.R": r(x=1.55),
    "paw_back.L": r(x=-0.6), "paw_back.R": r(x=-0.6),
    "leg_front_upper.L": r(x=0.45), "leg_front_upper.R": r(x=0.45),
    "leg_front_lower.L": r(x=-0.05), "leg_front_lower.R": r(x=-0.05),
}
LIE = {
    "root": ((0, 0, 0), (0, 0, -0.15)),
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


def breath(t, amount=0.025, cycles=1):
    return {"chest": r(x=amount * wave(t, cycles))}


def loop_frames(seconds):
    return list(range(0, int(seconds * 24) + 1, 2))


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
    legs = {}
    for name, phase in (("leg_front_upper.L", 0), ("leg_back_upper.R", 0), ("leg_front_upper.R", 0.5), ("leg_back_upper.L", 0.5)):
        legs[name] = r(x=swing * wave(t, cycles, phase))
        lower = name.replace("upper", "lower")
        legs[lower] = r(x=swing * 0.8 * max(0.0, wave(t, cycles, phase + 0.25)) * (1 if "back" in name else -1))
    return merge(legs, {"root": ((0, 0, 0), (0, 0, bounce * abs(wave(t, cycles * 2))))}, tail_pose(0.25, cycles, 0.15, t),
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
    "bones": len(arm.bones),
    "clips": len(bpy.data.actions),
})
