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
import { riveDogSupports, riveDogValues } from "./rive/dog-view-model";
import { RiveBoundary } from "./rive/rive-boundary";
import { SeatedPetAvatar } from "./seated-pet-avatar";
import { SvgPetAvatar } from "./svg-pet-avatar";
import type { PetAvatarHandle, PetAvatarProps } from "./types";

// The Rive runtime (WASM and all) loads only when a Rive dog is shown.
const RiveDog = dynamic(() => import("./rive/rive-dog"), { ssr: false });

type AvatarProps = PetAvatarProps & { selectedRegion?: BodyRegion | null };

/**
 * The pet's avatar. Mirrors the pet's health through the contract props
 * in ./types.ts, and steps aside on emergency screens. It never shows
 * medical text.
 *
 * Two renderers, one contract:
 * - The Rive dog (public/rive/dog.riv) for the page's main pet (`stage`)
 *   when it is a dog the scene draws exactly (see `riveDogSupports`), on
 *   a full-motion screen, with reduced motion and "Simple pet" off, and
 *   no tap-to-point. The drawn pet shows until the scene is ready, and
 *   stays if it fails to load.
 * - The layered SVG pet everywhere else: cats, small avatars, calm and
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
  const [riveReady, setRiveReady] = useState(false);
  // A crash (no WebGL2, a runtime error) keeps the drawn pet for good.
  const [riveFailed, setRiveFailed] = useState(false);

  const riveDog =
    stage &&
    rules.motion === "full" &&
    !reduceMotion &&
    !simplePet &&
    !onRegionTap &&
    !riveFailed &&
    riveDogSupports(avatar, avatar.bandage);
  const showingRive = riveDog && riveReady;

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
      <VectorAvatar
        {...avatar}
        ref={svg}
        onRegionTap={onRegionTap}
        selectedRegion={selectedRegion}
        className={cn("absolute inset-0 size-full", showingRive && "invisible")}
      />
      {riveDog && (
        <RiveBoundary
          onError={() => {
            setRiveReady(false);
            setRiveFailed(true);
          }}
        >
          <RiveDog
            handleRef={rive}
            values={riveDogValues(avatar, avatar)}
            onReady={setRiveReady}
            // The scene keeps headroom for the celebrate jump, so its canvas
            // reaches 23% above the box: the resting dog then fills the box
            // as the drawn pet does (90% of its height, feet near the floor).
            className={cn(
              "absolute right-[-10%] bottom-[-4%] left-[-20%] h-[123%]",
              !riveReady && "invisible",
            )}
          />
        </RiveBoundary>
      )}
    </div>
  );
}
