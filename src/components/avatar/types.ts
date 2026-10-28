import type { Ref } from "react";

import type { BodyRegion } from "@/lib/types/body-regions";
import type { Species } from "@/lib/types/common";
import type { AvatarTraits } from "@/lib/types/pet";

/*
 * The avatar contract. Everything outside src/components/avatar/ builds
 * against these props only, so the renderer (Rive, or the SVG fallback)
 * can change without touching any screen. The Rive file's view model is
 * at the bottom of this file.
 */

/** The contract's mood values. */
export const AVATAR_MOODS = {
  happy: 0,
  neutral: 1,
  worried: 2,
  unwell: 3,
} as const;

/** What the avatar looks like. */
export type PetAvatarTraits = AvatarTraits & { species: Species };

/** How the pet is doing. */
export interface PetAvatarState {
  /** 0–100. */
  health: number;
  /** 0–100. */
  energy: number;
  /** 0 happy, 1 neutral, 2 worried, 3 unwell. */
  mood: number;
  /** Body region number from `bodyRegionNumber`; 0 = no bandage. */
  bandage: number;
  /** True while the AI is looking at a symptom check. */
  examined: boolean;
}

/** One-off actions, called through the component's ref. */
export interface PetAvatarHandle {
  celebrate: () => void;
  eat: () => void;
  wave: () => void;
}

export type PetAvatarProps = PetAvatarTraits &
  PetAvatarState & {
    /** Real text for screen readers, e.g. "Bantay, looking a little worried". */
    "aria-label": string;
    /**
     * Reports taps on the picture's body regions, for tap-to-point. Pointer
     * only: a screen that passes it must also offer its own accessible list
     * of regions.
     */
    onRegionTap?: (region: BodyRegion) => void;
    ref?: Ref<PetAvatarHandle>;
    className?: string;
  };

/*
 * The `Pet` view model in the Rive file. Each enum lists its values in
 * the order of the prop numbers they replace, so a value's position is
 * its number: PET_MOODS[AVATAR_MOODS.worried] is "worried", and
 * PET_AREAS[bodyRegionNumber(region)] is that region's area.
 */
export const PET_PATTERNS = ["solid", "patches", "tabby"] as const;
export const PET_BUILDS = ["small", "medium", "large"] as const;
export const PET_MOODS = ["happy", "neutral", "worried", "unwell"] as const;
/** `bandageArea` and `tappedArea`: "none", then `BODY_REGIONS` in order. */
export const PET_AREAS = [
  "none",
  "head",
  "eyes",
  "ears",
  "mouth",
  "chest",
  "belly",
  "back",
  "frontLeftLeg",
  "frontRightLeg",
  "backLeftLeg",
  "backRightLeg",
  "tail",
] as const;

export type PetArea = (typeof PET_AREAS)[number];

/** A color channel set for the view model, each 0–255. */
export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** Every value the Rive renderer writes to the `Pet` view model. */
export interface PetViewModel {
  coatPrimary: Rgb;
  coatSecondary: Rgb;
  pattern: (typeof PET_PATTERNS)[number];
  build: (typeof PET_BUILDS)[number];
  /** Variant index, starting at 0. */
  ears: number;
  /** Variant index, starting at 0. */
  tail: number;
  /** 0–100. */
  health: number;
  /** 0–100. */
  energy: number;
  mood: (typeof PET_MOODS)[number];
  bandageArea: PetArea;
  examined: boolean;
}
