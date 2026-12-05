"use client";

import {
  Alignment,
  EventType,
  Fit,
  Layout,
  useRive,
  type RiveFile,
  type ViewModelInstance,
} from "@rive-app/react-webgl2";
import { useEffect, useRef, useState, type RefObject } from "react";

import { AVATAR_BUILDS, AVATAR_FIGURES } from "@/lib/types/pet";

import type { PetAvatarHandle } from "../types";
import { applyRiveValues } from "./apply-values";
import {
  RIVE_DOG,
  type RivePetConfig,
  type RivePetValues,
} from "./pet-view-model";
import { loadRiveFile } from "./rive-file-cache";
import { keepLiveStill } from "./still-store";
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

/** The frame kept as the pet's still: about 0.1 s in, at its final size. */
const KEEP_FRAME = 6;
const KEEP_FRAME_PROPORTION = 20;
const KEEP_FRAME_SEATED = 45;

function keepFrameFor(values: RivePetValues): number {
  const { figure, build } = values.numbers;
  if (figure === AVATAR_FIGURES.seated) return KEEP_FRAME_SEATED;
  if (figure !== AVATAR_FIGURES.side || build !== AVATAR_BUILDS.medium) {
    return KEEP_FRAME_PROPORTION;
  }
  return KEEP_FRAME;
}

export interface RivePetProps {
  /** Which published `.riv` scene to load (`RIVE_DOG` or `RIVE_CAT`). */
  config?: RivePetConfig;
  values: RivePetValues;
  /** True once the pet's first frame is on the canvas; false on teardown. */
  onReady: (ready: boolean) => void;
  /** The scene couldn't load or bind: the pet's still or drawn pet stays. */
  onError: () => void;
  handleRef: RefObject<PetAvatarHandle | null>;
  className?: string;
}

/**
 * The Rive pet renderer: loads a published, recolourable scene (`dog.riv`
 * or `cat.riv`) and drives it through its `Pet` view model. Every value is
 * set on a fresh view model instance before it is bound, so the first frame
 * already shows the right coat, mood and pose. Rendering pauses while the
 * pet is offscreen. Reports `onReady(true)` once its first frame is on the
 * canvas, so the pet's still can step aside, and keeps that frame as the
 * still for next time (see `still-store.ts`); reports `onError()` if the
 * scene can't load. Its actions are written to `handleRef` (a plain prop
 * rather than `ref`, which the lazy-loading wrapper doesn't pass through).
 *
 * Mount with `key={config.src}` when switching species so `useRive` tears
 * down and reloads the new `.riv` file cleanly.
 */
export default function RivePet({
  config = RIVE_DOG,
  values,
  onReady,
  onError,
  handleRef,
  className,
}: RivePetProps) {
  const instance = useRef<ViewModelInstance | null>(null);
  const latest = useRef(values);
  const readyRef = useRef(onReady);
  const errorRef = useRef(onError);
  const box = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(values);

  useEffect(() => {
    readyRef.current = onReady;
    errorRef.current = onError;
  }, [onReady, onError]);

  // The scene is parsed once per visit and shared (see rive-file-cache.ts);
  // until it's ready the pet's still shows, or nothing.
  const [file, setFile] = useState<RiveFile | null>(null);
  useEffect(() => {
    let current = true;
    loadRiveFile(config.src).then(
      (loaded) => current && setFile(loaded),
      () => current && errorRef.current(),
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
      onLoadError: () => errorRef.current(),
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
      errorRef.current();
      return;
    }
    applyRiveValues(next, latest.current);
    rive.bindViewModelInstance(next);
    instance.current = next;
    // The selectors and pose bindings take effect on the first advance and
    // show on the frame it draws. Until then a loaded canvas can still show
    // the scene's default pet, so the pet counts as ready on the second
    // advance, with its first frame on the canvas.
    //
    // A few frames later, once the canvas has its final size (sizing it
    // clears it), the frame is kept as the pet's still for next time. The
    // advance comes before its frame is drawn, so the copy waits for the
    // drawing to finish.
    let advances = 0;
    const keepFrame = keepFrameFor(latest.current);
    let keeping: ReturnType<typeof setTimeout> | undefined;
    const onAdvance = () => {
      advances += 1;
      if (advances === 2) readyRef.current(true);
      if (advances < keepFrame) return;
      rive.off(EventType.Advance, onAdvance);
      keeping = setTimeout(() => {
        const canvas = box.current?.querySelector("canvas");
        if (canvas) void keepLiveStill(config, latest.current, canvas);
      }, 0);
    };
    rive.on(EventType.Advance, onAdvance);
    return () => {
      rive.off(EventType.Advance, onAdvance);
      clearTimeout(keeping);
      instance.current = null;
      readyRef.current(false);
    };
    // `config` is fixed for this pet: a new species remounts it (key).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rive, config.viewModel]);

  // Later changes (mood, healing, a new coat) go straight to the scene.
  useEffect(() => {
    latest.current = values;
    if (instance.current) applyRiveValues(instance.current, values);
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
