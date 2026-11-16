"use client";

import { useEffect, useRef } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import type { PetAvatarHandle } from "@/components/avatar/types";
import { avatarLabel, usePetState } from "@/components/avatar/use-pet-state";
import { Confetti } from "@/components/design/confetti";
import type { Pet } from "@/lib/types/pet";

/**
 * The lesson-complete moment: confetti falls once and the healed avatar
 * celebrates (with no active plan it's happy and healthy). With reduced
 * motion there's no confetti and the avatar holds still; the headline
 * carries the moment. The pet only reacts; the recap card does the words.
 */
export function GalingCelebration({
  pet,
  className,
}: {
  pet: Pet;
  className?: string;
}) {
  const avatar = useRef<PetAvatarHandle>(null);
  const state = usePetState({ pet });

  useEffect(() => {
    // A beat after it appears, so the celebration is seen.
    const timer = window.setTimeout(() => avatar.current?.celebrate(), 400);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <Confetti />
      <PetAvatar
        stage
        ref={avatar}
        {...state}
        aria-label={avatarLabel(pet.name, state)}
        className={className}
      />
    </>
  );
}
