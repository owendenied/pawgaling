"use client";

import { createContext, use, type ReactNode } from "react";

import { LivePetAvatar } from "@/components/avatar/live-pet-avatar";
import type { PetAvatarTraits } from "@/components/avatar/types";
import type { PetStateInput } from "@/components/avatar/use-pet-state";
import type { Sky } from "@/lib/format/time-of-day";
import { cn } from "@/lib/utils";

/** The named room scenes across the app (used by upcoming full Rive scenes). */
export type Room =
  "living-room" | "clinic-corner" | "scrapbook-nook" | "entryway" | "backyard";

/**
 * Whether an external scene renderer (such as a full Rive scene) is
 * drawing the pet itself, so the drawn room's pet stays an empty space
 * instead of rendering a second pet.
 */
export const RoomContext = createContext({ drawsPet: false });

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

/**
 * Room scene wrapper: Home's living room, Check's clinic corner,
 * Journal's scrapbook nook, Records' entryway, and Galing!'s backyard.
 *
 * Keeps the shared scene contract (room, sky, greet, moments, taps,
 * framePhoto, guest, keepsakes, pose) while rendering the drawn 2D
 * fallback (`children`) until the full Rive scenes replace it.
 */
export function LiveRoom({
  children,
}: PetStateInput & {
  room?: Room;
  sky: Sky;
  /** What the pet does once when the room opens. */
  greet?: "wave" | "celebrate";
  /** Plays the pet's queued moment, if any, when the room opens. */
  moments?: boolean;
  /** Lets the room's pieces open their places (Home's room). */
  taps?: boolean;
  /** Photo URL for the wall frame, or null to frame the pet. */
  framePhoto?: string | null;
  /** Another of the owner's pets resting in the background. */
  guest?: { id: string; traits: PetAvatarTraits };
  /** The keepsakes the pet has earned, shown in the room. */
  keepsakes?: readonly string[];
  /** How the pet rests in the room. */
  pose?: "pose_sit" | "pose_lie";
  children: ReactNode;
}) {
  return (
    <RoomContext value={{ drawsPet: false }}>
      <div className="contents">{children}</div>
    </RoomContext>
  );
}
