"use client";

import {
  Alignment,
  Fit,
  Layout,
  RuntimeLoader,
  useRive,
  type ViewModelInstance,
} from "@rive-app/react-canvas";
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

import type { BodyRegion } from "@/lib/types/body-regions";
import type { Species } from "@/lib/types/common";
import { cn } from "@/lib/utils";

import { PET_RIVE } from "./rive-file";
import type { PetAvatarHandle, PetViewModel } from "./types";
import { regionFromTappedArea } from "./use-pet-state";

// The runtime would fetch its WASM from a CDN; serve our own copies
// instead, which scripts/copy-rive-wasm.mjs takes from the installed
// package, so they always match this version.
RuntimeLoader.setWasmUrl(PET_RIVE.wasm);
RuntimeLoader.setWasmFallbackUrl(PET_RIVE.wasmFallback);

const LAYOUT = new Layout({ fit: Fit.Contain, alignment: Alignment.Center });

// Long enough for the state machine's transitions to finish before a
// still pose is held.
const SETTLE_MS = 600;

const COLORS = ["coatPrimary", "coatSecondary"] as const;
const ENUMS = ["pattern", "build", "mood", "bandageArea"] as const;
const NUMBERS = ["ears", "tail", "health", "energy"] as const;

// A property the file doesn't have is skipped, so a file that's still
// being drawn never breaks the app.
function write(instance: ViewModelInstance, values: PetViewModel) {
  for (const name of COLORS) {
    const { r, g, b } = values[name];
    instance.color(name)?.rgb(r, g, b);
  }
  for (const name of ENUMS) {
    const property = instance.enum(name);
    if (property) property.value = values[name];
  }
  for (const name of NUMBERS) {
    const property = instance.number(name);
    if (property) property.value = values[name];
  }
  const examined = instance.boolean("examined");
  if (examined) examined.value = values.examined;
}

interface RivePetAvatarProps {
  species: Species;
  values: PetViewModel;
  /** Reduced motion or a calm screen: hold a still pose instead of idling. */
  still: boolean;
  /** Called once the art is drawn (and, when still, settled). */
  onReady: () => void;
  /** Called if the file or the species' artboard can't be loaded. */
  onError: () => void;
  onRegionTap?: (region: BodyRegion) => void;
  ref?: Ref<PetAvatarHandle>;
  className?: string;
}

/**
 * The avatar drawn by Rive, through the `Pet` view model. `PetAvatar`
 * loads this module only when the species' artboard exists, and mounts it
 * again when the species or `still` changes, since Rive reads its options
 * once.
 */
export default function RivePetAvatar({
  species,
  values,
  still,
  onReady,
  onError,
  onRegionTap,
  ref,
  className,
}: RivePetAvatarProps) {
  const { rive, canvas, RiveComponent } = useRive(
    {
      src: PET_RIVE.src,
      artboard: PET_RIVE.artboards[species],
      stateMachine: PET_RIVE.stateMachine,
      autoplay: true,
      autoBind: true,
      layout: LAYOUT,
      onLoadError: onError,
    },
    // The observer restarts drawing when the canvas scrolls into view.
    { shouldUseIntersectionObserver: !still },
  );
  const instance = rive?.viewModelInstance ?? null;

  // Callbacks change identity on every render; Rive listeners shouldn't.
  const latest = useRef({ onReady, onRegionTap });
  useEffect(() => {
    latest.current = { onReady, onRegionTap };
  });

  // The values object is rebuilt on every render; compare its contents.
  const valuesKey = JSON.stringify(values);
  useEffect(() => {
    if (instance) write(instance, JSON.parse(valuesKey) as PetViewModel);
  }, [instance, valuesKey]);

  useEffect(() => {
    if (!rive) return;
    if (!still) {
      latest.current.onReady();
      return;
    }
    // Let the new pose settle, then stop drawing. The state machine keeps
    // running, so taps still reach tappedArea.
    let timer: ReturnType<typeof setTimeout> | undefined;
    function settle() {
      rive?.startRendering();
      clearTimeout(timer);
      timer = setTimeout(() => {
        rive?.stopRendering();
        latest.current.onReady();
      }, SETTLE_MS);
    }
    settle();
    // Rive starts drawing again whenever the canvas is resized.
    const observer = new ResizeObserver(settle);
    if (canvas) observer.observe(canvas);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [rive, canvas, still, valuesKey]);

  useEffect(() => {
    const tapped = instance?.enum("tappedArea");
    if (!tapped) return;
    function onTap() {
      const region = regionFromTappedArea(tapped?.value ?? null);
      if (!region || !tapped) return;
      // Reset, so tapping the same spot again is reported again.
      tapped.value = "none";
      latest.current.onRegionTap?.(region);
    }
    tapped.on(onTap);
    return () => tapped.off(onTap);
  }, [instance]);

  useImperativeHandle(ref, () => {
    // One-off actions are motion, so a still pose skips them.
    const fire = (name: string) => {
      if (!still) instance?.trigger(name)?.trigger();
    };
    return {
      celebrate: () => fire("celebrate"),
      eat: () => fire("eat"),
      wave: () => fire("wave"),
    };
  }, [instance, still]);

  return <RiveComponent aria-hidden className={cn("size-full", className)} />;
}
