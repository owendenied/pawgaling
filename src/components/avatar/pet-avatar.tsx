"use client";

import { useReducedMotionConfig } from "motion/react";
import dynamic from "next/dynamic";
import { useImperativeHandle, useRef, useState } from "react";

import { useScreenMood } from "@/components/design/screen-mood";
import { MOOD_RULES } from "@/lib/design/moods";
import { usePreferences } from "@/lib/design/preferences";
import type { BodyRegion } from "@/lib/types/body-regions";
import { cn } from "@/lib/utils";

import { seatedBody } from "./parts/seated-anatomy";
import {
  rivePetConfig,
  rivePetSupports,
  rivePetValues,
} from "./rive/pet-view-model";
import { RiveBoundary } from "./rive/rive-boundary";
import { SeatedPetAvatar } from "./seated-pet-avatar";
import { SvgPetAvatar } from "./svg-pet-avatar";
import type { PetAvatarHandle, PetAvatarProps } from "./types";

// The Rive runtime (WASM and all) loads only when a Rive pet is shown.
const RivePet = dynamic(() => import("./rive/rive-pet"), { ssr: false });

type AvatarProps = PetAvatarProps & { selectedRegion?: BodyRegion | null };

/**
 * The pet's avatar. Mirrors the pet's health through the contract props
 * in ./types.ts, and steps aside on emergency screens. It never shows
 * medical text.
 *
 * Two renderers, one contract:
 * - The Rive pet (`public/rive/dog.riv` or `public/rive/cat.riv`) for the
 *   page's main pet (`stage`) when the species' scene draws it exactly
 *   (see `rivePetSupports`), on a full-motion screen, with reduced motion
 *   and "Simple pet" off, and no tap-to-point. The drawn pet shows until
 *   the scene is ready, and stays if it fails to load.
 * - The layered SVG pet everywhere else: small avatars, calm and
 *   reduced-motion screens, and traits the scene doesn't draw yet.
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
  stage = false,
  live: _live = false,
  ...avatar
}: AvatarProps) {
  void _live;
  const rules = MOOD_RULES[useScreenMood()];
  const reduceMotion = useReducedMotionConfig() ?? false;
  const { simplePet } = usePreferences();
  const svg = useRef<PetAvatarHandle>(null);
  const rive = useRef<PetAvatarHandle>(null);
  const config = rivePetConfig(avatar.species);
  const riveSrc = config.src;
  // Keyed by scene src so switching species immediately restores the SVG
  // fallback until the newly mounted scene reports ready.
  const [readySrc, setReadySrc] = useState<string | null>(null);
  // A crash (no WebGL2, a runtime error) keeps the drawn pet for that scene.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const handleRiveReady = (ready: boolean) => {
    setReadySrc((current) => {
      if (ready) return riveSrc;
      return current === riveSrc ? null : current;
    });
  };

  const riveReady = readySrc === riveSrc;
  const riveFailed = failedSrc === riveSrc;

  const useRivePet =
    stage &&
    rules.motion === "full" &&
    !reduceMotion &&
    !simplePet &&
    !onRegionTap &&
    !riveFailed &&
    rivePetSupports(avatar, avatar.bandage);
  const showingRive = useRivePet && riveReady;

  useImperativeHandle(ref, () => {
    const current = () => (showingRive ? rive.current : svg.current);
    return {
      celebrate: () => current()?.celebrate(),
      eat: () => current()?.eat(),
      wave: () => current()?.wave(),
    };
  }, [showingRive]);

  if (!rules.avatar) return null;

  const VectorAvatar = seatedBody(avatar.figure)
    ? SeatedPetAvatar
    : SvgPetAvatar;

  return (
    // The SVG's viewBox is 240 × 200; the box keeps that shape.
    <div
      role="img"
      aria-label={label}
      data-renderer={showingRive ? "rive" : "svg"}
      // Its content is absolutely placed, so the box needs its own width.
      className={cn("relative aspect-[6/5] w-full", className)}
    >
      {!showingRive && (
        <VectorAvatar
          {...avatar}
          ref={svg}
          onRegionTap={onRegionTap}
          selectedRegion={selectedRegion}
          className="absolute inset-0 size-full"
        />
      )}
      {useRivePet && (
        <RiveBoundary
          key={config.src}
          onError={() => {
            setReadySrc((current) => (current === config.src ? null : current));
            setFailedSrc(config.src);
          }}
        >
          <RivePet
            key={config.src}
            config={config}
            handleRef={rive}
            values={rivePetValues(avatar, avatar)}
            onReady={handleRiveReady}
            // The scene keeps headroom for the celebrate jump (23% above the
            // box) and 480 units on each side for ears and tails in a running
            // turn, so the canvas overhangs the box: the resting pet then
            // fills it as the drawn pet does (feet near the floor).
            className={cn(
              "absolute right-[-36%] bottom-[-4%] left-[-46%] h-[123%]",
              !riveReady && "invisible",
            )}
          />
        </RiveBoundary>
      )}
    </div>
  );
}
