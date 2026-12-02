"use client";

import { use, useEffect, useEffectEvent, useRef, type ReactNode } from "react";

import { LiveRoom, PetSpace, RoomContext } from "@/components/avatar/live-room";
import { PetAvatar } from "@/components/avatar/pet-avatar";
import type { PetAvatarHandle } from "@/components/avatar/types";
import { avatarLabel, usePetState } from "@/components/avatar/use-pet-state";
import { Confetti } from "@/components/design/confetti";
import { useScreenMood } from "@/components/design/screen-mood";
import { useSound } from "@/components/design/use-sound";
import {
  RoomDecor,
  roomLightingAt,
  roomLightingFromSky,
  type BowlState,
  type RoomLighting,
} from "@/components/home/room-art";
import { MOOD_RULES } from "@/lib/design/moods";
import type { Sky } from "@/lib/format/time-of-day";
import type { Pet } from "@/lib/types/pet";

/**
 * The lesson-complete moment, in the pet's own room: reuses the shared
 * `RoomDecor` (ambient light, capiz window, framed portrait, keepsakes
 * shelf, food bowl, plant and banig mat) so recovery ends where the pet
 * lives. Confetti falls once and the healed pet celebrates on its mat;
 * the headline sits on the room's snow plate, as Home's greeting does.
 * With reduced motion there's no confetti and the pet holds still. In
 * emergency mode the room and avatar both step aside.
 */
export function GalingCelebration({
  pet,
  sky,
  lighting,
  nowIso,
  bowl = "full",
  keepsakes = ["medal"],
  profilePhotoUrl,
  plate,
}: {
  pet: Pet;
  sky: Sky;
  /** Four-part Manila-time ambient light; derived from `nowIso` or `sky` when omitted. */
  lighting?: RoomLighting;
  /** Optional server ISO timestamp to resolve the exact Manila lighting. */
  nowIso?: string;
  /** Food bowl state in the celebration room (defaults to full). */
  bowl?: BowlState | null;
  /** Earned keepsakes to display on the wall shelf (defaults to the recovery medal). */
  keepsakes?: readonly string[];
  /** Profile photo URL ONLY (never a check or wound photo). */
  profilePhotoUrl?: string | null;
  /** The headline, on the plate at the room's top left. */
  plate: ReactNode;
}) {
  const rules = MOOD_RULES[useScreenMood()];
  const play = useSound();
  // Plays once, when the pet celebrates; a later change of the sound
  // setting doesn't replay it.
  const cheer = useEffectEvent(() => play("cheer"));
  useEffect(() => {
    if (!rules.avatar) return;
    const timer = window.setTimeout(cheer, 400);
    return () => window.clearTimeout(timer);
  }, [rules.avatar]);

  if (!rules.avatar) return null;

  const resolvedLighting =
    lighting ??
    (nowIso ? roomLightingAt(new Date(nowIso)) : roomLightingFromSky(sky));

  return (
    <section
      aria-label={`${pet.name}'s room`}
      data-lighting={resolvedLighting}
      className="@container relative isolate aspect-[39/40] w-full overflow-hidden rounded-stage bg-wall-light md:aspect-[16/9]"
    >
      <RoomDecor
        sky={sky}
        lighting={resolvedLighting}
        variant="galing"
        coat={pet.traits.coatPrimary}
        petName={pet.name}
        profilePhotoUrl={profilePhotoUrl}
        bowl={bowl}
        keepsakes={keepsakes}
      />

      <div className="absolute inset-x-0 top-0 z-10 p-3 md:p-5">{plate}</div>

      <div className="absolute inset-x-0 bottom-[6cqw] z-[6] flex justify-center md:bottom-[4cqw]">
        <LiveRoom
          room="living-room"
          sky={sky}
          lighting={resolvedLighting}
          bowl={bowl}
          keepsakes={keepsakes}
          framePhoto={profilePhotoUrl ?? null}
          greet="celebrate"
          pet={pet}
        >
          <CelebratingPet pet={pet} />
        </LiveRoom>
      </div>

      <Confetti />
    </section>
  );
}

/** The pet on its mat: it celebrates a beat after it appears. */
function CelebratingPet({ pet }: { pet: Pet }) {
  const { drawsPet } = use(RoomContext);
  const avatar = useRef<PetAvatarHandle>(null);
  const state = usePetState({ pet });

  useEffect(() => {
    // While a full scene draws the pet, there's no pet here.
    if (drawsPet) return;
    const timer = window.setTimeout(() => avatar.current?.celebrate(), 400);
    return () => window.clearTimeout(timer);
  }, [drawsPet]);

  const size = "w-[46cqw] max-w-[360px] md:w-[30cqw]";
  if (drawsPet) return <PetSpace className={size} />;
  return (
    <PetAvatar
      stage
      ref={avatar}
      {...state}
      aria-label={avatarLabel(pet.name, state)}
      className={size}
    />
  );
}
