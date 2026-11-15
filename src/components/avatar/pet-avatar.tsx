"use client";

import { useScreenMood } from "@/components/design/screen-mood";
import { MOOD_RULES } from "@/lib/design/moods";
import type { BodyRegion } from "@/lib/types/body-regions";
import { cn } from "@/lib/utils";

import { seatedBody } from "./parts/seated-anatomy";
import { SeatedPetAvatar } from "./seated-pet-avatar";
import { SvgPetAvatar } from "./svg-pet-avatar";
import type { PetAvatarProps } from "./types";

/**
 * The pet's avatar. Mirrors the pet's health through the contract props
 * in ./types.ts, and steps aside on emergency screens. It never shows
 * medical text.
 *
 * The SVG avatar draws it: the seated figure or the side view, chosen by
 * the `figure` trait.
 *
 * With `onRegionTap`, taps on the picture report a body region. The
 * picture can't be focused, so a screen using it must also offer its own
 * accessible list of regions.
 */
export function PetAvatar({
  "aria-label": label,
  onRegionTap,
  selectedRegion,
  ref,
  className,
  ...avatar
}: PetAvatarProps & { selectedRegion?: BodyRegion | null }) {
  const rules = MOOD_RULES[useScreenMood()];
  if (!rules.avatar) return null;

  const VectorAvatar = seatedBody(avatar.figure)
    ? SeatedPetAvatar
    : SvgPetAvatar;

  return (
    // The SVG's viewBox is 240 × 200; the box keeps that shape.
    <div
      role="img"
      aria-label={label}
      data-renderer="svg"
      // Its content is absolutely placed, so the box needs its own width.
      className={cn("relative aspect-[6/5] w-full", className)}
    >
      <VectorAvatar
        {...avatar}
        ref={ref}
        onRegionTap={onRegionTap}
        selectedRegion={selectedRegion}
        className="absolute inset-0 size-full"
      />
    </div>
  );
}
