import { BODY_REGIONS } from "@/lib/types/body-regions";
import type { Species } from "@/lib/types/common";
import {
  AVATAR_CHARMS,
  AVATAR_COAT_TYPES,
  AVATAR_EARS,
  AVATAR_FIGURES,
  AVATAR_MARKINGS,
  AVATAR_MUZZLES,
  AVATAR_PATTERNS,
  AVATAR_TAILS,
} from "@/lib/types/pet";

/*
 * The 3D model contract: every name a pet's GLB file must contain, and the
 * budgets it must stay within. The Blender export checks against it, a
 * unit test checks every committed model against it, and the 3D renderer
 * reads the same names. docs/design-system.md#3d-model-contract explains
 * each part.
 *
 * Shape keys and variants are derived from the saved trait lists in
 * src/lib/types/pet.ts, so a new trait value shows up here, and in the
 * test, as a missing name until the model has it.
 */

/**
 * Species with a committed model. The 3D pet draws only these; the others
 * keep the SVG pet. A test checks the list against public/avatar/.
 */
export const MODEL_SPECIES: readonly Species[] = ["dog", "cat"];

/** Where each species' model is served from, under public/. */
export const MODEL_FILES: Record<Species, string> = {
  dog: "/avatar/dog.glb",
  cat: "/avatar/cat.glb",
};

/** The skinned body mesh and its armature. */
export const BODY_MESH = "Body";
export const RIG = "Rig";

/**
 * Materials the renderer recolors: the coat, the eye whites, each iris
 * and the tongue.
 */
export const MATERIALS = ["Coat", "Eye", "Iris_L", "Iris_R", "Tongue"] as const;

/**
 * The open mouth and tongue, tucked under the skin until the `mouth` and
 * `tongue` bones slide them out (panting, a yawn).
 */
export const TONGUE = "Tongue";

// The first value of each trait is the model's base shape, so it has no
// shape key; every other value is one shape key named after it.
function keysFor(prefix: string, values: Record<string, number>, base: number) {
  return Object.entries(values)
    .filter(([, value]) => value !== base)
    .sort(([, a], [, b]) => a - b)
    .map(([name]) => `${prefix}_${name}`);
}

/**
 * Figures that change the body's shape. `side` is the base shape, and
 * `seated` is a resting pose (`pose_sit`), not a shape.
 */
const SHAPED_FIGURES = Object.fromEntries(
  Object.entries(AVATAR_FIGURES).filter(([name]) => name !== "seated"),
);

/** Shape keys on `Body` and on every ear and tail variant mesh. */
export const SHAPE_KEYS = [
  "build_small",
  "build_large",
  ...keysFor("figure", SHAPED_FIGURES, AVATAR_FIGURES.side),
  ...keysFor("muzzle", AVATAR_MUZZLES, AVATAR_MUZZLES.standard),
  ...keysFor("coat", AVATAR_COAT_TYPES, AVATAR_COAT_TYPES.smooth),
  "face_happy",
  "face_worried",
  "face_unwell",
  "blink",
] as const satisfies readonly string[];

/**
 * Patterns other than `solid`, in trait order. Each one is a channel of
 * the per-vertex pattern attributes: channel n of `_PATTERNSk` holds
 * pattern 4k + n + 1. A channel's value picks the colour: under 0.25 the
 * coat, 0.25–0.75 the second colour, over 0.75 the accent. The shader
 * thresholds the blended values, so edges stay crisp between vertices.
 */
export const MASKED_PATTERNS = Object.entries(AVATAR_PATTERNS)
  .filter(([, value]) => value !== AVATAR_PATTERNS.solid)
  .sort(([, a], [, b]) => a - b)
  .map(([name]) => name);

/**
 * The coat's per-vertex attributes (RGBA each, glTF custom attributes),
 * on `Body` and every ear and tail variant. Vertices that aren't coat
 * (eyes, nose, mouth) hold 0. The 12th pattern channel (`_PATTERNS2`
 * alpha), past the last pattern, holds the cheeks' blush (0–1), which the
 * app blends in softly.
 */
export const COAT_ATTRIBUTES = [
  ...Array.from(
    { length: Math.ceil(MASKED_PATTERNS.length / 4) },
    (_, k) => `_PATTERNS${k}`,
  ),
  // One channel per marking, in AVATAR_MARKINGS order.
  "_MARKINGS",
] as const satisfies readonly string[];

/**
 * The body region of every vertex of `Body` and of every ear and tail
 * variant, one-hot (RGBA each): channel n of `_REGIONSk` is 1 on
 * BODY_REGIONS[4k + n] and 0 elsewhere. The 3D exam lights up the picked
 * region right on the pet's surface and reads a tap's region from it.
 */
export const REGION_ATTRIBUTES = Array.from(
  { length: Math.ceil(BODY_REGIONS.length / 4) },
  (_, k) => `_REGIONS${k}`,
);

/** Accessories, shown or hidden by `customSkin`. The collar always shows. */
export const ACCESSORIES = [
  "Collar",
  "Bandana",
  "RecoveryCone",
  ...AVATAR_CHARMS.filter((charm) => charm !== "none").map(
    (charm) => `Charm_${charm}`,
  ),
] as const satisfies readonly string[];

/** One bandage mesh per body region, parented to the region's bone. */
export const BANDAGES = BODY_REGIONS.map((region) => `Bandage_${region}`);

/**
 * The shape key on every bandage that shrinks it as the pet heals: a wrap
 * narrows toward its middle, a patch toward its centre.
 */
export const BANDAGE_HEAL = "bandage_heal";

/** One invisible tap mesh per body region, for tap-to-point. */
export const HIT_MESHES = BODY_REGIONS.map((region) => `Hit_${region}`);

/** Ear and tail variant meshes for a species: `Ears_0`…, `Tail_0`…. */
export function variantMeshes(species: Species): string[] {
  const count = (values: Record<string, number>) =>
    Math.max(...Object.values(values)) + 1;
  return [
    ...Array.from(
      { length: count(AVATAR_EARS[species]) },
      (_, i) => `Ears_${i}`,
    ),
    ...Array.from(
      { length: count(AVATAR_TAILS[species]) },
      (_, i) => `Tail_${i}`,
    ),
  ];
}

/**
 * Animation clips. Poses and movement drive the whole body; mood loops,
 * reactions, one-off actions and idles animate only the head, ears, tail,
 * chest, mouth and tongue, so they play on top of whichever pose the pet
 * is in.
 */
export const CLIPS = {
  poses: ["pose_stand", "pose_sit", "pose_lie"],
  moods: [
    "idle_happy",
    "idle_neutral",
    "idle_worried",
    "idle_unwell",
    "low_energy",
    "examined",
    "still",
  ],
  actions: ["celebrate", "eat", "wave"],
  movement: [
    "walk",
    "trot",
    "sit_down",
    "stand_up",
    "lie_down",
    "sleep",
    "stretch",
    "play_bow",
  ],
  reactions: ["pat_head", "glance_left", "glance_right"],
  /** Small things a content pet does on its own now and then. */
  idles: ["pant", "head_tilt", "sniff", "yawn", "ear_flick"],
} as const;

export const ALL_CLIPS: readonly string[] = Object.values(CLIPS).flat();

/** Every node name a species' model must contain. */
export function requiredNodes(species: Species): string[] {
  return [
    BODY_MESH,
    RIG,
    TONGUE,
    ...variantMeshes(species),
    ...ACCESSORIES,
    ...BANDAGES,
    ...HIT_MESHES,
  ];
}

/**
 * Budgets from the phase 0 phone test (a pet in a room at 90 fps on an
 * upper mid-range Android). Triangles are counted before the outline,
 * which draws the visible meshes a second time.
 */
export const MODEL_BUDGET = {
  /** Visible triangles: everything except the hit meshes. */
  triangles: 13_000,
  /** The compressed file. */
  bytes: 1.5 * 1024 * 1024,
  bones: 64,
  /** Bone weights per vertex: one JOINTS/WEIGHTS set, as glTF expects. */
  weightsPerVertex: 4,
  /** Largest texture side, in pixels. */
  textureSize: 2048,
  /** Standing height of the medium build, in metres (Y up, facing +Z). */
  height: { min: 0.6, max: 1.4 },
} as const;

/** Markings in channel order of `_MARKINGS`. */
export const MASKED_MARKINGS: readonly string[] = AVATAR_MARKINGS;
