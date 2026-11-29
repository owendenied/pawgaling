"use client";

import {
  Alignment,
  Fit,
  Layout,
  RuntimeLoader,
  useRive,
  type ViewModelInstance,
} from "@rive-app/react-webgl2";
import { useEffect, useRef, type RefObject } from "react";

import { parseHex } from "../parts/coat";
import type { PetAvatarHandle } from "../types";
import {
  RIVE_DOG,
  type RivePetConfig,
  type RivePetValues,
} from "./pet-view-model";

// Serve the runtime's WASM from our own origin, not the default CDN: one
// less third-party request, and it always matches the installed runtime.
RuntimeLoader.setWasmUrl(
  new URL("@rive-app/webgl2/rive.wasm", import.meta.url).href,
);

function apply(instance: ViewModelInstance, values: RivePetValues) {
  // Properties not declared by an older `.riv` scene (such as `eyeRight`
  // before heterochromia binding lands) safely no-op via optional chaining.
  for (const [name, hex] of Object.entries(values.colors)) {
    const rgb = parseHex(hex);
    if (rgb) instance.color(name)?.argb(255, rgb.r, rgb.g, rgb.b);
  }
  for (const [name, value] of Object.entries(values.numbers)) {
    const property = instance.number(name);
    if (property) property.value = value;
  }
  for (const [name, value] of Object.entries(values.booleans)) {
    const property = instance.boolean(name);
    if (property) property.value = value;
  }
}

export interface RivePetProps {
  /** Which published `.riv` scene to load (`RIVE_DOG` or `RIVE_CAT`). */
  config?: RivePetConfig;
  values: RivePetValues;
  onReady: (ready: boolean) => void;
  handleRef: RefObject<PetAvatarHandle | null>;
  className?: string;
}

/**
 * The Rive pet renderer: loads a published, recolourable scene (`dog.riv`
 * or `cat.riv`) and drives it through its `Pet` view model. Every value is
 * set on a fresh view model instance before it is bound, so the first frame
 * already shows the right coat, mood and pose. Rendering pauses while the
 * pet is offscreen. Reports `onReady(true)` once it draws, so the drawn
 * (SVG) pet can step aside; on any failure it never reports ready and the
 * drawn pet stays. Its actions are written to `handleRef` (a plain prop
 * rather than `ref`, which the lazy-loading wrapper doesn't pass through).
 *
 * Mount with `key={config.src}` when switching species so `useRive` tears
 * down and reloads the new `.riv` file cleanly.
 */
export default function RivePet({
  config = RIVE_DOG,
  values,
  onReady,
  handleRef,
  className,
}: RivePetProps) {
  const instance = useRef<ViewModelInstance | null>(null);
  const latest = useRef(values);
  const readyRef = useRef(onReady);
  const box = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(values);

  useEffect(() => {
    readyRef.current = onReady;
  }, [onReady]);

  const { rive, RiveComponent } = useRive({
    src: config.src,
    artboard: config.artboard,
    stateMachine: config.stateMachine,
    autoplay: true,
    autoBind: false,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.BottomCenter }),
    onLoadError: () => readyRef.current(false),
  });

  // Bind once the file is loaded, with every value already in place.
  useEffect(() => {
    if (!rive) return;
    const next = rive.viewModelByName(config.viewModel)?.instance();
    if (!next) {
      readyRef.current(false);
      return;
    }
    apply(next, latest.current);
    rive.bindViewModelInstance(next);
    instance.current = next;
    readyRef.current(true);
    return () => {
      instance.current = null;
    };
  }, [rive, config.viewModel]);

  // Later changes (mood, healing, a new coat) go straight to the scene.
  useEffect(() => {
    latest.current = values;
    if (instance.current) apply(instance.current, values);
    // `key` stands for `values`: a new object each render, same content.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // No drawing while the pet is scrolled out of view.
  useEffect(() => {
    const node = box.current;
    if (!rive || !node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) rive.startRendering();
      else rive.stopRendering();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [rive]);

  useEffect(() => {
    const fire = (name: string) => () =>
      instance.current?.trigger(name)?.trigger();
    handleRef.current = {
      celebrate: fire("celebrate"),
      eat: fire("eat"),
      wave: fire("wave"),
    };
    return () => {
      handleRef.current = null;
    };
  }, [handleRef]);

  return (
    <div ref={box} aria-hidden className={className}>
      <RiveComponent className="size-full" />
    </div>
  );
}
