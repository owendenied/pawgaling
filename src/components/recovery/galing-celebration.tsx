"use client";

import { useEffect, useRef } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import type { PetAvatarHandle } from "@/components/avatar/types";
import { avatarLabel, usePetState } from "@/components/avatar/use-pet-state";
import type { Pet } from "@/lib/types/pet";

/**
 * The healed avatar celebrating the end of a recovery. With no active
 * plan it's happy and healthy; it celebrates once when shown (Rive skips
 * it with reduced motion). It only reacts; the recap card does the words.
 */
export function GalingCelebration({ pet }: { pet: Pet }) {
  const avatar = useRef<PetAvatarHandle>(null);
  const state = usePetState({ pet });

  useEffect(() => {
    // A beat after it appears, so the celebration is seen.
    const timer = window.setTimeout(() => avatar.current?.celebrate(), 400);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <PetAvatar
      ref={avatar}
      {...state}
      aria-label={avatarLabel(pet.name, state)}
      className="mx-auto max-w-xs"
    />
  );
}
