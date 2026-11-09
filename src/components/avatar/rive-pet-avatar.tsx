"use client";

import {
  Alignment,
  Fit,
  Layout,
  RuntimeLoader,
  useRive,
  useViewModel,
  useViewModelInstance,
  useViewModelInstanceString,
  type ViewModelInstance,
} from "@rive-app/react-canvas";
import {
  useEffect,
  useImperativeHandle,
  useRef,
  type PointerEvent,
  type Ref,
} from "react";

import type { Sky } from "@/lib/format/time-of-day";
import { bodyRegionNumber, type BodyRegion } from "@/lib/types/body-regions";
import type { Species } from "@/lib/types/common";
import { cn } from "@/lib/utils";

import { PET_RIVE } from "./rive-file";
import { PET_AREAS, type PetAvatarHandle, type PetViewModel } from "./types";
import { regionFromTappedArea } from "./use-pet-state";

// The runtime would fetch its WASM from a CDN; serve our own copies
// instead, which scripts/copy-rive-wasm.mjs takes from the installed
// package, so they always match this version.
RuntimeLoader.setWasmUrl(PET_RIVE.wasm);
RuntimeLoader.setWasmFallbackUrl(PET_RIVE.wasmFallback);

const LAYOUT = new Layout({ fit: Fit.Contain, alignment: Alignment.Center });

const COLORS = ["coatPrimary", "coatSecondary"] as const;
const ENUMS = ["pattern", "build", "mood", "bandageArea"] as const;
const NUMBERS = ["ears", "tail", "health", "energy"] as const;

function capturePointer(event: PointerEvent<HTMLCanvasElement>) {
  // Deliver a mouse release to the same canvas even after a drag outside it.
  if (event.pointerType === "mouse" && event.button === 0)
    event.currentTarget.setPointerCapture(event.pointerId);
}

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
  calm: boolean;
  reducedMotion: boolean;
  scene?: "desktop" | "phone";
  sky?: Sky;
  label: string;
  interactive: boolean;
  /** Called once the artboard and its model are ready. */
  onReady: () => void;
  /** Called if the file or the species' artboard can't be loaded. */
  onError: () => void;
  onRegionTap?: (region: BodyRegion) => void;
  /** Current selection from the check flow. Null clears the highlight. */
  selectedRegion?: BodyRegion | null;
  ref?: Ref<PetAvatarHandle>;
  className?: string;
}

/**
 * The avatar drawn by Rive, through the `Pet` view model. `PetAvatar`
 * loads this module only when the species' artboard exists, and mounts it
 * again when the species or scene layout changes, since Rive reads its options
 * once.
 */
export default function RivePetAvatar({
  species,
  values,
  still,
  calm,
  reducedMotion,
  scene,
  sky,
  label,
  interactive,
  onReady,
  onError,
  onRegionTap,
  selectedRegion,
  ref,
  className,
}: RivePetAvatarProps) {
  const namedCat = species === "cat" && !scene;
  const { rive, RiveComponent } = useRive(
    {
      src: PET_RIVE.src,
      artboard: scene
        ? PET_RIVE.homeArtboards[species][scene]
        : PET_RIVE.artboards[species],
      stateMachine: scene ? PET_RIVE.homeStateMachine : PET_RIVE.stateMachine,
      autoplay: true,
      autoBind: !namedCat,
      layout: LAYOUT,
      enableRiveAssetCDN: false,
      onLoadError: onError,
    },
    // Scripted gestures need the per-canvas renderer to advance reliably.
    { useOffscreenRenderer: false },
  );
  const model = useViewModel(namedCat ? rive : null);
  const catInstance = useViewModelInstance(model, { name: "White cat", rive });
  const root = namedCat ? catInstance : (rive?.viewModelInstance ?? null);
  const instance = scene ? (root?.viewModel("pet") ?? null) : root;
  const { value: feedback } = useViewModelInstanceString(
    "pet/status",
    scene ? root : null,
  );
  const selecting = Boolean(onRegionTap && !values.examined);

  // Callbacks change identity on every render; Rive listeners shouldn't.
  const latest = useRef({ onReady, onError, onRegionTap });
  useEffect(() => {
    latest.current = { onReady, onError, onRegionTap };
  });

  // The values object is rebuilt on every render; compare its contents.
  const valuesKey = JSON.stringify(values);
  useEffect(() => {
    if (!instance) return;
    write(instance, JSON.parse(valuesKey) as PetViewModel);
    for (const [name, value] of Object.entries({
      regionSelection: selecting,
      calm: calm && !selecting,
      reducedMotion,
    })) {
      const property = instance.boolean(name);
      if (property) property.value = value;
    }
    const timeOfDay = root?.enum("scene/timeOfDay");
    if (sky && timeOfDay) timeOfDay.value = sky;
  }, [instance, root, valuesKey, selecting, calm, reducedMotion, sky]);

  useEffect(() => {
    if (!selecting || selectedRegion === undefined) return;
    const request = instance?.string("request");
    if (request) {
      const area = PET_AREAS[bodyRegionNumber(selectedRegion)] ?? "none";
      request.value = `select:${area}`;
    }
  }, [instance, selecting, selectedRegion]);

  useEffect(() => {
    if (!rive || instance) return;
    // The React hooks resolve the model and instance in separate effects.
    const timer = setTimeout(() => latest.current.onError(), 5000);
    return () => clearTimeout(timer);
  }, [rive, instance]);

  useEffect(() => {
    if (!rive || !instance) return;
    // Still poses are driven by the model. Drawing stays available for
    // resizing, region feedback and the preview file's intro.
    const frame = requestAnimationFrame(() => latest.current.onReady());
    return () => cancelAnimationFrame(frame);
  }, [rive, instance]);

  useEffect(() => {
    const tapped = selecting ? instance?.enum("tappedArea") : null;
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
  }, [instance, selecting]);

  useImperativeHandle(ref, () => {
    // One-off actions are motion, so a still pose skips them.
    const fire = (name: string) => {
      if (!still && !selecting && !values.examined)
        instance?.trigger(name)?.trigger();
    };
    return {
      celebrate: () => fire("celebrate"),
      eat: () => fire("eat"),
      wave: () => fire("wave"),
    };
  }, [instance, still, selecting, values.examined]);

  if (!scene)
    return (
      <RiveComponent
        aria-hidden
        className={cn("size-full", className)}
        onPointerDown={capturePointer}
      />
    );

  function offerScratch() {
    const request = root?.string("pet/request");
    if (!request || !interactive) return;
    request.value = "interact";
    rive?.startRendering();
  }

  return (
    <div className={cn("size-full", className)}>
      <div
        role={interactive ? "button" : undefined}
        tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? label : undefined}
        className="size-full rounded-3xl outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
        onClick={(event) => {
          if (event.detail === 0) offerScratch();
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          if (!event.repeat) offerScratch();
        }}
      >
        <RiveComponent
          aria-hidden
          className="size-full"
          onPointerDown={capturePointer}
        />
      </div>
      {interactive && (
        <span className="sr-only" aria-live="polite">
          {feedback}
        </span>
      )}
    </div>
  );
}
