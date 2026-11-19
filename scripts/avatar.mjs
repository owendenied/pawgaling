/**
 * Builds, exports and reviews the 3D pets and rooms with Blender, on any OS.
 *
 *   pnpm avatar:build [dog]   build the base .blend (refuses to overwrite)
 *   pnpm avatar:export [dog]  export, compress and check public/avatar/dog.glb
 *   pnpm avatar:sheet [dog]   render review sheets into art/renders/dog/
 *
 * The same commands take a room (`living-room`): its .blend, its export to
 * public/rooms/living-room.glb, and sheets of the room with the dog in it.
 *
 * Blender is found from the BLENDER environment variable, the usual
 * install folder for each OS, or the PATH.
 */
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const [command, species = "dog", ...rest] = process.argv.slice(2);
const SPECIES = ["dog", "cat"];
const ROOMS = [
  "living-room",
  "clinic-corner",
  "scrapbook-nook",
  "entryway",
  "backyard",
];
const room = ROOMS.includes(species);
if (
  !["build", "export", "sheet"].includes(command) ||
  !(SPECIES.includes(species) || room)
) {
  console.error(
    "Usage: node scripts/avatar.mjs build|export|sheet [dog|cat|<room>] [--force]",
  );
  process.exit(1);
}

function findBlender() {
  if (process.env.BLENDER) return process.env.BLENDER;
  const candidates =
    {
      win32: [
        "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe",
      ],
      darwin: ["/Applications/Blender.app/Contents/MacOS/Blender"],
    }[process.platform] ?? [];
  return candidates.find((path) => existsSync(path)) ?? "blender";
}

function blender(args) {
  const result = spawnSync(findBlender(), ["--background", ...args], {
    stdio: "inherit",
  });
  if (result.error) {
    console.error(
      `Couldn't start Blender (${result.error.message}). Set BLENDER to its path.`,
    );
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const blend = resolve("art", "blender", `${species}.blend`);

if (command === "build") {
  blender([
    "--factory-startup",
    "--python",
    room ? "scripts/blender/build_room.py" : "scripts/blender/build_base.py",
    "--",
    species,
    blend,
    ...rest,
  ]);
}

if (command === "sheet") {
  const out = resolve("art", "renders", species);
  mkdirSync(out, { recursive: true });
  blender(
    room
      ? [
          blend,
          "--python",
          "scripts/blender/render_room.py",
          "--",
          out,
          resolve("art", "blender", "dog.blend"),
        ]
      : [blend, "--python", "scripts/blender/render_sheet.py", "--", out],
  );
  console.log(`Review sheets in ${out}`);
}

if (command === "export") {
  if (!existsSync(blend)) {
    console.error(
      `${blend} doesn't exist yet: run pnpm avatar:build ${species} first.`,
    );
    process.exit(1);
  }
  const raw = join(tmpdir(), `pawgaling-${species}-${process.pid}.glb`);
  blender([
    blend,
    "--python",
    "scripts/blender/export.py",
    "--",
    raw,
    ...(room ? ["--room"] : []),
  ]);

  // Meshopt compresses the shape keys and animation too (Draco can't),
  // and three.js bundles its decoder, so nothing loads from a CDN.
  const { NodeIO } = await import("@gltf-transform/core");
  const { ALL_EXTENSIONS } = await import("@gltf-transform/extensions");
  const { meshopt, dedup, prune } = await import("@gltf-transform/functions");
  const { dropSilentLayers } = await import("./slim-clips.mjs");
  const { PropertyType } = await import("@gltf-transform/core");
  const { MeshoptEncoder, MeshoptDecoder } = await import("meshoptimizer");
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      "meshopt.encoder": MeshoptEncoder,
      "meshopt.decoder": MeshoptDecoder,
    });
  const document = await io.readBinary(new Uint8Array(readFileSync(raw)));
  if (!room) {
    // Most channels in the layered clips repeat the stand pose and add
    // nothing (slim-clips.mjs); the accessors they leave go next.
    const dropped = dropSilentLayers(document);
    console.log(`Dropped ${dropped} animation channels that add nothing`);
    await document.transform(prune({ propertyTypes: [PropertyType.ACCESSOR] }));
  }
  // Materials stay separate even when they look alike (the eye whites and
  // a bandage are both white), because the app recolours them by name.
  await document.transform(
    dedup({
      propertyTypes: [
        PropertyType.ACCESSOR,
        PropertyType.MESH,
        PropertyType.SKIN,
      ],
    }),
    // Pattern values only need 8 bits: the shader thresholds them. A pet
    // quantizes over one volume, so its meshes share one skin instead of a
    // copy each (per-mesh volumes need their own inverse bind matrices).
    // Rooms keep per-mesh volumes: their outline width depends on it.
    meshopt({
      encoder: MeshoptEncoder,
      level: "medium",
      quantizeGeneric: 8,
      quantizationVolume: room ? "mesh" : "scene",
    }),
    // No sparse() step: written after meshopt, every sparse accessor that
    // held data came out as zeros (the muzzle and worried-face shape keys,
    // the body's markings, and the chest, belly, back and leg regions).
    // check-model.test.ts now fails a model whose values went missing.
  );
  const folder = room ? "rooms" : "avatar";
  const target = resolve("public", folder, `${species}.glb`);
  mkdirSync(resolve("public", folder), { recursive: true });
  writeFileSync(target, await io.writeBinary(document));
  const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;
  console.log(
    `${target}: ${kb(statSync(raw).size)} raw, ${kb(statSync(target).size)} compressed`,
  );

  const check = spawnSync(
    "pnpm",
    [
      "exec",
      "vitest",
      "run",
      room
        ? "src/lib/rooms/check-room.test.ts"
        : "src/lib/avatar/check-model.test.ts",
    ],
    {
      stdio: "inherit",
      shell: process.platform === "win32",
    },
  );
  process.exit(check.status ?? 1);
}
