"use client";

import { RotateCcw, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { useReducedMotionConfig } from "motion/react";
import {
  lazy,
  Suspense,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { useScreenMood } from "@/components/design/screen-mood";
import { Button } from "@/components/ui/button";
import { MODEL_SPECIES } from "@/lib/avatar/model-contract";
import { MOOD_RULES } from "@/lib/design/moods";
import type { BodyRegion } from "@/lib/types/body-regions";
import { cn } from "@/lib/utils";

import {
  FULL_VIEW,
  MAX_ZOOM,
  nearestTurn,
  regionTurn,
  ZOOM_STEP,
  zoomAt,
  type ExamView,
} from "./exam-view";
import { seatedBody } from "./parts/seated-anatomy";
import { SeatedPetAvatar } from "./seated-pet-avatar";
import { SvgPetAvatar } from "./svg-pet-avatar";
import type { PetAvatarHandle, PetAvatarProps } from "./types";
import { usePortrait } from "./use-portrait";
import { useThreeStatus } from "./use-three-status";
import { canDraw3d } from "./webgl";
import { usePreferences } from "@/lib/design/preferences";

// three.js is a large download, so only pages that draw a 3D pet load it.
const ThreePetAvatar = lazy(() => import("./three-pet-avatar"));

type AvatarProps = PetAvatarProps & { selectedRegion?: BodyRegion | null };

const noSubscribe = () => () => {};
// Each turn button press: an eighth of a turn.
const TURN_STEP = Math.PI / 4;

/**
 * The pet's avatar. Mirrors the pet's health through the contract props
 * in ./types.ts, and steps aside on emergency screens. It never shows
 * medical text.
 *
 * A page's main pet (`stage`) is drawn in 3D when the browser can (see
 * `canDraw3d`) and its species has a model. Every other avatar is a still
 * picture of the 3D pet where the browser can draw one. Until the 3D pet
 * or its picture is ready the box stays empty, rather than showing the
 * SVG pet only to swap it out; the SVG pet (the seated figure or the side
 * view, chosen by the `figure` trait) shows where 3D can't draw, when the
 * model fails, or when it takes longer than `SLOW_MS`.
 *
 * With `onRegionTap`, taps on the picture report a body region. The
 * picture can't be focused, so a screen using it must also offer its own
 * accessible list of regions.
 */
export function PetAvatar(props: AvatarProps) {
  // A new species is a new model: start over from the SVG pet.
  return <AvatarBox key={props.species} {...props} />;
}

function AvatarBox({
  "aria-label": label,
  onRegionTap,
  selectedRegion,
  ref,
  className,
  stage = false,
  live = false,
  ...props
}: AvatarProps) {
  const rules = MOOD_RULES[useScreenMood()];
  const reduceMotion = useReducedMotionConfig() ?? false;
  const still = reduceMotion || rules.motion !== "full";
  const inBrowser = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  const svg = useRef<PetAvatarHandle>(null);
  const three = useRef<PetAvatarHandle>(null);
  // Props arrive as a new object every render; the 3D pet only needs to
  // change when a value does.
  const key = JSON.stringify(props);
  const avatar = useMemo(() => props, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const hasModel = MODEL_SPECIES.includes(avatar.species);
  // "Simple pet" keeps the drawn pet everywhere.
  const { simplePet } = usePreferences();
  const can3d = !simplePet && canDraw3d();
  const wants3d = stage && inBrowser && hasModel && can3d;
  const three3d = useThreeStatus(wants3d);
  const draw3d = wants3d && three3d.status !== "failed";
  const ready = draw3d && three3d.status === "ready";

  // Every other avatar the screen doesn't tap or animate is a still
  // picture of the 3D pet, so small pets match the main one.
  const box = useRef<HTMLDivElement>(null);
  const wantsPortrait =
    !stage && !live && !onRegionTap && !ref && inBrowser && hasModel && can3d;
  const { src: portrait, waiting: portraitPending } = usePortrait(
    wantsPortrait ? avatar : null,
    box,
  );
  // Before the page knows whether it can draw 3D (on the server, and
  // until it hydrates), a pet that has a model waits too.
  const couldBe3d = hasModel && (stage || (!live && !onRegionTap && !ref));
  const hideSvg =
    (!inBrowser && couldBe3d) || (draw3d && !ready) || portraitPending;

  // An action asked for while the 3D pet loads waits for it, rather than
  // playing on the SVG pet that's about to be replaced.
  const waiting = useRef<keyof PetAvatarHandle | null>(null);
  useImperativeHandle(ref, () => {
    const play = (action: keyof PetAvatarHandle) => {
      if (draw3d && !ready) waiting.current = action;
      else (ready ? three : svg).current?.[action]();
    };
    return {
      celebrate: () => play("celebrate"),
      eat: () => play("eat"),
      wave: () => play("wave"),
    };
  }, [draw3d, ready]);

  useEffect(() => {
    const action = waiting.current;
    if (!ready || !action) return;
    waiting.current = null;
    three.current?.[action]();
  }, [ready]);

  // The 3D exam: on a stage pet that takes taps, the owner can also turn
  // and zoom the pet to reach the region they mean.
  const [turn, setTurn] = useState(0);
  const [view, setView] = useState<ExamView>(FULL_VIEW);
  // A region picked from the screen's list turns to face the owner, so
  // its highlight is never hidden behind the body. A tap on the pet itself
  // leaves the view where the owner put it: they're already looking.
  const [tapped, setTapped] = useState<BodyRegion | null>(null);
  const [shown, setShown] = useState(selectedRegion ?? null);
  if ((selectedRegion ?? null) !== shown) {
    // Adjusted while rendering, as React suggests for a changed prop.
    setShown(selectedRegion ?? null);
    if (selectedRegion && selectedRegion !== tapped) {
      setTurn((current) => nearestTurn(current, regionTurn(selectedRegion)));
    }
    // Forget the tap, so picking the same region from the list later turns.
    setTapped(null);
  }
  const exam = useMemo(
    () =>
      onRegionTap
        ? {
            onRegionTap: (region: BodyRegion) => {
              setTapped(region);
              onRegionTap(region);
            },
            selectedRegion: selectedRegion ?? null,
            turn,
            onTurn: (delta: number) => setTurn((current) => current + delta),
            view,
            onView: setView,
          }
        : undefined,
    [onRegionTap, selectedRegion, turn, view],
  );

  if (!rules.avatar) return null;

  const VectorAvatar = seatedBody(avatar.figure)
    ? SeatedPetAvatar
    : SvgPetAvatar;

  const picture = (
    // The SVG's viewBox is 240 × 200; the box keeps that shape.
    <div
      ref={box}
      role="img"
      aria-label={label}
      data-renderer={ready ? "three" : portrait ? "portrait" : "svg"}
      // Its content is absolutely placed, so the box needs its own width.
      className={cn("relative aspect-[6/5] w-full", !exam && className)}
    >
      {portrait && (
        // The box carries the label; the picture is decoration.
        // eslint-disable-next-line @next/next/no-img-element -- a local blob URL; nothing for the image optimizer to do
        <img
          src={portrait}
          alt=""
          draggable={false}
          className="absolute inset-0 size-full select-none"
        />
      )}
      {!ready && !portrait && (
        <VectorAvatar
          {...avatar}
          ref={svg}
          onRegionTap={onRegionTap}
          selectedRegion={selectedRegion}
          className={cn("absolute inset-0 size-full", hideSvg && "invisible")}
        />
      )}
      {draw3d && (
        <Suspense>
          <ThreePetAvatar
            avatar={avatar}
            still={still}
            onReady={three3d.onReady}
            onError={three3d.onError}
            ref={three}
            exam={exam}
            className={cn(
              "absolute inset-0 transition-opacity duration-200 reduce-motion:transition-none",
              // Invisible, and lets taps through, until its first frame.
              ready ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          />
        </Suspense>
      )}
    </div>
  );

  if (!exam) return picture;
  // The same wrapper before and after the 3D pet is ready, so the canvas
  // isn't remounted when the turn and zoom buttons appear.
  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      {picture}
      {ready && (
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setTurn((current) => current + TURN_STEP)}
          >
            <RotateCcw aria-hidden />
            Turn left
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setTurn((current) => current - TURN_STEP)}
          >
            Turn right
            <RotateCw aria-hidden />
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-label="Zoom out"
            disabled={view.zoom <= 1}
            onClick={() => setView((current) => zoomAt(current, 1 / ZOOM_STEP))}
          >
            <ZoomOut aria-hidden />
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-label="Zoom in"
            disabled={view.zoom >= MAX_ZOOM}
            onClick={() => setView((current) => zoomAt(current, ZOOM_STEP))}
          >
            <ZoomIn aria-hidden />
          </Button>
        </div>
      )}
    </div>
  );
}
