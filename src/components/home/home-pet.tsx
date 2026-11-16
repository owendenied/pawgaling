"use client";

import { useReducedMotionConfig } from "motion/react";
import { useEffect, useRef } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import type { PetAvatarHandle } from "@/components/avatar/types";
import {
  avatarLabel,
  usePetState,
  type PetStateInput,
} from "@/components/avatar/use-pet-state";

// Long enough for the room to settle in, so the wave is seen, not missed.
const WAVE_DELAY_MS = 600;

/**
 * The pet in Home's room. It's `LivePetAvatar` with a ref, so the pet can
 * wave once when Home opens, the way Duo greets you; it doesn't wave
 * again while the page stays open. With reduced motion it only sits
 * there. The avatar itself still decides everything about how it looks.
 */
export function HomePet({
  className,
  ...input
}: PetStateInput & { className?: string }) {
  const state = usePetState(input);
  const avatar = useRef<PetAvatarHandle>(null);
  const reduceMotion = useReducedMotionConfig() ?? false;
  const waved = useRef(false);

  useEffect(() => {
    if (reduceMotion || waved.current) return;
    const timer = setTimeout(() => {
      waved.current = true;
      avatar.current?.wave();
    }, WAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [reduceMotion]);

  return (
    <PetAvatar
      stage
      {...state}
      ref={avatar}
      aria-label={avatarLabel(input.pet.name, state)}
      className={className}
    />
  );
}
