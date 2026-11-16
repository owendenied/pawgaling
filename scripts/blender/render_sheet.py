"""Renders review sheets of a pet .blend in the app's toon look.

Run through `pnpm avatar:sheet`:

    blender --background art/blender/dog.blend --python scripts/blender/render_sheet.py -- art/renders/dog

The look matches the browser: three flat light bands, an inverted-hull
ink outline, and colours shown as their hex values (no tone mapping). The
.blend isn't changed; nothing is saved.
"""

import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

OUT = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
os.makedirs(OUT, exist_ok=True)
scene = bpy.context.scene
rig = bpy.data.objects["Rig"]
SIZE = 520


def srgb(hexcode):
    def lin(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (*(lin(int(hexcode[i : i + 2], 16)) for i in (0, 2, 4)), 1.0)


# --- Engine, colour, light and camera -----------------------------------------
engines = {item.identifier for item in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items}
scene.render.engine = next(e for e in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT") if e in engines)
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.render.resolution_x = scene.render.resolution_y = SIZE
# Transparent, so the paper colour doesn't light the pet and wash out
# its shadow bands; sheet() lays the paper in behind.
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
world = bpy.data.worlds.new("Paper")
scene.world = world
world.color = srgb("FFF8EF")[:3]
if world.node_tree is None:
    world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs["Color"].default_value = srgb("FFF8EF")
    # Only a little ambient light, like the browser's hemisphere light, so
    # the shadow side drops into the darker bands.
    bg.inputs["Strength"].default_value = 0.15

# The browser's key light comes from (3, 6, 4) in its Y-up space.
LIGHT = Vector((3, -4, 6)).normalized()

cam_data = bpy.data.cameras.new("Cam")
cam_data.lens = 70
cam = bpy.data.objects.new("Cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam


def aim(distance=3.2, height=0.62, target=(0, -0.12, 0.5), azimuth=0.0, elevation=0.12):
    t = Vector(target)
    direction = Vector((math.sin(azimuth), -math.cos(azimuth), elevation)).normalized()
    cam.location = t + direction * distance + Vector((0, 0, height - t.z)) * 0
    cam.rotation_euler = (t - cam.location).to_track_quat("-Z", "Y").to_euler()


# --- Toon materials --------------------------------------------------------------
STYLE = {
    "primary": "D9A35B",
    "secondary": "FFF4E2",
    "accent": "3B2A22",
    # As the app colours them: mango brows, the muzzle mask the second
    # colour lightened, a white blaze and socks.
    "markings": ["FFC21A", "FFF8EE", "FFFFFF", "FFFFFF"],
}
# The app fades the blush on darker coats; the sample coat is mid-light.
BLUSH_COLOUR, BLUSH_AMOUNT = "F07C7C", 0.55
PATTERN_NAMES = ["solid", "patches", "tabby", "brindle", "merle", "tuxedo", "pointed", "calico", "saddle", "spotted", "mask", "custom"]
INK = bpy.data.materials.new("Ink outline")
INK.use_backface_culling = True
if INK.node_tree is None:
    INK.use_nodes = True
for node in list(INK.node_tree.nodes):
    INK.node_tree.nodes.remove(node)
_out = INK.node_tree.nodes.new("ShaderNodeOutputMaterial")
_em = INK.node_tree.nodes.new("ShaderNodeEmission")
_em.inputs["Color"].default_value = srgb("2B2840")
INK.node_tree.links.new(_em.outputs[0], _out.inputs[0])


def toon(mat_name, colour_socket_builder):
    """Rebuilds a material as flat toon: three light bands times a colour."""
    mat = bpy.data.materials[mat_name]
    nt = mat.node_tree
    for node in list(nt.nodes):
        nt.nodes.remove(node)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    # The browser's toon material: the light's angle to the surface, mapped
    # to 0–1 and cut into three bands by its three-pixel ramp.
    geometry = nt.nodes.new("ShaderNodeNewGeometry")
    dot = nt.nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = LIGHT
    to01 = nt.nodes.new("ShaderNodeMath")
    to01.operation = "MULTIPLY_ADD"
    to01.inputs[1].default_value = 0.5
    to01.inputs[2].default_value = 0.5
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    stops = ramp.color_ramp.elements
    stops[0].position, stops[0].color = 0.0, (*[(160 / 255) ** 2.2] * 3, 1)
    stops[1].position, stops[1].color = 1 / 3, (*[(215 / 255) ** 2.2] * 3, 1)
    stops.new(2 / 3).color = (1, 1, 1, 1)
    mult = nt.nodes.new("ShaderNodeMix")
    mult.data_type = "RGBA"
    mult.blend_type = "MULTIPLY"
    mult.inputs["Factor"].default_value = 1.0
    emit = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(geometry.outputs["Normal"], dot.inputs[0])
    nt.links.new(dot.outputs["Value"], to01.inputs[0])
    nt.links.new(to01.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], mult.inputs[6])
    nt.links.new(colour_socket_builder(nt), mult.inputs[7])
    nt.links.new(mult.outputs[2], emit.inputs[0])
    nt.links.new(emit.outputs[0], out.inputs[0])


def flat(hexcode):
    def build(nt):
        rgb = nt.nodes.new("ShaderNodeRGB")
        rgb.outputs[0].default_value = srgb(hexcode)
        return rgb.outputs[0]

    return build


def coat_colour(nt):
    """Coat colour from the pattern attributes: under 0.25 the primary,
    0.25–0.75 the secondary, above 0.75 the accent; then markings on top."""
    rgb = {}
    for key in ("primary", "secondary", "accent"):
        node = nt.nodes.new("ShaderNodeRGB")
        node.name = key
        node.outputs[0].default_value = srgb(STYLE[key])
        rgb[key] = node.outputs[0]
    value = nt.nodes.new("ShaderNodeValue")
    value.name = "pattern_value"
    attr_nodes = []
    for k in range(3):
        attr = nt.nodes.new("ShaderNodeAttribute")
        attr.attribute_type = "GEOMETRY"
        attr.attribute_name = f"_PATTERNS{k}"
        attr.name = f"patterns{k}"
        attr_nodes.append(attr)
    # The chosen channel is wired in by set_pattern().
    pick = nt.nodes.new("ShaderNodeMath")
    pick.name = "pick"
    pick.operation = "ADD"
    pick.inputs[1].default_value = 0.0

    def step(edge, src):
        node = nt.nodes.new("ShaderNodeMath")
        node.operation = "GREATER_THAN"
        node.inputs[1].default_value = edge
        nt.links.new(src, node.inputs[0])
        return node.outputs[0]

    def mix(fac, a, b):
        node = nt.nodes.new("ShaderNodeMix")
        node.data_type = "RGBA"
        nt.links.new(fac, node.inputs["Factor"])
        nt.links.new(a, node.inputs[6])
        nt.links.new(b, node.inputs[7])
        return node.outputs[2]

    colour = mix(step(0.25, pick.outputs[0]), rgb["primary"], rgb["secondary"])
    colour = mix(step(0.75, pick.outputs[0]), colour, rgb["accent"])
    marks = nt.nodes.new("ShaderNodeAttribute")
    marks.attribute_type = "GEOMETRY"
    marks.attribute_name = "_MARKINGS"
    marks.name = "markings"
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(marks.outputs["Color"], sep.inputs[0])
    for i, src in enumerate([sep.outputs[0], sep.outputs[1], sep.outputs[2], marks.outputs["Alpha"]]):
        gate = nt.nodes.new("ShaderNodeMath")
        gate.operation = "MULTIPLY"
        gate.name = f"marking{i}"
        gate.inputs[1].default_value = 0.0
        nt.links.new(src, gate.inputs[0])
        c = nt.nodes.new("ShaderNodeRGB")
        c.name = f"marking_colour{i}"
        c.outputs[0].default_value = srgb(STYLE["markings"][i])
        colour = mix(step(0.5, gate.outputs[0]), colour, c.outputs[0])
    # Blush: blended softly from the spare pattern channel, as in the app.
    blush = nt.nodes.new("ShaderNodeMath")
    blush.operation = "MULTIPLY"
    blush.inputs[1].default_value = BLUSH_AMOUNT
    nt.links.new(attr_nodes[2].outputs["Alpha"], blush.inputs[0])
    pink = nt.nodes.new("ShaderNodeRGB")
    pink.outputs[0].default_value = srgb(BLUSH_COLOUR)
    return mix(blush.outputs[0], colour, pink.outputs[0])


toon("Coat", coat_colour)
for name, hexcode in (("Eye", "FFFFFF"), ("Iris_L", "6B4A2E"), ("Iris_R", "6B4A2E"), ("Ink", "2B2840"), ("Tongue", "F07C7C"),
                      ("Collar", "6B4FCB"), ("Charm", "FFC23D"), ("Bandana", "FF8A5B"), ("Cone", "F4F1FB"), ("Bandage", "FFFFFF")):
    toon(name, flat(hexcode))


def set_pattern(index):
    """Shows pattern `index` (0 solid) by wiring its channel into the coat."""
    nt = bpy.data.materials["Coat"].node_tree
    pick = nt.nodes["pick"]
    for link in list(pick.inputs[0].links):
        nt.links.remove(link)
    pick.inputs[0].default_value = 0.0
    if index == 0:
        return
    k, channel = divmod(index - 1, 4)
    attr = nt.nodes[f"patterns{k}"]
    if channel < 3:
        sep = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(attr.outputs["Color"], sep.inputs[0])
        nt.links.new(sep.outputs[channel], pick.inputs[0])
    else:
        nt.links.new(attr.outputs["Alpha"], pick.inputs[0])


def set_markings(on):
    nt = bpy.data.materials["Coat"].node_tree
    for i in range(4):
        nt.nodes[f"marking{i}"].inputs[1].default_value = 1.0 if i in on else 0.0


# Inverted-hull outline on every visible mesh, as the browser draws it.
MESHES = [o for o in bpy.data.objects if o.type == "MESH" and not o.name.startswith("Hit_")]
for obj in MESHES:
    obj.data.materials.append(INK)
    mod = obj.modifiers.new("Outline", "SOLIDIFY")
    mod.thickness = 0.007
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.use_rim = False
    mod.material_offset = len(obj.data.materials) - 1


# --- Shots ----------------------------------------------------------------------------


def show(ears=0, tail=0, extras=("Collar", "Charm_tag"), bandages=()):
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        name = obj.name
        visible = (
            name in ("Body", "Tongue")
            or name == f"Ears_{ears}"
            or name == f"Tail_{tail}"
            or name in extras
            or name in {f"Bandage_{b}" for b in bandages}
        )
        obj.hide_render = not visible


def keys(**values):
    for obj in MESHES:
        sk = obj.data.shape_keys
        if not sk:
            continue
        for block in sk.key_blocks[1:]:
            block.value = values.get(block.name, 0.0)


def pose(action=None, t=0.0):
    rig.animation_data.action = bpy.data.actions[action] if action else None
    if action:
        act = bpy.data.actions[action]
        start, end = act.frame_range
        scene.frame_set(int(round(start + (end - start) * t)))
    else:
        for pb in rig.pose.bones:
            pb.rotation_euler = (0, 0, 0)
            pb.location = (0, 0, 0)
            pb.scale = (1, 1, 1)
        scene.frame_set(1)


def shot(path, azimuth=-0.6, **framing):
    aim(azimuth=azimuth, **framing)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    return path


def sheet(name, frames, columns):
    """Lays rendered frames out in a grid, left to right, top to bottom."""
    images = [np.array(bpy.data.images.load(f).pixels[:]).reshape(SIZE, SIZE, 4) for f in frames]
    rows = math.ceil(len(images) / columns)
    grid = np.ones((rows * SIZE, columns * SIZE, 4), dtype=np.float32)
    grid[..., :3] = np.array(srgb("FFF8EF")[:3]) ** (1 / 2.2)
    for i, img in enumerate(images):
        r, c = divmod(i, columns)
        y = (rows - 1 - r) * SIZE
        cell = grid[y : y + SIZE, c * SIZE : (c + 1) * SIZE]
        alpha = img[..., 3:4]
        cell[..., :3] = img[..., :3] * alpha + cell[..., :3] * (1 - alpha)
        cell[..., 3] = 1.0
    out = bpy.data.images.new(name, columns * SIZE, rows * SIZE, alpha=True)
    out.pixels = grid.ravel()
    out.filepath_raw = os.path.join(OUT, f"{name}.png")
    out.file_format = "PNG"
    out.save()
    for f in frames:
        os.remove(f)
    print("SHEET", out.filepath_raw, f"({len(frames)} views)")


def tmp(label):
    return os.path.join(OUT, f"_{label}.png")


set_pattern(0)
set_markings(())
show()
keys()
pose()

# 1. Turnaround: front, three-quarter, side, back three-quarter, back.
sheet("1-turnaround", [shot(tmp(f"turn{i}"), azimuth=a) for i, a in enumerate((0, -0.75, -math.pi / 2, -2.4, math.pi))], 5)

# 2. Moods: face key and a frame of the mood loop.
moods = [("idle_happy", "face_happy"), ("idle_neutral", None), ("idle_worried", "face_worried"), ("idle_unwell", "face_unwell"), ("examined", None), (None, "blink")]
frames = []
for i, (clip, face) in enumerate(moods):
    pose(clip, 0.25)
    keys(**({face: 1.0} if face else {}))
    frames.append(shot(tmp(f"mood{i}")))
keys()
sheet("2-moods", frames, 3)

# 3. Poses and movement.
frames = []
for i, (clip, t) in enumerate((("pose_stand", 0), ("pose_sit", 0), ("pose_lie", 0), ("sleep", 0.3), ("play_bow", 0.5), ("walk", 0.25), ("trot", 0.25), ("stretch", 0.5))):
    pose(clip, t)
    keys(**({"blink": 1.0} if clip == "sleep" else {}))
    frames.append(shot(tmp(f"pose{i}"), azimuth=-1.1))
keys()
pose()
sheet("3-poses", frames, 4)

# 4. Ears, close up.
sheet("4-ears", [(show(ears=e), shot(tmp(f"ear{e}"), azimuth=-0.5, distance=1.9, target=(0, -0.3, 0.78)))[1] for e in range(8)], 4)
show()

# 5. Tails, from the side and behind.
sheet("5-tails", [(show(tail=t), shot(tmp(f"tail{t}"), azimuth=-2.2, distance=2.4, target=(0, 0.2, 0.5)))[1] for t in range(6)], 3)
show()

# 6. Coat patterns, with sample colours.
frames = []
for i in range(len(PATTERN_NAMES)):
    set_pattern(i)
    frames.append(shot(tmp(f"pattern{i}"), azimuth=-0.9))
set_pattern(0)
sheet("6-patterns", frames, 4)

# 7. Body shapes: build, figure, muzzle, coat.
shapes = ["build_small", "build_large", "figure_stocky", "figure_slender", "figure_shortLegs",
          "muzzle_snub", "muzzle_long", "muzzle_broad", "muzzle_bearded", "coat_fluffy", "coat_curly", "coat_wire"]
frames = []
for i, name in enumerate(shapes):
    keys(**{name: 1.0})
    frames.append(shot(tmp(f"shape{i}"), azimuth=-1.0))
keys()
sheet("7-shapes", frames, 4)

# 8. Accessories, markings and bandages.
frames = []
for i, (extras, marks, bandages) in enumerate((
    (("Collar", "Bandana"), (), ()),
    (("Collar", "RecoveryCone"), (), ()),
    (("Collar", "Charm_heart"), (), ()),
    (("Collar", "Charm_star"), (), ()),
    (("Collar",), (0, 1, 2, 3), ()),
    (("Collar",), (), ("head", "eyes", "mouth", "chest", "front_left_leg", "back_left_leg")),
    (("Collar",), (), ("ears", "belly", "back", "front_right_leg", "back_right_leg", "tail")),
)):
    show(extras=extras, bandages=bandages)
    set_markings(marks)
    frames.append(shot(tmp(f"extra{i}"), azimuth=-0.8 if i != 6 else -2.3))
set_markings(())
sheet("8-accessories", frames, 4)

# 9. Body regions: each region in its own colour, to check the map the
# exam's highlight uses.
REGION_COLOURS = ["E5484D", "FFFFFF", "FFC23D", "2B2840", "FF8A5B", "5FB33F", "6B4FCB", "3A8DDE", "8FD3FF", "1F6F3F", "9BE07A", "C04CC0"]
regions = bpy.data.materials.new("Regions")
nt = regions.node_tree if regions.node_tree else (setattr(regions, "use_nodes", True) or regions.node_tree)


def region_colour(nt):
    colour = None
    for k in range(3):
        attr = nt.nodes.new("ShaderNodeAttribute")
        attr.attribute_type = "GEOMETRY"
        attr.attribute_name = f"_REGIONS{k}"
        sep = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(attr.outputs["Color"], sep.inputs[0])
        for ch, src in enumerate([sep.outputs[0], sep.outputs[1], sep.outputs[2], attr.outputs["Alpha"]]):
            rgb = nt.nodes.new("ShaderNodeRGB")
            rgb.outputs[0].default_value = srgb(REGION_COLOURS[k * 4 + ch])
            gt = nt.nodes.new("ShaderNodeMath")
            gt.operation = "GREATER_THAN"
            gt.inputs[1].default_value = 0.5
            nt.links.new(src, gt.inputs[0])
            if colour is None:
                colour = rgb.outputs[0]
                continue
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            nt.links.new(gt.outputs[0], mix.inputs["Factor"])
            nt.links.new(colour, mix.inputs[6])
            nt.links.new(rgb.outputs[0], mix.inputs[7])
            colour = mix.outputs[2]
    return colour


toon("Regions", region_colour)
for obj in MESHES:
    if obj.name == "Body" or obj.name.startswith(("Ears_", "Tail_")):
        for i, slot in enumerate(obj.material_slots):
            if slot.material and slot.material.name != "Ink outline":
                obj.material_slots[i].material = regions
show(extras=())
frames = [shot(tmp(f"region{i}"), azimuth=a) for i, a in enumerate((0, -0.9, -math.pi / 2, -2.4, math.pi))]
pose("pose_sit")
frames.append(shot(tmp("region_under"), azimuth=-0.5, elevation=-0.5))
pose()
sheet("9-regions", frames, 3)
