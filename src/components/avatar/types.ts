import type { Ref } from "react";

import type { BodyRegion } from "@/lib/types/body-regions";
import type { Species } from "@/lib/types/common";
import type { AvatarTraits } from "@/lib/types/pet";

/*
 * The avatar contract. Everything outside src/components/avatar/ builds
 * against these props only, so the renderer can change without touching
 * any screen.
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
  /**
   * 0–1, how far the recovery has come: the bandage shrinks with it (it
   * comes off only when the plan ends). Missing means 0.
   */
  healing?: number;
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
     * The page's main pet, drawn live by its Rive scene where the browser
     * and the screen's motion allow. Only one per page: phones can't run
     * many live canvases at once. Other pets are stills of the scene.
     */
    stage?: boolean;
    /**
     * Keeps the animated drawn (SVG) pet, for showing its own motion.
     * Without it, the pet always looks like its Rive scene.
     */
    live?: boolean;
    /**
     * Reports taps on the picture's body regions, for tap-to-point. Pointer
     * only: a screen that passes it must also offer its own accessible list
     * of regions.
     */
    onRegionTap?: (region: BodyRegion) => void;
    ref?: Ref<PetAvatarHandle>;
    className?: string;
  };
