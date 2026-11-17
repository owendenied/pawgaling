import { BRAND_COLORS } from "@/lib/design/brand-colors";
import {
  BANDAGE_HEAL,
  BANDAGES,
  CLIPS,
  MASKED_PATTERNS,
  variantMeshes,
} from "@/lib/avatar/model-contract";
import { BODY_REGIONS, bodyRegionFromNumber } from "@/lib/types/body-regions";
import {
  AVATAR_BUILDS,
  AVATAR_COAT_TYPES,
  AVATAR_FIGURES,
  AVATAR_MARKINGS,
  AVATAR_MUZZLES,
  AVATAR_PATTERNS,
  DEFAULT_AVATAR_SKIN,
} from "@/lib/types/pet";

import { coatPalette, mixHex, relativeLuminance } from "./parts/coat";
import {
  AVATAR_MOODS,
  type PetAvatarState,
  type PetAvatarTraits,
} from "./types";

/*
 * What the 3D pet looks like for a set of avatar props: which meshes
 * show, how far each shape key goes, every colour, and which clips play.
 * It's the 3D counterpart of the SVG pet's drawing code, kept free of
 * three.js so it can be tested on its own. Names come from the 3D model
 * contract (src/lib/avatar/model-contract.ts).
 */

export interface ModelLook {
  /** Node names to show; every other mesh is hidden. */
  visible: Set<string>;
  /** Shape key weights by name, 0–1; keys not listed are 0. */
  influences: Record<string, number>;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    /** In AVATAR_MARKINGS order. */
    markings: [string, string, string, string];
    irisLeft: string;
    irisRight: string;
    collar: string;
    bandana: string;
    charm: string;
    cone: string;
    bandage: string;
    ink: string;
    eye: string;
    tongue: string;
    blush: string;
  };
  /** How strongly the cheeks blush, 0–1: fainter on darker coats. */
  blush: number;
  /** Which per-vertex attribute and channel holds the pattern; null for solid. */
  pattern: { set: number; channel: number } | null;
  /** Which markings show, in AVATAR_MARKINGS order. */
  markings: [boolean, boolean, boolean, boolean];
  /** The whole-body pose clip. */
  pose: (typeof CLIPS.poses)[number];
  /** The mood loop that plays on top of the pose. */
  mood: (typeof CLIPS.moods)[number];
  /** The mood loop's speed: slower as energy drops, never below 0.55. */
  pace: number;
}

// A value this version doesn't know falls back to the first option, as
// the contract asks: a newer variant draws variant 0.
function variant(count: number, value: number): number {
  return Number.isInteger(value) && value >= 0 && value < count ? value : 0;
}

function keyFor<T extends Record<string, number>>(
  values: T,
  value: number | undefined,
  prefix: string,
  base: number,
): string | null {
  const name = Object.entries(values).find(([, v]) => v === value)?.[0];
  return name && value !== base ? `${prefix}_${name}` : null;
}

const MOOD_FACES: Record<number, string | null> = {
  [AVATAR_MOODS.happy]: "face_happy",
  [AVATAR_MOODS.neutral]: null,
  [AVATAR_MOODS.worried]: "face_worried",
  [AVATAR_MOODS.unwell]: "face_unwell",
};

/**
 * The mood loop for a pet's state: unwell and worried first, then a tired
 * pet (low energy) idles slowly, and the examination pose holds while the
 * AI works.
 */
/**
 * How strongly a coat shows the cheeks' blush: about half on a light
 * coat, fading out on darker ones (pink on dark fur reads as a smudge).
 */
export function blushFor(coat: string): number {
  const light = relativeLuminance(coat) ?? 0.4;
  return 0.55 * Math.min(1, Math.max(0, (light - 0.06) / 0.3));
}

function moodClip(state: PetAvatarState): ModelLook["mood"] {
  if (state.examined) return "examined";
  if (state.mood === AVATAR_MOODS.unwell) return "idle_unwell";
  if (state.mood === AVATAR_MOODS.worried) return "idle_worried";
  if (state.energy < 35) return "low_energy";
  if (state.mood === AVATAR_MOODS.happy) return "idle_happy";
  return "idle_neutral";
}

// How far the bandage shrinks at most while the plan is still on.
const HEAL_MOST = 0.8;

function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

/**
 * Works out the 3D pet's look from the avatar props.
 *
 * @param props - The avatar's traits and state, as from `derivePetState`.
 * @returns The meshes to show, shape key weights, colours, pattern
 *   channel, markings and clips.
 */
export function modelLook(props: PetAvatarTraits & PetAvatarState): ModelLook {
  const variants = variantMeshes(props.species);
  const earCount = variants.filter((name) => name.startsWith("Ears_")).length;
  const tailCount = variants.filter((name) => name.startsWith("Tail_")).length;
  const skin = { ...DEFAULT_AVATAR_SKIN, ...props.customSkin };
  const region = bodyRegionFromNumber(props.bandage);

  const visible = new Set([
    "Body",
    `Ears_${variant(earCount, props.ears)}`,
    `Tail_${variant(tailCount, props.tail)}`,
    "Collar",
  ]);
  if (skin.charm !== "none") visible.add(`Charm_${skin.charm}`);
  if (skin.bandana) visible.add("Bandana");
  if (skin.recoveryCone) visible.add("RecoveryCone");
  if (region) visible.add(BANDAGES[BODY_REGIONS.indexOf(region)]);

  const influences: Record<string, number> = {};
  const set = (key: string | null) => {
    if (key) influences[key] = 1;
  };
  if (props.build === AVATAR_BUILDS.small) set("build_small");
  if (props.build === AVATAR_BUILDS.large) set("build_large");
  if (props.figure !== AVATAR_FIGURES.seated) {
    set(keyFor(AVATAR_FIGURES, props.figure, "figure", AVATAR_FIGURES.side));
  }
  set(keyFor(AVATAR_MUZZLES, props.muzzle, "muzzle", AVATAR_MUZZLES.standard));
  set(
    keyFor(AVATAR_COAT_TYPES, props.coatType, "coat", AVATAR_COAT_TYPES.smooth),
  );
  set(MOOD_FACES[props.mood] ?? null);
  // The bandage shrinks as the pet heals, but stays on until the plan
  // ends: at most most of the way.
  if (region) {
    influences[BANDAGE_HEAL] = HEAL_MOST * clamp01(props.healing ?? 0);
  }

  // The same palette as the SVG pet: health fades the coat toward white.
  const health = Number.isFinite(props.health)
    ? Math.min(100, Math.max(0, props.health))
    : 100;
  const palette = coatPalette(props, health);
  const tertiary = props.coatTertiary ?? null;

  // Solid, and any pattern this version doesn't know, has no channel.
  const patternName = Object.entries(AVATAR_PATTERNS).find(
    ([, value]) => value === props.pattern,
  )?.[0];
  const patternIndex = patternName ? MASKED_PATTERNS.indexOf(patternName) : -1;
  const pattern =
    patternIndex < 0
      ? null
      : { set: Math.floor(patternIndex / 4), channel: patternIndex % 4 };

  const marks = props.markings ?? [];
  return {
    visible,
    influences,
    colors: {
      primary: palette.primary,
      secondary: palette.secondary,
      accent: palette.accent,
      markings: [
        tertiary ?? BRAND_COLORS.mango,
        mixHex(
          tertiary ? palette.accent : palette.secondary,
          BRAND_COLORS.white,
          0.42,
        ),
        tertiary ?? BRAND_COLORS.muzzle,
        tertiary ? palette.accent : BRAND_COLORS.white,
      ],
      irisLeft: props.eyeColorLeft ?? BRAND_COLORS.ink,
      irisRight: props.eyeColorRight ?? BRAND_COLORS.ink,
      collar: palette.accessory,
      bandana: palette.accessory,
      charm: BRAND_COLORS.mango,
      cone: BRAND_COLORS["sky-tint"],
      bandage: BRAND_COLORS.white,
      ink: BRAND_COLORS.ink,
      eye: BRAND_COLORS.white,
      tongue: BRAND_COLORS.tongue,
      blush: BRAND_COLORS.tongue,
    },
    blush: blushFor(palette.primary),
    pattern,
    markings: AVATAR_MARKINGS.map((name) =>
      marks.includes(name),
    ) as ModelLook["markings"],
    pose: props.figure === AVATAR_FIGURES.seated ? "pose_sit" : "pose_stand",
    mood: moodClip(props),
    pace:
      0.55 +
      0.45 *
        (Number.isFinite(props.energy)
          ? Math.min(100, Math.max(0, props.energy)) / 100
          : 1),
  };
}
