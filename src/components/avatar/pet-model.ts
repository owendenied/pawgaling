import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

import { BRAND_COLORS } from "@/lib/design/brand-colors";
import { CLIPS, HIT_MESHES } from "@/lib/avatar/model-contract";
import { BODY_REGIONS, type BodyRegion } from "@/lib/types/body-regions";

import type { ModelLook } from "./model-look";
import {
  coatMaterial,
  outlineMaterial,
  regionUniforms,
  toonMaterial,
  toonRamp,
  withRegions,
  type CoatUniforms,
  type RegionUniforms,
} from "./toon";

/*
 * Turning the shared 3D model into one pet: its own toon materials and
 * outlines, additive mood clips, and a look applied to it. Used by the
 * live 3D pet and by the still portraits.
 */

// The pet faces the viewer, turned just enough (about 7°) that its legs
// don't line up behind each other.
export const TURN = -0.12;
const OUTLINE_WIDTH = 0.007;
// Mood loops, actions, reactions and idles move only the head, ears,
// tail, chest, mouth and tongue, so they play on top of whichever pose
// the pet holds.
const LAYERED = new Set<string>([
  ...CLIPS.moods,
  ...CLIPS.actions,
  ...CLIPS.reactions,
  ...CLIPS.idles,
]);

export interface Built {
  root: THREE.Object3D;
  /** Contract nodes by name (a node with several materials is a group). */
  nodes: Map<string, THREE.Object3D>;
  /** Every mesh that has shape keys, outlines included. */
  morphing: THREE.Mesh[];
  /** Each material once per kind of mesh (with or without region values). */
  materials: THREE.MeshToonMaterial[];
  coat: CoatUniforms;
  /** Lights up the picked body region (see `highlight`). */
  regions: RegionUniforms;
  clips: Map<string, THREE.AnimationClip>;
  /** Meshes that carry the model's region values: where a tap can land. */
  surfaces: THREE.Mesh[];
  /** The invisible tap area for each body region. */
  hits: Map<BodyRegion, THREE.Mesh>;
  /** The open mouth (its dark inside and the tongue) and the bones that open it. */
  mouth: {
    node: THREE.Object3D;
    bones: [THREE.Object3D, THREE.Vector3][];
  } | null;
}

/**
 * The body region at a point of the pet's surface: the region most of
 * the hit triangle's corners belong to, from the model's per-vertex
 * region values.
 *
 * @returns The region, or null for a mesh without region values.
 */
export function regionOfFace(
  geometry: THREE.BufferGeometry,
  corners: readonly number[],
): BodyRegion | null {
  const totals = new Array<number>(BODY_REGIONS.length).fill(0);
  for (let k = 0; k * 4 < BODY_REGIONS.length; k++) {
    const values = geometry.getAttribute(`_regions${k}`);
    if (!values) return null;
    for (const corner of corners) {
      totals[k * 4] += values.getX(corner);
      totals[k * 4 + 1] += values.getY(corner);
      totals[k * 4 + 2] += values.getZ(corner);
      totals[k * 4 + 3] += values.getW(corner);
    }
  }
  const best = totals.indexOf(Math.max(...totals));
  return totals[best] > 0 ? BODY_REGIONS[best] : null;
}

/**
 * The body region a tap area belongs to.
 *
 * @param name - A mesh's name, or its group's for a multi-material node.
 * @returns The region, or null for any other mesh.
 */
export function regionOfHit(name: string): BodyRegion | null {
  const index = HIT_MESHES.indexOf(name);
  return index < 0 ? null : BODY_REGIONS[index];
}

/**
 * Clones the shared model for one pet: its own materials (so two pets can
 * have different coats), toon shading, an outline on every visible mesh
 * (none with `outline: false`, for a pet in the background), and mood
 * clips turned additive against the standing pose.
 */
export function build(
  scene: THREE.Object3D,
  animations: THREE.AnimationClip[],
  { outline: outlined = true }: { outline?: boolean } = {},
): Built {
  const root = cloneSkinned(scene);
  const ramp = toonRamp();
  const regions = regionUniforms();
  const coat = coatMaterial(ramp);
  coat.material.name = "Coat";
  // Materials by source name, and whether the mesh carries region values.
  const materials = new Map<string, THREE.MeshToonMaterial>([
    ["Coat|regions", withRegions(coat.material, regions)],
  ]);
  const outline = outlineMaterial(BRAND_COLORS.ink, OUTLINE_WIDTH);
  const regionOutline = outlineMaterial(
    BRAND_COLORS.ink,
    OUTLINE_WIDTH,
    regions,
  );
  const nodes = new Map<string, THREE.Object3D>();
  const morphing: THREE.Mesh[] = [];
  const meshes: THREE.Mesh[] = [];
  const surfaces: THREE.Mesh[] = [];
  const hits = new Map<BodyRegion, THREE.Mesh>();

  root.traverse((object) => {
    if (object.name) nodes.set(object.name, object);
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh) meshes.push(mesh);
  });
  for (const mesh of meshes) {
    // The skinned body moves outside its rest-pose bounds.
    mesh.frustumCulled = false;
    // Tap areas are for hit-testing only. A node with one material is the
    // mesh itself; with several, it's a group holding one mesh per material.
    const region =
      regionOfHit(mesh.name) ?? regionOfHit(mesh.parent?.name ?? "");
    if (region) {
      mesh.visible = false;
      hits.set(region, mesh);
      continue;
    }
    const source = mesh.material as THREE.Material;
    const hasRegions = mesh.geometry.getAttribute("_regions0") !== undefined;
    const key = `${source.name}${hasRegions ? "|regions" : ""}`;
    let material = materials.get(key);
    if (!material) {
      material = toonMaterial("#ffffff", ramp);
      material.name = source.name;
      if (hasRegions) withRegions(material, regions);
      materials.set(key, material);
    }
    mesh.material = material;
    if (hasRegions) surfaces.push(mesh);
    if (mesh.morphTargetInfluences) morphing.push(mesh);

    // A pet in the background goes without outlines, to keep the scene
    // light on a phone.
    if (!outlined) continue;

    // The outline is a child, so it shows and hides with its mesh.
    const hull = mesh.clone() as THREE.Mesh;
    hull.material = hasRegions ? regionOutline : outline;
    hull.position.set(0, 0, 0);
    hull.rotation.set(0, 0, 0);
    hull.scale.set(1, 1, 1);
    if (mesh.morphTargetInfluences)
      hull.morphTargetInfluences = mesh.morphTargetInfluences;
    mesh.add(hull);
  }

  const byName = new Map(animations.map((clip) => [clip.name, clip]));
  const stand = byName.get("pose_stand");
  const clips = new Map<string, THREE.AnimationClip>();
  for (const [name, clip] of byName) {
    clips.set(
      name,
      LAYERED.has(name) && stand
        ? THREE.AnimationUtils.makeClipAdditive(clip.clone(), 0, stand)
        : clip,
    );
  }
  const tongue = nodes.get("Tongue");
  const mouthBones = (["mouth", "tongue"] as const)
    .map((name) => nodes.get(name))
    .filter((bone) => bone !== undefined)
    .map((bone): [THREE.Object3D, THREE.Vector3] => [
      bone,
      bone.position.clone(),
    ]);

  return {
    root,
    nodes,
    morphing,
    materials: [...materials.values()],
    coat: coat.uniforms,
    regions,
    clips,
    surfaces,
    hits,
    mouth: tongue ? { node: tongue, bones: mouthBones } : null,
  };
}

// How far (in metres) a clip slides the mouth or tongue bone before the
// mouth counts as open.
const MOUTH_OPEN = 0.002;

/**
 * Shows the open mouth only while a clip opens it (panting, eating,
 * yawning). Shut, it's hidden: it sits just under the skin, and a long
 * muzzle leaves too little skin over it, so it would show through as a
 * dark oval under the nose. Call after the clips have moved the bones.
 */
export function showMouth(built: Built) {
  const mouth = built.mouth;
  if (!mouth) return;
  mouth.node.visible = mouth.bones.some(
    ([bone, rest]) => bone.position.distanceToSquared(rest) > MOUTH_OPEN ** 2,
  );
}

/** Shows, hides, reshapes and recolours the pet for a look. */
export function apply(built: Built, look: ModelLook) {
  for (const [name, node] of built.nodes) {
    if (
      /^(Ears_|Tail_|Charm_|Bandage_)/.test(name) ||
      ["Bandana", "RecoveryCone"].includes(name)
    ) {
      node.visible = look.visible.has(name);
    }
  }
  for (const mesh of built.morphing) {
    const dictionary = mesh.morphTargetDictionary ?? {};
    const influences = mesh.morphTargetInfluences ?? [];
    for (const [key, index] of Object.entries(dictionary)) {
      influences[index] = look.influences[key] ?? 0;
    }
  }
  const color = (name: string, hex: string) => {
    for (const material of built.materials) {
      if (material.name === name) material.color.set(hex);
    }
  };
  color("Coat", look.colors.primary);
  color("Eye", look.colors.eye);
  color("Iris_L", look.colors.irisLeft);
  color("Iris_R", look.colors.irisRight);
  color("Ink", look.colors.ink);
  color("Tongue", look.colors.tongue);
  color("Collar", look.colors.collar);
  color("Charm", look.colors.charm);
  color("Bandana", look.colors.bandana);
  color("Cone", look.colors.cone);
  color("Bandage", look.colors.bandage);
  const coat = built.coat;
  coat.patternSet.value = look.pattern?.set ?? 0;
  coat.patternChannel.value = look.pattern?.channel ?? -1;
  coat.coatSecondary.value.set(look.colors.secondary);
  coat.coatAccent.value.set(look.colors.accent);
  coat.blushColor.value.set(look.colors.blush);
  coat.blushAmount.value = look.blush;
  look.colors.markings.forEach((hex, i) =>
    coat.markingColors.value[i].set(hex),
  );
  coat.markingOn.value.set(
    ...(look.markings.map((on) => (on ? 1 : 0)) as [
      number,
      number,
      number,
      number,
    ]),
  );
}

/**
 * The framing every 3D pet shares, live or in a portrait: a narrow lens
 * looking a little down at the pet, and one key light at full strength
 * (with no tone mapping, the lit band shows a colour at its exact hex).
 */
export const STAGE = {
  fov: 28,
  camera: [0, 0.78, 2.75] as [number, number, number],
  target: [0, 0.48, 0] as [number, number, number],
  light: [3, 6, 4] as [number, number, number],
  lightIntensity: Math.PI,
};

/**
 * Lights up the picked region right on the pet's surface (its colour
 * leans toward ube, with an ube rim and outline); null lights nothing.
 */
export function highlight(built: Built, region: BodyRegion | null) {
  const index = region ? BODY_REGIONS.indexOf(region) : -1;
  built.regions.regionSet.value = index < 0 ? 0 : Math.floor(index / 4);
  built.regions.regionChannel.value = index < 0 ? -1 : index % 4;
}
