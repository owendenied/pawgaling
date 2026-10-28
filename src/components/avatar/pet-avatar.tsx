"use client";

import { useReducedMotionConfig } from "motion/react";
import {
  lazy,
  Suspense,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { useScreenMood } from "@/components/design/screen-mood";
import { MOOD_RULES } from "@/lib/design/moods";
import { cn } from "@/lib/utils";

import { RIVE_SPECIES } from "./rive-file";
import { SvgPetAvatar } from "./svg-pet-avatar";
import type { PetAvatarHandle, PetAvatarProps } from "./types";
import { toPetViewModel } from "./use-pet-state";

// The Rive runtime is a large download, so only pages that draw a Rive
// avatar load it.
const RivePetAvatar = lazy(() => import("./rive-pet-avatar"));

type RiveStatus = "ready" | "failed";

const noSubscribe = () => () => {};

// Rive needs a real canvas, so the server and hydration render the SVG
// avatar, and Rive starts only in the browser after that.
function useInBrowser(): boolean {
  return useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
}

/**
 * The pet's avatar. Mirrors the pet's health through the contract props
 * in ./types.ts, and steps aside on emergency screens. It never shows
 * medical text.
 *
 * Rive draws it when the species' artboard exists (`RIVE_SPECIES`). The
 * SVG avatar stands in while Rive loads, if it fails, and for species
 * without an artboard yet. With reduced motion, and on calm screens where
 * the SVG avatar tones its idle down, the Rive avatar holds a still pose
 * and skips one-off actions.
 *
 * With `onRegionTap`, taps on the picture report a body region. The
 * picture can't be focused, so a screen using it must also offer its own
 * accessible list of regions.
 */
export function PetAvatar({
  "aria-label": label,
  onRegionTap,
  ref,
  className,
  ...avatar
}: PetAvatarProps) {
  const rules = MOOD_RULES[useScreenMood()];
  const reduceMotion = useReducedMotionConfig() ?? false;
  // Calm screens (results) tone the SVG avatar's idle down. The Rive file
  // has no input for that, so there the Rive avatar holds still instead.
  const calm = rules.motion !== "full";
  const still = reduceMotion || calm;
  const inBrowser = useInBrowser();
  const svg = useRef<PetAvatarHandle>(null);
  const rive = useRef<PetAvatarHandle>(null);

  // Rive reads its options once, so each species and motion setting gets
  // its own instance and its own status.
  const riveKey = `${avatar.species}:${still}`;
  const [statuses, setStatuses] = useState<Record<string, RiveStatus>>({});
  const status = statuses[riveKey];
  const showRive =
    inBrowser && RIVE_SPECIES.includes(avatar.species) && status !== "failed";
  const riveReady = showRive && status === "ready";

  function setStatus(next: RiveStatus) {
    setStatuses((all) =>
      all[riveKey] === next ? all : { ...all, [riveKey]: next },
    );
  }

  useImperativeHandle(ref, () => {
    const current = () => (riveReady ? rive : svg).current;
    return {
      celebrate: () => current()?.celebrate(),
      eat: () => current()?.eat(),
      wave: () => current()?.wave(),
    };
  }, [riveReady]);

  if (!rules.avatar) return null;

  return (
    // The SVG's viewBox is 240 × 200; the box keeps that shape.
    <div
      role="img"
      aria-label={label}
      data-renderer={riveReady ? "rive" : "svg"}
      // Its content is absolutely placed, so the box needs its own width.
      className={cn("relative aspect-[6/5] w-full", className)}
    >
      {!riveReady && (
        <SvgPetAvatar
          {...avatar}
          ref={svg}
          onRegionTap={onRegionTap}
          className="absolute inset-0 size-full"
        />
      )}
      {showRive && (
        <Suspense>
          <RivePetAvatar
            key={riveKey}
            species={avatar.species}
            values={toPetViewModel(avatar)}
            still={still}
            onReady={() => setStatus("ready")}
            onError={() => setStatus("failed")}
            onRegionTap={onRegionTap}
            ref={rive}
            // Invisible, and lets taps through to the SVG, until ready.
            className={cn(
              "absolute inset-0",
              !riveReady && "pointer-events-none opacity-0",
            )}
          />
        </Suspense>
      )}
    </div>
  );
}
