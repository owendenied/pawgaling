"use client";

import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { MeIcon, PlusIcon } from "@/components/icons/place-icons";
import { PetPhoto } from "@/components/pets/pet-photo";
import type { SidebarPet } from "@/components/shell/sidebar-pets";
import { cn } from "@/lib/utils";

import { useCurrentPet } from "./use-current-pet";

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ube";

/**
 * The top row over the paper: the wordmark, the owner's pets and the
 * account button. Phones stack the pets' faces; wider screens name them.
 * On desktop Today it spans the stage only, beside the panel. Emergency
 * screens hide the pets (the pet steps aside) and keep the way home.
 */
export function TopRow({ pets }: { pets: readonly SidebarPet[] }) {
  const { current, hrefFor } = useCurrentPet(pets);

  return (
    <header className="relative z-30 flex h-16 items-center justify-between gap-3 px-4 md:h-20 md:px-8 lg:mr-(--stage-inset,0px) print:hidden in-flow:hidden">
      <Link href="/home" className={cn("rounded-lg", FOCUS)}>
        <Wordmark className="text-[25px] md:text-[30px]" />
      </Link>

      <div className="flex items-center gap-2 md:gap-3">
        <nav aria-label="Your pets" className="emergency:hidden">
          <ul className="flex items-center rounded-full bg-snow p-1 ring-1 ring-ink/5 md:gap-1">
            {pets.map((pet, index) => {
              const isCurrent = pet.id === current?.id;
              return (
                <li key={pet.id} className={cn(index > 0 && "-ml-2 md:ml-0")}>
                  <Link
                    href={hrefFor(pet.id)}
                    aria-current={isCurrent ? "true" : undefined}
                    aria-label={`Show ${pet.name}`}
                    className={cn(
                      "flex items-center gap-2 rounded-full md:h-10 md:pr-4 md:pl-1",
                      isCurrent ? "md:bg-paper" : "md:hover:bg-paper",
                      FOCUS,
                    )}
                  >
                    <PetPhoto
                      species={pet.species}
                      photoUrl={pet.photoUrl}
                      coat={pet.coat}
                      traits={pet.traits}
                      size={36}
                      className={cn(
                        "rounded-full ring-2",
                        isCurrent ? "ring-ube" : "ring-snow",
                      )}
                    />
                    <span
                      aria-hidden
                      className="hidden font-heading text-[16px] font-semibold text-ink md:inline"
                    >
                      {pet.name}
                    </span>
                  </Link>
                </li>
              );
            })}
            <li className="hidden md:block">
              <Link
                href="/onboarding"
                aria-label="Add a pet"
                className={cn(
                  "flex size-10 items-center justify-center rounded-full text-muted hover:bg-paper",
                  FOCUS,
                )}
              >
                <PlusIcon className="size-5" aria-hidden />
              </Link>
            </li>
          </ul>
        </nav>

        <Link
          href="/settings"
          aria-label="Account and settings"
          className={cn(
            "flex size-11 items-center justify-center rounded-full bg-snow text-ink ring-1 ring-ink/5",
            FOCUS,
          )}
        >
          <MeIcon className="size-5" aria-hidden />
        </Link>
      </div>
    </header>
  );
}
