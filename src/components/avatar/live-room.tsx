"use client";

import { useReducedMotionConfig } from "motion/react";
import { useRouter } from "next/navigation";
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
import { takeMoment, type PetMoment } from "@/components/avatar/pet-moments";
import type { RoomTap, RoomView } from "@/components/avatar/three-pet-avatar";
import {
  AVATAR_MOODS,
  type PetAvatarHandle,
  type PetAvatarState,
  type PetAvatarTraits,
} from "@/components/avatar/types";
import {
  avatarLabel,
  usePetState,
  type PetStateInput,
} from "@/components/avatar/use-pet-state";
import { useThreeStatus } from "@/components/avatar/use-three-status";
import { canDraw3d } from "@/components/avatar/webgl";
import { usePreferences } from "@/lib/design/preferences";
import { useScreenMood } from "@/components/design/screen-mood";
import { MODEL_SPECIES } from "@/lib/avatar/model-contract";
import { MOOD_RULES } from "@/lib/design/moods";
import type { Sky } from "@/lib/format/time-of-day";
import { roomBackdrop } from "@/lib/rooms/palettes";
import type { Room } from "@/lib/rooms/room-contract";
import { cn } from "@/lib/utils";

// three.js is a large download, so it loads only when the room draws.
const ThreePetAvatar = lazy(
  () => import("@/components/avatar/three-pet-avatar"),
);

/**
 * Whether the 3D room is drawing the pet (or about to), so the drawn
 * room's pet stays an empty space instead of a second pet.
 */
export const RoomContext = createContext({ drawsPet: false });

/**
 * The space a pet takes in the drawn room while the 3D room draws it: the
 * avatar's box, empty.
 */
export function PetSpace({ className }: { className?: string }) {
  return <div aria-hidden className={cn("aspect-[6/5] w-full", className)} />;
}

/**
 * The pet drawn without the 3D room, for a room's fallback. While the room
 * draws the pet, it's only the pet's space, so the page never runs two
 * 3D pets.
 */
export function RoomPet({
  className,
  ...input
}: PetStateInput & { className?: string }) {
  const { drawsPet } = use(RoomContext);
  if (drawsPet) return <PetSpace className={className} />;
  return <LivePetAvatar stage {...input} className={className} />;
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
 * A still picture of the pet, happy and well, for the wall frame when
 * there's no photo: drawn by the portrait renderer (loaded on first use).
 */
function useFramePortrait(
  avatar: (PetAvatarTraits & PetAvatarState) | null,
): string | null {
  const [url, setUrl] = useState<string | null>(null);
  const key = avatar ? JSON.stringify(avatar) : null;
  useEffect(() => {
    if (!key || !canDraw3d()) return;
    const pet = JSON.parse(key) as PetAvatarTraits & PetAvatarState;
    let current = true;
    void Promise.all([
      import("@/components/avatar/portrait-renderer"),
      import("@/components/avatar/model-look"),
    ])
      .then(([{ getPortrait }, { modelLook }]) =>
        getPortrait(
          modelLook({
            ...pet,
            health: 100,
            energy: 90,
            mood: AVATAR_MOODS.happy,
            bandage: 0,
            examined: false,
          }),
          pet.species,
          FRAME_PORTRAIT_SIZE,
        ),
      )
      .then((portrait) => {
        if (current) setUrl(portrait);
      })
      .catch(() => {
        // The frame keeps its plain card.
      });
    return () => {
      current = false;
    };
  }, [key]);
  return key ? url : null;
}

// A pet resting in the background looks calm and well.
const RESTING = {
  health: 100,
  energy: 60,
  mood: AVATAR_MOODS.neutral,
  bandage: 0,
  examined: false,
};

// Device pixels: the frame is small on screen.
const FRAME_PORTRAIT_SIZE = 256;

/**
 * A 3D room with the pet in it: Home's living room, Check's clinic corner,
 * Galing!'s backyard.
 * While the 3D room loads, a still band in the room's own colours holds
 * its place; the room and the pet then fade in together on their first
 * frame. What's drawn without 3D (`children`: the 2D room, or just the
 * pet) shows only where the 3D room can't draw (no WebGL 2, no model for
 * the species, a failed load, or no first frame within `SLOW_MS`), so the
 * picture never changes from one to the other. With `moments`, a moment
 * queued for the pet (`queueMoment`: eating after a dose, a wave after a
 * check-in) plays once when the room opens, in place of the greeting.
 * With `greet`, the pet
 * waves (or celebrates) once when the room opens, unless motion is
 * reduced.
 *
 * It fills its nearest positioned ancestor.
 */
export function LiveRoom({
  room: name = "living-room",
  sky,
  greet,
  moments = false,
  taps = false,
  framePhoto,
  guest,
  keepsakes,
  pose,
  children,
  ...input
}: PetStateInput & {
  room?: Room;
  sky: Sky;
  /** What the pet does once when the room opens. */
  greet?: "wave" | "celebrate";
  /** Plays the pet's queued moment, if any, when the room opens. */
  moments?: boolean;
  /**
   * Lets the room's pieces open their places: the drawer Records, the
   * scrapbook the Journal, the first-aid box a Check (Home's room).
   */
  taps?: boolean;
  /**
   * The picture for the wall frame (Home's room): the newest photo's
   * signed link, or null to frame a still picture of the pet itself.
   * Missing leaves the frame's plain card.
   */
  framePhoto?: string | null;
  /**
   * Another of the owner's pets, to rest on the bed in the background
   * (Home's room); tapping it opens its Home.
   */
  guest?: { id: string; traits: PetAvatarTraits };
  /** The keepsakes the pet has earned, shown in the room (Home's). */
  keepsakes?: readonly string[];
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
  const layout = useLayout();
  // "Simple pet" keeps the drawn room and pet.
  const { simplePet } = usePreferences();
  const portrait = useFramePortrait(
    framePhoto === null && !simplePet ? state : null,
  );
  const photo = framePhoto ?? portrait ?? undefined;
  // Props arrive as new objects every render; the room only needs to
  // change when a value does.
  const guestKey = guest ? JSON.stringify(guest) : null;
  const keepsakeKey = keepsakes?.join(" ") ?? "";
  const room = useMemo<RoomView>(() => {
    const resting = guestKey
      ? (JSON.parse(guestKey) as NonNullable<typeof guest>)
      : null;
    return {
      name,
      sky,
      layout,
      pose,
      photo,
      keepsakes: keepsakeKey ? keepsakeKey.split(" ") : undefined,
      guest: resting
        ? {
            id: resting.id,
            avatar: {
              ...resting.traits,
              ...RESTING,
            },
          }
        : undefined,
    };
  }, [name, sky, layout, pose, photo, guestKey, keepsakeKey]);
  // Props arrive as a new object every render; the 3D pet only needs to
  // change when a value does.
  const key = JSON.stringify(state);
  const avatar = useMemo(() => state, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const could3d = rules.avatar && MODEL_SPECIES.includes(avatar.species);
  const wants3d = inBrowser && could3d && !simplePet && canDraw3d();
  const three3d = useThreeStatus(wants3d);
  const draw3d = wants3d && three3d.status !== "failed";
  const ready = draw3d && three3d.status === "ready";
  // On the server and until the page hydrates, the room may yet be 3D:
  // the band waits rather than showing the drawn room.
  const drawsPet = draw3d || (!inBrowser && could3d);
  const backdrop = roomBackdrop(name, sky);

  const router = useRouter();
  const petIdForTaps = input.pet.id;
  const onGuestTap = useMemo(
    () =>
      guestKey ? (id: string) => router.push(`/home?pet=${id}`) : undefined,
    [guestKey, router],
  );
  const onRoomTap = useMemo(
    () =>
      taps
        ? (place: RoomTap) => router.push(`/${place}?pet=${petIdForTaps}`)
        : undefined,
    [taps, router, petIdForTaps],
  );

  const pet = useRef<PetAvatarHandle>(null);
  // Taken once, when the room is on screen, so it plays exactly once.
  const moment = useRef<PetMoment | null | undefined>(undefined);
  const petId = input.pet.id;
  useEffect(() => {
    if (!ready) return;
    if (moments && moment.current === undefined) {
      moment.current = takeMoment(petId);
    }
    const action = moment.current ?? greet;
    if (!action || reduceMotion) return;
    const timer = setTimeout(() => pet.current?.[action](), GREET_DELAY_MS);
    return () => clearTimeout(timer);
  }, [greet, moments, petId, ready, reduceMotion]);

  return (
    <RoomContext value={{ drawsPet }}>
      {/* The drawn room keeps the layout; it shows only without 3D. */}
      <div className={cn("contents", drawsPet && "*:invisible")}>
        {children}
      </div>
      {drawsPet && (
        // The room's colours, still, until the room fades in over them.
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `linear-gradient(${backdrop.top} 62%, ${backdrop.bottom} 62%)`,
          }}
        />
      )}
      {draw3d && (
        <div
          role="img"
          aria-label={avatarLabel(input.pet.name, state)}
          aria-hidden={!ready || undefined}
          data-room={ready ? "three" : "loading"}
          className={cn(
            "absolute inset-0 transition-opacity duration-200 reduce-motion:transition-none",
            ready ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <Suspense>
            <ThreePetAvatar
              avatar={avatar}
              still={still}
              onReady={three3d.onReady}
              onError={three3d.onError}
              ref={pet}
              room={room}
              onRoomTap={onRoomTap}
              onGuestTap={onGuestTap}
              className="size-full"
            />
          </Suspense>
        </div>
      )}
    </RoomContext>
  );
}
