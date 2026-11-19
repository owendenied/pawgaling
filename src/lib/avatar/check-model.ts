import {
  getBounds,
  type Accessor,
  type Document,
  type mat4,
  type Node,
  type Primitive,
} from "@gltf-transform/core";

import { BODY_REGIONS } from "@/lib/types/body-regions";
import type { Species } from "@/lib/types/common";
import { AVATAR_MARKINGS } from "@/lib/types/pet";

import {
  ACCESSORIES,
  ALL_CLIPS,
  BANDAGE_HEAL,
  BANDAGES,
  BODY_MESH,
  COAT_ATTRIBUTES,
  MATERIALS,
  MODEL_BUDGET,
  REGION_ATTRIBUTES,
  requiredNodes,
  SHAPE_KEYS,
  TONGUE,
  variantMeshes,
} from "./model-contract";

function triangles(node: Node | undefined): number {
  let count = 0;
  for (const primitive of node?.getMesh()?.listPrimitives() ?? []) {
    const indices = primitive.getIndices();
    count +=
      (indices?.getCount() ??
        primitive.getAttribute("POSITION")?.getCount() ??
        0) / 3;
  }
  return count;
}

function shapeKeys(node: Node): string[] {
  const names = node.getMesh()?.getExtras().targetNames;
  return Array.isArray(names) ? names.map(String) : [];
}

/** Whether any vertex of these primitives has `channel` of `attribute` over 0.5. */
function painted(
  primitives: readonly Primitive[],
  attribute: string,
  channel: number,
): boolean {
  const element: number[] = [];
  return primitives.some((primitive) => {
    const accessor = primitive.getAttribute(attribute);
    if (!accessor) return false;
    for (let i = 0; i < accessor.getCount(); i++) {
      accessor.getElement(i, element);
      if ((element[channel] ?? 0) > 0.5) return true;
    }
    return false;
  });
}

/** Whether a shape key's position offsets move any vertex at all. */
function moves(offsets: Accessor | null | undefined): boolean {
  if (!offsets) return false;
  const element: number[] = [];
  for (let i = 0; i < offsets.getCount(); i++) {
    offsets.getElement(i, element);
    if (element.some((value) => Math.abs(value) > 1e-6)) return true;
  }
  return false;
}

// Column-major 4×4 matrices, as glTF stores them.
function multiply(a: mat4, b: mat4): number[] {
  const out = new Array<number>(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += a[k * 4 + row] * b[col * 4 + k];
      out[col * 4 + row] = sum;
    }
  }
  return out;
}

/**
 * The body's height in its rest pose. A compressed skinned mesh stores
 * its positions scaled into -1…1 and moves the real scale into the skin's
 * inverse bind matrices, so each vertex is placed through its main bone.
 */
function restHeight(node: Node): number {
  const skin = node.getSkin();
  if (!skin) {
    const bounds = getBounds(node);
    return bounds.max[1] - bounds.min[1];
  }
  const joints = skin.listJoints();
  const inverse = skin.getInverseBindMatrices();
  const toWorld = joints.map((joint, i) =>
    multiply(
      joint.getWorldMatrix(),
      (inverse?.getElement(i, []) as mat4 | undefined) ??
        ([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] as mat4),
    ),
  );
  let low = Infinity;
  let high = -Infinity;
  const p: number[] = [];
  const j: number[] = [];
  const w: number[] = [];
  for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
    const position = primitive.getAttribute("POSITION");
    const jointIds = primitive.getAttribute("JOINTS_0");
    const weights = primitive.getAttribute("WEIGHTS_0");
    if (!position || !jointIds || !weights) continue;
    for (let v = 0; v < position.getCount(); v++) {
      position.getElement(v, p);
      jointIds.getElement(v, j);
      weights.getElement(v, w);
      const main = j[w.indexOf(Math.max(...w))];
      const m = toWorld[main];
      const y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
  }
  return high - low;
}

/**
 * Checks a pet model against the 3D model contract
 * (src/lib/avatar/model-contract.ts).
 *
 * @param document - The model, read with glTF Transform.
 * @param species - Which species the model is for; ear and tail variant
 *   counts differ.
 * @param bytes - The file's size, to check against the budget.
 * @returns Every problem found, in plain words; empty when the model
 *   meets the contract.
 */
export function checkModel(
  document: Document,
  species: Species,
  bytes: number,
): string[] {
  const root = document.getRoot();
  const problems: string[] = [];
  const nodes = new Map(root.listNodes().map((node) => [node.getName(), node]));

  for (const name of requiredNodes(species)) {
    if (!nodes.has(name)) problems.push(`Missing node "${name}"`);
  }

  // Every bandage shrinks as the pet heals.
  for (const name of BANDAGES) {
    const node = nodes.get(name);
    if (node && !shapeKeys(node).includes(BANDAGE_HEAL)) {
      problems.push(`"${name}" is missing the shape key "${BANDAGE_HEAL}"`);
    }
  }

  // Ears and tails swap in for each other, so they must deform with the
  // body: every shape key the body has, they have too.
  for (const name of [BODY_MESH, ...variantMeshes(species)]) {
    const node = nodes.get(name);
    if (!node) continue;
    const keys = shapeKeys(node);
    const missing = SHAPE_KEYS.filter((key) => !keys.includes(key));
    if (missing.length) {
      problems.push(`"${name}" is missing shape keys: ${missing.join(", ")}`);
    }
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      if (primitive.listTargets().length !== keys.length) {
        problems.push(`"${name}" has shape keys without names`);
        break;
      }
    }
  }

  const clips = new Set(root.listAnimations().map((clip) => clip.getName()));
  const missingClips = ALL_CLIPS.filter((clip) => !clips.has(clip));
  if (missingClips.length) {
    problems.push(`Missing clips: ${missingClips.join(", ")}`);
  }

  const materials = new Set(root.listMaterials().map((m) => m.getName()));
  for (const name of MATERIALS) {
    if (!materials.has(name)) problems.push(`Missing material "${name}"`);
  }

  // The coat's pattern and marking values travel on every vertex the coat
  // material draws, on the body and on every ear and tail variant.
  for (const name of [BODY_MESH, ...variantMeshes(species)]) {
    const primitives = nodes.get(name)?.getMesh()?.listPrimitives() ?? [];
    const coat = primitives.filter(
      (p) => p.getMaterial()?.getName() === "Coat",
    );
    if (primitives.length && !coat.length) {
      problems.push(`"${name}" has no part drawn with the "Coat" material`);
    }
    const missing = COAT_ATTRIBUTES.filter((attribute) =>
      coat.some((primitive) => !primitive.getAttribute(attribute)),
    );
    if (missing.length) {
      problems.push(
        `"${name}" is missing coat attributes: ${missing.join(", ")}`,
      );
    }
    // Every part of the body (eyes and mouth too) knows its region.
    const noRegions = REGION_ATTRIBUTES.filter((attribute) =>
      primitives.some((primitive) => !primitive.getAttribute(attribute)),
    );
    if (noRegions.length) {
      problems.push(
        `"${name}" is missing region attributes: ${noRegions.join(", ")}`,
      );
    }
  }

  // The values must be there too, not just the names: compression once
  // wrote some out as zeros, which looks right in Blender and silently
  // breaks the app (no muzzle shapes, no markings, no leg highlight).
  const bodyPrimitives =
    nodes.get(BODY_MESH)?.getMesh()?.listPrimitives() ?? [];
  const everyPrimitive = root
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives());
  const unpainted = BODY_REGIONS.filter(
    (_, index) =>
      !painted(everyPrimitive, `_REGIONS${Math.floor(index / 4)}`, index % 4),
  );
  if (unpainted.length) {
    problems.push(`Body regions painted nowhere: ${unpainted.join(", ")}`);
  }
  const unmarked = AVATAR_MARKINGS.filter(
    (marking, index) =>
      // Eyebrows aren't painted on the 3D pets yet (Nov 2026): the trait
      // only shows on the drawn pet. Drop this exception once they are.
      marking !== "eyebrows" && !painted(bodyPrimitives, "_MARKINGS", index),
  );
  if (bodyPrimitives.length && unmarked.length) {
    problems.push(
      `Markings painted nowhere on the body: ${unmarked.join(", ")}`,
    );
  }
  // Every trait shape (build, figure, muzzle, coat) reshapes the coat
  // itself; the face keys and the blink only move the eyes and mouth.
  const bodyNode = nodes.get(BODY_MESH);
  const coatPart = bodyPrimitives.find(
    (primitive) => primitive.getMaterial()?.getName() === "Coat",
  );
  if (bodyNode && coatPart) {
    const keys = shapeKeys(bodyNode);
    const still = SHAPE_KEYS.filter((key) => {
      const index = keys.indexOf(key);
      return (
        !key.startsWith("face_") &&
        key !== "blink" &&
        index >= 0 &&
        !moves(coatPart.listTargets()[index]?.getAttribute("POSITION"))
      );
    });
    if (still.length) {
      problems.push(
        `Body shape keys that don't reshape the coat: ${still.join(", ")}`,
      );
    }
  }

  for (const texture of root.listTextures()) {
    const size = texture.getSize();
    if (size && Math.max(...size) > MODEL_BUDGET.textureSize) {
      problems.push(
        `Texture "${texture.getName()}" is ${size.join("×")}, over ${MODEL_BUDGET.textureSize}px`,
      );
    }
  }

  for (const skin of root.listSkins()) {
    if (skin.listJoints().length > MODEL_BUDGET.bones) {
      problems.push(
        `The rig has ${skin.listJoints().length} bones, over ${MODEL_BUDGET.bones}`,
      );
    }
  }
  for (const mesh of root.listMeshes()) {
    if (mesh.listPrimitives().some((p) => p.getAttribute("JOINTS_1"))) {
      problems.push(
        `"${mesh.getName()}" uses more than ${MODEL_BUDGET.weightsPerVertex} bone weights per vertex`,
      );
    }
  }

  // The most that can be on screen at once: the body and tongue, the
  // largest ear, tail and bandage variant, and every accessory. Tap meshes
  // never draw.
  const largest = (names: readonly string[]) =>
    Math.max(0, ...names.map((name) => triangles(nodes.get(name))));
  const variants = variantMeshes(species);
  const visible =
    triangles(nodes.get(BODY_MESH)) +
    triangles(nodes.get(TONGUE)) +
    largest(variants.filter((name) => name.startsWith("Ears_"))) +
    largest(variants.filter((name) => name.startsWith("Tail_"))) +
    largest(BANDAGES) +
    ACCESSORIES.reduce((sum, name) => sum + triangles(nodes.get(name)), 0);
  if (visible > MODEL_BUDGET.triangles) {
    problems.push(
      `Up to ${Math.round(visible)} triangles on screen, over ${MODEL_BUDGET.triangles}`,
    );
  }

  if (bytes > MODEL_BUDGET.bytes) {
    problems.push(
      `The file is ${(bytes / 1024 / 1024).toFixed(2)} MB, over ${MODEL_BUDGET.bytes / 1024 / 1024} MB`,
    );
  }

  const body = nodes.get(BODY_MESH);
  if (body) {
    const { min, max } = MODEL_BUDGET.height;
    const height = restHeight(body);
    if (height < min || height > max) {
      problems.push(
        `The pet is ${height.toFixed(2)} m tall; the contract expects ${min}–${max} m`,
      );
    }
  }

  return problems;
}
