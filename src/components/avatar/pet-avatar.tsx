"use client";

import { useScreenMood } from "@/components/design/screen-mood";
import { MOOD_RULES } from "@/lib/design/moods";
import { cn } from "@/lib/utils";

import { RegionButtons } from "./region-buttons";
import { SvgPetAvatar } from "./svg-pet-avatar";
import type { PetAvatarProps } from "./types";

/**
 * The pet's avatar. Mirrors the pet's health through the contract props
 * in ./types.ts, and steps aside on emergency screens. The picture is one
 * labelled image; with `onRegionTap`, a row of body-area buttons sits
 * under it. It never shows medical text.
 */
export function PetAvatar({
  "aria-label": label,
  onRegionTap,
  className,
  ...avatar
}: PetAvatarProps) {
  const rules = MOOD_RULES[useScreenMood()];
  if (!rules.avatar) return null;

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {/* The SVG's viewBox is 240 × 200; the box keeps that shape. */}
      <div role="img" aria-label={label} className="relative aspect-[6/5]">
        <SvgPetAvatar
          {...avatar}
          onRegionTap={onRegionTap}
          className="absolute inset-0 size-full"
        />
      </div>
      {onRegionTap && <RegionButtons onRegionTap={onRegionTap} />}
    </div>
  );
}
