import { getBounds, type Document, type Node } from "@gltf-transform/core";

import type { Species } from "@/lib/types/common";

import {
  ACCESSORIES,
  ALL_CLIPS,
  BANDAGES,
  BODY_MESH,
  COAT_ATTRIBUTES,
  HIT_MESHES,
  MATERIALS,
  MODEL_BUDGET,
  requiredNodes,
  SHAPE_KEYS,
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

  // The most that can be on screen at once: the body, the largest ear,
  // tail and bandage variant, and every accessory. Tap meshes never draw.
  const largest = (names: readonly string[]) =>
    Math.max(0, ...names.map((name) => triangles(nodes.get(name))));
  const variants = variantMeshes(species);
  const visible =
    triangles(nodes.get(BODY_MESH)) +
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

  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  if (scene) {
    const hits = new Set<string>(HIT_MESHES);
    const visibleScene = scene
      .listChildren()
      .filter((node) => !hits.has(node.getName()));
    if (visibleScene.length) {
      const heights = visibleScene.map((node) => getBounds(node));
      const height =
        Math.max(...heights.map((b) => b.max[1])) -
        Math.min(...heights.map((b) => b.min[1]));
      const { min, max } = MODEL_BUDGET.height;
      if (height < min || height > max) {
        problems.push(
          `The pet is ${height.toFixed(2)} m tall; the contract expects ${min}–${max} m`,
        );
      }
    }
  }

  return problems;
}
