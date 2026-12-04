"use client";

import { RotateCcw } from "lucide-react";
import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { useScreenMood } from "@/components/design/screen-mood";
import { usePreferences } from "@/lib/design/preferences";
import { BODY_REGION_LABELS, type BodyRegion } from "@/lib/types/body-regions";
import type { Pet } from "@/lib/types/pet";
import { cn } from "@/lib/utils";

import {
  detectWebGLSupport,
  EXAM_MODEL_CONFIG,
  shouldUseExamBody3D,
  type ExamViewMode,
} from "./exam-body-3d-helpers";

const LazyExamBody3DCanvas = lazy(() => import("./exam-body-3d-canvas"));

const FOCUS_RING =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

function subscribeNoop(): () => void {
  return () => {};
}

function subscribeReducedMotion(onChange: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getSystemReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; onError: () => void; children: ReactNode },
  { hasError: boolean }
> {
  override state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  override componentDidCatch(): void {
    this.props.onError();
  }

  override render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export interface ExamBody3DProps {
  species: Pet["species"];
  petName: string;
  selectedRegion: BodyRegion | null;
  /** Regions affected in earlier checks or recovery plans (glow softly). */
  pastRegions?: readonly BodyRegion[];
  onRegionTap: (region: BodyRegion) => void;
  /** Lightweight 2D picker shown when 3D is off, unavailable, or loading. */
  fallback: ReactNode;
  /**
   * "card" draws its own panel with a caption, the earlier-check note and
   * the model credit. "open" (the new look) fills its parent with no
   * panel: the controls over the model and a pin on the picked area; the
   * caller writes the words around it (see `onShow3D`).
   */
  layout?: "card" | "open";
  /** Told whether the 3D body (not the 2D pet) is showing. */
  onShow3D?: (show: boolean) => void;
  className?: string;
}

/**
 * Interactive low-poly 3D exam body for the symptom check's "Where does it
 * hurt?" step (and the `/design` preview). Lazily imports Three.js and React
 * Three Fiber only when WebGL is available and motion/3D preferences allow it.
 *
 * Always pointer-only (`aria-hidden` canvas); the caller renders the accessible
 * region radio list wired to the same `onRegionTap` handler. Never mounts in
 * emergency mode.
 */
export function ExamBody3D({
  species,
  petName,
  selectedRegion,
  pastRegions = [],
  onRegionTap,
  fallback,
  layout = "card",
  onShow3D,
  className,
}: ExamBody3DProps) {
  const mood = useScreenMood();
  const { reduceMotion, simplePet } = usePreferences();
  const systemReduced = useSyncExternalStore(
    subscribeReducedMotion,
    getSystemReducedMotion,
    () => false,
  );
  const webglSupported = useSyncExternalStore(
    subscribeNoop,
    detectWebGLSupport,
    () => false,
  );

  const [viewMode, setViewMode] = useState<ExamViewMode>("3d");
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [hovered, setHovered] = useState<BodyRegion | null>(null);
  const [resetSignal, setResetSignal] = useState(0);

  const canUse3D = useMemo(
    () =>
      !failed &&
      shouldUseExamBody3D({
        mood,
        reduceMotion: reduceMotion || systemReduced,
        simplePet,
        webglSupported,
        viewMode: "3d",
      }),
    [failed, mood, reduceMotion, simplePet, systemReduced, webglSupported],
  );

  const show3D = canUse3D && viewMode === "3d";
  const credit = EXAM_MODEL_CONFIG[species];

  const handleReady = useCallback(() => setReady(true), []);
  const handleError = useCallback(() => setFailed(true), []);

  useEffect(() => onShow3D?.(show3D), [onShow3D, show3D]);

  // Safety rule 7: never render an interactive body or canvas in emergency mode.
  if (mood === "emergency") return null;

  const canvas = (
    <CanvasErrorBoundary fallback={fallback} onError={handleError}>
      <Suspense
        fallback={
          <div className="flex h-full w-full items-center justify-center p-4">
            {fallback}
          </div>
        }
      >
        <LazyExamBody3DCanvas
          species={species}
          selectedRegion={selectedRegion}
          pastRegions={pastRegions}
          onRegionTap={onRegionTap}
          onHoverRegion={setHovered}
          onReady={handleReady}
          onError={handleError}
          resetSignal={resetSignal}
          pin={layout === "open"}
        />
      </Suspense>
    </CanvasErrorBoundary>
  );

  if (layout === "open")
    return (
      <div
        data-exam-renderer={show3D ? "3d" : "2d"}
        className={cn("relative h-full w-full", className)}
      >
        {canUse3D && (
          <div className="absolute inset-x-5 top-1 z-10 flex items-center justify-between gap-2 lg:inset-x-10">
            <div
              role="group"
              aria-label="Exam view"
              className="inline-flex rounded-full bg-snow p-[3px] shadow-[0_0_0_1px_rgb(43_40_64/0.06)]"
            >
              {(["3d", "2d"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={viewMode === mode}
                  onClick={() => setViewMode(mode)}
                  className={cn(
                    "h-[34px] rounded-full px-[13px] font-heading text-[14px] font-semibold transition-colors",
                    FOCUS_RING,
                    viewMode === mode
                      ? "bg-ube-tint text-ube-ink"
                      : "text-muted hover:text-ink",
                  )}
                >
                  {mode === "3d" ? "3D body" : "2D pet"}
                </button>
              ))}
            </div>
            {show3D && (
              <button
                type="button"
                onClick={() => setResetSignal((count) => count + 1)}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-full bg-snow px-[13px] font-heading text-[14px] font-semibold text-ink shadow-[0_0_0_1px_rgb(43_40_64/0.06)]",
                  FOCUS_RING,
                )}
              >
                <RotateCcw aria-hidden className="size-4" />
                Reset<span className="max-lg:hidden"> view</span>
              </button>
            )}
          </div>
        )}
        {show3D ? (
          <div
            aria-hidden="true"
            data-exam-3d-ready={ready ? "true" : "false"}
            className="absolute inset-x-0 top-12 bottom-0"
          >
            {canvas}
          </div>
        ) : (
          <div className="absolute inset-x-0 top-12 bottom-0 flex items-center justify-center px-5">
            <div className="w-full max-w-80 lg:max-w-[480px]">{fallback}</div>
          </div>
        )}
      </div>
    );

  const caption = hovered
    ? BODY_REGION_LABELS[hovered]
    : selectedRegion
      ? BODY_REGION_LABELS[selectedRegion]
      : show3D
        ? `Drag to rotate ${petName}, tap where it hurts, or pick below`
        : `Tap ${petName}, or pick below`;

  return (
    <div
      data-exam-renderer={show3D ? "3d" : "2d"}
      className={cn(
        "flex flex-col items-center rounded-card bg-cloud px-5 pt-4 pb-5",
        className,
      )}
    >
      {canUse3D && (
        <div className="mb-2 flex w-full items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Exam view"
            className="inline-flex rounded-full bg-snow p-0.5 ring-1 ring-line"
          >
            {(["3d", "2d"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={viewMode === mode}
                onClick={() => setViewMode(mode)}
                className={cn(
                  "min-h-8 rounded-full px-3 text-[14px] font-bold transition-colors",
                  FOCUS_RING,
                  viewMode === mode
                    ? "text-ube-press bg-ube-tint"
                    : "text-muted hover:text-ink",
                )}
              >
                {mode === "3d" ? "3D body" : "2D pet"}
              </button>
            ))}
          </div>

          {show3D && (
            <button
              type="button"
              onClick={() => setResetSignal((count) => count + 1)}
              className={cn(
                "inline-flex min-h-8 items-center gap-1.5 rounded-full bg-snow px-3 text-[14px] font-bold text-muted ring-1 ring-line hover:text-ink",
                FOCUS_RING,
              )}
            >
              <RotateCcw aria-hidden className="size-3.5" />
              Reset view
            </button>
          )}
        </div>
      )}

      {show3D ? (
        <div
          aria-hidden="true"
          data-exam-3d-ready={ready ? "true" : "false"}
          className="relative aspect-square w-full max-w-72 overflow-hidden rounded-2xl bg-snow/60 md:max-w-80"
        >
          {canvas}
        </div>
      ) : (
        <div className="w-full max-w-72 md:max-w-80">{fallback}</div>
      )}

      <p className="mt-2 text-center type-caption text-muted">{caption}</p>

      {show3D && pastRegions.length > 0 && (
        <p className="mt-1.5 flex items-center justify-center gap-1.5 text-center type-caption text-muted">
          <span
            aria-hidden
            className="inline-block size-2.5 rounded-full bg-mango ring-1 ring-ink/15"
          />
          <span>
            Glowing {pastRegions.length === 1 ? "area marks" : "areas mark"} an
            earlier check:{" "}
            {pastRegions.map((item) => BODY_REGION_LABELS[item]).join(", ")}
          </span>
        </p>
      )}

      {show3D && (
        <p className="mt-1 text-center type-caption text-muted">
          3D model: &ldquo;{credit.creditTitle}&rdquo; by {credit.creditAuthor}{" "}
          (CC-BY 4.0)
        </p>
      )}
    </div>
  );
}
