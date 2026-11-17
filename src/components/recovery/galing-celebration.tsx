"use client";

import { use, useEffect, useRef } from "react";

import { LiveRoom, PetSpace, RoomContext } from "@/components/avatar/live-room";
import { PetAvatar } from "@/components/avatar/pet-avatar";
import type { PetAvatarHandle } from "@/components/avatar/types";
import { avatarLabel, usePetState } from "@/components/avatar/use-pet-state";
import { Confetti } from "@/components/design/confetti";
import type { Sky } from "@/lib/format/time-of-day";
import type { Pet } from "@/lib/types/pet";

/**
 * The lesson-complete moment: confetti falls once and the healed pet
 * celebrates in the backyard (with no active plan it's happy and
 * healthy). Without 3D, the pet celebrates on its own. With reduced
 * motion there's no confetti and the pet holds still; the headline
 * carries the moment. The pet only reacts; the recap card does the words.
 */
export function GalingCelebration({ pet, sky }: { pet: Pet; sky: Sky }) {
  return (
    <div className="relative flex aspect-[8/5] w-full items-center justify-center overflow-hidden md:aspect-[12/5]">
      <Confetti />
      <LiveRoom room="backyard" sky={sky} greet="celebrate" pet={pet}>
        <CelebratingPet pet={pet} />
      </LiveRoom>
    </div>
  );
}

/** The pet without the backyard: it celebrates a beat after it appears. */
function CelebratingPet({ pet }: { pet: Pet }) {
  const { drawsPet } = use(RoomContext);
  const avatar = useRef<PetAvatarHandle>(null);
  const state = usePetState({ pet });

  useEffect(() => {
    // While the backyard draws the pet, there's no pet here.
    if (drawsPet) return;
    const timer = window.setTimeout(() => avatar.current?.celebrate(), 400);
    return () => window.clearTimeout(timer);
  }, [drawsPet]);

  if (drawsPet) return <PetSpace className="w-2/5 max-w-52" />;
  return (
    <PetAvatar
      stage
      ref={avatar}
      {...state}
      aria-label={avatarLabel(pet.name, state)}
      className="w-2/5 max-w-52"
    />
  );
}
