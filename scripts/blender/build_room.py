"""Builds a 3D room as a .blend file: the pet's home, in the same flat toon
look as the pets.

    blender --background --factory-startup --python scripts/blender/build_room.py -- living-room art/blender/living-room.blend

It refuses to overwrite an existing file (hand edits live there); pass
--force as the last argument to rebuild from scratch.

Units are metres, Blender's Z up; the pet stands at the origin facing -Y,
toward the camera. Every material is named after the design token that
colours it in the app (`Wall` is `--color-wall`), and the window's sky,
sun and rooftops are recoloured for the time of day. Empties named
`Spot_*` mark where the pet may stand, sit and lie; `Cam_phone` and
`Cam_desktop` frame the room for each layout; `Tap_*` are the furniture
an owner can tap (the drawer, the scrapbook, the first-aid box).
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ARGS = sys.argv[sys.argv.index("--") + 1 :]
ROOM, OUT = ARGS[0], os.path.abspath(ARGS[1])
FORCE = "--force" in ARGS
ROOM_NAMES = ("living-room", "clinic-corner", "scrapbook-nook", "entryway", "backyard")
if ROOM not in ROOM_NAMES:
    sys.exit(f"build_room.py: no room called {ROOM!r}; build one of {', '.join(ROOM_NAMES)}")
if os.path.exists(OUT) and not FORCE:
    sys.exit(f"build_room.py: {OUT} exists; it may hold hand edits. Pass --force to rebuild it.")

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
V = Vector

# --- Materials, one per design token ----------------------------------------------
# Preview colours are the tokens' day values; the app sets them from the
# tokens and the time of day.
TOKENS = {
    "Wall": "F3E2CC", "WallLight": "F8E9D5", "Ceiling": "F8E9D5", "Floor": "E6C69D", "Planks": "D6B183",
    "Wood": "A8744A", "WoodDark": "8E5F3C", "Leaf": "5C8A4E", "LeafDark": "4F7B43",
    "LeafLight": "7FB069", "Trunk": "5A3B2A", "Rooftop": "B9706A", "Sun": "FFF3CC",
    "Sky1": "CDE8F6", "Sky2": "DDEFF8", "Sky3": "EDF6F4", "Sky4": "FFF0C9",
    "Banig": "EFC57E", "BanigShade": "E2A06C", "BanigWeave": "B98AD9", "BanigRim": "C47A4E",
    "Pot": "D9825E", "PotRim": "C46F4E", "Cushion": "EFE9FF", "CushionRim": "B98AD9",
    "Ball": "FFC21A", "Bone": "F7F5FB", "Fan": "1EAEF0", "FanDark": "1490CB",
    "Paper": "FFFFFF", "Photo": "FFE3A3", "Kit": "F7F5FB", "Cross": "7A4FF0",
    "Book": "FF8A3D", "BookPages": "FFF3CC", "Mango": "FFC21A", "Calamansi": "58C322",
    "SkyTint": "DDF3FF", "Cloud": "F7F5FB", "UbeTint": "EFE9FF", "Line": "E5E1EE", "Sky": "1EAEF0",
    "MangoTint": "FFF3CC", "PapayaTint": "FFE9D9", "CalamansiTint": "E3F8D4",
}


def srgb(hexcode):
    def lin(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return tuple(lin(int(hexcode[i : i + 2], 16)) for i in (0, 2, 4))


MAT = {}
for name, hexcode in TOKENS.items():
    mat = bpy.data.materials.new(name)
    if mat.node_tree is None:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*srgb(hexcode), 1)
    bsdf.inputs["Roughness"].default_value = 1.0
    mat.diffuse_color = (*srgb(hexcode), 1)
    MAT[name] = mat


def collection(name):
    col = bpy.data.collections.new(name)
    scene.collection.children.link(col)
    return col


COL = {name: collection(name) for name in ("Room", "Sky", "Furniture", "Tap", "Markers")}

# --- Geometry helpers ------------------------------------------------------------------


def mesh_object(name, build, col, mats, smooth=True):
    """A mesh built by build(bm) with the given materials (face material
    indices set by build)."""
    bm = bmesh.new()
    build(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = smooth
    obj = bpy.data.objects.new(name, mesh)
    col.objects.link(obj)
    for m in mats:
        mesh.materials.append(MAT[m])
    return obj


def box(bm, center, size, mat=0, bevel=0.02, rot=(0, 0, 0)):
    """A box with softly bevelled edges, for the toon look."""
    geom = bmesh.ops.create_cube(bm, size=1)
    verts = geom["verts"]
    m = Matrix.Translation(center) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1))
    bmesh.ops.transform(bm, matrix=m, verts=verts)
    if bevel:
        edges = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=2, profile=0.5, affect="EDGES")
    return verts


def cylinder(bm, center, radius, depth, segments=24, rot=(0, 0, 0), radius2=None):
    geom = bmesh.ops.create_cone(bm, cap_ends=True, segments=segments, radius1=radius, radius2=radius if radius2 is None else radius2, depth=depth)
    m = Matrix.Translation(center) @ Euler(rot).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=m, verts=geom["verts"])
    return geom["verts"]


def sphere(bm, center, radii, segments=(16, 8), rot=(0, 0, 0)):
    geom = bmesh.ops.create_uvsphere(bm, u_segments=segments[0], v_segments=segments[1], radius=1)
    m = Matrix.Translation(center) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*radii, 1))
    bmesh.ops.transform(bm, matrix=m, verts=geom["verts"])
    return geom["verts"]


def torus(bm, center, major, minor, segs=(32, 10), scale=(1, 1, 1), rot=(0, 0, 0)):
    """A ring lying flat (in x and y); `rot` turns it, e.g. upright."""
    turn = Euler(rot).to_matrix()
    rows = []
    for i in range(segs[0]):
        a = 2 * math.pi * i / segs[0]
        row = []
        for j in range(segs[1]):
            b = 2 * math.pi * j / segs[1]
            x = (major + minor * math.cos(b)) * math.cos(a) * scale[0]
            y = (major + minor * math.cos(b)) * math.sin(a) * scale[1]
            z = minor * math.sin(b) * scale[2]
            row.append(bm.verts.new(V(center) + turn @ V((x, y, z))))
        rows.append(row)
    for i in range(segs[0]):
        for j in range(segs[1]):
            a, b = rows[i], rows[(i + 1) % segs[0]]
            bm.faces.new((a[j], b[j], b[(j + 1) % segs[1]], a[(j + 1) % segs[1]]))


def sprout(parts, soil, soil_radius, leaf_z, ring, size, mats=("LeafLight", "Leaf")):
    """A potted plant's soil and leaves: five leaves round the pot, each on
    a stem from the soil to its inner end, so no leaf floats. `parts` needs
    the "Trunk" (soil) and "LeafDark" (stems) materials too."""
    parts.add("Trunk", cylinder, soil, soil_radius, 0.01, 20)
    for i, a in enumerate((0, 1.3, 2.6, 3.9, 5.2)):
        rot = (0.5 * math.sin(a), 0.6, a)
        centre = V((soil.x + ring * math.cos(a), soil.y + ring * math.sin(a), leaf_z))
        parts.add(mats[i % 2], sphere, centre, size, (10, 5), rot=rot)
        base = centre + Euler(rot).to_matrix() @ V((-0.78 * size[0], 0, 0))
        start = V(soil) + V((0.2 * ring * math.cos(a), 0.2 * ring * math.sin(a), 0))
        d = base - start
        parts.add("LeafDark", cylinder, (start + base) / 2, 0.008, d.length + 0.015, 6, d.to_track_quat("Z", "Y").to_euler())


class Parts:
    """Builds one mesh from several parts, each with its own material."""

    def __init__(self, mats):
        self.mats = mats
        self.steps = []

    def add(self, mat, fn, *args, **kwargs):
        self.steps.append((self.mats.index(mat), fn, args, kwargs))
        return self

    def build(self, bm):
        for index, fn, args, kwargs in self.steps:
            # By identity, not position: bevelling frees faces whose slots
            # later parts reuse, so new faces aren't all at the end.
            old = set(bm.faces)
            fn(bm, *args, **kwargs)
            for f in bm.faces:
                if f not in old:
                    f.material_index = index


def make(name, col, parts, smooth=True):
    return mesh_object(name, parts.build, col, parts.mats, smooth)


# --- Markers: where the pet goes, and the cameras ------------------------------------------


def marker(name, location, facing=0.0):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_type = "SINGLE_ARROW"
    obj.empty_display_size = 0.3
    obj.location = location
    # The arrow points the way the pet faces: -Y by default, turned by facing.
    obj.rotation_euler = (math.pi / 2, 0, facing + math.pi)
    COL["Markers"].objects.link(obj)


def camera(name, location, target, lens):
    cam = bpy.data.cameras.new(name)
    cam.lens = lens
    cam.sensor_fit = "VERTICAL"
    obj = bpy.data.objects.new(name, cam)
    obj.location = location
    obj.rotation_euler = (V(target) - V(location)).to_track_quat("-Z", "Y").to_euler()
    COL["Markers"].objects.link(obj)
    return obj


# --- The living room (Home) ----------------------------------------------------------


def build_living_room():
    """Home: the pet's living room, with the capiz window onto Manila's
    sky, the banig mat, the bed and the furniture an owner can tap."""
    # --- The room's shell --------------------------------------------------------------------
    # A stage-like corner: back wall, two side walls and a plank floor. The
    # room is 4.4 m wide, 3 m deep and 2.7 m tall; the pet (about 1 m) stands
    # at the middle.
    W, D, H = 4.4, 3.0, 2.7
    BACK = 1.3  # the back wall's front face, in y
    FRONT = BACK - D
    WIN = V((-0.75, BACK, 1.55))  # the window's centre on the back wall
    WIN_W, WIN_H = 1.3, 1.15
    T = 0.14  # wall thickness

    floor = Parts(["Floor", "Planks", "WoodDark"])
    plank = 0.24
    # The planks run on toward the camera past the walls, so the floor never
    # ends inside the picture.
    REACH = 2.6
    for i, x in enumerate([-W / 2 + plank * (k + 0.5) for k in range(int(W / plank) + 1)]):
        floor.add("Floor" if i % 2 == 0 else "Planks", box, (x, (BACK + FRONT - REACH) / 2, -0.05), (plank - 0.004, D + REACH, 0.1), bevel=0)
    make("Floor", COL["Room"], floor, smooth=False)


    def wall_with_window(bm):
        # The back wall around the window opening: four boxes.
        y = BACK + T / 2
        left, right = WIN.x - WIN_W / 2, WIN.x + WIN_W / 2
        bottom, top = WIN.z - WIN_H / 2, WIN.z + WIN_H / 2
        box(bm, ((-W / 2 + left) / 2, y, H / 2), (left + W / 2, T, H), bevel=0)
        box(bm, ((right + W / 2) / 2, y, H / 2), (W / 2 - right, T, H), bevel=0)
        box(bm, (WIN.x, y, bottom / 2), (WIN_W, T, bottom), bevel=0)
        box(bm, (WIN.x, y, (top + H) / 2), (WIN_W, T, H - top), bevel=0)


    walls = Parts(["Wall", "WallLight", "Wood", "Ceiling"])
    walls.add("Wall", wall_with_window)
    for s in (1, -1):
        walls.add("WallLight", box, (s * (W / 2 + T / 2), (BACK + FRONT) / 2 + T / 2, H / 2), (T, D + T, H), bevel=0)
    # Baseboards along the three walls.
    walls.add("Wood", box, (0, BACK - 0.015, 0.06), (W, 0.03, 0.12), bevel=0.008)
    for s in (1, -1):
        walls.add("Wood", box, (s * (W / 2 - 0.015), (BACK + FRONT) / 2, 0.06), (0.03, D, 0.12), bevel=0.008)
    # The ceiling is unlit: lit from above it would sit in the shadow band.
    walls.add("Ceiling", box, (0, (BACK + FRONT) / 2, H + T / 2), (W + 2 * T, D + T, T), bevel=0)
    make("Walls", COL["Room"], walls, smooth=False)

    # --- The capiz window and Manila's sky --------------------------------------------------
    window = Parts(["Wood", "WoodDark"])
    fw = 0.08
    for (x, z, sx, sz) in (
        (WIN.x, WIN.z + WIN_H / 2 + fw / 2, WIN_W + 2 * fw, fw),
        (WIN.x, WIN.z - WIN_H / 2 - fw / 2, WIN_W + 2 * fw + 0.12, fw * 1.4),
        (WIN.x - WIN_W / 2 - fw / 2, WIN.z, fw, WIN_H),
        (WIN.x + WIN_W / 2 + fw / 2, WIN.z, fw, WIN_H),
    ):
        window.add("Wood", box, (x, BACK - 0.03, z), (sx, 0.1, sz), bevel=0.012)
    # The capiz grid: thin muntins in a 4 × 3 pattern, shutters folded open.
    for k in range(1, 4):
        window.add("WoodDark", box, (WIN.x - WIN_W / 2 + WIN_W * k / 4, BACK + 0.02, WIN.z), (0.025, 0.03, WIN_H), bevel=0)
    for k in range(1, 3):
        window.add("WoodDark", box, (WIN.x, BACK + 0.02, WIN.z - WIN_H / 2 + WIN_H * k / 3), (WIN_W, 0.03, 0.025), bevel=0)
    make("Window", COL["Room"], window, smooth=False)

    # The sky behind the window: four flat bands, the sun (the moon at night),
    # rooftops and a mango tree. Recoloured for the time of day.
    SKY_Y = BACK + 0.9
    sky = Parts(["Sky1", "Sky2", "Sky3", "Sky4", "Sun", "Rooftop", "Leaf", "Trunk"])
    band_h = 0.55
    for k in range(4):
        sky.add(f"Sky{k + 1}", box, (WIN.x, SKY_Y, WIN.z + 0.9 - band_h * (k + 0.5)), (3.2, 0.02, band_h), bevel=0)
    sky.add("Sun", cylinder, (WIN.x + 0.35, SKY_Y - 0.03, WIN.z + 0.3), 0.17, 0.01, 32, (math.pi / 2, 0, 0))
    for i, (x, w, h) in enumerate(((-1.2, 0.5, 0.42), (-0.7, 0.45, 0.55), (-0.25, 0.55, 0.38), (0.2, 0.5, 0.48))):
        sky.add("Rooftop", box, (WIN.x + x + 0.4, SKY_Y - 0.06, WIN.z - 0.55 + h / 2), (w, 0.04, h), bevel=0)
        sky.add("Rooftop", box, (WIN.x + x + 0.4, SKY_Y - 0.06, WIN.z - 0.55 + h + 0.05), (w * 0.72, 0.04, 0.1), bevel=0, rot=(0, 0, 0))
    sky.add("Trunk", box, (WIN.x - 0.35, SKY_Y - 0.1, WIN.z - 0.35), (0.07, 0.04, 0.5), bevel=0)
    for (dx, dz, r) in ((-0.35, 0.05, 0.24), (-0.55, -0.05, 0.17), (-0.15, -0.03, 0.18)):
        sky.add("Leaf", sphere, (WIN.x + dx, SKY_Y - 0.12, WIN.z + dz), (r, 0.03, r * 0.85), (14, 6))
    make("Sky", COL["Sky"], sky, smooth=False)

    # --- Furniture --------------------------------------------------------------------------
    # The banig mat where the pet stands: a woven mat with a purple weave and
    # a rim, lying flat on the floor.
    mat_parts = Parts(["Banig", "BanigShade", "BanigWeave", "BanigRim"])
    MW, MD = 1.9, 1.25
    mat_parts.add("BanigRim", box, (0, 0.0, 0.006), (MW, MD, 0.012), bevel=0.004)
    stripes = 9
    for k in range(stripes):
        x = -MW / 2 + 0.09 + (MW - 0.18) * (k + 0.5) / stripes
        mat_parts.add("Banig" if k % 2 == 0 else "BanigShade", box, (x, 0.0, 0.0135), ((MW - 0.18) / stripes, MD - 0.18, 0.004), bevel=0)
    for z in (-0.3, 0.3):
        mat_parts.add("BanigWeave", box, (0, z, 0.0165), (MW - 0.18, 0.06, 0.003), bevel=0)
    make("Mat", COL["Furniture"], mat_parts, smooth=False)

    # The pet bed: a round cushion with a soft rim, to the right.
    BED = V((1.35, 0.35, 0))
    bed = Parts(["Cushion", "CushionRim"])
    bed.add("CushionRim", torus, BED + V((0, 0, 0.14)), 0.46, 0.13, (36, 12), (1, 1, 1.1))
    bed.add("Cushion", cylinder, BED + V((0, 0, 0.07)), 0.47, 0.12, 36)
    make("Bed", COL["Furniture"], bed)

    # The aparador against the back wall, in the corner left of the window: a
    # low cabinet with three drawers (tap it for Records), with the scrapbook
    # on top (tap it for the Journal).
    CAB = V((-1.8, BACK - 0.26, 0))
    cab = Parts(["Wood", "WoodDark", "Mango"])
    cab.add("Wood", box, CAB + V((0, 0, 0.5)), (0.7, 0.5, 1.0), bevel=0.025)
    for k in range(3):
        z = 0.2 + 0.3 * k
        cab.add("WoodDark", box, CAB + V((0, -0.25, z)), (0.6, 0.03, 0.24), bevel=0.012)
        cab.add("Mango", sphere, CAB + V((0, -0.275, z)), (0.03, 0.02, 0.03), (10, 5))
    for s in (1, -1):
        cab.add("WoodDark", box, CAB + V((s * 0.28, -0.1, 0.03)), (0.07, 0.07, 0.06), bevel=0.01)
    make("Tap_records", COL["Tap"], cab)

    book = Parts(["Book", "BookPages", "Mango"])
    book.add("Book", box, CAB + V((-0.13, -0.02, 1.04)), (0.42, 0.32, 0.07), bevel=0.012, rot=(0, 0, 0.12))
    book.add("BookPages", box, CAB + V((-0.11, -0.02, 1.04)), (0.38, 0.3, 0.05), bevel=0.004, rot=(0, 0, 0.12))
    # A ribbon bookmark lying out of the pages, over the cabinet's top.
    book.add("Mango", box, CAB + V((-0.15, 0, 0)) + Euler((0, 0, 0.12)).to_matrix() @ V((0.1, -0.2, 0)) + V((0, 0, 1.004)), (0.035, 0.1, 0.004), bevel=0, rot=(0, 0, 0.12))
    make("Tap_journal", COL["Tap"], book)

    # The first-aid box on the floor beside the bed (tap it to start a Check):
    # a soft box with an ube cross, never red (red is for emergencies).
    KIT = V((0.75, -0.55, 0))
    kit = Parts(["Kit", "Cross", "WoodDark"])
    kit.add("Kit", box, KIT + V((0, 0, 0.13)), (0.42, 0.28, 0.26), bevel=0.04, rot=(0, 0, -0.35))
    kit.add("WoodDark", box, KIT + V((0, 0, 0.29)), (0.18, 0.05, 0.04), bevel=0.012, rot=(0, 0, -0.35))
    for size in ((0.16, 0.012, 0.05), (0.05, 0.012, 0.16)):
        kit.add("Cross", box, KIT + V((-0.05, -0.14, 0.13)) , size, bevel=0.006, rot=(0, 0, -0.35))
    make("Tap_check", COL["Tap"], kit)

    # The wall shelf, right of the window: the photo frame (the newest journal
    # photo later) and a small plant; room for keepsakes.
    SHELF = V((1.0, BACK - 0.15, 1.35))
    shelf = Parts(["Wood", "WoodDark"])
    shelf.add("Wood", box, SHELF, (1.2, 0.3, 0.05), bevel=0.012)
    for s in (1, -1):
        shelf.add("WoodDark", box, SHELF + V((s * 0.45, 0.08, -0.1)), (0.04, 0.12, 0.18), bevel=0.008)
    make("Shelf", COL["Furniture"], shelf)

    frame = Parts(["Wood", "Photo", "Paper"])
    frame.add("Wood", box, SHELF + V((-0.25, 0.02, 0.22)), (0.34, 0.04, 0.4), bevel=0.012, rot=(-0.12, 0, 0))
    frame.add("Paper", box, SHELF + V((-0.25, -0.005, 0.225)), (0.28, 0.01, 0.34), bevel=0, rot=(-0.12, 0, 0))
    make("Frame", COL["Furniture"], frame, smooth=False)
    # The picture in the frame: a plane the app fills with the newest journal
    # photo (a texture), with UVs for it.
    pic = bpy.data.meshes.new("Frame_photo")
    c = SHELF + V((-0.25, -0.012, 0.23))
    rot = Euler((-0.12, 0, 0)).to_matrix()
    corners = [c + rot @ V((x, 0, z)) for x, z in ((-0.12, -0.15), (0.12, -0.15), (0.12, 0.15), (-0.12, 0.15))]
    pic.from_pydata(corners, [], [(0, 1, 2, 3)])
    pic.uv_layers.new(name="UVMap")
    for loop, uv in zip(pic.uv_layers["UVMap"].data, ((0, 0), (1, 0), (1, 1), (0, 1))):
        loop.uv = uv
    pic.materials.append(MAT["Photo"])
    obj = bpy.data.objects.new("Frame_photo", pic)
    COL["Furniture"].objects.link(obj)

    small = Parts(["Pot", "PotRim", "Leaf", "LeafLight", "LeafDark", "Trunk"])
    P = SHELF + V((0.3, 0, 0.025))
    small.add("Pot", cylinder, P + V((0, 0, 0.09)), 0.09, 0.18, 20, radius2=0.11)
    small.add("PotRim", cylinder, P + V((0, 0, 0.185)), 0.12, 0.03, 20)
    sprout(small, P + V((0, 0, 0.2)), 0.085, P.z + 0.3, 0.07, (0.09, 0.035, 0.05))
    make("Plant_small", COL["Furniture"], small)

    # Two polaroids on the wall, above the bed.
    for i, (x, z, r) in enumerate(((0.75, 2.05, 0.08), (1.25, 1.95, -0.07))):
        pol = Parts(["Paper", "Photo", "Sun"])
        pol.add("Paper", box, V((x, BACK - 0.012, z)), (0.3, 0.012, 0.35), bevel=0.004, rot=(0, r, 0))
        pol.add("Photo", box, V((x, BACK - 0.02, z + 0.03)), (0.24, 0.004, 0.22), bevel=0, rot=(0, r, 0))
        pol.add("Sun", cylinder, V((x + 0.05, BACK - 0.024, z + 0.07)), 0.04, 0.004, 16, (math.pi / 2, 0, 0))
        make(f"Polaroid_{i}", COL["Furniture"], pol, smooth=False)

    # Keepsakes, earned and never taken away (the app shows each once it's
    # earned): a medal on the wall for the first recovery, a star on the
    # shelf for a week of doses, a cup for three recoveries.
    medal = Parts(["Mango", "Cross", "Book", "WoodDark"])
    M = V((SHELF.x - 0.48, BACK - 0.02, SHELF.z + 0.42))
    medal.add("WoodDark", sphere, M + V((0, 0.005, 0.12)), (0.012, 0.012, 0.012), (6, 3))
    for side, mat in ((-1, "Cross"), (1, "Book")):
        medal.add(mat, box, M + V((side * 0.028, -0.004, 0.06)), (0.04, 0.008, 0.13), bevel=0, rot=(0, side * 0.32, 0))
    medal.add("Mango", cylinder, M + V((0, -0.012, -0.02)), 0.055, 0.016, 14, (math.pi / 2, 0, 0))
    medal.add("Book", cylinder, M + V((0, -0.021, -0.02)), 0.03, 0.004, 5, (math.pi / 2, 0, 0))
    make("Keepsake_medal", COL["Furniture"], medal)

    star = Parts(["WoodDark", "Mango"])
    S = SHELF + V((0.05, 0.02, 0.025))
    star.add("WoodDark", box, S + V((0, 0, 0.025)), (0.1, 0.07, 0.05), bevel=0)
    star.add("WoodDark", cylinder, S + V((0, 0, 0.08)), 0.008, 0.06, 8)

    def star_shape(bm, at=S + V((0, 0, 0.16)), r=0.065):
        pts = []
        for k in range(10):
            a = math.pi / 2 + k * math.pi / 5
            rr = r if k % 2 == 0 else r * 0.45
            pts.append(V((rr * math.cos(a), 0, rr * math.sin(a))))
        front = [bm.verts.new(at + p + V((0, -0.012, 0))) for p in pts]
        back = [bm.verts.new(at + p + V((0, 0.012, 0))) for p in pts]
        cf, cb = bm.verts.new(at + V((0, -0.02, 0))), bm.verts.new(at + V((0, 0.02, 0)))
        for i in range(10):
            j = (i + 1) % 10
            bm.faces.new((cf, front[j], front[i]))
            bm.faces.new((cb, back[i], back[j]))
            bm.faces.new((front[i], front[j], back[j], back[i]))
    star.add("Mango", star_shape)
    make("Keepsake_star", COL["Furniture"], star, smooth=False)

    cup = Parts(["WoodDark", "Mango"])
    C = SHELF + V((0.52, 0.0, 0.025))
    cup.add("WoodDark", box, C + V((0, 0, 0.022)), (0.09, 0.07, 0.044), bevel=0)
    cup.add("Mango", cylinder, C + V((0, 0, 0.07)), 0.015, 0.05, 6)
    cup.add("Mango", cylinder, C + V((0, 0, 0.13)), 0.05, 0.08, 12, radius2=0.035)
    for side in (1, -1):
        cup.add("Mango", torus, C + V((side * 0.055, 0, 0.135)), 0.022, 0.006, (10, 4), rot=(math.pi / 2, 0, 0))
    make("Keepsake_cup", COL["Furniture"], cup)

    # The big potted plant in the back-right corner.
    BIG = V((1.85, 1.0, 0))
    big = Parts(["Pot", "PotRim", "Leaf", "LeafDark", "LeafLight", "Trunk"])
    big.add("Pot", cylinder, BIG + V((0, 0, 0.2)), 0.2, 0.4, 24, radius2=0.25)
    big.add("PotRim", cylinder, BIG + V((0, 0, 0.41)), 0.27, 0.05, 24)
    leaves = []
    for i in range(9):
        a = i * 2.39
        h = 0.75 + 0.06 * (i % 3) + 0.35 * (i / 9)
        leaves.append((i, a, h))
    top = max(h for _, _, h in leaves)
    big.add("Trunk", cylinder, BIG + V((0, 0, (0.43 + top) / 2)), 0.025, top - 0.43, 8)
    for i, a, h in leaves:
        rot = (0.4 * math.sin(a), -0.5, a)
        centre = BIG + V((0.22 * math.cos(a), 0.22 * math.sin(a), h))
        big.add(("Leaf", "LeafDark", "LeafLight")[i % 3], sphere, centre, (0.2, 0.07, 0.11), (10, 5), rot=rot)
        # The stem: from the trunk to the leaf's inner end, so no leaf floats.
        base = centre + Euler(rot).to_matrix() @ V((-0.17, 0, 0))
        start = V((BIG.x, BIG.y, base.z - 0.08))
        d = base - start
        big.add("Trunk", cylinder, (start + base) / 2, 0.012, d.length + 0.02, 6, d.to_track_quat("Z", "Y").to_euler())
    make("Plant", COL["Furniture"], big)

    # The desk fan on the aparador, beside the scrapbook: a Filipino home's
    # essential, in view in both framings. Its blades spin about the
    # forward axis, so it faces forward.
    FAN = CAB + V((0.2, -0.02, 1.0))
    fan = Parts(["Fan", "FanDark"])
    fan.add("FanDark", cylinder, FAN + V((0, 0, 0.02)), 0.1, 0.04, 20)
    fan.add("Fan", cylinder, FAN + V((0, 0, 0.14)), 0.016, 0.22, 8)
    HEAD = FAN + V((0, 0, 0.3))
    fan.add("Fan", sphere, HEAD + V((0, 0.03, 0)), (0.06, 0.08, 0.06), (12, 6))
    # The guard: a ring standing upright round the blades, and a hub badge.
    fan.add("FanDark", torus, HEAD + V((0, -0.08, 0)), 0.16, 0.01, (32, 6), rot=(math.pi / 2, 0, 0))
    fan.add("FanDark", cylinder, HEAD + V((0, -0.085, 0)), 0.025, 0.016, 14, (math.pi / 2, 0, 0))
    make("Fan", COL["Furniture"], fan)
    blades = Parts(["Fan"])
    for k in range(3):
        a = k * 2 * math.pi / 3
        blades.add("Fan", sphere, HEAD + V((0.075 * math.cos(a), -0.06, 0.075 * math.sin(a))), (0.07, 0.006, 0.035), (12, 4), rot=(0, -a, 0))
    fan_blades = make("Fan_blades", COL["Furniture"], blades)

    # The toy basket at the front left, with a ball and a bone.
    BASKET = V((-1.15, -0.75, 0))
    toys = Parts(["Wood", "WoodDark", "Ball", "Bone"])
    toys.add("Wood", cylinder, BASKET + V((0, 0, 0.13)), 0.26, 0.26, 24, radius2=0.3)
    toys.add("WoodDark", torus, BASKET + V((0, 0, 0.26)), 0.3, 0.025, (24, 6))
    toys.add("Ball", sphere, BASKET + V((0.07, 0.02, 0.3)), (0.11, 0.11, 0.11), (12, 6))
    toys.add("Bone", cylinder, BASKET + V((-0.08, -0.04, 0.32)), 0.03, 0.26, 10, (0.3, 1.3, 0.4))
    for s in (1, -1):
        end = BASKET + V((-0.08, -0.04, 0.32)) + Euler((0.3, 1.3, 0.4)).to_matrix() @ V((0, 0, s * 0.13))
        for d in (1, -1):
            toys.add("Bone", sphere, end + V((0, 0, d * 0.03)), (0.045, 0.045, 0.045), (10, 5))
    make("Toys", COL["Furniture"], toys)

    marker("Spot_stand", (0, 0, 0))
    marker("Spot_sit", (0, 0.1, 0))
    marker("Spot_lie", BED + V((0, 0, 0.14)), -0.5)


    # Phone: close on the pet and the window, the room's story in one frame,
    # with plain wall at the top for the page's header.
    camera("Cam_phone", (0, -5.6, 2.2), (0, 0.4, 1.42), 38)
    # Desktop: the whole room, the stage of a wider layout.
    camera("Cam_desktop", (0, -6.6, 1.9), (0, 0.35, 1.0), 40)


# --- The clinic corner (Check) ---------------------------------------------------------


def build_clinic_corner():
    """Check: a quiet, tidy corner of the home set up for looking the pet
    over. A padded mat to stand on, a scale, the first-aid box on a shelf,
    a pegboard with a brush and a comb, a clipboard, a stool and a plant.
    Calm, cool walls; nothing red, nothing that plays doctor."""
    # Wide enough that the back wall runs past the edge of any framing.
    W, D, H = 4.0, 2.2, 2.4
    BACK = 1.0
    LEFT = -1.3
    T = 0.12

    shell = Parts(["Floor", "Planks", "SkyTint", "Cloud", "Wood"])
    plank = 0.24
    for i, x in enumerate([LEFT + plank * (k + 0.5) for k in range(int(W / plank) + 1)]):
        shell.add("Floor" if i % 2 == 0 else "Planks", box, (x, BACK - D / 2 - 0.8, -0.05), (plank - 0.004, D + 1.6, 0.1), bevel=0)
    # Two walls meeting in the corner: calm sky-tint above a cloud wainscot,
    # with a wooden rail between them and a baseboard.
    shell.add("SkyTint", box, (LEFT + W / 2, BACK + T / 2, (H + 0.9) / 2), (W, T, H - 0.9), bevel=0)
    shell.add("Cloud", box, (LEFT + W / 2, BACK + T / 2, 0.45), (W, T, 0.9), bevel=0)
    shell.add("SkyTint", box, (LEFT - T / 2, BACK - D / 2, (H + 0.9) / 2), (T, D, H - 0.9), bevel=0)
    shell.add("Cloud", box, (LEFT - T / 2, BACK - D / 2, 0.45), (T, D, 0.9), bevel=0)
    shell.add("Wood", box, (LEFT + W / 2, BACK - 0.02, 0.9), (W, 0.04, 0.05), bevel=0.01)
    shell.add("Wood", box, (LEFT + 0.02, BACK - D / 2, 0.9), (0.04, D, 0.05), bevel=0.01)
    shell.add("Wood", box, (LEFT + W / 2, BACK - 0.015, 0.06), (W, 0.03, 0.12), bevel=0.008)
    shell.add("Wood", box, (LEFT + 0.015, BACK - D / 2, 0.06), (0.03, D, 0.12), bevel=0.008)
    make("Walls", COL["Room"], shell, smooth=False)

    # The padded mat the pet stands on to be looked over.
    mat_ = Parts(["UbeTint", "CushionRim"])
    mat_.add("CushionRim", box, (0, 0, 0.06), (1.35, 0.95, 0.12), bevel=0.05)
    mat_.add("UbeTint", box, (0, 0, 0.125), (1.22, 0.82, 0.02), bevel=0.01)
    make("ExamMat", COL["Furniture"], mat_)

    # A low scale beside it, its dial facing the room.
    SCALE = V((0.95, -0.45, 0))
    scale = Parts(["Cloud", "Line", "Paper", "Cross"])
    scale.add("Cloud", box, SCALE + V((0, 0, 0.05)), (0.5, 0.4, 0.1), bevel=0.03)
    scale.add("Line", box, SCALE + V((0, 0, 0.105)), (0.42, 0.32, 0.01), bevel=0.004)
    scale.add("Paper", cylinder, SCALE + V((0, -0.205, 0.05)), 0.045, 0.012, 20, (math.pi / 2, 0, 0))
    scale.add("Cross", box, SCALE + V((0.012, -0.214, 0.06)), (0.006, 0.004, 0.035), bevel=0, rot=(0, 0.5, 0))
    make("Scale", COL["Furniture"], scale)

    # The shelf on the left wall: the first-aid box (ube cross, never red),
    # folded towels and a small plant.
    SHELF = V((LEFT + 0.2, BACK - 0.75, 1.3))
    shelf = Parts(["Wood", "WoodDark", "Kit", "Cross", "SkyTint", "UbeTint"])
    shelf.add("Wood", box, SHELF, (0.32, 0.9, 0.045), bevel=0.012)
    shelf.add("Kit", box, SHELF + V((0.0, 0.18, 0.14)), (0.24, 0.34, 0.24), bevel=0.035)
    shelf.add("Cross", box, SHELF + V((0.125, 0.18, 0.14)), (0.008, 0.13, 0.04), bevel=0.004)
    shelf.add("Cross", box, SHELF + V((0.125, 0.18, 0.14)), (0.008, 0.04, 0.13), bevel=0.004)
    for k, mat_name in enumerate(("SkyTint", "UbeTint", "SkyTint")):
        shelf.add(mat_name, box, SHELF + V((0.0, -0.22, 0.045 + 0.05 * k)), (0.24, 0.3, 0.045), bevel=0.018)
    make("Shelf", COL["Furniture"], shelf)

    # The pegboard on the back wall: a brush, a comb and a leash.
    PEG = V((-0.35, BACK - 0.02, 1.45))
    peg = Parts(["Line", "Wood", "WoodDark", "Sky"])
    peg.add("Line", box, PEG, (0.8, 0.03, 0.5), bevel=0.012)
    peg.add("Wood", box, PEG + V((-0.22, -0.03, 0.02)), (0.07, 0.03, 0.26), bevel=0.012)
    peg.add("WoodDark", box, PEG + V((-0.22, -0.045, 0.11)), (0.11, 0.03, 0.09), bevel=0.012)
    peg.add("WoodDark", box, PEG + V((0.02, -0.03, 0.03)), (0.2, 0.02, 0.05), bevel=0.006)
    for k in range(7):
        peg.add("WoodDark", box, PEG + V((-0.06 + 0.04 * k / 2, -0.035, -0.01)), (0.008, 0.012, 0.05), bevel=0)
    peg.add("Sky", torus, PEG + V((0.25, -0.04, 0.0)), 0.09, 0.012, (24, 6), (1, 0.2, 1.3))
    make("Pegboard", COL["Furniture"], peg)

    # A clipboard on the wall, and a stool with a notebook and pencil.
    CLIP = V((0.55, BACK - 0.02, 1.35))
    clip = Parts(["Wood", "Paper", "Mango", "Line"])
    clip.add("Wood", box, CLIP, (0.3, 0.02, 0.4), bevel=0.01)
    clip.add("Paper", box, CLIP + V((0, -0.012, -0.02)), (0.25, 0.006, 0.32), bevel=0)
    clip.add("Mango", box, CLIP + V((0, -0.02, 0.18)), (0.12, 0.02, 0.05), bevel=0.01)
    for k in range(4):
        clip.add("Line", box, CLIP + V((0, -0.016, 0.08 - 0.06 * k)), (0.18, 0.004, 0.012), bevel=0)
    make("Clipboard", COL["Furniture"], clip)

    STOOL = V((-0.95, -0.55, 0))
    stool = Parts(["Wood", "WoodDark", "Book", "BookPages", "Mango"])
    stool.add("Wood", cylinder, STOOL + V((0, 0, 0.42)), 0.2, 0.05, 24)
    for k in range(3):
        a = k * 2 * math.pi / 3
        stool.add("WoodDark", cylinder, STOOL + V((0.12 * math.cos(a), 0.12 * math.sin(a), 0.2)), 0.02, 0.42, 8, (0.12 * math.sin(a), -0.12 * math.cos(a), 0))
    stool.add("Book", box, STOOL + V((0, 0, 0.47)), (0.22, 0.16, 0.035), bevel=0.008, rot=(0, 0, 0.3))
    stool.add("BookPages", box, STOOL + V((0.01, 0, 0.47)), (0.2, 0.15, 0.025), bevel=0.003, rot=(0, 0, 0.3))
    stool.add("Mango", cylinder, STOOL + V((0.03, -0.02, 0.495)), 0.008, 0.16, 6, (0, math.pi / 2, 0.3))
    make("Stool", COL["Furniture"], stool)

    # A plant in the corner.
    P = V((LEFT + 0.3, BACK - 0.3, 0))
    plant = Parts(["Pot", "PotRim", "Leaf", "LeafDark", "LeafLight", "Trunk"])
    plant.add("Pot", cylinder, P + V((0, 0, 0.16)), 0.16, 0.32, 24, radius2=0.2)
    plant.add("PotRim", cylinder, P + V((0, 0, 0.33)), 0.22, 0.04, 24)
    plant.add("Trunk", cylinder, P + V((0, 0, 0.48)), 0.02, 0.3, 8)
    for i in range(7):
        a = i * 2.39
        plant.add(("Leaf", "LeafDark", "LeafLight")[i % 3], sphere, P + V((0.16 * math.cos(a), 0.16 * math.sin(a), 0.62 + 0.05 * (i % 3))), (0.15, 0.06, 0.08), (12, 6), rot=(0.4 * math.sin(a), -0.5, a))
    make("Plant", COL["Furniture"], plant)

    marker("Spot_stand", (0, 0, 0.13))
    # One framing for both layouts: the pet on its mat with the corner
    # behind, for the card on Check's waiting step.
    for name in ("Cam_phone", "Cam_desktop"):
        camera(name, (0.75, -3.4, 1.4), (0, 0.15, 0.62), 42)



# --- The scrapbook nook (Journal) -------------------------------------------------------


def build_scrapbook_nook():
    """Journal: a cozy nook where the pet's memories are kept, the one place
    with handmade touches. A corkboard of polaroids held with washi tape,
    string lights, a low desk with an open scrapbook and a jar of markers,
    a floor cushion the pet sits on, a rug and a small bookshelf."""
    # Wide and tall enough that the wall fills a wide banner.
    W, D, H = 8.0, 2.2, 3.0
    BACK = 0.9
    T = 0.12

    shell = Parts(["Floor", "Planks", "Wall", "Wood"])
    plank = 0.24
    for i, x in enumerate([-W / 2 + plank * (k + 0.5) for k in range(int(W / plank) + 1)]):
        shell.add("Floor" if i % 2 == 0 else "Planks", box, (x, BACK - D / 2 - 0.8, -0.05), (plank - 0.004, D + 1.6, 0.1), bevel=0)
    shell.add("Wall", box, (0, BACK + T / 2, H / 2), (W, T, H), bevel=0)
    shell.add("Wood", box, (0, BACK - 0.015, 0.06), (W, 0.03, 0.12), bevel=0.008)
    make("Walls", COL["Room"], shell, smooth=False)

    # The rug and the floor cushion the pet sits on.
    rug = Parts(["Banig", "BanigShade", "BanigRim"])
    rug.add("BanigRim", cylinder, (0, -0.05, 0.006), 1.0, 0.012, 40)
    for k, r in enumerate((0.9, 0.7, 0.5, 0.3)):
        rug.add("Banig" if k % 2 == 0 else "BanigShade", cylinder, (0, -0.05, 0.013 + 0.001 * k), r, 0.002, 40)
    make("Rug", COL["Furniture"], rug, smooth=False)
    cushion = Parts(["PapayaTint", "Book"])
    cushion.add("Book", torus, (0, 0, 0.1), 0.42, 0.1, (36, 10), (1, 1, 1))
    cushion.add("PapayaTint", cylinder, (0, 0, 0.08), 0.43, 0.12, 36)
    make("Cushion", COL["Furniture"], cushion)

    # The corkboard: polaroids of the pet's days, each held by a strip of
    # washi tape in a different tint.
    BOARD = V((0.55, BACK - 0.03, 1.45))
    board = Parts(["Wood", "Planks"])
    board.add("Wood", box, BOARD, (1.9, 0.05, 1.0), bevel=0.02)
    board.add("Planks", box, BOARD + V((0, -0.028, 0)), (1.78, 0.01, 0.88), bevel=0)
    make("Corkboard", COL["Furniture"], board)
    tapes = ("MangoTint", "UbeTint", "CalamansiTint", "PapayaTint", "SkyTint", "MangoTint")
    spots = ((-0.6, 0.2, 0.08), (-0.05, 0.22, -0.06), (0.5, 0.18, 0.05), (-0.45, -0.24, -0.04), (0.1, -0.22, 0.07), (0.62, -0.2, -0.08))
    for i, ((x, z, r), tape) in enumerate(zip(spots, tapes)):
        pol = Parts(["Paper", "Photo", "Sun", tape])
        c = BOARD + V((x, -0.04, z))
        pol.add("Paper", box, c, (0.3, 0.012, 0.34), bevel=0.004, rot=(0, r, 0))
        pol.add("Photo", box, c + V((0, -0.008, 0.03)), (0.24, 0.004, 0.22), bevel=0, rot=(0, r, 0))
        pol.add("Sun", cylinder, c + V((0.05, -0.012, 0.07)), 0.035, 0.004, 14, (math.pi / 2, 0, 0))
        pol.add(tape, box, c + V((0, -0.012, 0.17)), (0.14, 0.006, 0.05), bevel=0, rot=(0, r - 0.15, 0))
        make(f"Polaroid_{i}", COL["Furniture"], pol, smooth=False)

    # String lights in gentle swags along the whole wall, edge to edge.
    lights = Parts(["WoodDark", "Mango"])
    SWAGS = 4
    pts = [V((-W / 2 + W * t, BACK - 0.08, 2.15 - 0.22 * math.sin(math.pi * ((t * SWAGS) % 1)))) for t in (k / 48 for k in range(49))]
    for a, b in zip(pts, pts[1:]):
        mid = (a + b) / 2
        d = b - a
        lights.add("WoodDark", cylinder, mid, 0.006, d.length, 6, (0, math.atan2(d.x, d.z), 0))
    for k, q in enumerate(pts[1:-1:2]):
        lights.add("Mango", sphere, q + V((0, 0, -0.05)), (0.035, 0.035, 0.045), (10, 6))
    make("Lights", COL["Furniture"], lights)

    # The low desk with the open scrapbook and a jar of markers.
    DESK = V((-1.35, 0.25, 0))
    desk = Parts(["Wood", "WoodDark", "Book", "BookPages", "Pot", "Cross", "Mango", "Calamansi", "Sky"])
    desk.add("Wood", box, DESK + V((0, 0, 0.5)), (1.1, 0.55, 0.06), bevel=0.02)
    for sx in (-0.48, 0.48):
        for sy in (-0.22, 0.22):
            desk.add("WoodDark", box, DESK + V((sx, sy, 0.24)), (0.06, 0.06, 0.48), bevel=0.012)
    desk.add("Book", box, DESK + V((0.05, -0.02, 0.545)), (0.62, 0.42, 0.03), bevel=0.01, rot=(0, 0, -0.12))
    desk.add("BookPages", box, DESK + V((-0.1, -0.02, 0.565)), (0.29, 0.38, 0.02), bevel=0.004, rot=(0, -0.06, -0.12))
    desk.add("BookPages", box, DESK + V((0.2, -0.06, 0.565)), (0.29, 0.38, 0.02), bevel=0.004, rot=(0, 0.06, -0.12))
    desk.add("Pot", cylinder, DESK + V((-0.42, 0.12, 0.62)), 0.07, 0.18, 16)
    for k, m in enumerate(("Cross", "Mango", "Calamansi", "Sky")):
        a = k * math.pi / 2
        desk.add(m, cylinder, DESK + V((-0.42 + 0.03 * math.cos(a), 0.12 + 0.03 * math.sin(a), 0.75)), 0.012, 0.16, 6, (0.2 * math.cos(a), 0.2 * math.sin(a), 0))
    make("Desk", COL["Furniture"], desk)

    # A small bookshelf on the right with a few books and a plant.
    SHELF = V((1.75, 0.55, 0))
    shelf = Parts(["Wood", "WoodDark", "Book", "Cross", "Calamansi", "Mango", "Pot", "Leaf", "LeafLight", "LeafDark", "Trunk"])
    shelf.add("Wood", box, SHELF + V((0, 0, 0.45)), (0.7, 0.32, 0.9), bevel=0.02)
    shelf.add("WoodDark", box, SHELF + V((0, -0.14, 0.45)), (0.6, 0.04, 0.03), bevel=0.006)
    for k, (m, h) in enumerate((("Book", 0.3), ("Cross", 0.34), ("Calamansi", 0.28), ("Mango", 0.32))):
        shelf.add(m, box, SHELF + V((-0.2 + 0.09 * k, -0.08, 0.47 + h / 2)), (0.07, 0.22, h), bevel=0.008)
    shelf.add("Pot", cylinder, SHELF + V((0.18, -0.02, 0.97)), 0.08, 0.14, 16, radius2=0.1)
    sprout(shelf, SHELF + V((0.18, -0.02, 1.043)), 0.095, SHELF.z + 1.13, 0.06, (0.08, 0.03, 0.045))
    make("Bookshelf", COL["Furniture"], shelf)

    marker("Spot_stand", (0, 0, 0.14))
    marker("Spot_sit", (0, 0, 0.14))
    # Lying down, the pet sinks a little into the soft cushion (the lying
    # pose brings its belly to about 2 cm above the spot).
    marker("Spot_lie", (0, 0, 0.1))
    # Wide banners above the journal: a little wider on the desktop.
    camera("Cam_phone", (0.1, -3.9, 1.35), (0.1, 0.3, 0.92), 40)
    camera("Cam_desktop", (0.1, -4.2, 1.4), (0.1, 0.3, 0.95), 46)



# --- The drawer by the door (Records) --------------------------------------------------


def build_entryway():
    """Records: the entryway, neat and practical. The aparador with its
    labelled drawers where the pet's papers are kept, a wall calendar with
    the next due dates dotted on it, coat hooks with the leash and a tote,
    the front door with a small window onto the sky, a doormat on the
    tiles. The pet sits by the door, ready for its next walk or visit."""
    W, D, H = 9.0, 2.2, 3.0
    BACK = 0.9
    T = 0.12
    DOOR_X = 1.55

    shell = Parts(["Floor", "Planks", "Cloud", "Line", "Wall", "Wood"])
    plank = 0.24
    for i, x in enumerate([-W / 2 + plank * (k + 0.5) for k in range(int(W / plank) + 1)]):
        if x > DOOR_X - 0.75:
            continue
        shell.add("Floor" if i % 2 == 0 else "Planks", box, (x, BACK - D / 2 - 0.8, -0.05), (plank - 0.004, D + 1.6, 0.1), bevel=0)
    # Tiles by the door, in a quiet checker.
    tile = 0.3
    for ix in range(int((W / 2 - (DOOR_X - 0.75)) / tile) + 1):
        for iy in range(int((D + 1.6) / tile) + 1):
            x = DOOR_X - 0.75 + tile * (ix + 0.5)
            y = BACK - tile * (iy + 0.5)
            shell.add("Cloud" if (ix + iy) % 2 == 0 else "Line", box, (x, y, -0.05), (tile - 0.006, tile - 0.006, 0.1), bevel=0)
    shell.add("Wall", box, (0, BACK + T / 2, H / 2), (W, T, H), bevel=0)
    shell.add("Wood", box, (0, BACK - 0.015, 0.06), (W, 0.03, 0.12), bevel=0.008)
    make("Walls", COL["Room"], shell, smooth=False)

    # The front door: wood with two panels, a small window onto the sky, a
    # mango knob, and a doormat in front of it.
    door = Parts(["Wood", "WoodDark", "Sky2", "Mango", "Banig", "BanigRim"])
    door.add("WoodDark", box, (DOOR_X, BACK - 0.02, 1.15), (1.15, 0.06, 2.3), bevel=0.02)
    door.add("Wood", box, (DOOR_X, BACK - 0.05, 1.1), (0.95, 0.04, 2.15), bevel=0.02)
    # The window: the sky (unlit, coloured for the time of day, as through
    # the living room's window) in front of the door's face, framed, with a
    # cross of muntins.
    door.add("WoodDark", box, (DOOR_X, BACK - 0.08, 1.75), (0.56, 0.02, 0.51), bevel=0.01)
    door.add("Sky2", box, (DOOR_X, BACK - 0.092, 1.75), (0.48, 0.006, 0.43), bevel=0)
    door.add("WoodDark", box, (DOOR_X, BACK - 0.098, 1.75), (0.02, 0.01, 0.43), bevel=0)
    door.add("WoodDark", box, (DOOR_X, BACK - 0.098, 1.75), (0.48, 0.01, 0.02), bevel=0)
    door.add("WoodDark", box, (DOOR_X, BACK - 0.075, 0.75), (0.7, 0.015, 0.75), bevel=0.012)
    door.add("Mango", sphere, (DOOR_X - 0.36, BACK - 0.11, 1.05), (0.045, 0.045, 0.045), (12, 6))
    door.add("BanigRim", box, (DOOR_X, BACK - 0.55, 0.008), (1.0, 0.6, 0.016), bevel=0.006)
    door.add("Banig", box, (DOOR_X, BACK - 0.55, 0.018), (0.9, 0.5, 0.006), bevel=0)
    make("Door", COL["Furniture"], door)

    # Coat hooks beside the door, with the leash and a tote bag.
    HOOKS = V((DOOR_X - 1.0, BACK - 0.03, 1.75))
    hooks = Parts(["Wood", "WoodDark", "Sky", "UbeTint", "Cross"])
    hooks.add("Wood", box, HOOKS, (0.7, 0.04, 0.1), bevel=0.012)
    for k in range(3):
        hooks.add("WoodDark", cylinder, HOOKS + V((-0.22 + 0.22 * k, -0.06, 0)), 0.018, 0.1, 8, (math.pi / 2, 0, 0))
    def hang(bm, top, depth, width, radius):
        """A loop hanging from a hook: down one side, round the bottom and
        back up, as short tubes."""
        pts = [top + V((width * math.sin(math.pi * t) * (1 if t < 0.5 else 1), 0, -depth * math.sin(math.pi * t) ** 0.6)) for t in (k / 16 for k in range(17))]
        pts = [top + V((width / 2 * -math.cos(math.pi * t), 0, -depth * math.sin(math.pi * t))) for t in (k / 16 for k in range(17))]
        for a, b in zip(pts, pts[1:]):
            d = b - a
            cylinder(bm, (a + b) / 2, radius, d.length + radius, 8, (0, math.atan2(d.x, d.z), 0))

    # The leash, looped on its hook, with its clip at the bottom.
    hooks.add("Sky", hang, HOOKS + V((-0.22, -0.1, 0)), 0.42, 0.1, 0.014)
    hooks.add("WoodDark", box, HOOKS + V((-0.22, -0.1, -0.44)), (0.04, 0.03, 0.07), bevel=0.008)
    # The tote, hanging by its handle.
    hooks.add("Cross", hang, HOOKS + V((0.22, -0.09, 0)), 0.14, 0.14, 0.01)
    hooks.add("UbeTint", box, HOOKS + V((0.22, -0.1, -0.31)), (0.3, 0.07, 0.34), bevel=0.04)
    make("Hooks", COL["Furniture"], hooks)

    # The wall calendar: a month's grid with the next due dates dotted on.
    CAL = V((-0.35, BACK - 0.02, 1.85))
    cal = Parts(["Paper", "Line", "Cross", "Calamansi", "Mango", "Book"])
    cal.add("Paper", box, CAL, (0.62, 0.02, 0.72), bevel=0.008)
    cal.add("Book", box, CAL + V((0, -0.012, 0.29)), (0.62, 0.008, 0.14), bevel=0)
    for k in range(1, 7):
        cal.add("Line", box, CAL + V((-0.3 + 0.6 * k / 7, -0.013, -0.07)), (0.006, 0.004, 0.48), bevel=0)
    for k in range(1, 5):
        cal.add("Line", box, CAL + V((0, -0.013, 0.17 - 0.48 * k / 5)), (0.6, 0.004, 0.006), bevel=0)
    # Each dot in the middle of its day's box (column, row of the grid).
    for (col, row, m) in ((1, 1, "Calamansi"), (4, 2, "Mango"), (5, 4, "Cross")):
        cx = -0.3 + 0.6 * (col + 0.5) / 7
        cz = 0.17 - 0.48 * (row + 0.5) / 5
        cal.add(m, cylinder, CAL + V((cx, -0.016, cz)), 0.028, 0.006, 14, (math.pi / 2, 0, 0))
    make("Calendar", COL["Furniture"], cal, smooth=False)

    # The aparador: a tall cabinet of labelled drawers, the pet's papers.
    CAB = V((-1.55, 0.6, 0))
    cab = Parts(["Wood", "WoodDark", "Paper", "Mango", "Pot", "Leaf", "LeafLight", "LeafDark", "Trunk"])
    cab.add("Wood", box, CAB + V((0, 0, 0.75)), (0.9, 0.5, 1.5), bevel=0.03)
    for k in range(4):
        z = 0.25 + 0.34 * k
        cab.add("WoodDark", box, CAB + V((0, -0.25, z)), (0.78, 0.03, 0.28), bevel=0.012)
        cab.add("Paper", box, CAB + V((0, -0.27, z + 0.05)), (0.22, 0.012, 0.07), bevel=0.004)
        cab.add("Mango", sphere, CAB + V((0, -0.28, z - 0.06)), (0.03, 0.02, 0.03), (10, 5))
    cab.add("Pot", cylinder, CAB + V((0.22, 0, 1.6)), 0.09, 0.18, 16, radius2=0.11)
    sprout(cab, CAB + V((0.22, 0, 1.693)), 0.105, 1.78, 0.07, (0.09, 0.035, 0.05))
    make("Aparador", COL["Furniture"], cab)

    marker("Spot_stand", (0.3, -0.05, 0))
    marker("Spot_sit", (0.3, -0.05, 0))
    # Wide banners above the records, as on Journal.
    camera("Cam_phone", (0.15, -4.6, 1.5), (0.15, 0.3, 1.05), 38)
    camera("Cam_desktop", (0.15, -4.4, 1.5), (0.15, 0.3, 1.08), 40)



# --- The backyard (Galing!) ---------------------------------------------------------------


def build_backyard():
    """Galing!: the backyard on a good day, where the pet celebrates its
    recovery. Grass under the open sky (the time of day's, like the
    window's), a wooden fence with rooftops and a mango tree beyond, party
    bunting in the brand's colours, a dog house with a bone, flowers along
    the fence, a stepping-stone path and a ball."""
    FENCE_Y = 1.3

    # The open sky, far behind: four bands and the sun (the moon at night),
    # recoloured for the time of day and unlit, as through the window.
    sky = Parts(["Sky1", "Sky2", "Sky3", "Sky4", "Sun", "Rooftop", "WallLight"])
    for k in range(4):
        sky.add(f"Sky{k + 1}", box, (0, 6.0, 5.0 - 1.4 * (k + 0.5)), (26, 0.05, 1.4), bevel=0)
    sky.add("Sun", cylinder, (2.4, 5.9, 3.4), 0.42, 0.02, 36, (math.pi / 2, 0, 0))
    # The neighbours' houses: pale walls under red roofs.
    for (x, w, h) in ((-5.0, 1.4, 0.8), (-3.4, 1.2, 1.05), (-1.6, 1.4, 0.75), (1.8, 1.3, 0.95), (3.4, 1.5, 0.7), (5.0, 1.2, 1.0)):
        sky.add("WallLight", box, (x, 4.0, h / 2), (w, 0.3, h), bevel=0)
        sky.add("Rooftop", box, (x, 3.98, h + 0.09), (w * 1.08, 0.3, 0.18), bevel=0)
        sky.add("Rooftop", box, (x, 3.98, h + 0.24), (w * 0.7, 0.3, 0.14), bevel=0)
    make("Sky", COL["Sky"], sky, smooth=False)

    # The mango tree over the fence, with a few ripe mangoes.
    tree = Parts(["Trunk", "Leaf", "LeafDark", "Mango"])
    TREE = V((-2.9, 2.6, 0))
    tree.add("Trunk", cylinder, TREE + V((0, 0, 0.8)), 0.13, 1.6, 10, radius2=0.09)
    for (dx, dz, r, m) in ((0, 1.95, 0.85, "Leaf"), (-0.7, 1.6, 0.6, "LeafDark"), (0.72, 1.62, 0.62, "LeafDark"), (0.15, 2.45, 0.55, "Leaf")):
        tree.add(m, sphere, TREE + V((dx, -0.1 * abs(dx), dz)), (r, r * 0.75, r * 0.78), (14, 7))
    for (dx, dz) in ((0.45, 1.3), (-0.35, 1.25), (0.85, 1.5)):
        tree.add("Mango", sphere, TREE + V((dx, -0.55, dz)), (0.07, 0.07, 0.09), (8, 5))
    make("Tree", COL["Furniture"], tree)

    # The grass, in soft stripes, running past every framing.
    ground = Parts(["LeafLight", "LeafDark"])
    for k in range(14):
        ground.add("LeafLight" if k % 2 == 0 else "LeafDark", box, (0, FENCE_Y + 0.5 - 0.5 * (k + 0.5), -0.05), (26, 0.5, 0.1), bevel=0)
    # The lawn beyond the fence, out to the houses.
    ground.add("LeafDark", box, (0, 3.9, -0.05), (26, 4.2, 0.1), bevel=0)
    make("Ground", COL["Room"], ground, smooth=False)

    # The fence: pickets on two rails.
    fence = Parts(["Wood", "WoodDark"])
    for z in (0.22, 0.58):
        fence.add("WoodDark", box, (0, FENCE_Y + 0.05, z), (12, 0.05, 0.07), bevel=0)
    for k in range(37):
        x = -5.04 + 0.28 * k
        fence.add("Wood", box, (x, FENCE_Y, 0.36), (0.19, 0.05, 0.72), bevel=0)
        fence.add("Wood", cylinder, (x, FENCE_Y, 0.72), 0.095, 0.05, 10, (math.pi / 2, 0, 0))
    make("Fence", COL["Room"], fence, smooth=False)

    # Party bunting strung between two poles: little flags in the brand's
    # colours.
    flags = Parts(["WoodDark", "Wood", "Mango", "Book", "Cross", "Calamansi", "Sky"])
    for x in (-2.2, 2.2):
        flags.add("Wood", cylinder, (x, FENCE_Y - 0.15, 1.0), 0.03, 2.0, 10)
    pts = [V((-2.2 + 4.4 * t, FENCE_Y - 0.15, 1.95 - 0.35 * math.sin(math.pi * t))) for t in (k / 16 for k in range(17))]
    for a, b in zip(pts, pts[1:]):
        d = b - a
        flags.add("WoodDark", cylinder, (a + b) / 2, 0.008, d.length + 0.01, 6, (0, math.atan2(d.x, d.z), 0))
    colours = ("Mango", "Book", "Cross", "Calamansi", "Sky")
    for k, q in enumerate(pts[1:-1]):
        def flag(bm, at=q):
            tri = [bm.verts.new(at + V((-0.1, -0.01, 0))), bm.verts.new(at + V((0.1, -0.01, 0))), bm.verts.new(at + V((0, -0.01, -0.2)))]
            back = [bm.verts.new(v.co + V((0, 0.02, 0))) for v in tri]
            bm.faces.new(tri)
            bm.faces.new(list(reversed(back)))
            for i in range(3):
                j = (i + 1) % 3
                bm.faces.new((tri[i], back[i], back[j], tri[j]))
        flags.add(colours[k % len(colours)], flag)
    make("Bunting", COL["Furniture"], flags, smooth=False)

    # The dog house on the left, with a bone by its door.
    HOUSE = V((-1.75, 0.55, 0))
    house = Parts(["Wood", "WoodDark", "Rooftop", "Bone"])
    house.add("Wood", box, HOUSE + V((0, 0, 0.42)), (0.95, 0.85, 0.84), bevel=0.03)
    for s_ in (1, -1):
        house.add("Rooftop", box, HOUSE + V((s_ * 0.27, 0, 1.04)), (0.66, 1.0, 0.07), bevel=0.02, rot=(0, s_ * 0.72, 0))
    for y in (-0.425, 0.425):
        def gable(bm, y=y):
            vs = [bm.verts.new(HOUSE + V(c)) for c in ((-0.475, y, 0.84), (0.475, y, 0.84), (0, y, 1.2))]
            bm.faces.new(vs if y < 0 else list(reversed(vs)))
        house.add("Wood", gable)
    house.add("WoodDark", box, HOUSE + V((0, -0.43, 0.3)), (0.4, 0.02, 0.5), bevel=0.06)
    house.add("Bone", cylinder, HOUSE + V((0.45, -0.75, 0.04)), 0.028, 0.24, 10, (0, math.pi / 2, 0.4))
    for sx in (1, -1):
        end = HOUSE + V((0.45, -0.75, 0.04)) + Euler((0, math.pi / 2, 0.4)).to_matrix() @ V((0, 0, sx * 0.12))
        for d in (1, -1):
            house.add("Bone", sphere, end + V((0, d * 0.028, 0)), (0.04, 0.04, 0.04), (10, 5))
    make("DogHouse", COL["Furniture"], house)

    # Flowers along the fence, a ball and stepping stones on the grass.
    flowers = Parts(["LeafDark", "Mango", "Book", "Cross", "MangoTint", "Ball", "Cloud"])
    for i in range(14):
        x = -0.9 + 0.32 * i + 0.06 * math.sin(i * 1.7)
        if -0.2 < x < 0.5:
            continue
        flowers.add("LeafDark", cylinder, (x, FENCE_Y - 0.18, 0.13), 0.014, 0.26, 6)
        flowers.add(("Mango", "Book", "Cross")[i % 3], sphere, (x, FENCE_Y - 0.2, 0.3), (0.09, 0.03, 0.09), (10, 5))
        flowers.add("MangoTint", sphere, (x, FENCE_Y - 0.235, 0.3), (0.035, 0.012, 0.035), (8, 4))
    flowers.add("Ball", sphere, (1.4, -0.45, 0.13), (0.13, 0.13, 0.13), (16, 8))
    # Stepping stones across the lawn (smooth, so their outlines join up).
    for i, (x, y) in enumerate(((0.9, -0.9), (0.6, -0.35), (0.35, 0.25), (0.15, 0.85))):
        flowers.add("Cloud", cylinder, (x, y, 0.03), 0.2 - 0.02 * i, 0.04, 20)
    make("Garden", COL["Furniture"], flowers)

    marker("Spot_stand", (0, 0, 0))
    # Wide banners for the celebration, the sky taking the top.
    camera("Cam_phone", (0, -4.2, 1.3), (0, 0.6, 1.0), 36)
    camera("Cam_desktop", (0, -3.9, 1.3), (0, 0.6, 1.0), 33)


{"living-room": build_living_room, "clinic-corner": build_clinic_corner, "scrapbook-nook": build_scrapbook_nook, "entryway": build_entryway, "backyard": build_backyard}[ROOM]()
scene.camera = bpy.data.objects["Cam_phone"]

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == "MESH")
print("BUILD_ROOM", {"triangles": tris, "objects": len([o for o in bpy.data.objects if o.type == "MESH"])})
