"use client";

import { useGLTF } from "@react-three/drei";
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

import { modelLook, type ModelLook } from "./model-look";
import { approach, Blinker, gazeAt, idleEyes, IdleLife } from "./pet-life";
import { apply, build, STAGE, TURN, type Built } from "./pet-model";
import { blobShadowTexture } from "./toon";
import type { PetAvatarHandle, PetAvatarState, PetAvatarTraits } from "./types";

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

function Pet({
  avatar,
  still,
  onReady,
  handle,
}: {
  avatar: Avatar;
  still: boolean;
  onReady: () => void;
  handle: Ref<PetAvatarHandle>;
}) {
  const gltf = useGLTF(MODEL_FILES[avatar.species], false, true);
  const built = useMemo(() => build(gltf.scene, gltf.animations), [gltf]);
  const mixer = useMemo(() => new THREE.AnimationMixer(built.root), [built]);
  const look = useMemo(() => modelLook(avatar), [avatar]);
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

  // The head follows the pointer anywhere on the page, and a tap on the
  // head is a pat. Pointer only and purely for fun: nothing depends on it.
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
      canvas.style.cursor =
        event.pointerType === "mouse" && overHead(event) ? "pointer" : "";
    };
    const pat = (event: PointerEvent) => {
      follow(event);
      if (overHead(event) && !life.current.busy) once("pat_head");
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
  }, [still, gl, camera, built, once]);

  useFrame((_, frameDelta) => {
    if (!ready.current) {
      ready.current = true;
      // After this frame is on screen, not before.
      requestAnimationFrame(onReady);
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

  return <primitive object={built.root} rotation={[0, TURN, 0]} />;
}

function BlobShadow() {
  const texture = useMemo(() => blobShadowTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh
      position={[0, 0.002, 0.02]}
      rotation={[-Math.PI / 2, 0, TURN]}
      scale={[0.75, 1.25, 1]}
    >
      <planeGeometry />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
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
  className,
}: {
  avatar: Avatar;
  still: boolean;
  onReady: () => void;
  onError: () => void;
  ref?: Ref<PetAvatarHandle>;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);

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
        dpr={[1, 2]}
        camera={{ fov: STAGE.fov, position: STAGE.camera, near: 0.1, far: 20 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl, camera }) => {
          // Colours show at their hex values, as everywhere else in the app.
          gl.toneMapping = THREE.NoToneMapping;
          camera.lookAt(...STAGE.target);
          gl.domElement.addEventListener("webglcontextlost", onError, {
            once: true,
          });
        }}
      >
        {/* At π, the lit band shows a colour exactly; the ramp does the rest. */}
        <directionalLight
          position={STAGE.light}
          intensity={STAGE.lightIntensity}
        />
        <ModelBoundary onError={onError}>
          <Suspense fallback={null}>
            <Pet
              avatar={avatar}
              still={still}
              onReady={onReady}
              handle={ref ?? null}
            />
          </Suspense>
        </ModelBoundary>
        <BlobShadow />
      </Canvas>
    </div>
  );
}
