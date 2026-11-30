"use client";

import { use, useEffect, useEffectEvent, useRef, type ReactNode } from "react";

import { LiveRoom, PetSpace, RoomContext } from "@/components/avatar/live-room";
import { PetAvatar } from "@/components/avatar/pet-avatar";
import type { PetAvatarHandle } from "@/components/avatar/types";
import { avatarLabel, usePetState } from "@/components/avatar/use-pet-state";
import { Confetti } from "@/components/design/confetti";
import { useSound } from "@/components/design/use-sound";
import {
  BanigMat,
  CapizWindow,
  Floor,
  Plant,
  WallPolaroid,
} from "@/components/home/room-art";
import type { Sky } from "@/lib/format/time-of-day";
import type { Pet } from "@/lib/types/pet";

/**
 * The lesson-complete moment, in the pet's own room: the same window,
 * polaroid, plant and banig mat as Home, so the recovery ends where the
 * pet lives. Confetti falls once and the healed pet celebrates on its
 * mat; the headline sits on the room's snow plate, as Home's greeting
 * does. Without 3D, the pet celebrates on its own. With reduced motion
 * there's no confetti and the pet holds still; the headline carries the
 * moment. The pet only reacts; the recap card does the words.
 */
export function GalingCelebration({
  pet,
  sky,
  plate,
}: {
  pet: Pet;
  sky: Sky;
  /** The headline, on the plate at the room's top left. */
  plate: ReactNode;
}) {
  const play = useSound();
  // Plays once, when the pet celebrates; a later change of the sound
  // setting doesn't replay it.
  const cheer = useEffectEvent(() => play("cheer"));
  useEffect(() => {
    const timer = window.setTimeout(cheer, 400);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <section
      aria-label={`${pet.name}'s room`}
      className="@container relative isolate aspect-[39/40] w-full overflow-hidden rounded-stage border-2 border-line bg-wall-light md:aspect-[16/9]"
    >
      {/* The room. Decoration only: the plate says what happened. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <CapizWindow
          sky={sky}
          className="absolute top-[34cqw] left-[7cqw] w-[30cqw] max-w-[220px] md:top-[17cqw] md:left-[9cqw] md:w-[15cqw]"
        />
        <WallPolaroid
          coat={pet.traits.coatPrimary}
          caption={pet.name}
          scene="portrait"
          className="absolute top-[30cqw] right-[9cqw] w-[17cqw] max-w-[120px] rotate-[5deg] md:top-[12cqw] md:w-[13cqw] [&_p]:text-[clamp(12px,2.2cqw,14px)]"
        />
        <Plant className="absolute right-[5cqw] bottom-[21cqw] w-[11cqw] max-w-[84px] md:bottom-[15cqw] md:w-[8cqw]" />
        <Floor className="absolute inset-x-0 bottom-0 h-[26cqw] w-full md:h-[19cqw]" />
        <BanigMat className="absolute bottom-[4cqw] left-1/2 w-[70cqw] max-w-[540px] -translate-x-1/2 md:bottom-[3cqw] md:w-[52cqw]" />
      </div>

      <div className="absolute inset-x-0 top-0 z-10 p-3 md:p-5">{plate}</div>

      <div className="absolute inset-x-0 bottom-[6cqw] flex justify-center md:bottom-[4cqw]">
        <LiveRoom room="living-room" sky={sky} greet="celebrate" pet={pet}>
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
