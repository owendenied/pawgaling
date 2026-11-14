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
import type { Sky } from "@/lib/format/time-of-day";
import type { BodyRegion } from "@/lib/types/body-regions";
import { cn } from "@/lib/utils";

import { RIVE_SPECIES } from "./rive-file";
import { seatedBody } from "./parts/seated-anatomy";
import { SeatedPetAvatar } from "./seated-pet-avatar";
import { SvgPetAvatar } from "./svg-pet-avatar";
import type { PetAvatarHandle, PetAvatarProps } from "./types";
import { supportsRiveTraits, toPetViewModel } from "./use-pet-state";

// The Rive runtime is a large download, so only pages that draw a Rive
// avatar load it.
const RivePetAvatar = lazy(() => import("./rive-pet-avatar"));

type RiveStatus = "ready" | "failed";
type AvatarPresentationProps = PetAvatarProps & {
  selectedRegion?: BodyRegion | null;
  sky?: Sky;
};

const noSubscribe = () => () => {};
const phoneScene = "(width < 768px)";
const readPhone = () => window.matchMedia(phoneScene).matches;
const readDesktop = () => false;

function subscribePhone(listener: () => void) {
  const media = window.matchMedia(phoneScene);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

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
export function PetAvatar({ sky, ...props }: AvatarPresentationProps) {
  const phone = useSyncExternalStore(
    sky ? subscribePhone : noSubscribe,
    sky ? readPhone : readDesktop,
    readDesktop,
  );
  const scene = sky ? (phone ? "phone" : "desktop") : undefined;
  const riveCompatible = supportsRiveTraits(props);
  return (
    <AvatarRenderer
      key={[props.species, scene ?? "portrait", riveCompatible].join(":")}
      {...props}
      riveCompatible={riveCompatible}
      scene={scene}
      sky={sky}
    />
  );
}

function AvatarRenderer({
  "aria-label": label,
  onRegionTap,
  selectedRegion,
  ref,
  className,
  scene,
  sky,
  riveCompatible,
  ...avatar
}: AvatarPresentationProps & {
  scene?: "desktop" | "phone";
  riveCompatible: boolean;
}) {
  const rules = MOOD_RULES[useScreenMood()];
  const reduceMotion = useReducedMotionConfig() ?? false;
  const calm = rules.motion !== "full";
  const still = reduceMotion || calm;
  const inBrowser = useInBrowser();
  const svg = useRef<PetAvatarHandle>(null);
  const rive = useRef<PetAvatarHandle>(null);

  const [status, setStatus] = useState<RiveStatus>();
  const showRive =
    inBrowser &&
    riveCompatible &&
    RIVE_SPECIES.includes(avatar.species) &&
    status !== "failed";
  const riveReady = showRive && status === "ready";
  const VectorAvatar = seatedBody(avatar.figure)
    ? SeatedPetAvatar
    : SvgPetAvatar;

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
      role={scene && riveReady ? undefined : "img"}
      aria-label={scene && riveReady ? undefined : label}
      data-renderer={riveReady ? "rive" : "svg"}
      // Its content is absolutely placed, so the box needs its own width.
      className={cn("relative aspect-[6/5] w-full", className)}
    >
      {!riveReady && (
        <VectorAvatar
          {...avatar}
          ref={svg}
          onRegionTap={onRegionTap}
          selectedRegion={selectedRegion}
          className={cn(
            "absolute inset-0",
            scene ? "m-auto w-3/5" : "size-full",
          )}
        />
      )}
      {showRive && (
        <Suspense>
          <RivePetAvatar
            species={avatar.species}
            values={toPetViewModel(avatar)}
            still={still}
            calm={calm}
            reducedMotion={reduceMotion}
            scene={scene}
            sky={sky}
            label={label}
            interactive={riveReady}
            onReady={() => setStatus("ready")}
            onError={() => setStatus("failed")}
            onRegionTap={onRegionTap}
            selectedRegion={selectedRegion}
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
