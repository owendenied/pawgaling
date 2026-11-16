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
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

import { BRAND_COLORS } from "@/lib/design/brand-colors";
import { CLIPS, HIT_MESHES, MODEL_FILES } from "@/lib/avatar/model-contract";

import { modelLook, type ModelLook } from "./model-look";
import {
  blobShadowTexture,
  coatMaterial,
  outlineMaterial,
  toonMaterial,
  toonRamp,
  type CoatUniforms,
} from "./toon";
import type { PetAvatarHandle, PetAvatarState, PetAvatarTraits } from "./types";

// The pet turns a little to the viewer's left, like the SVG pet faces left.
const TURN = -0.45;
const OUTLINE_WIDTH = 0.007;
const HITS = new Set<string>(HIT_MESHES);
// Mood loops, actions and reactions move only the head, ears, tail and
// chest, so they play on top of whichever pose the pet holds.
const LAYERED = new Set<string>([
  ...CLIPS.moods,
  ...CLIPS.actions,
  ...CLIPS.reactions,
]);
const FADE_S = 0.35;

type Avatar = PetAvatarTraits & PetAvatarState;

interface Built {
  root: THREE.Object3D;
  /** Contract nodes by name (a node with several materials is a group). */
  nodes: Map<string, THREE.Object3D>;
  /** Every mesh that has shape keys, outlines included. */
  morphing: THREE.Mesh[];
  materials: Map<string, THREE.MeshToonMaterial>;
  coat: CoatUniforms;
  clips: Map<string, THREE.AnimationClip>;
}

/**
 * Clones the shared model for one pet: its own materials (so two pets can
 * have different coats), toon shading, an outline on every visible mesh,
 * and mood clips turned additive against the standing pose.
 */
function build(
  scene: THREE.Object3D,
  animations: THREE.AnimationClip[],
): Built {
  const root = cloneSkinned(scene);
  const ramp = toonRamp();
  const coat = coatMaterial(ramp);
  const materials = new Map<string, THREE.MeshToonMaterial>([
    ["Coat", coat.material],
  ]);
  const outline = outlineMaterial(BRAND_COLORS.ink, OUTLINE_WIDTH);
  const nodes = new Map<string, THREE.Object3D>();
  const morphing: THREE.Mesh[] = [];
  const meshes: THREE.Mesh[] = [];

  root.traverse((object) => {
    if (object.name) nodes.set(object.name, object);
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh) meshes.push(mesh);
  });
  for (const mesh of meshes) {
    // The skinned body moves outside its rest-pose bounds.
    mesh.frustumCulled = false;
    // Tap areas are for hit-testing only. A node with one material is the
    // mesh itself; with several, it's a group holding one mesh per material.
    if (HITS.has(mesh.name) || HITS.has(mesh.parent?.name ?? "")) {
      mesh.visible = false;
      continue;
    }
    const source = mesh.material as THREE.Material;
    let material = materials.get(source.name);
    if (!material) {
      material = toonMaterial("#ffffff", ramp);
      materials.set(source.name, material);
    }
    mesh.material = material;
    if (mesh.morphTargetInfluences) morphing.push(mesh);

    // The outline is a child, so it shows and hides with its mesh.
    const hull = mesh.clone() as THREE.Mesh;
    hull.material = outline;
    hull.position.set(0, 0, 0);
    hull.rotation.set(0, 0, 0);
    hull.scale.set(1, 1, 1);
    if (mesh.morphTargetInfluences)
      hull.morphTargetInfluences = mesh.morphTargetInfluences;
    mesh.add(hull);
  }

  const byName = new Map(animations.map((clip) => [clip.name, clip]));
  const stand = byName.get("pose_stand");
  const clips = new Map<string, THREE.AnimationClip>();
  for (const [name, clip] of byName) {
    clips.set(
      name,
      LAYERED.has(name) && stand
        ? THREE.AnimationUtils.makeClipAdditive(clip.clone(), 0, stand)
        : clip,
    );
  }
  return { root, nodes, morphing, materials, coat: coat.uniforms, clips };
}

/** Shows, hides, reshapes and recolours the pet for a look. */
function apply(built: Built, look: ModelLook) {
  for (const [name, node] of built.nodes) {
    if (
      /^(Ears_|Tail_|Charm_|Bandage_)/.test(name) ||
      ["Bandana", "RecoveryCone"].includes(name)
    ) {
      node.visible = look.visible.has(name);
    }
  }
  for (const mesh of built.morphing) {
    const dictionary = mesh.morphTargetDictionary ?? {};
    const influences = mesh.morphTargetInfluences ?? [];
    for (const [key, index] of Object.entries(dictionary)) {
      influences[index] = look.influences[key] ?? 0;
    }
  }
  const color = (name: string, hex: string) =>
    built.materials.get(name)?.color.set(hex);
  color("Coat", look.colors.primary);
  color("Eye", look.colors.eye);
  color("Iris_L", look.colors.irisLeft);
  color("Iris_R", look.colors.irisRight);
  color("Ink", look.colors.ink);
  color("Collar", look.colors.collar);
  color("Charm", look.colors.charm);
  color("Bandana", look.colors.bandana);
  color("Cone", look.colors.cone);
  color("Bandage", look.colors.bandage);
  const coat = built.coat;
  coat.patternSet.value = look.pattern?.set ?? 0;
  coat.patternChannel.value = look.pattern?.channel ?? -1;
  coat.coatSecondary.value.set(look.colors.secondary);
  coat.coatAccent.value.set(look.colors.accent);
  look.colors.markings.forEach((hex, i) =>
    coat.markingColors.value[i].set(hex),
  );
  coat.markingOn.value.set(
    ...(look.markings.map((on) => (on ? 1 : 0)) as [
      number,
      number,
      number,
      number,
    ]),
  );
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
  const invalidate = useThree((state) => state.invalidate);
  const playing = useRef<{
    pose?: THREE.AnimationAction;
    mood?: THREE.AnimationAction;
  }>({});
  const ready = useRef(false);

  useLayoutEffect(() => {
    apply(built, look);
    invalidate();
  }, [built, look, invalidate]);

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
    mixer.update(0);
    invalidate();
  }, [built, mixer, look.pose, look.mood, still, invalidate]);

  useEffect(
    () => () => {
      mixer.stopAllAction();
    },
    [mixer],
  );

  useImperativeHandle(handle, () => {
    const once = (name: string) => {
      const clip = built.clips.get(name);
      if (still || !clip) return;
      mixer
        .clipAction(clip)
        .reset()
        .setLoop(THREE.LoopOnce, 1)
        .fadeIn(0.15)
        .play();
    };
    return {
      celebrate: () => once("celebrate"),
      eat: () => once("eat"),
      wave: () => once("wave"),
    };
  }, [built, mixer, still]);

  useFrame((_, delta) => {
    if (!still) mixer.update(Math.min(delta, 0.1));
    if (!ready.current) {
      ready.current = true;
      // After this frame is on screen, not before.
      requestAnimationFrame(onReady);
    }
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
        camera={{ fov: 28, position: [0, 0.78, 2.75], near: 0.1, far: 20 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl, camera }) => {
          // Colours show at their hex values, as everywhere else in the app.
          gl.toneMapping = THREE.NoToneMapping;
          camera.lookAt(0, 0.48, 0);
          gl.domElement.addEventListener("webglcontextlost", onError, {
            once: true,
          });
        }}
      >
        {/* At π, the lit band shows a colour exactly; the ramp does the rest. */}
        <directionalLight position={[3, 6, 4]} intensity={Math.PI} />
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
