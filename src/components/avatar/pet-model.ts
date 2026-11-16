import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

import { BRAND_COLORS } from "@/lib/design/brand-colors";
import { CLIPS, HIT_MESHES } from "@/lib/avatar/model-contract";
import { BODY_REGIONS, type BodyRegion } from "@/lib/types/body-regions";

import type { ModelLook } from "./model-look";
import {
  coatMaterial,
  outlineMaterial,
  toonMaterial,
  toonRamp,
  type CoatUniforms,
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
  materials: Map<string, THREE.MeshToonMaterial>;
  coat: CoatUniforms;
  clips: Map<string, THREE.AnimationClip>;
  /** The invisible tap area for each body region. */
  hits: Map<BodyRegion, THREE.Mesh>;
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
 * have different coats), toon shading, an outline on every visible mesh,
 * and mood clips turned additive against the standing pose.
 */
export function build(
  scene: THREE.Object3D,
  animations: THREE.AnimationClip[],
): Built {
  const root = cloneSkinned(scene);
  const ramp = toonRamp();
  const coat = coatMaterial(ramp);
  const materials = new Map<string, THREE.MeshToonMaterial>([
    ["Coat", coat.material],
  ]);
  const outline = outlineMaterial(BRAND_COLORS.ink, OUTLINE_WIDTH);
  const nodes = new Map<string, THREE.Object3D>();
  const morphing: THREE.Mesh[] = [];
  const meshes: THREE.Mesh[] = [];
  const hits = new Map<BodyRegion, THREE.Mesh>();
  // The picked region shows as a soft ube glow around that part.
  const glow = new THREE.MeshBasicMaterial({
    color: BRAND_COLORS.ube,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });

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
      mesh.material = glow;
      mesh.renderOrder = 1;
      hits.set(region, mesh);
      continue;
    }
    const source = mesh.material as THREE.Material;
    let material = materials.get(source.name);
    if (!material) {
      material = toonMaterial("#ffffff", ramp);
      materials.set(source.name, material);
    }
    mesh.material = material;
    if (mesh.morphTargetInfluences) morphing.push(mesh);

    // The outline is a child, so it shows and hides with its mesh.
    const hull = mesh.clone() as THREE.Mesh;
    hull.material = outline;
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
  return { root, nodes, morphing, materials, coat: coat.uniforms, clips, hits };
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
  const color = (name: string, hex: string) =>
    built.materials.get(name)?.color.set(hex);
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

/** Shows the glow on the picked region only; null hides it. */
export function highlight(built: Built, region: BodyRegion | null) {
  for (const [name, mesh] of built.hits) mesh.visible = name === region;
}
