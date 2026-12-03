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
import { useRiveSupported } from "./rive/rive-support";
import { SCENE_FRAME_CLASS } from "./rive/scene-frame";
import { usePetStill } from "./rive/use-pet-still";
import { SeatedPetAvatar } from "./seated-pet-avatar";
import { SvgPetAvatar } from "./svg-pet-avatar";
import type { PetAvatarHandle, PetAvatarProps } from "./types";

// The Rive runtime (WASM and all) loads only when a live Rive pet is shown.
const RivePet = dynamic(() => import("./rive/rive-pet"), { ssr: false });

type AvatarProps = PetAvatarProps & { selectedRegion?: BodyRegion | null };

/** What draws the pet, as `data-renderer` tells tests and the Home stage. */
type Renderer = "rive" | "still" | "loading" | "svg";

/**
 * The pet's avatar. Mirrors the pet's health through the contract props
 * in ./types.ts, and steps aside on emergency screens. It never shows
 * medical text.
 *
 * The pet always looks like its Rive scene (`public/rive/dog.riv` or
 * `cat.riv`), drawn one of two ways:
 * - **live**, for the page's main pet (`stage`) on a full-motion screen
 *   with reduced motion off: the scene itself. Until its first frame, the
 *   pet's still from an earlier visit stands exactly where it will be,
 *   so the hand-over can't be seen; with no still yet, the pet fades in.
 * - **still**, everywhere else (small pets, calm and reduced-motion
 *   screens): a picture of the scene, drawn once per look and kept on
 *   the device (see `rive/still-store.ts`). Nothing shows until it's ready.
 *
 * The drawn SVG pet is kept for what the scene can't do: tap-to-point
 * (its tap areas follow the drawing), the "Simple pet" setting, `live`
 * demos of its own motion, traits the scene doesn't draw, and browsers
 * without WebGL2 or a scene that fails to load.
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
  live = false,
  ...avatar
}: AvatarProps) {
  const rules = MOOD_RULES[useScreenMood()];
  const reduceMotion = useReducedMotionConfig() ?? false;
  const { simplePet } = usePreferences();
  const supported = useRiveSupported();
  const svg = useRef<PetAvatarHandle>(null);
  const rive = useRef<PetAvatarHandle>(null);
  const config = rivePetConfig(avatar.species);
  const riveSrc = config.src;
  const values = rivePetValues(avatar, avatar);
  // Keyed by scene src so switching species shows the new scene's still
  // until the newly mounted scene reports ready.
  const [readySrc, setReadySrc] = useState<string | null>(null);
  // A crash (no WebGL2, a runtime error) keeps the drawn pet for that scene.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const handleRiveReady = (ready: boolean) => {
    setReadySrc((current) => {
      if (ready) return riveSrc;
      return current === riveSrc ? null : current;
    });
  };
  const handleRiveError = () => {
    setReadySrc((current) => (current === riveSrc ? null : current));
    setFailedSrc(riveSrc);
  };

  const riveReady = readySrc === riveSrc;
  const sceneDraws =
    !live && !simplePet && !onRegionTap && rivePetSupports(avatar);
  // A live scene that failed leaves its still (or, failing that, the
  // drawn pet) in its place.
  const liveScene =
    sceneDraws &&
    failedSrc !== riveSrc &&
    stage &&
    rules.motion === "full" &&
    !reduceMotion;
  const still = usePetStill(
    config,
    values,
    !sceneDraws || supported !== true ? "off" : liveScene ? "peek" : "request",
  );
  const renderer: Renderer =
    !sceneDraws || supported === false || (!liveScene && still.failed)
      ? "svg"
      : liveScene && riveReady
        ? "rive"
        : still.scene
          ? "still"
          : "loading";

  useImperativeHandle(ref, () => {
    const current = () =>
      renderer === "rive"
        ? rive.current
        : renderer === "svg"
          ? svg.current
          : null;
    return {
      celebrate: () => current()?.celebrate(),
      eat: () => current()?.eat(),
      wave: () => current()?.wave(),
    };
  }, [renderer]);

  if (!rules.avatar) return null;

  const VectorAvatar = seatedBody(avatar.figure)
    ? SeatedPetAvatar
    : SvgPetAvatar;

  return (
    // The SVG's viewBox is 240 × 200; the box keeps that shape.
    <div
      role="img"
      aria-label={label}
      data-renderer={renderer}
      // Its content is absolutely placed, so the box needs its own width.
      className={cn("relative aspect-[6/5] w-full", className)}
    >
      {renderer === "svg" && (
        <VectorAvatar
          {...avatar}
          ref={svg}
          onRegionTap={onRegionTap}
          selectedRegion={selectedRegion}
          className="absolute inset-0 size-full"
        />
      )}
      {renderer === "still" && still.scene && (
        <div className={cn(SCENE_FRAME_CLASS, "pointer-events-none")}>
          {/* An object URL made on this device: nothing to optimize. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={still.scene}
            alt=""
            draggable={false}
            // A new look swaps the picture in place, without a new fade.
            className={cn(
              "size-full object-contain object-bottom",
              still.fadeIn && "motion-safe:animate-fade-in",
            )}
          />
        </div>
      )}
      {liveScene && supported && (
        <RiveBoundary key={config.src} onError={handleRiveError}>
          <RivePet
            key={config.src}
            config={config}
            handleRef={rive}
            values={values}
            onReady={handleRiveReady}
            onError={handleRiveError}
            className={cn(
              SCENE_FRAME_CLASS,
              // Over its own still the canvas simply takes over; with
              // nothing under it, it fades in.
              !riveReady && "opacity-0",
              !still.scene && "transition-opacity duration-200",
            )}
          />
        </RiveBoundary>
      )}
    </div>
  );
}
