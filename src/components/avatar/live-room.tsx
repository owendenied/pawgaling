"use client";

import { useReducedMotionConfig } from "motion/react";
import {
  createContext,
  lazy,
  Suspense,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import type { RoomView } from "@/components/avatar/three-pet-avatar";
import type { PetAvatarHandle } from "@/components/avatar/types";
import {
  avatarLabel,
  usePetState,
  type PetStateInput,
} from "@/components/avatar/use-pet-state";
import { canDraw3d } from "@/components/avatar/webgl";
import { useScreenMood } from "@/components/design/screen-mood";
import { MODEL_SPECIES } from "@/lib/avatar/model-contract";
import { MOOD_RULES } from "@/lib/design/moods";
import type { Sky } from "@/lib/format/time-of-day";
import type { Room } from "@/lib/rooms/room-contract";
import { cn } from "@/lib/utils";

// three.js is a large download, so it loads only when the room draws.
const ThreePetAvatar = lazy(
  () => import("@/components/avatar/three-pet-avatar"),
);

/**
 * Whether the 3D room is drawing the pet, so the 2D room's pet doesn't
 * start a 3D canvas of its own while the room loads.
 */
export const RoomContext = createContext({ drawsPet: false });

/**
 * The pet drawn without the 3D room, for a room's fallback. While the room
 * draws the pet, this one is a still picture, so the page never runs two
 * 3D pets.
 */
export function RoomPet({
  className,
  ...input
}: PetStateInput & { className?: string }) {
  const { drawsPet } = use(RoomContext);
  return <LivePetAvatar stage={!drawsPet} {...input} className={className} />;
}

const DESKTOP = "(min-width: 768px)";
const noSubscribe = () => () => {};
// Long enough for the room to settle in, so the greeting is seen, not
// missed.
const GREET_DELAY_MS = 600;

function subscribeLayout(change: () => void) {
  const query = window.matchMedia(DESKTOP);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

/** The layout the page is in: the phone design, or the wider stage. */
function useLayout(): RoomView["layout"] {
  return useSyncExternalStore(
    subscribeLayout,
    () => (window.matchMedia(DESKTOP).matches ? "desktop" : "phone"),
    () => "phone",
  );
}

/**
 * A 3D room with the pet in it: Home's living room, Check's clinic corner,
 * Galing!'s backyard.
 * What's drawn without it (`children`: the 2D room, or just the pet)
 * shows while the 3D room loads and stays if it can't draw (no WebGL 2,
 * no model for the species, a failed load); once the 3D room's first
 * frame is on screen, it hides behind it. With `greet`, the pet waves (or
 * celebrates) once when the room opens, unless motion is reduced.
 *
 * It fills its nearest positioned ancestor.
 */
export function LiveRoom({
  room: name = "living-room",
  sky,
  greet,
  pose,
  children,
  ...input
}: PetStateInput & {
  room?: Room;
  sky: Sky;
  /** What the pet does once when the room opens. */
  greet?: "wave" | "celebrate";
  /** How the pet rests in the room (lying on the nook's cushion). */
  pose?: RoomView["pose"];
  children: ReactNode;
}) {
  const state = usePetState(input);
  const rules = MOOD_RULES[useScreenMood()];
  const reduceMotion = useReducedMotionConfig() ?? false;
  const still = reduceMotion || rules.motion !== "full";
  const inBrowser = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const layout = useLayout();
  const room = useMemo<RoomView>(
    () => ({ name, sky, layout, pose }),
    [name, sky, layout, pose],
  );
  // Props arrive as a new object every render; the 3D pet only needs to
  // change when a value does.
  const key = JSON.stringify(state);
  const avatar = useMemo(() => state, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const draw3d =
    inBrowser &&
    rules.avatar &&
    status !== "failed" &&
    MODEL_SPECIES.includes(avatar.species) &&
    canDraw3d();
  const ready = draw3d && status === "ready";

  const pet = useRef<PetAvatarHandle>(null);
  useEffect(() => {
    if (!greet || !ready || reduceMotion) return;
    const timer = setTimeout(() => pet.current?.[greet](), GREET_DELAY_MS);
    return () => clearTimeout(timer);
  }, [greet, ready, reduceMotion]);

  return (
    <RoomContext value={{ drawsPet: draw3d }}>
      {/* The drawn room: in place until the 3D room is on screen. */}
      <div className={cn("contents", ready && "*:invisible")}>{children}</div>
      {draw3d && (
        <div
          role="img"
          aria-label={avatarLabel(input.pet.name, state)}
          aria-hidden={!ready || undefined}
          data-room={ready ? "three" : "loading"}
          className={cn(
            "absolute inset-0 transition-opacity duration-300 reduce-motion:transition-none",
            ready ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <Suspense>
            <ThreePetAvatar
              avatar={avatar}
              still={still}
              onReady={() => setStatus("ready")}
              onError={() => setStatus("failed")}
              ref={pet}
              room={room}
              className="size-full"
            />
          </Suspense>
        </div>
      )}
    </RoomContext>
  );
}
