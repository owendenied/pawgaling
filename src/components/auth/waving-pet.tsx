"use client";

import { useReducedMotionConfig } from "motion/react";
import { useEffect, useRef } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import {
  AVATAR_MOODS,
  type PetAvatarHandle,
  type PetAvatarTraits,
} from "@/components/avatar/types";
import { cn } from "@/lib/utils";

/**
 * The sample pet at the top of sign-in and sign-up, waving once as the
 * screen opens: the mascot at the beginning of a flow. Still with
 * reduced motion.
 */
export function WavingPet({
  pet,
  name,
  className,
}: {
  pet: PetAvatarTraits;
  name: string;
  className?: string;
}) {
  const avatar = useRef<PetAvatarHandle>(null);
  const reduceMotion = useReducedMotionConfig() ?? false;

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setTimeout(() => avatar.current?.wave(), 400);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  return (
    <PetAvatar
      stage
      {...pet}
      ref={avatar}
      health={100}
      energy={90}
      mood={AVATAR_MOODS.happy}
      bandage={0}
      examined={false}
      aria-label={`${name}, a sample pet, waving hello`}
      className={cn("w-[140px]", className)}
    />
  );
}
