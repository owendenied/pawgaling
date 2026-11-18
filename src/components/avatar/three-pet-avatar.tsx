"use client";

import { PerformanceMonitor, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Component,
  Suspense,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import * as THREE from "three";

import { MODEL_FILES } from "@/lib/avatar/model-contract";
import type { Sky } from "@/lib/format/time-of-day";
import { roomPalette } from "@/lib/rooms/palettes";
import { ROOM_FILES, type Room } from "@/lib/rooms/room-contract";

import { panBy, viewCrop, zoomAt, type ExamView } from "./exam-view";
import { modelLook, type ModelLook } from "./model-look";
import { approach, Blinker, gazeAt, idleEyes, IdleLife } from "./pet-life";
import {
  apply,
  build,
  highlight,
  regionOfFace,
  regionOfHit,
  showMouth,
  STAGE,
  TURN,
  type Built,
} from "./pet-model";
import {
  buildRoom,
  framePicture,
  frameRoom,
  paintRoom,
  showKeepsakes,
  tapAt,
  type RoomTap,
} from "./room-model";

export type { RoomTap } from "./room-model";
import { browserDpr, nextSharpness, type Sharpness } from "./quality";
import { blobShadowTexture } from "./toon";
import type { BodyRegion } from "@/lib/types/body-regions";

import {
  AVATAR_MOODS,
  type PetAvatarHandle,
  type PetAvatarState,
  type PetAvatarTraits,
} from "./types";

const FADE_S = 0.35;

type Avatar = PetAvatarTraits & PetAvatarState;

const FACE_KEYS = ["face_happy", "face_worried", "face_unwell"] as const;
const PAT_REGIONS = ["Hit_head", "Hit_ears"];

interface Life {
  blinker: Blinker;
  idles: IdleLife;
  /** The one-off playing (an action, reaction or idle), if any. */
  oneOff: THREE.AnimationAction | null;
  face: Record<string, number>;
  gaze: { yaw: number; pitch: number };
  pointer: { x: number; y: number } | null;
  stillFor: number;
  busy: boolean;
  /** The turn added to the head and neck last frame, undone before the next. */
  added: { head: THREE.Quaternion; neck: THREE.Quaternion };
}

const turn = new THREE.Quaternion();
const euler = new THREE.Euler(0, 0, 0, "YXZ");

/**
 * One frame of the pet's life in the pet's world: the clips move on, an
 * idle now and then, the head turns toward the pointer, the face eases
 * toward its expression, and the eyes blink.
 */
function liveFrame(
  now: Life,
  built: Built,
  bones: { head?: THREE.Object3D; neck?: THREE.Object3D },
  mixer: THREE.AnimationMixer,
  look: ModelLook,
  dt: number,
  once: (clip: string) => void,
) {
  // The mixer rewrites a bone only when its clip value changes, so a held
  // pose keeps last frame's turn: take it off before the clips move on.
  for (const name of ["head", "neck"] as const) {
    bones[name]?.quaternion.multiply(turn.copy(now.added[name]).invert());
  }
  mixer.update(dt);
  showMouth(built);

  // Idles only while calm, and not while someone is moving the pointer.
  now.stillFor += dt;
  const idle = now.idles.update(dt, look.mood, !now.busy && now.stillFor > 3);
  if (idle) once(idle);

  // The head turns toward the pointer on top of the clips: most of it in
  // the head, a little in the neck. A worried or unwell pet looks less.
  const target = now.busy
    ? { yaw: 0, pitch: 0 }
    : gazeAt(now.pointer, now.stillFor);
  const keen = ["idle_unwell", "idle_worried", "examined"].includes(look.mood)
    ? 0.4
    : 1;
  now.gaze.yaw = approach(now.gaze.yaw, target.yaw * keen, dt, 5);
  now.gaze.pitch = approach(now.gaze.pitch, target.pitch * keen, dt, 5);
  now.added.head.setFromEuler(
    euler.set(now.gaze.pitch, now.gaze.yaw * 0.75, 0),
  );
  now.added.neck.setFromEuler(
    euler.set(now.gaze.pitch * 0.3, now.gaze.yaw * 0.25, 0),
  );
  bones.head?.quaternion.multiply(now.added.head);
  bones.neck?.quaternion.multiply(now.added.neck);

  // Expressions ease in and out; blinks come on top.
  for (const key of FACE_KEYS) {
    now.face[key] = approach(now.face[key], look.influences[key] ?? 0, dt, 6);
  }
  // A yawn shuts the eyes; blinks come on top.
  const playing = now.busy ? now.oneOff : null;
  const blink = Math.max(
    now.blinker.update(dt),
    playing
      ? idleEyes(
          playing.getClip().name,
          playing.time / playing.getClip().duration,
        )
      : 0,
  );
  for (const mesh of built.morphing) {
    const dictionary = mesh.morphTargetDictionary;
    const influences = mesh.morphTargetInfluences;
    if (!dictionary || !influences) continue;
    for (const key of FACE_KEYS) {
      if (dictionary[key] !== undefined)
        influences[dictionary[key]] = now.face[key];
    }
    if (dictionary.blink !== undefined) influences[dictionary.blink] = blink;
  }
}

/** The 3D exam: tap a region, turn and zoom the pet to reach it. */
export interface Exam {
  onRegionTap: (region: BodyRegion) => void;
  selectedRegion: BodyRegion | null;
  /** Radians the owner has turned the pet, added to its usual turn. */
  turn: number;
  /** Reports a drag across the pet, in radians. */
  onTurn: (delta: number) => void;
  /** How close the owner has zoomed, and where. */
  view: ExamView;
  onView: (view: ExamView) => void;
}

// A press that moves further than this is a drag, not a tap on a region.
const DRAG_PX = 6;
const DRAG_RADIANS_PER_PX = 0.012;
// The mouse wheel: how much one pixel of scroll zooms.
const WHEEL_ZOOM = 0.0015;

/** Whether a mesh and everything above it shows. */
function shown(object: THREE.Object3D | null): boolean {
  for (let node = object; node; node = node.parent) {
    if (!node.visible) return false;
  }
  return true;
}

/**
 * The exam's pointer handling. A tap picks the region of the pet's
 * surface under the finger (or, just off it, the nearest tap area). A
 * sideways drag turns the pet; zoomed in, an up-and-down drag moves the
 * picture. Two fingers pinch to zoom, and so does the mouse wheel.
 *
 * @returns A function that removes the listeners.
 */
function listenForExam(
  canvas: HTMLCanvasElement,
  camera: THREE.Camera,
  built: Built,
  exam: { current: Exam | undefined },
): () => void {
  const raycaster = new THREE.Raycaster();
  const areas = [...built.hits.values()];
  const local = (event: { clientX: number; clientY: number }) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
  };
  const regionAt = (event: PointerEvent): BodyRegion | null => {
    const at = local(event);
    raycaster.setFromCamera(
      new THREE.Vector2(at.x * 2 - 1, -at.y * 2 + 1),
      camera,
    );
    // The surface itself first: what's lit up is exactly what was tapped.
    for (const mesh of built.surfaces) {
      // The pet moves, so its skinned bounds are worked out again.
      if (mesh instanceof THREE.SkinnedMesh) mesh.computeBoundingSphere();
    }
    const [onSurface] = raycaster.intersectObjects(
      built.surfaces.filter(shown),
      false,
    );
    if (onSurface?.face) {
      const { a, b, c } = onSurface.face;
      const region = regionOfFace((onSurface.object as THREE.Mesh).geometry, [
        a,
        b,
        c,
      ]);
      if (region) return region;
    }
    const [near] = raycaster.intersectObjects(areas, false);
    if (!near) return null;
    return (
      regionOfHit(near.object.name) ??
      regionOfHit(near.object.parent?.name ?? "")
    );
  };

  const pointers = new Map<number, { x: number; y: number }>();
  let press: {
    x: number;
    y: number;
    last: { x: number; y: number };
    mode: "tap" | "turn" | "pan";
  } | null = null;
  let pinch: {
    distance: number;
    view: ExamView;
    at: { x: number; y: number };
  } | null = null;
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return {
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      at: local({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }),
    };
  };

  const down = (event: PointerEvent) => {
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture?.(event.pointerId);
    if (pointers.size === 2 && exam.current) {
      press = null;
      const { distance, at } = spread();
      pinch = { distance, view: exam.current.view, at };
      return;
    }
    const point = { x: event.clientX, y: event.clientY };
    press = { ...point, last: point, mode: "tap" };
  };
  const move = (event: PointerEvent) => {
    if (pointers.has(event.pointerId)) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    const current = exam.current;
    if (pinch && pointers.size === 2 && current) {
      const { distance } = spread();
      current.onView(
        zoomAt(pinch.view, distance / Math.max(pinch.distance, 1), pinch.at),
      );
      return;
    }
    if (!press) {
      if (event.pointerType === "mouse") {
        canvas.style.cursor = regionAt(event) ? "pointer" : "grab";
      }
      return;
    }
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    if (press.mode === "tap" && Math.hypot(dx, dy) > DRAG_PX) {
      // Sideways turns; up and down moves a zoomed picture.
      press.mode =
        Math.abs(dx) >= Math.abs(dy) || (current?.view.zoom ?? 1) <= 1
          ? "turn"
          : "pan";
      canvas.style.cursor = "grabbing";
    }
    if (press.mode === "turn") {
      current?.onTurn((event.clientX - press.last.x) * DRAG_RADIANS_PER_PX);
    } else if (press.mode === "pan" && current) {
      const rect = canvas.getBoundingClientRect();
      current.onView(
        panBy(
          current.view,
          (event.clientX - press.last.x) / rect.width,
          (event.clientY - press.last.y) / rect.height,
        ),
      );
    }
    press.last = { x: event.clientX, y: event.clientY };
  };
  const up = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    if (pinch) {
      if (pointers.size < 2) pinch = null;
      return;
    }
    const tap = press?.mode === "tap";
    press = null;
    canvas.style.cursor = "";
    if (!tap) return;
    const region = regionAt(event);
    if (region) exam.current?.onRegionTap(region);
  };
  const cancel = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    press = null;
    pinch = null;
  };
  const wheel = (event: WheelEvent) => {
    const current = exam.current;
    if (!current) return;
    // Fully out and scrolling down: let the page scroll on.
    if (current.view.zoom <= 1 && event.deltaY > 0) return;
    event.preventDefault();
    current.onView(
      zoomAt(current.view, Math.exp(-event.deltaY * WHEEL_ZOOM), local(event)),
    );
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("wheel", wheel, { passive: false });
  dragMoves(canvas, (exam.current?.view.zoom ?? 1) > 1 ? "picture" : "page");
  return () => {
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up);
    canvas.removeEventListener("pointercancel", cancel);
    canvas.removeEventListener("wheel", wheel);
    canvas.style.cursor = "";
    canvas.style.touchAction = "";
  };
}

/**
 * What an up-and-down drag on the pet moves: the page (it scrolls), or a
 * zoomed-in picture (the browser leaves the drag to the exam).
 */
function dragMoves(canvas: HTMLCanvasElement, what: "page" | "picture") {
  canvas.style.touchAction = what === "picture" ? "none" : "pan-y";
}

/**
 * Shows the zoomed part of the picture: the camera draws only that crop,
 * at the canvas's full resolution, so it stays sharp.
 */
function showView(
  camera: THREE.PerspectiveCamera,
  view: ExamView | undefined,
  width: number,
  height: number,
) {
  const crop = view ? viewCrop(view, width, height) : null;
  if (crop) {
    camera.setViewOffset(
      width,
      height,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
    );
  } else {
    camera.clearViewOffset();
  }
}

/**
 * Turns the pet toward a heading: at once when holding still, otherwise
 * easing round.
 *
 * @returns Whether it's still turning (so another frame is needed).
 */
function turnToward(
  root: THREE.Object3D,
  heading: number,
  still: boolean,
  dt: number,
): boolean {
  root.rotation.y = still
    ? heading
    : approach(root.rotation.y, heading, dt, 10);
  return Math.abs(root.rotation.y - heading) > 0.001;
}

function Pet({
  avatar,
  still,
  onReady,
  handle,
  exam,
  pose,
}: {
  avatar: Avatar;
  still: boolean;
  onReady: () => void;
  handle: Ref<PetAvatarHandle>;
  exam?: Exam;
  /** A resting pose the room asks for, instead of the traits' own. */
  pose?: RoomView["pose"];
}) {
  const gltf = useGLTF(MODEL_FILES[avatar.species], false, true);
  const built = useMemo(() => build(gltf.scene, gltf.animations), [gltf]);
  const mixer = useMemo(() => new THREE.AnimationMixer(built.root), [built]);
  const look = useMemo(() => {
    const traits = modelLook(avatar);
    return pose ? { ...traits, pose } : traits;
  }, [avatar, pose]);
  const { invalidate, camera, gl } = useThree();
  const playing = useRef<{
    pose?: THREE.AnimationAction;
    mood?: THREE.AnimationAction;
  }>({});
  const ready = useRef(false);
  // What's alive between renders: the face as shown now, where the head
  // looks, the pointer, and whether a one-off action is playing.
  const life = useRef<Life>({
    blinker: new Blinker(),
    idles: new IdleLife(Math.random, avatar.species),
    oneOff: null,
    face: Object.fromEntries(FACE_KEYS.map((key) => [key, 0])),
    gaze: { yaw: 0, pitch: 0 },
    pointer: null,
    stillFor: 99,
    busy: false,
    added: { head: new THREE.Quaternion(), neck: new THREE.Quaternion() },
  });
  const bones = useMemo(
    () => ({
      head: built.root.getObjectByName("head"),
      neck: built.root.getObjectByName("neck"),
    }),
    [built],
  );

  useLayoutEffect(() => {
    apply(built, look);
    // Holding still shows the expression at once; otherwise the face eases
    // toward it frame by frame.
    if (still) {
      for (const key of FACE_KEYS)
        life.current.face[key] = look.influences[key] ?? 0;
    }
    invalidate();
  }, [built, look, still, invalidate]);

  // The pose holds the whole body; the mood loop plays on top. Changes
  // cross-fade, except when holding still, where the new pose just shows.
  useLayoutEffect(() => {
    const fade = still ? 0 : FADE_S;
    const start = (name: string, previous?: THREE.AnimationAction) => {
      const clip = built.clips.get(name);
      if (!clip) return previous;
      const action = mixer.clipAction(clip);
      if (action === previous) return action;
      action.reset().play();
      if (previous && fade) previous.crossFadeTo(action, fade, false);
      else previous?.stop();
      return action;
    };
    playing.current.pose = start(look.pose, playing.current.pose);
    playing.current.mood = start(
      still ? "still" : look.mood,
      playing.current.mood,
    );
    playing.current.mood?.setEffectiveTimeScale(still ? 1 : look.pace);
    mixer.update(0);
    showMouth(built);
    invalidate();
  }, [built, mixer, look.pose, look.mood, look.pace, still, invalidate]);

  // A one-off action fades out at its end instead of snapping back.
  useEffect(() => {
    const finished = (event: { action: THREE.AnimationAction }) => {
      if (
        event.action === playing.current.pose ||
        event.action === playing.current.mood
      )
        return;
      event.action.fadeOut(0.25);
      life.current.busy = false;
    };
    mixer.addEventListener("finished", finished);
    return () => {
      mixer.removeEventListener("finished", finished);
      mixer.stopAllAction();
    };
  }, [mixer]);

  const once = useMemo(
    () => (name: string) => {
      const clip = built.clips.get(name);
      if (still || !clip) return;
      const action = mixer.clipAction(clip);
      action.reset().setLoop(THREE.LoopOnce, 1).fadeIn(0.15).play();
      action.clampWhenFinished = true;
      life.current.busy = true;
      life.current.oneOff = action;
    },
    [built, mixer, still],
  );

  useImperativeHandle(
    handle,
    () => ({
      celebrate: () => once("celebrate"),
      eat: () => once("eat"),
      wave: () => once("wave"),
    }),
    [once],
  );

  const examining = exam !== undefined;
  // The latest exam callbacks, read by the pointer listeners without
  // re-adding them on every render.
  const examRef = useRef(exam);
  useLayoutEffect(() => {
    examRef.current = exam;
  });

  // The head follows the pointer anywhere on the page, and a tap on the
  // head is a pat (not during the exam, where a tap picks a region).
  // Pointer only and purely for fun: nothing depends on it.
  useEffect(() => {
    if (still) return;
    const canvas = gl.domElement;
    const raycaster = new THREE.Raycaster();
    const patAreas = PAT_REGIONS.map((name) => built.nodes.get(name)).filter(
      (node): node is THREE.Object3D => node !== undefined,
    );
    const overHead = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1) return false;
      raycaster.setFromCamera(ndc, camera);
      return raycaster.intersectObjects(patAreas, true).length > 0;
    };
    const follow = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      life.current.pointer = {
        x:
          (event.clientX - (rect.left + rect.width / 2)) /
          (window.innerWidth / 2),
        y:
          -(event.clientY - (rect.top + rect.height / 2)) /
          (window.innerHeight / 2),
      };
      life.current.stillFor = 0;
    };
    const hover = (event: PointerEvent) => {
      if (examining) return;
      canvas.style.cursor =
        event.pointerType === "mouse" && overHead(event) ? "pointer" : "";
    };
    const pat = (event: PointerEvent) => {
      follow(event);
      if (!examining && overHead(event) && !life.current.busy) {
        once("pat_head");
      }
    };
    window.addEventListener("pointermove", follow, { passive: true });
    canvas.addEventListener("pointermove", hover, { passive: true });
    canvas.addEventListener("pointerdown", pat);
    return () => {
      window.removeEventListener("pointermove", follow);
      canvas.removeEventListener("pointermove", hover);
      canvas.removeEventListener("pointerdown", pat);
      canvas.style.cursor = "";
    };
  }, [still, gl, camera, built, once, examining]);

  // The exam works on calm screens too: a tap picks the region under the
  // finger, a sideways drag turns the pet.
  useEffect(
    () =>
      examining
        ? listenForExam(gl.domElement, camera, built, examRef)
        : undefined,
    [examining, gl, camera, built],
  );

  const selected = exam?.selectedRegion ?? null;
  useLayoutEffect(() => {
    highlight(built, selected);
    invalidate();
  }, [built, selected, invalidate]);

  const turn = TURN + (exam?.turn ?? 0);
  useLayoutEffect(() => {
    invalidate();
  }, [turn, invalidate]);

  const view = exam?.view;
  const size = useThree((state) => state.size);
  useLayoutEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      showView(camera, view, size.width, size.height);
    }
    invalidate();
  }, [camera, view, size.width, size.height, invalidate]);
  // Zoomed in, a drag on the pet moves the picture instead of the page.
  const zoomed = (view?.zoom ?? 1) > 1;
  useEffect(() => {
    if (examining) dragMoves(gl.domElement, zoomed ? "picture" : "page");
  }, [examining, zoomed, gl]);

  useFrame((_, frameDelta) => {
    if (!ready.current) {
      ready.current = true;
      // After this frame is on screen, not before.
      requestAnimationFrame(onReady);
    }
    // Turning eases round, except when holding still.
    if (turnToward(built.root, turn, still, Math.min(frameDelta, 0.1))) {
      invalidate();
    }
    if (still) return;
    liveFrame(
      life.current,
      built,
      bones,
      mixer,
      look,
      Math.min(frameDelta, 0.1),
      once,
    );
  });

  return <primitive object={built.root} />;
}

/** A room for the pet to live in, framed for the page's layout. */
export interface RoomView {
  name: Room;
  /** The time of day in Manila, which lights the room. */
  sky: Sky;
  layout: "phone" | "desktop";
  /**
   * How the pet rests in the room, on the room's spot for it (the scrapbook
   * nook's cushion); otherwise it stands as its traits say.
   */
  pose?: "pose_sit" | "pose_lie";
  /** A picture for the wall frame (a signed photo link or a blob URL). */
  photo?: string;
  /** Another of the owner's pets, resting on the bed in the background. */
  guest?: RoomGuest;
  /** The keepsakes the pet has earned, to show in the room. */
  keepsakes?: readonly string[];
}

/** A pet resting in the background of the room. */
export interface RoomGuest {
  id: string;
  avatar: Avatar;
}

// A pet in the background lies turned a little toward the room.
const GUEST_FACING = -0.5;

/** Lays a background pet down on its spot: its look, the lying pose. */
function restGuest(built: Built, mixer: THREE.AnimationMixer, avatar: Avatar) {
  apply(
    built,
    modelLook({
      ...avatar,
      health: 100,
      energy: 60,
      mood: AVATAR_MOODS.neutral,
      bandage: 0,
      examined: false,
    }),
  );
  mixer.stopAllAction();
  const pose = built.clips.get("pose_lie");
  if (pose) mixer.clipAction(pose).play();
  mixer.update(0);
  showMouth(built);
  built.root.rotation.y = GUEST_FACING;
}

/**
 * Another of the owner's pets, resting on the bed: drawn simply, to keep
 * the scene light (no outline, the lying pose, no life of its own), calm
 * and well (a picture of who's home, not how they're doing). A tap on it
 * opens its own Home.
 */
function GuestPet({
  guest,
  onTap,
}: {
  guest: RoomGuest;
  onTap?: (id: string) => void;
}) {
  const gltf = useGLTF(MODEL_FILES[guest.avatar.species], false, true);
  const built = useMemo(
    () => build(gltf.scene, gltf.animations, { outline: false }),
    [gltf],
  );
  const mixer = useMemo(() => new THREE.AnimationMixer(built.root), [built]);
  const { invalidate, gl, camera } = useThree();

  useLayoutEffect(() => {
    restGuest(built, mixer, guest.avatar);
    invalidate();
  }, [built, mixer, guest.avatar, invalidate]);

  useEffect(() => {
    if (!onTap) return;
    const canvas = gl.domElement;
    const raycaster = new THREE.Raycaster();
    const over = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      raycaster.setFromCamera(
        new THREE.Vector2(
          ((event.clientX - rect.left) / rect.width) * 2 - 1,
          -((event.clientY - rect.top) / rect.height) * 2 + 1,
        ),
        camera,
      );
      return raycaster.intersectObject(built.root, true).length > 0;
    };
    const hover = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && over(event)) {
        canvas.style.cursor = "pointer";
      }
    };
    const click = (event: MouseEvent) => {
      if (over(event)) onTap(guest.id);
    };
    canvas.addEventListener("pointermove", hover, { passive: true });
    canvas.addEventListener("click", click);
    return () => {
      canvas.removeEventListener("pointermove", hover);
      canvas.removeEventListener("click", click);
    };
  }, [onTap, gl, camera, built, guest.id]);

  return <primitive object={built.root} />;
}

// The spot for each resting pose.
const POSE_SPOTS = { pose_sit: "Spot_sit", pose_lie: "Spot_lie" } as const;

// The room's key light comes in from the window's side, above.
const ROOM_LIGHT: [number, number, number] = [-3, 6, 4];
// The fan turns slowly, about one turn every 1.5 s.
const FAN_SPEED = 4;

/** Turns the fan's blades on. */
function spinFan(fan: THREE.Object3D, dt: number) {
  fan.rotation.z += dt * FAN_SPEED;
}

/**
 * The room around the pet: its model in the toon look, coloured for the
 * time of day, seen through the room's own camera for the layout, lit
 * from the window; the pet stands on its spot. The fan turns, unless
 * holding still.
 */
function RoomStage({
  room,
  still,
  onTap,
  onGuestTap,
  children,
}: {
  room: RoomView;
  still: boolean;
  /** Called when the owner taps a piece that opens a place. */
  onTap?: (place: RoomTap) => void;
  /** Called with a resting pet's id when the owner taps it. */
  onGuestTap?: (id: string) => void;
  children: ReactNode;
}) {
  const gltf = useGLTF(ROOM_FILES[room.name], false, true);
  const built = useMemo(() => buildRoom(gltf.scene), [gltf]);
  const palette = useMemo(() => roomPalette(room.sky), [room.sky]);
  const { camera, invalidate, gl } = useThree();

  // The wall frame's picture, swapped when it changes; the old one is
  // let go.
  useEffect(() => {
    if (!room.photo) return;
    let texture: THREE.Texture | null = null;
    let current = true;
    void framePicture(built, room.photo).then((loaded) => {
      if (!current) {
        loaded?.dispose();
        return;
      }
      texture = loaded;
      invalidate();
    });
    return () => {
      current = false;
      texture?.dispose();
      if (built.frame) built.frame.material.map = null;
    };
  }, [built, room.photo, invalidate]);

  // The drawer, the scrapbook and the first-aid box open their places.
  // Pointer only: the navigation stays the accessible way there.
  useEffect(() => {
    if (!onTap) return;
    const canvas = gl.domElement;
    const raycaster = new THREE.Raycaster();
    const hover = (event: PointerEvent) => {
      // The pet's own hover clears the cursor first; this only sets it.
      if (
        event.pointerType === "mouse" &&
        tapAt(event, canvas, camera, built.root, raycaster)
      ) {
        canvas.style.cursor = "pointer";
      }
    };
    const click = (event: MouseEvent) => {
      const place = tapAt(event, canvas, camera, built.root, raycaster);
      if (place) onTap(place);
    };
    canvas.addEventListener("pointermove", hover, { passive: true });
    canvas.addEventListener("click", click);
    return () => {
      canvas.removeEventListener("pointermove", hover);
      canvas.removeEventListener("click", click);
    };
  }, [onTap, gl, camera, built]);

  const keepsakeKey = (room.keepsakes ?? []).join(" ");
  useLayoutEffect(() => {
    showKeepsakes(built, keepsakeKey ? keepsakeKey.split(" ") : []);
    invalidate();
  }, [built, keepsakeKey, invalidate]);

  useLayoutEffect(() => {
    paintRoom(built, palette);
    invalidate();
  }, [built, palette, invalidate]);

  useLayoutEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      frameRoom(built, camera, room.layout);
    }
    invalidate();
  }, [built, camera, room.layout, invalidate]);

  useFrame((_, frameDelta) => {
    if (!still && built.fan) spinFan(built.fan, Math.min(frameDelta, 0.1));
  });

  const spot =
    (room.pose && built.spots.get(POSE_SPOTS[room.pose])) ??
    built.spots.get("Spot_stand");
  // Another pet rests on the bed, while the main pet stands.
  const bed = built.spots.get("Spot_lie");
  return (
    <>
      <directionalLight
        position={ROOM_LIGHT}
        intensity={Math.PI}
        color={palette.light}
      />
      <primitive object={built.root} />
      <group position={spot ?? [0, 0, 0]}>{children}</group>
      {room.guest && bed && !room.pose && (
        <group position={bed}>
          <GuestPet guest={room.guest} onTap={onGuestTap} />
        </group>
      )}
    </>
  );
}

/**
 * Draws a frame when the pet comes into view. Holding still, the canvas
 * only draws when asked; one that starts off screen (a step sliding in,
 * a pet below the fold) would otherwise stay blank.
 */
function DrawWhenSeen({ onScreen }: { onScreen: boolean }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (onScreen) invalidate();
  }, [onScreen, invalidate]);
  return null;
}

function BlobShadow({ turn }: { turn: number }) {
  const texture = useMemo(() => blobShadowTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh
      position={[0, 0.002, 0.02]}
      rotation={[-Math.PI / 2, 0, turn]}
      scale={[0.75, 1.25, 1]}
    >
      <planeGeometry />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

/** Every pet and room model, for `Preload3d`. */
export const MODEL_URLS = [
  ...Object.values(MODEL_FILES),
  ...Object.values(ROOM_FILES),
];

/**
 * Starts loading a model into the same cache the 3D pet reads from, so a
 * screen opened later draws it straight away.
 */
export function preloadModel(url: string) {
  useGLTF.preload(url, false, true);
}

/** Reports a model that fails to load or draw, so the SVG pet stays. */
class ModelBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The 3D pet, drawn with three.js. `PetAvatar` loads it only for a page's
 * main pet, keeps the SVG pet on screen until `onReady`, and falls back to
 * the SVG pet on `onError`. Holding still (reduced motion, calm screens)
 * draws one frame and stops; off screen it doesn't draw at all.
 */
export default function ThreePetAvatar({
  avatar,
  still,
  onReady,
  onError,
  ref,
  exam,
  room,
  onRoomTap,
  onGuestTap,
  className,
}: {
  avatar: Avatar;
  still: boolean;
  onReady: () => void;
  onError: () => void;
  ref?: Ref<PetAvatarHandle>;
  /** The 3D exam, on the check's "Where does it hurt?" step. */
  exam?: Exam;
  /** A room to draw around the pet (Home's living room). */
  room?: RoomView;
  /** Called when the owner taps a piece of the room that opens a place. */
  onRoomTap?: (place: RoomTap) => void;
  /** Called with a resting pet's id when the owner taps it. */
  onGuestTap?: (id: string) => void;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  // How sharp the canvas draws: lower on a modest phone, and lower still
  // while frames are slow (see quality.ts).
  const [best] = useState(browserDpr);
  const [sharpness, setSharpness] = useState<Sharpness>(() => ({
    dpr: best,
    swings: 0,
  }));

  useEffect(() => {
    const element = box.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) =>
      setOnScreen(entry.isIntersecting),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} aria-hidden className={className}>
      <Canvas
        frameloop={!onScreen ? "never" : still ? "demand" : "always"}
        dpr={sharpness.dpr}
        camera={{ fov: STAGE.fov, position: STAGE.camera, near: 0.1, far: 20 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl, camera }) => {
          // Colours show at their hex values, as everywhere else in the app.
          gl.toneMapping = THREE.NoToneMapping;
          // A room aims the camera itself. This runs after the first
          // render, so when the room's model is already loaded it has
          // framed the camera by now and must keep that framing.
          if (!room) camera.lookAt(...STAGE.target);
          gl.domElement.addEventListener("webglcontextlost", onError, {
            once: true,
          });
        }}
      >
        {/* Steps the canvas down to plain pixels when frames slow, and back
            up when there's room again; after a few swings it stays low.
            Only while the pet moves: a still canvas draws on demand, and
            its sparse frames would read as a slow device. drei's own
            flip-flop limit counts every "faster" report, so it's off and
            nextSharpness counts real changes instead. */}
        {!still && (
          <PerformanceMonitor
            flipflops={Infinity}
            onDecline={() =>
              setSharpness((current) => nextSharpness(current, "decline", best))
            }
            onIncline={() =>
              setSharpness((current) => nextSharpness(current, "incline", best))
            }
          />
        )}
        {/* At π, the lit band shows a colour exactly; the ramp does the rest. */}
        {!room && (
          <directionalLight
            position={STAGE.light}
            intensity={STAGE.lightIntensity}
          />
        )}
        <ModelBoundary onError={onError}>
          <Suspense fallback={null}>
            {room ? (
              <RoomStage
                room={room}
                still={still}
                onTap={onRoomTap}
                onGuestTap={onGuestTap}
              >
                <Pet
                  avatar={avatar}
                  still={still}
                  onReady={onReady}
                  handle={ref ?? null}
                  pose={room.pose}
                />
                <BlobShadow turn={TURN} />
              </RoomStage>
            ) : (
              <Pet
                avatar={avatar}
                still={still}
                onReady={onReady}
                handle={ref ?? null}
                exam={exam}
              />
            )}
          </Suspense>
        </ModelBoundary>
        {!room && <BlobShadow turn={TURN + (exam?.turn ?? 0)} />}
        <DrawWhenSeen onScreen={onScreen} />
      </Canvas>
    </div>
  );
}
