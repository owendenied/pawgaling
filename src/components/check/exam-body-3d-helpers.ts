import { BRAND_COLORS } from "@/lib/design/brand-colors";
import type { ScreenMood } from "@/lib/design/moods";
import { BODY_REGIONS, type BodyRegion } from "@/lib/types/body-regions";
import type { Pet } from "@/lib/types/pet";

export type ExamSpecies = Pet["species"];

/**
 * Self-hosted Draco decoder folder copied from Three.js into `public/draco/`
 * so the 3D exam step never fetches decoder scripts from a third-party CDN.
 */
export const DRACO_DECODER_PATH = "/draco/";

/** Matches Blender's 45 mm vertical lens framing from the exam-body assets. */
export const EXAM_CAMERA_FOV = 39.6;

/** Pointer travel above this distance (px) counts as orbiting, not tapping. */
export const TAP_DRAG_THRESHOLD_PX = 6;

export interface ExamModelConfig {
  readonly url: string;
  readonly cameraPosition: readonly [number, number, number];
  readonly target: readonly [number, number, number];
  readonly creditTitle: string;
  readonly creditAuthor: string;
}

/**
 * Per-species compressed GLB path, Y-up 3/4 camera framing, and CC-BY 4.0
 * attribution for the symptom check's 3D exam body.
 */
export const EXAM_MODEL_CONFIG: Record<ExamSpecies, ExamModelConfig> = {
  dog: {
    url: "/3d/exam-dog.glb",
    cameraPosition: [1.36, 0.8264, 1.2123],
    target: [0.0321, 0.48, 0],
    creditTitle: "Dog from Lamps",
    creditAuthor: "Flightyfelon",
  },
  cat: {
    url: "/3d/exam-cat.glb",
    cameraPosition: [1.4728, 0.8999, 1.4696],
    target: [-0.1367, 0.48, 0],
    creditTitle: "Toon Cat FREE",
    creditAuthor: "Omabuarts Studio",
  },
};

const BODY_REGION_SET = new Set<string>(BODY_REGIONS);

/** True when a string matches one of the 12 canonical body region names. */
export function isBodyRegion(value: string): value is BodyRegion {
  return BODY_REGION_SET.has(value);
}

/**
 * Maps a Three.js mesh or parent node name back to one of the 12 body
 * regions, tolerating glTF exporter suffixes like `.001` or `_1`.
 *
 * @param name - Object name from the loaded glTF scene graph.
 * @returns The matching body region, or null for non-region nodes.
 */
export function resolveRegionFromObjectName(name: string): BodyRegion | null {
  const normalized = name.trim().toLowerCase();
  if (isBodyRegion(normalized)) return normalized;
  const stripped = normalized.replace(/(?:\.\d+|_\d+)$/, "");
  if (isBodyRegion(stripped)) return stripped;
  return null;
}

export interface RegionHistorySource {
  readonly bodyRegion: BodyRegion | null;
}

/**
 * Collects unique body regions that appeared in a pet's past checks or
 * recovery plans, preserving canonical `BODY_REGIONS` order so past problem
 * areas can be highlighted calmly on the 3D exam body.
 *
 * @param checks - Earlier symptom checks for the pet.
 * @param plans - Active or past recovery plans for the pet.
 * @returns Distinct body regions from history.
 */
export function collectPastRegions(
  checks: readonly RegionHistorySource[],
  plans: readonly RegionHistorySource[],
): readonly BodyRegion[] {
  const seen = new Set<BodyRegion>();
  for (const item of checks) {
    if (item.bodyRegion) seen.add(item.bodyRegion);
  }
  for (const item of plans) {
    if (item.bodyRegion) seen.add(item.bodyRegion);
  }
  return BODY_REGIONS.filter((region) => seen.has(region));
}

export type ExamViewMode = "3d" | "2d";

export interface Exam3DGateInput {
  readonly mood: ScreenMood;
  readonly reduceMotion: boolean;
  readonly simplePet: boolean;
  readonly webglSupported: boolean;
  readonly viewMode: ExamViewMode;
}

/**
 * Decides whether the 3D exam body should mount. Emergency mode, reduced
 * motion, "Simple pet", missing WebGL, or an explicit 2D toggle always keep
 * the lightweight 2D picker.
 */
export function shouldUseExamBody3D(input: Exam3DGateInput): boolean {
  if (input.mood === "emergency") return false;
  if (input.reduceMotion || input.simplePet) return false;
  if (!input.webglSupported) return false;
  return input.viewMode === "3d";
}

export interface RegionHighlight {
  readonly emissive: string;
  readonly emissiveIntensity: number;
  readonly kind: "selected" | "hovered" | "past" | "idle";
}

/**
 * Computes the calm emissive highlight for a 3D exam mesh from brand tokens:
 * selected uses `ube`, past problem history uses a soft `mango` glow, and
 * idle meshes render their natural matte albedo untouched.
 */
export function regionHighlightStyle(
  region: BodyRegion,
  state: {
    readonly selected: BodyRegion | null;
    readonly hovered: BodyRegion | null;
    readonly pastRegions: readonly BodyRegion[];
  },
): RegionHighlight {
  if (state.selected === region) {
    return {
      emissive: BRAND_COLORS.ube,
      emissiveIntensity: 0.45,
      kind: "selected",
    };
  }
  if (state.hovered === region) {
    return {
      emissive: BRAND_COLORS.ube,
      emissiveIntensity: 0.22,
      kind: "hovered",
    };
  }
  if (state.pastRegions.includes(region)) {
    return {
      emissive: BRAND_COLORS.mango,
      emissiveIntensity: 0.28,
      kind: "past",
    };
  }
  return {
    emissive: BRAND_COLORS.ink,
    emissiveIntensity: 0,
    kind: "idle",
  };
}

/**
 * Checks whether the current browser can create a WebGL context without
 * throwing. Returns false during SSR or in environments without WebGL.
 */
export function detectWebGLSupport(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!context) return false;
    const lose = context.getExtension("WEBGL_lose_context");
    lose?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** True when a pointer down/up pair stayed within the tap distance budget. */
export function isTapGesture(
  start: { readonly x: number; readonly y: number },
  end: { readonly x: number; readonly y: number },
): boolean {
  return Math.hypot(end.x - start.x, end.y - start.y) <= TAP_DRAG_THRESHOLD_PX;
}
