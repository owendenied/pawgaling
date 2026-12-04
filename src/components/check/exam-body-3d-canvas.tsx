"use client";

import { Html, OrbitControls } from "@react-three/drei";
import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import { BRAND_COLORS } from "@/lib/design/brand-colors";
import { BODY_REGION_LABELS, type BodyRegion } from "@/lib/types/body-regions";
import type { Pet } from "@/lib/types/pet";

import {
  DRACO_DECODER_PATH,
  EXAM_CAMERA_FOV,
  EXAM_MODEL_CONFIG,
  isTapGesture,
  regionHighlightStyle,
  resolveRegionFromObjectName,
} from "./exam-body-3d-helpers";

export interface ExamBody3DCanvasProps {
  species: Pet["species"];
  selectedRegion: BodyRegion | null;
  pastRegions: readonly BodyRegion[];
  onRegionTap: (region: BodyRegion) => void;
  onHoverRegion?: (region: BodyRegion | null) => void;
  onReady?: () => void;
  onError?: () => void;
  resetSignal?: number;
  /** Pin the picked area's name to it (the new look). */
  pin?: boolean;
}

interface RegionMeshEntry {
  readonly region: BodyRegion;
  readonly material: THREE.MeshStandardMaterial;
}

function findRegionOnObject(object: THREE.Object3D | null): BodyRegion | null {
  let cursor: THREE.Object3D | null = object;
  while (cursor) {
    const match = resolveRegionFromObjectName(cursor.name);
    if (match) return match;
    cursor = cursor.parent;
  }
  return null;
}

function disposeScene(root: THREE.Object3D): void {
  const textures = new Set<THREE.Texture>();
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    node.geometry.dispose();
    const materials = Array.isArray(node.material)
      ? node.material
      : [node.material];
    for (const material of materials) {
      if (material instanceof THREE.MeshStandardMaterial) {
        if (material.map) textures.add(material.map);
      }
      material.dispose();
    }
  });
  for (const texture of textures) {
    texture.dispose();
  }
}

function applyRegionHighlights(
  entries: readonly RegionMeshEntry[],
  state: {
    readonly selected: BodyRegion | null;
    readonly hovered: BodyRegion | null;
    readonly pastRegions: readonly BodyRegion[];
  },
): void {
  for (const entry of entries) {
    const style = regionHighlightStyle(entry.region, state);
    entry.material.emissive.set(style.emissive);
    entry.material.emissiveIntensity = style.emissiveIntensity;
  }
}

function ExamModelScene({
  species,
  selectedRegion,
  pastRegions,
  onRegionTap,
  onHoverRegion,
  onReady,
  onError,
  resetSignal = 0,
  pin = false,
}: ExamBody3DCanvasProps) {
  const { camera, invalidate } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [hovered, setHovered] = useState<BodyRegion | null>(null);
  const regionMeshes = useRef<RegionMeshEntry[]>([]);

  const config = EXAM_MODEL_CONFIG[species];

  // Load the compressed GLB with our self-hosted Draco decoder and clone
  // each region's material so emissive highlights stay independent.
  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath(DRACO_DECODER_PATH);
    loader.setDRACOLoader(draco);

    let loadedGroup: THREE.Group | null = null;

    loader.load(
      config.url,
      (gltf) => {
        if (!active) {
          disposeScene(gltf.scene);
          draco.dispose();
          return;
        }
        const entries: RegionMeshEntry[] = [];
        gltf.scene.traverse((node) => {
          if (!(node instanceof THREE.Mesh)) return;
          const region = findRegionOnObject(node);
          if (!region) return;
          const source = Array.isArray(node.material)
            ? node.material[0]
            : node.material;
          const cloned =
            source instanceof THREE.MeshStandardMaterial
              ? source.clone()
              : new THREE.MeshStandardMaterial({
                  color: BRAND_COLORS.wall,
                  roughness: 0.8,
                });
          cloned.roughness = 0.8;
          node.material = cloned;
          entries.push({ region, material: cloned });
        });
        loadedGroup = gltf.scene;
        regionMeshes.current = entries;
        setScene(gltf.scene);
        onReady?.();
        invalidate();
        draco.dispose();
      },
      undefined,
      () => {
        draco.dispose();
        if (active) onError?.();
      },
    );

    return () => {
      active = false;
      regionMeshes.current = [];
      setScene(null);
      if (loadedGroup) disposeScene(loadedGroup);
    };
  }, [config.url, invalidate, onError, onReady]);

  // Recenter the camera on species switch or explicit Reset view tap.
  useEffect(() => {
    camera.position.set(
      config.cameraPosition[0],
      config.cameraPosition[1],
      config.cameraPosition[2],
    );
    camera.lookAt(config.target[0], config.target[1], config.target[2]);
    if (controlsRef.current) {
      controlsRef.current.target.set(
        config.target[0],
        config.target[1],
        config.target[2],
      );
      controlsRef.current.update();
    }
    invalidate();
  }, [
    camera,
    config.cameraPosition,
    config.target,
    invalidate,
    resetSignal,
    species,
  ]);

  // Apply calm emissive highlights whenever selection, hover or history changes.
  useEffect(() => {
    applyRegionHighlights(regionMeshes.current, {
      selected: selectedRegion,
      hovered,
      pastRegions,
    });
    invalidate();
  }, [hovered, invalidate, pastRegions, scene, selectedRegion]);

  // The middle of the picked area, where its pin sits. The model stands
  // at the origin, so its own world matrix is the scene's.
  const pinAt = useMemo(() => {
    if (!pin || !scene || !selectedRegion) return null;
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3();
    scene.traverse((node) => {
      if (
        node instanceof THREE.Mesh &&
        findRegionOnObject(node) === selectedRegion
      )
        box.expandByObject(node);
    });
    return box.isEmpty() ? null : box.getCenter(new THREE.Vector3());
  }, [pin, scene, selectedRegion]);

  // Reflect hover cursor affordance on desktop pointers.
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.cursor = hovered ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered]);

  function handlePointerDown(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    pointerStart.current = { x: event.clientX, y: event.clientY };
  }

  function handlePointerUp(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;
    if (!isTapGesture(start, { x: event.clientX, y: event.clientY })) return;
    const region = findRegionOnObject(event.object);
    if (region) onRegionTap(region);
  }

  function handlePointerOver(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    const region = findRegionOnObject(event.object);
    setHovered(region);
    onHoverRegion?.(region);
  }

  function handlePointerOut(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    setHovered(null);
    onHoverRegion?.(null);
  }

  return (
    <>
      <ambientLight intensity={1.15} color={BRAND_COLORS.white} />
      <directionalLight
        position={[2.5, 4, 2.5]}
        intensity={0.95}
        color={BRAND_COLORS.white}
      />
      <directionalLight
        position={[-2.5, 2, -2]}
        intensity={0.45}
        color={BRAND_COLORS["sky-tint"]}
      />

      {scene && (
        <primitive
          object={scene}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        />
      )}

      {pinAt && selectedRegion && (
        // Decoration: the canvas is hidden from screen readers, and the
        // picked area is said in words beside it.
        <Html position={pinAt} zIndexRange={[20, 0]} pointerEvents="none">
          <span className="flex -translate-x-3.5 -translate-y-1/2 items-center gap-2">
            <span className="size-7 shrink-0 rounded-full bg-ube shadow-[inset_0_0_0_3px_var(--color-white),0_0_0_5px_color-mix(in_oklab,var(--color-ube)_25%,transparent)]" />
            <span className="h-8 rounded-full bg-ink px-3 font-heading text-[14px] leading-8 font-semibold whitespace-nowrap text-white">
              {BODY_REGION_LABELS[selectedRegion]}
            </span>
          </span>
        </Html>
      )}

      {/* Soft grounded shadow disk under the four paws. */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[config.target[0], 0.002, 0]}
      >
        <circleGeometry args={[0.58, 36]} />
        <meshBasicMaterial
          color={BRAND_COLORS.ink}
          transparent
          opacity={0.08}
          depthWrite={false}
        />
      </mesh>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={[config.target[0], config.target[1], config.target[2]]}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={1.1}
        maxDistance={3.1}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI * 0.52}
        onChange={() => invalidate()}
      />
    </>
  );
}

/**
 * Lazy-loaded React Three Fiber viewport for the symptom check's "Where does
 * it hurt?" step. Uses `frameloop="demand"` so the GPU rests between orbits
 * and taps while keeping 60 fps responsiveness on mid-range phones.
 */
export default function ExamBody3DCanvas(props: ExamBody3DCanvasProps) {
  const config = EXAM_MODEL_CONFIG[props.species];

  return (
    <Canvas
      dpr={[1, 2]}
      frameloop="demand"
      camera={{
        position: [
          config.cameraPosition[0],
          config.cameraPosition[1],
          config.cameraPosition[2],
        ],
        fov: EXAM_CAMERA_FOV,
        near: 0.05,
        far: 25,
      }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "default",
      }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
      }}
      className="h-full w-full touch-none"
    >
      <ExamModelScene {...props} />
    </Canvas>
  );
}
