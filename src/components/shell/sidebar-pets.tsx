"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { PlusIcon } from "@/components/icons/place-icons";
import { PetPhoto } from "@/components/pets/pet-photo";
import { Tick } from "@/components/ui/option-card";
import type { Species } from "@/lib/types/common";
import { cn } from "@/lib/utils";

/** What the sidebar shows for each pet, worked out on the server. */
export interface SidebarPet {
  id: string;
  name: string;
  /** e.g. "Aspin · 3 years". */
  subtitle: string;
  species: Species;
  /** The main coat colour, for the silhouette when there's no photo. */
  coat: string;
  /** A signed link to the pet's photo, when it has one. */
  photoUrl?: string;
}

// The sections that show one pet at a time. Switching pets stays in the
// section; anywhere else it goes to that pet's Home.
const PET_SECTIONS = ["/home", "/check", "/journal", "/records", "/recovery"];

function sectionFor(pathname: string): string {
  return (
    PET_SECTIONS.find(
      (section) => pathname === section || pathname.startsWith(`${section}/`),
    ) ?? "/home"
  );
}

/**
 * The owner's pets in the desktop sidebar, with the one on screen picked.
 * Like the pet chips on smaller screens, the chosen pet lives in the
 * `pet` search parameter, and the first pet is shown when there's none.
 */
export function SidebarPets({ pets }: { pets: readonly SidebarPet[] }) {
  const pathname = usePathname();
  const requested = useSearchParams().get("pet");
  const currentId = pets.some((pet) => pet.id === requested)
    ? requested
    : pets[0]?.id;
  const section = sectionFor(pathname);

  return (
    // It takes the place of the pet chips on desktop; only one of the two
    // is ever shown.
    <nav aria-labelledby="sidebar-pets">
      <p id="sidebar-pets" className="mx-2 mb-2 type-eyebrow text-muted">
        Your pets
      </p>
      {/* Many pets scroll here, so the places below never move. */}
      <ul className="flex max-h-[min(40dvh,19rem)] flex-col gap-1.5 overflow-y-auto">
        {pets.map((pet) => {
          const current = pet.id === currentId;
          return (
            <li key={pet.id}>
              <Link
                href={`${section}?pet=${pet.id}`}
                aria-current={current ? "true" : undefined}
                title={pet.name}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border-2 p-2 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
                  // Picked like an option: the ube border and tint, and a
                  // tick, so it never rests on colour alone.
                  current
                    ? "border-ube bg-ube-tint"
                    : "border-transparent hover:bg-cloud",
                )}
              >
                <PetPhoto
                  species={pet.species}
                  photoUrl={pet.photoUrl}
                  coat={pet.coat}
                  size={44}
                  className={cn(current && "border-ube")}
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block truncate text-[15px] font-extrabold",
                      current && "text-ube-ink",
                    )}
                  >
                    {pet.name}
                  </span>
                  <span className="block truncate text-[13px] text-muted">
                    {pet.subtitle}
                  </span>
                </span>
                {current && (
                  <span className="mr-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-ube text-white">
                    <Tick className="size-3" />
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      <ul className="mt-1.5">
        <li>
          <Link
            href="/onboarding"
            className="flex items-center gap-3 rounded-2xl px-3 py-2 text-[15px] font-bold text-muted outline-hidden hover:bg-cloud hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
          >
            <PlusIcon className="size-5" />
            Add a pet
          </Link>
        </li>
      </ul>
    </nav>
  );
}
