"""Exports an open pet .blend to an uncompressed GLB.

Run through `pnpm avatar:export`, which opens the .blend, runs this,
compresses the result and checks it against the 3D model contract:

    blender --background art/blender/dog.blend --python scripts/blender/export.py -- out.glb

Every object is exported, hidden or not: the app chooses which ear, tail,
accessory and bandage shows. With --room, the cameras and texture
coordinates go too. The pose is the rest pose and every shape key
is at 0, so the app starts from the base pet.
"""

import sys

import bpy

args = sys.argv[sys.argv.index("--") + 1 :]
out = args[0]
# A room also carries its cameras and the photo frame's UVs.
room = "--room" in args

for obj in bpy.data.objects:
    if obj.type == "MESH" and obj.data.shape_keys:
        for key in obj.data.shape_keys.key_blocks:
            key.value = 0.0
for obj in bpy.data.objects:
    if obj.type == "ARMATURE" and obj.animation_data:
        obj.animation_data.action = None

bpy.ops.export_scene.gltf(
    filepath=out,
    export_format="GLB",
    use_selection=False,
    use_visible=False,
    use_renderable=False,
    export_yup=True,
    export_apply=False,
    export_texcoords=room,
    export_normals=True,
    export_tangents=False,
    export_materials="EXPORT",
    export_vertex_color="NONE",
    export_attributes=True,
    export_skins=True,
    export_all_influences=False,
    export_morph=True,
    # Shape keys keep the base normals: half the size, and the toon ramp's
    # bands barely move under these gentle shapes.
    export_morph_normal=False,
    export_animations=True,
    export_animation_mode="ACTIONS",
    export_extras=False,
    export_cameras=room,
)
print("EXPORTED", out)
