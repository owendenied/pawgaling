"use client";

import { createContext, use, type ReactNode } from "react";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import type { PetAvatarTraits } from "@/components/avatar/types";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import { useScreenMood } from "@/components/design/screen-mood";
import {
  roomLightingAt,
  roomLightingFromSky,
  type BowlState,
  type RoomLighting,
} from "@/components/home/room-art";
import { MOOD_RULES } from "@/lib/design/moods";
import type { Sky } from "@/lib/format/time-of-day";
import type { Keepsake } from "@/lib/recovery/keepsakes";
import { cn } from "@/lib/utils";

/** The named room scenes across the app (used by upcoming full Rive scenes). */
export type Room =
  "living-room" | "clinic-corner" | "scrapbook-nook" | "entryway" | "backyard";

export interface RoomContextValue {
  /**
   * Whether an external scene renderer (such as a full Rive scene) is
   * drawing the pet itself, so the drawn room's pet stays an empty space
   * instead of rendering a second pet.
   */
  drawsPet: boolean;
  /** Ambient lighting state for the active room scene. */
  lighting: RoomLighting;
  /** Current food bowl state for the active room scene, if any. */
  bowl: BowlState | null;
  /** Earned keepsakes passed to the active room scene. */
  keepsakes: readonly string[];
}

export const RoomContext = createContext<RoomContextValue>({
  drawsPet: false,
  lighting: "morning",
  bowl: null,
  keepsakes: [],
});

/**
 * The space a pet takes in the drawn room while a full scene draws it:
 * the avatar's box, empty.
 */
export function PetSpace({ className }: { className?: string }) {
  return <div aria-hidden className={cn("aspect-[6/5] w-full", className)} />;
}

/**
 * The pet inside a room slot. When a full scene draws the pet, this
 * reserves only the pet's box; otherwise it renders the pet avatar.
 */
export function RoomPet({
  className,
  ...input
}: PetStateInput & { className?: string }) {
  const { drawsPet } = use(RoomContext);
  if (drawsPet) return <PetSpace className={className} />;
  return <LivePetAvatar stage {...input} className={className} />;
}

export interface LiveRoomProps extends PetStateInput {
  room?: Room;
  sky: Sky;
  /** Four-part Manila-time ambient light; derived from `nowIso` or `sky` when omitted. */
  lighting?: RoomLighting;
  /** Optional server ISO timestamp so SSR and hydration resolve the same Manila light. */
  nowIso?: string;
  /** Food bowl level driven by today's daily check or latest check-in. */
  bowl?: BowlState | null;
  /** What the pet does once when the room opens. */
  greet?: "wave" | "celebrate";
  /** Plays the pet's queued moment, if any, when the room opens. */
  moments?: boolean;
  /** Lets the room's pieces open their places (Home's room). */
  taps?: boolean;
  /** Profile photo URL for the wall frame (never a check photo), or null to frame the pet. */
  framePhoto?: string | null;
  /** Another of the owner's pets resting in the background. */
  guest?: { id: string; traits: PetAvatarTraits };
  /** The keepsakes the pet has earned, shown in the room. */
  keepsakes?: readonly Keepsake[] | readonly string[];
  /** How the pet rests in the room. */
  pose?: "pose_sit" | "pose_lie";
  children: ReactNode;
}

/**
 * Room scene wrapper: Home's living room, Check's clinic corner,
 * Journal's scrapbook nook, Records' entryway, and Galing!'s backyard.
 *
 * Keeps the shared scene contract (room, sky, lighting, bowl, greet,
 * moments, taps, framePhoto, guest, keepsakes, pose) while rendering
 * the drawn 2D fallback (`children`) until the full Rive scenes replace it.
 * Steps aside in emergency mode so the avatar and room never show there.
 */
export function LiveRoom({
  sky,
  lighting,
  nowIso,
  bowl = null,
  keepsakes = [],
  children,
}: LiveRoomProps) {
  const rules = MOOD_RULES[useScreenMood()];
  if (!rules.avatar) return null;

  const resolvedLighting =
    lighting ??
    (nowIso ? roomLightingAt(new Date(nowIso)) : roomLightingFromSky(sky));

  return (
    <RoomContext
      value={{
        drawsPet: false,
        lighting: resolvedLighting,
        bowl,
        keepsakes,
      }}
    >
      <div className="contents">{children}</div>
    </RoomContext>
  );
}
