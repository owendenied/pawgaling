"use client";

import Link from "next/link";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import { AVATAR_MOODS, type PetAvatarTraits } from "@/components/avatar/types";
import { buttonVariants } from "@/components/ui/button";

import { useLambing } from "./look-context";
import { useCurrentPet } from "./use-current-pet";

/**
 * The new look's "page isn't here": a pale 404 set huge, the way a place
 * sets the pet's name, with the pet standing in front of it, then one
 * plain line and the way home. Inside the app it's the owner's own pet;
 * elsewhere (or before there's a pet) the sample dog.
 */
export function LostPage({
  fallback,
  homeHref,
}: {
  /** The pet to draw when the app has none to offer. */
  fallback: PetAvatarTraits;
  homeHref: string;
}) {
  const pets = useLambing()?.pets ?? [];
  const { current } = useCurrentPet(pets);
  const pet = current
    ? { species: current.species, ...current.traits }
    : fallback;

  return (
    <div className="@container flex w-full flex-1 flex-col items-center justify-center overflow-x-clip px-5 pt-10 pb-24 text-center">
      <div className="flex flex-col items-center select-none">
        <p
          aria-hidden
          className="font-heading text-[min(45cqw,264px)] leading-[0.8] font-bold tracking-[-0.03em] text-paper-deep"
        >
          404
        </p>
        <div className="relative z-10 -mt-[min(21cqw,122px)] w-[min(70cqw,384px)]">
          {/* The floor shadow, warm like the paper it falls on. */}
          <span className="absolute inset-x-[24%] bottom-[2%] h-[8%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(74_48_24/0.24),transparent)]" />
          <PetAvatar
            stage
            {...pet}
            health={100}
            energy={90}
            mood={AVATAR_MOODS.neutral}
            bandage={0}
            examined={false}
            aria-label="A pet looking up"
          />
        </div>
      </div>
      <h1 className="mt-7 font-heading text-[32px] leading-[1.08] font-semibold tracking-[-0.01em] text-ink lg:text-[44px]">
        This page isn&apos;t here
      </h1>
      <p className="mt-2.5 text-[15px] leading-normal text-ink-soft lg:text-[17px]">
        The link may be old, or the address has a typo.
      </p>
      <Link
        href={homeHref}
        className={buttonVariants({ size: "lg", className: "mt-8 px-8" })}
      >
        Go home
      </Link>
    </div>
  );
}
