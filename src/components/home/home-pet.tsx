"use client";

import { useReducedMotionConfig } from "motion/react";
import { use, useEffect, useRef } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import type { PetAvatarHandle } from "@/components/avatar/types";
import {
  avatarLabel,
  usePetState,
  type PetStateInput,
} from "@/components/avatar/use-pet-state";

import { PetSpace, RoomContext } from "@/components/avatar/live-room";

// Long enough for the room to settle in, so the wave is seen, not missed.
const WAVE_DELAY_MS = 600;

/**
 * The pet in Home's drawn room. It's `LivePetAvatar` with a ref, so the
 * pet can wave once when Home opens, the way Duo greets you; it doesn't
 * wave again while the page stays open. With reduced motion it only sits
 * there. While the 3D room draws the pet (`LiveRoom`), this is only the
 * pet's space, so the page never runs two pets. The avatar itself still
 * decides everything about how it looks.
 */
export function HomePet({
  className,
  cheer = 0,
  ...input
}: PetStateInput & {
  className?: string;
  /** Bump this to make the pet celebrate (a happy jump) once. */
  cheer?: number;
}) {
  const state = usePetState(input);
  const avatar = useRef<PetAvatarHandle>(null);
  const reduceMotion = useReducedMotionConfig() ?? false;
  const waved = useRef(false);
  const { drawsPet } = use(RoomContext);

  useEffect(() => {
    if (reduceMotion || drawsPet || waved.current) return;
    const timer = setTimeout(() => {
      waved.current = true;
      avatar.current?.wave();
    }, WAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [reduceMotion, drawsPet]);

  useEffect(() => {
    if (cheer > 0 && !reduceMotion) avatar.current?.celebrate();
  }, [cheer, reduceMotion]);

  if (drawsPet) return <PetSpace className={className} />;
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
