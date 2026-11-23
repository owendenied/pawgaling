import { BRAND_COLORS } from "@/lib/design/brand-colors";
import {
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

/** The dog scene, published from the Rive project (artboard "Dog"). */
export const RIVE_DOG = {
  src: "/rive/dog.riv",
  artboard: "Dog",
  stateMachine: "Pet",
  viewModel: "Pet",
} as const;

/**
 * Whether the Rive dog can draw this pet exactly. The scene has every dog
 * ear and tail shape, the standard muzzle and the smooth coat, and no
 * sitting pose, bandana or cone yet; any other choice keeps the drawn
 * (SVG) pet, so a pet never changes look when the renderer does.
 *
 * @param traits - The pet's avatar traits, species included.
 * @returns True when the Rive dog matches every trait.
 */
export function riveDogSupports(traits: PetAvatarTraits): boolean {
  const skin = traits.customSkin ?? DEFAULT_AVATAR_SKIN;
  return (
    traits.species === "dog" &&
    DOG_EARS.has(traits.ears) &&
    DOG_TAILS.has(traits.tail) &&
    (traits.muzzle ?? AVATAR_MUZZLES.standard) === AVATAR_MUZZLES.standard &&
    (traits.coatType ?? AVATAR_COAT_TYPES.smooth) ===
      AVATAR_COAT_TYPES.smooth &&
    (traits.figure ?? AVATAR_FIGURES.side) !== AVATAR_FIGURES.seated &&
    !skin.bandana &&
    !skin.recoveryCone
  );
}

// The scene's ear and tail Solos follow these orders exactly.
const DOG_EARS = new Set<number>(Object.values(AVATAR_EARS.dog));
const DOG_TAILS = new Set<number>(Object.values(AVATAR_TAILS.dog));

/** Values for the scene's `Pet` view model: colours as #rrggbb. */
export interface RiveDogValues {
  colors: Record<string, string>;
  numbers: Record<string, number>;
  booleans: Record<string, boolean>;
}

const EYE = "#4f2822";

/**
 * Turns a pet's traits and state into the Rive dog's view model values.
 * Colours follow the drawn pet's own math (coatPalette), so both
 * renderers paint a pet alike; the art's shading is a multiply inside the
 * scene, so only base colours are sent.
 *
 * @param traits - The pet's avatar traits, species included.
 * @param state - Health, energy, mood, bandage, healing and examined.
 * @returns Colours, numbers and booleans keyed by view model property.
 */
export function riveDogValues(
  traits: PetAvatarTraits,
  state: PetAvatarState,
): RiveDogValues {
  const { primary, secondary, accent, tone } = coatPalette(
    traits,
    state.health,
  );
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
  // The art's ears are a deeper shade of the coat; a pointed coat's ears
  // take the point colour.
  const ear = pointed ? secondary : mixHex(primary, BRAND_COLORS.ink, 0.3);
  const hasTertiary = Boolean(traits.coatTertiary);

  return {
    colors: {
      coat: primary,
      cream,
      ear,
      eye: traits.eyeColorLeft ?? EYE,
      eyeWhite: "#fbe8dd",
      nose: EYE,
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
