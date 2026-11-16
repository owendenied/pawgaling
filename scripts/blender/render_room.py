"""Renders review sheets of a room .blend, with a pet in it, in the app's
toon look, for each time of day and both layouts.

    blender --background art/blender/living-room.blend --python scripts/blender/render_room.py -- art/renders/living-room art/blender/dog.blend

The room's materials are named after design tokens; each time of day
sets the key light's colour and the sky's tokens, as the app does. The
.blend files aren't changed; nothing is saved.
"""

import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1 :]
OUT = os.path.abspath(ARGS[0])
PET = os.path.abspath(ARGS[1]) if len(ARGS) > 1 and not "=" in ARGS[1] else None
# Options: pose=sit (the pet's pose clip), phone=0.96 and desktop=1.45
# (each framing's width ÷ height).
OPTIONS = dict(arg.split("=", 1) for arg in ARGS[1:] if "=" in arg)
ASPECT = {"phone": float(OPTIONS.get("phone", 390 / 406)), "desktop": float(OPTIONS.get("desktop", 1.45))}
os.makedirs(OUT, exist_ok=True)
scene = bpy.context.scene
W, H = 640, 640


def srgb(hexcode):
    def lin(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (*(lin(int(hexcode[i : i + 2], 16)) for i in (0, 2, 4)), 1.0)


# The times of day: the key light's colour and the sky's tokens, as in
# src/lib/rooms (the app's palettes).
TIMES = {
    "day": {"light": "FFFFFF", "Sky1": "CDE8F6", "Sky2": "DDEFF8", "Sky3": "EDF6F4", "Sky4": "FFF0C9", "Rooftop": "B9706A", "Leaf": "5C8A4E", "Trunk": "5A3B2A"},
    "dusk": {"light": "FFE2C4", "Sky1": "FFE6A8", "Sky2": "FFCF8C", "Sky3": "F8AE8A", "Sky4": "E89A8E", "Rooftop": "B9706A", "Leaf": "5C8A4E", "Trunk": "5A3B2A"},
    "night": {"light": "9C9CD8", "Sky1": "34296F", "Sky2": "41348A", "Sky3": "5241A0", "Sky4": "6650B4", "Rooftop": "2E2456", "Leaf": "3D5E45", "Trunk": "33503B"},
}
# The window's sky and the scene behind it aren't lit by the room's light.
UNLIT = {"Sky1", "Sky2", "Sky3", "Sky4", "Sun", "Ceiling"}
SKY_OBJECTS = {"Sky"}
PET_COLOURS = {"Coat": "D9A35B", "Eye": "FFFFFF", "Iris_L": "2B2840", "Iris_R": "2B2840", "Ink": "2B2840", "Tongue": "F07C7C", "Collar": "7A4FF0", "Charm": "FFC21A"}

# --- Engine and colour -----------------------------------------------------------------
engines = {item.identifier for item in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items}
scene.render.engine = next(e for e in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT") if e in engines)
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.render.image_settings.file_format = "PNG"
world = bpy.data.worlds.new("Paper")
scene.world = world
world.color = srgb("FFF8EF")[:3]

# --- The pet, appended from its .blend ------------------------------------------------
if PET:
    with bpy.data.libraries.load(PET) as (src, dst):
        dst.objects = [n for n in src.objects if n in ("Body", "Rig", "Tongue", "Collar", "Charm_tag") or n in ("Ears_1" if "dog" in PET else "Ears_0", "Tail_0")]
    for obj in dst.objects:
        if obj is not None:
            scene.collection.objects.link(obj)
    # The pet stands on the room's spot, in the asked-for pose.
    rig = bpy.data.objects.get("Rig")
    # Lying down, the pet goes on the room's lying spot where it has one.
    lying = OPTIONS.get("pose") == "lie" and bpy.data.objects.get("Spot_lie")
    spot = lying or bpy.data.objects.get("Spot_stand")
    if rig and spot:
        rig.location = spot.location
    # The rig brought its clips with it (they're on its animation tracks).
    clip = bpy.data.actions.get(f"pose_{OPTIONS.get('pose', '')}")
    if rig and clip:
        rig.animation_data_create()
        rig.animation_data.action = clip
        scene.frame_set(1)

LIGHT = Vector((-3, -4, 6)).normalized()  # from the window's side, above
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


def toon(mat, unlit=False):
    """Rebuilds a material as flat toon: three light bands from the key
    light's angle, times its colour, times the material's colour."""
    nt = mat.node_tree
    for node in list(nt.nodes):
        nt.nodes.remove(node)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    rgb = nt.nodes.new("ShaderNodeRGB")
    rgb.name = "colour"
    if unlit:
        nt.links.new(rgb.outputs[0], emit.inputs[0])
    else:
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
        light = nt.nodes.new("ShaderNodeRGB")
        light.name = "light"
        a = nt.nodes.new("ShaderNodeMix")
        a.data_type = "RGBA"
        a.blend_type = "MULTIPLY"
        a.inputs["Factor"].default_value = 1.0
        b = nt.nodes.new("ShaderNodeMix")
        b.data_type = "RGBA"
        b.blend_type = "MULTIPLY"
        b.inputs["Factor"].default_value = 1.0
        nt.links.new(geometry.outputs["Normal"], dot.inputs[0])
        nt.links.new(dot.outputs["Value"], to01.inputs[0])
        nt.links.new(to01.outputs[0], ramp.inputs[0])
        nt.links.new(ramp.outputs[0], a.inputs[6])
        nt.links.new(rgb.outputs[0], a.inputs[7])
        nt.links.new(a.outputs[2], b.inputs[6])
        nt.links.new(light.outputs[0], b.inputs[7])
        nt.links.new(b.outputs[2], emit.inputs[0])
    nt.links.new(emit.outputs[0], out.inputs[0])


ROOM_TOKENS = {}
for mat in list(bpy.data.materials):
    if mat == INK:
        continue
    if mat.node_tree is None:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    colour = bsdf.inputs["Base Color"].default_value[:] if bsdf else (1, 1, 1, 1)
    toon(mat, unlit=mat.name in UNLIT)
    if mat.name in PET_COLOURS:
        mat.node_tree.nodes["colour"].outputs[0].default_value = srgb(PET_COLOURS[mat.name])
    else:
        mat.node_tree.nodes["colour"].outputs[0].default_value = colour
    ROOM_TOKENS[mat.name] = mat

# The pet stands on its spot, everything shows at rest.
for obj in bpy.data.objects:
    if obj.type == "MESH" and obj.data.shape_keys:
        for key in obj.data.shape_keys.key_blocks:
            key.value = 0.0
for obj in [o for o in bpy.data.objects if o.type == "MESH"]:
    if obj.name in SKY_OBJECTS or obj.name == "Frame_photo":
        continue
    obj.data.materials.append(INK)
    mod = obj.modifiers.new("Outline", "SOLIDIFY")
    # Furniture gets a slightly heavier line than the pet: it's further away.
    mod.thickness = 0.007 if obj.name in ("Body", "Tongue", "Collar", "Charm_tag") or obj.name.startswith(("Ears", "Tail")) else 0.012
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.use_rim = False
    mod.material_offset = len(obj.data.materials) - 1


def set_time(name):
    t = TIMES[name]
    for mat in ROOM_TOKENS.values():
        nodes = mat.node_tree.nodes
        if "light" in nodes:
            nodes["light"].outputs[0].default_value = srgb(t["light"])
        if mat.name in t:
            nodes["colour"].outputs[0].default_value = srgb(t[mat.name])


def shot(path, cam, aspect):
    scene.camera = bpy.data.objects[cam]
    scene.render.resolution_x = W if aspect >= 1 else int(H * aspect)
    scene.render.resolution_y = int(W / aspect) if aspect >= 1 else H
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    return path


frames = []
for time in TIMES:
    set_time(time)
    frames.append((shot(os.path.join(OUT, f"_{time}-phone.png"), "Cam_phone", ASPECT["phone"]), time, "phone"))
    frames.append((shot(os.path.join(OUT, f"_{time}-desktop.png"), "Cam_desktop", ASPECT["desktop"]), time, "desktop"))

# A sheet: one row per time of day, phone then desktop.
images = [np.array(bpy.data.images.load(f).pixels[:]).reshape(bpy.data.images.load(f).size[1], bpy.data.images.load(f).size[0], 4) for f, _, _ in frames]
row_h = max(img.shape[0] for img in images)
widths = [images[0].shape[1], images[1].shape[1]]
grid = np.ones((row_h * 3, sum(widths) + 20, 4), dtype=np.float32)
for i, img in enumerate(images):
    r, c = divmod(i, 2)
    y = (2 - r) * row_h + (row_h - img.shape[0])
    x = 0 if c == 0 else widths[0] + 20
    grid[y : y + img.shape[0], x : x + img.shape[1]] = img
out = bpy.data.images.new("room", grid.shape[1], grid.shape[0], alpha=True)
out.pixels = grid.ravel()
out.filepath_raw = os.path.join(OUT, "room.png")
out.file_format = "PNG"
out.save()
for f, _, _ in frames:
    os.remove(f)
print("SHEET", out.filepath_raw)
