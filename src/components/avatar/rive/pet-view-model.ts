import { BRAND_COLORS } from "@/lib/design/brand-colors";
import type { Species } from "@/lib/types/common";
import {
  AVATAR_BUILDS,
  AVATAR_CHARMS,
  AVATAR_COAT_TYPES,
  AVATAR_EARS,
  AVATAR_FIGURES,
  AVATAR_MUZZLES,
  AVATAR_PATTERNS,
  AVATAR_TAILS,
  DEFAULT_AVATAR_SKIN,
} from "@/lib/types/pet";

import { coatPalette, coatTone, mixHex } from "../parts/coat";
import type { PetAvatarState, PetAvatarTraits } from "../types";

/** Rive scene coordinates for one species. */
export interface RivePetConfig {
  readonly src: string;
  readonly artboard: string;
  readonly stateMachine: string;
  readonly viewModel: string;
}

/** The dog scene, published from the Rive project (artboard "Dog"). */
export const RIVE_DOG = {
  src: "/rive/dog.riv",
  artboard: "Dog",
  stateMachine: "Pet",
  viewModel: "Pet",
} as const satisfies RivePetConfig;

/** The cat scene, published from the Rive project (artboard "Cat"). */
export const RIVE_CAT = {
  src: "/rive/cat.riv",
  artboard: "Cat",
  stateMachine: "Pet",
  viewModel: "Pet",
} as const satisfies RivePetConfig;

/**
 * Picks the published Rive scene config for a species.
 *
 * @param species - `"dog"` or `"cat"`.
 * @returns The matching `.riv` path, artboard, state machine and view model.
 */
export function rivePetConfig(species: Species): RivePetConfig {
  return species === "cat" ? RIVE_CAT : RIVE_DOG;
}

/** Per-species rollout gates for the live Rive scenes. */
export const RIVE_DOG_READY = true;
export const RIVE_CAT_READY = true;

// The scenes' ear, tail, muzzle, coat and figure Solos follow these sets.
const DOG_EARS = new Set<number>(Object.values(AVATAR_EARS.dog));
const CAT_EARS = new Set<number>(Object.values(AVATAR_EARS.cat));
const DOG_TAILS = new Set<number>(Object.values(AVATAR_TAILS.dog));
const CAT_TAILS = new Set<number>(Object.values(AVATAR_TAILS.cat));
const MUZZLES = new Set<number>(Object.values(AVATAR_MUZZLES));
const COATS = new Set<number>(Object.values(AVATAR_COAT_TYPES));
const FIGURES = new Set<number>(Object.values(AVATAR_FIGURES));
const BUILDS = new Set<number>(Object.values(AVATAR_BUILDS));
const PATTERNS = new Set<number>(Object.values(AVATAR_PATTERNS));
// Head, eyes, ears and mouth: the first four body regions.
const HEAD_BANDAGES = 4;

/**
 * Whether the live Rive scene for this pet's species is enabled and can
 * draw every trait accurately.
 *
 * @param traits - The pet's avatar traits, species included.
 * @param bandage - The bandage's body region number (0 none).
 * @returns True when the Rive scene is enabled and matches every trait.
 */
export function rivePetSupports(traits: PetAvatarTraits, bandage = 0): boolean {
  if (traits.species === "cat" && !RIVE_CAT_READY) return false;
  if (traits.species === "dog" && !RIVE_DOG_READY) return false;
  return rivePetSceneSupports(traits, bandage);
}

/**
 * Whether the published Rive scene for this pet's species can draw every
 * trait accurately, independent of the rollout gate.
 *
 * - **Cat:** supports every cat ear, tail, muzzle, coat type, figure,
 *   muzzle-mask on all 5 muzzles, and all 12 bandages including on `seated`.
 * - **Dog:** supports every dog ear, tail, muzzle, coat type, figure,
 *   bandana and recovery cone; keeps two pairings on the drawn SVG pet so
 *   a pet never changes look when the renderer does: `muzzleMask` on a
 *   non-standard muzzle, and `seated` with a bandage below the head.
 *
 * @param traits - The pet's avatar traits, species included.
 * @param bandage - The bandage's body region number (0 none).
 * @returns True when the species' Rive scene matches every trait.
 */
export function rivePetSceneSupports(
  traits: PetAvatarTraits,
  bandage = 0,
): boolean {
  const muzzle = traits.muzzle ?? AVATAR_MUZZLES.standard;
  const coatType = traits.coatType ?? AVATAR_COAT_TYPES.smooth;
  const figure = traits.figure ?? AVATAR_FIGURES.side;
  if (!BUILDS.has(traits.build) || !PATTERNS.has(traits.pattern)) return false;

  if (traits.species === "cat") {
    return (
      CAT_EARS.has(traits.ears) &&
      CAT_TAILS.has(traits.tail) &&
      MUZZLES.has(muzzle) &&
      COATS.has(coatType) &&
      FIGURES.has(figure)
    );
  }

  if (traits.species === "dog") {
    return (
      DOG_EARS.has(traits.ears) &&
      DOG_TAILS.has(traits.tail) &&
      MUZZLES.has(muzzle) &&
      (muzzle === AVATAR_MUZZLES.standard ||
        !(traits.markings ?? []).includes("muzzleMask")) &&
      COATS.has(coatType) &&
      FIGURES.has(figure) &&
      (figure !== AVATAR_FIGURES.seated || bandage <= HEAD_BANDAGES)
    );
  }

  return false;
}

/**
 * Whether the Rive dog scene is enabled and can draw this pet.
 *
 * @param traits - The pet's avatar traits, species included.
 * @param bandage - The bandage's body region number (0 none).
 * @returns True when the pet is a supported dog and `RIVE_DOG_READY` is on.
 */
export function riveDogSupports(traits: PetAvatarTraits, bandage = 0): boolean {
  return traits.species === "dog" && rivePetSupports(traits, bandage);
}

/**
 * Whether the Rive dog scene can draw this pet, independent of the gate.
 *
 * @param traits - The pet's avatar traits, species included.
 * @param bandage - The bandage's body region number (0 none).
 * @returns True when the pet is a supported dog.
 */
export function riveDogSceneSupports(
  traits: PetAvatarTraits,
  bandage = 0,
): boolean {
  return traits.species === "dog" && rivePetSceneSupports(traits, bandage);
}

/** Values for the scene's `Pet` view model: colours as #rrggbb. */
export interface RivePetValues {
  colors: Record<string, string>;
  numbers: Record<string, number>;
  booleans: Record<string, boolean>;
}

/** Backwards-compatible alias for `RivePetValues`. */
export type RiveDogValues = RivePetValues;

const EYE = "#4f2822";
const LIGHT_SHADE_TAUPE = "#746257";
const CAT_NOSE_PINK = "#EA8E9A";
const CAT_NOSE_DARK = "#8F4B58";

/**
 * Turns a pet's traits and state into the Rive scene's `Pet` view model
 * values for either species.
 *
 * Colours follow the drawn pet's own math (`coatPalette`), so both
 * renderers paint a pet alike. Normal-blend shade slots (`coatShade`,
 * `creamShade`, `tagShade`) are computed from the coat tone so cat brows,
 * white-coat whisker shadows, and generated motion poses stay legible on
 * light, mid and dark coats alike.
 *
 * @param traits - The pet's avatar traits, species included.
 * @param state - Health, energy, mood, bandage, healing and examined.
 * @returns Colours, numbers and booleans keyed by view model property.
 */
export function rivePetValues(
  traits: PetAvatarTraits,
  state: PetAvatarState,
): RivePetValues {
  const { primary, secondary, accent, accessory, tone } = coatPalette(
    traits,
    state.health,
  );
  const isCat = traits.species === "cat";
  const markings = traits.markings ?? [];
  const skin = traits.customSkin ?? DEFAULT_AVATAR_SKIN;
  const pointed = traits.pattern === AVATAR_PATTERNS.pointed;

  // Muzzle, chest and paws: the brand's muzzle cream warmed by the coat,
  // or plain white on a light coat, where cream would vanish into it.
  const cream =
    tone === "light"
      ? BRAND_COLORS.white
      : tone === "dark"
        ? mixHex(BRAND_COLORS.muzzle, BRAND_COLORS.white, 0.5)
        : mixHex(primary, BRAND_COLORS.muzzle, 0.78);

  // Normal-blend shade slot (`0:302`): drives cat eyebrows as well as
  // shaded motion frames in both scenes. Soft warm taupe on light coats
  // so brows read on white; slightly lifted on jet-black coats; darkened
  // primary on mid coats.
  const coatShade =
    tone === "light"
      ? mixHex(primary, LIGHT_SHADE_TAUPE, 0.42)
      : tone === "dark"
        ? mixHex(primary, BRAND_COLORS.white, 0.22)
        : mixHex(primary, BRAND_COLORS.ink, 0.22);

  // Normal-blend cream shade (`0:304`): drives white-coat whisker shadows
  // on Cat and shaded cream parts in both scenes.
  const creamShade =
    tone === "light"
      ? mixHex(cream, LIGHT_SHADE_TAUPE, 0.3)
      : mixHex(cream, BRAND_COLORS.ink, 0.16);

  // Cats keep ears in the primary coat colour (or point colour when pointed);
  // dogs darken ears 30% toward ink unless pointed.
  const ear = pointed
    ? secondary
    : isCat
      ? primary
      : mixHex(primary, BRAND_COLORS.ink, 0.3);

  // Cats have a pink nose (muted rose-brown on dark or pointed coats);
  // dogs keep the dark ink-brown nose.
  const nose = isCat
    ? pointed || tone === "dark"
      ? CAT_NOSE_DARK
      : CAT_NOSE_PINK
    : EYE;

  const hasTertiary = Boolean(traits.coatTertiary);
  const eyeLeft = traits.eyeColorLeft ?? EYE;
  const eyeRight = traits.eyeColorRight ?? eyeLeft;

  return {
    colors: {
      coat: primary,
      coatShade,
      cream,
      creamShade,
      ear,
      eye: eyeLeft,
      // Optional right-eye colour for heterochromia; scenes without `eyeRight`
      // ignore it safely in `RivePet.apply`.
      eyeRight,
      eyeWhite: "#fbe8dd",
      nose,
      collar: BRAND_COLORS.ube,
      tag: BRAND_COLORS.mango,
      tagShade: mixHex(BRAND_COLORS.mango, BRAND_COLORS.ink, 0.14),
      patternColor: secondary,
      accent,
      eyebrowsColor: hasTertiary ? accent : "#e8b773",
      blazeColor: BRAND_COLORS.white,
      muzzleMaskColor: mixHex(
        hasTertiary ? accent : secondary,
        BRAND_COLORS.white,
        0.42,
      ),
      bandanaColor: accessory,
      socksColor:
        hasTertiary && coatTone(accent) !== "dark"
          ? accent
          : BRAND_COLORS.white,
    },
    numbers: {
      mood: state.mood,
      energy: state.energy,
      bandage: state.bandage,
      healing: state.healing ?? 0,
      pattern: traits.pattern,
      ears: traits.ears,
      tail: traits.tail,
      muzzle: traits.muzzle ?? AVATAR_MUZZLES.standard,
      coatType: traits.coatType ?? AVATAR_COAT_TYPES.smooth,
      // 0 collar, 1 bandana, 2 cone, 3 both.
      neckwear: (skin.bandana ? 1 : 0) + (skin.recoveryCone ? 2 : 0),
      charm: Math.max(0, AVATAR_CHARMS.indexOf(skin.charm ?? "tag")),
      build: traits.build,
      figure: traits.figure ?? AVATAR_FIGURES.side,
    },
    booleans: {
      examined: state.examined,
      eyebrows: markings.includes("eyebrows"),
      blaze: markings.includes("blaze"),
      muzzleMask: markings.includes("muzzleMask"),
      socks: markings.includes("socks"),
    },
  };
}

/** Backwards-compatible alias for `rivePetValues`. */
export const riveDogValues = rivePetValues;
