"use client";

import {
  Alignment,
  EventType,
  Fit,
  Layout,
  RuntimeLoader,
  useRive,
  type RiveFile,
  type ViewModelInstance,
} from "@rive-app/react-webgl2";
import { useEffect, useRef, useState, type RefObject } from "react";

import { parseHex } from "../parts/coat";
import type { PetAvatarHandle } from "../types";
import {
  RIVE_DOG,
  type RivePetConfig,
  type RivePetValues,
} from "./pet-view-model";
import { loadRiveFile } from "./rive-file-cache";
import {
  clientToScene,
  lookTarget,
  PET_SCENE,
  pressTarget,
  sceneToClient,
  type PetPlace,
  type PressTarget,
  type ScenePoint,
} from "./room-pointer";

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

  // The scene is parsed once per visit and shared (see rive-file-cache.ts);
  // until it's ready the drawn pet shows.
  const [file, setFile] = useState<RiveFile | null>(null);
  useEffect(() => {
    let current = true;
    loadRiveFile(config.src).then(
      (loaded) => current && setFile(loaded),
      () => current && readyRef.current(false),
    );
    return () => {
      current = false;
    };
  }, [config.src]);

  const { rive, RiveComponent } = useRive(
    file && {
      riveFile: file,
      artboard: config.artboard,
      stateMachine: config.stateMachine,
      autoplay: true,
      autoBind: false,
      layout: new Layout({
        fit: Fit.Contain,
        alignment: Alignment.BottomCenter,
      }),
      onLoadError: () => readyRef.current(false),
    },
  );

  // Bind once the file is loaded, with every value already in place.
  useEffect(() => {
    if (!rive) return;
    // Start from the scene's default instance, not a blank one: the scene
    // keeps its own state in the view model too (where the pet stands, its
    // last walk, idle probes), and a blank instance zeroes it, which left
    // the pet unable to walk or follow the pointer. The app's values go on
    // top before the instance is bound.
    const model = rive.viewModelByName(config.viewModel);
    const next = model?.defaultInstance() ?? model?.instance();
    if (!next) {
      readyRef.current(false);
      return;
    }
    apply(next, latest.current);
    rive.bindViewModelInstance(next);
    instance.current = next;
    // The selectors and pose bindings take effect on advance. Until that
    // frame, a loaded canvas can still show the scene's default pet.
    const firstFrame = () => {
      rive.off(EventType.Advance, firstFrame);
      readyRef.current(true);
    };
    rive.on(EventType.Advance, firstFrame);
    return () => {
      rive.off(EventType.Advance, firstFrame);
      instance.current = null;
      readyRef.current(false);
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

  // The scene answers the pointer itself: its eyes follow the cursor, a
  // press on the pet pokes or pats it, and a click on the floor walks
  // there (or runs, when it's far). Inside a pet room (an ancestor marked
  // `data-pet-room`) the whole room takes part: the canvas lets the
  // pointer through, and each room event is passed to the scene at the
  // matching place in its zones (see `room-pointer.ts`). Elsewhere the
  // canvas takes the pointer directly.
  useEffect(() => {
    const node = box.current;
    const room = node?.closest<HTMLElement>("[data-pet-room]");
    if (!rive || !node || !room) return;
    const petButton = node.closest("button");
    node.style.pointerEvents = "none";

    const place = (): PetPlace => {
      const current = instance.current;
      const x = current?.number("characterX")?.value ?? PET_SCENE.homeX;
      // The scene flips the pet to face left after a trip to the left.
      const trip = current?.number("tripDiff")?.value ?? 0;
      return { x, facing: trip < 0 ? -1 : 1 };
    };
    const canvas = () => node.querySelector("canvas");
    const send = (type: string, point: ScenePoint) => {
      const target = canvas();
      if (!target) return;
      const { clientX, clientY } = sceneToClient(
        target.getBoundingClientRect(),
        point,
      );
      // Not bubbling: these are for the scene only, not the page.
      target.dispatchEvent(
        new MouseEvent(type, { clientX, clientY, cancelable: true }),
      );
    };
    const toScene = (event: PointerEvent) => {
      const target = canvas();
      if (!target) return null;
      return clientToScene(
        target.getBoundingClientRect(),
        event.clientX,
        event.clientY,
      );
    };
    // The room's other controls (the pet switch, the streak) keep their
    // presses to themselves.
    const onOtherControl = (event: Event) => {
      const control =
        event.target instanceof Element
          ? event.target.closest("a, button, input, select, textarea")
          : null;
      return control !== null && control !== petButton;
    };

    let press: PressTarget["kind"] | "ignored" = "ignored";
    const onMove = (event: PointerEvent) => {
      const point = toScene(event);
      if (point) send("mousemove", lookTarget(point, place()));
    };
    const onDown = (event: PointerEvent) => {
      press = "ignored";
      if (!event.isPrimary || event.button !== 0 || onOtherControl(event)) {
        return;
      }
      const point = toScene(event);
      if (!point) return;
      const target = pressTarget(point, place());
      press = target.kind;
      if (target.kind !== "none") send("mousedown", target.point);
    };
    const onUp = (event: PointerEvent) => {
      if (press !== "pet" && press !== "floor") return;
      const point = toScene(event);
      if (!point) return;
      const target = pressTarget(point, place());
      // A release goes where its press went: on the pet, or to the floor.
      if (press === "pet") send("mouseup", point);
      else if (target.kind === "floor") send("mouseup", target.point);
      else send("mouseup", { x: point.x, y: PET_SCENE.floorY });
      // The press took the scene's cursor away from the eyes; hand it back
      // so they keep following.
      send("mousemove", lookTarget(point, place()));
    };
    const onLeave = () => {
      press = "ignored";
      send("mouseout", { x: -PET_SCENE.width, y: -PET_SCENE.height });
    };
    // A click on the floor around the pet lands on its button too; only
    // a press on the pet itself (or a key) counts as petting.
    const onClick = (event: MouseEvent) => {
      const onButton =
        petButton !== null &&
        event.target instanceof Node &&
        petButton.contains(event.target);
      if (onButton && event.detail > 0 && press !== "pet") {
        event.stopPropagation();
      }
    };

    room.addEventListener("pointermove", onMove);
    room.addEventListener("pointerdown", onDown);
    room.addEventListener("pointerup", onUp);
    room.addEventListener("pointerleave", onLeave);
    room.addEventListener("pointercancel", onLeave);
    room.addEventListener("click", onClick, true);
    return () => {
      node.style.pointerEvents = "";
      room.removeEventListener("pointermove", onMove);
      room.removeEventListener("pointerdown", onDown);
      room.removeEventListener("pointerup", onUp);
      room.removeEventListener("pointerleave", onLeave);
      room.removeEventListener("pointercancel", onLeave);
      room.removeEventListener("click", onClick, true);
    };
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
