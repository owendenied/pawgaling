"use client";

import type { PetAvatarTraits } from "@/components/avatar/types";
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
  /** The pet's avatar traits, to show its avatar when there's no photo. */
  traits?: PetAvatarTraits;
}

// The sections that show one pet at a time. Switching pets stays in the
// section; anywhere else it goes to that pet's Home.
const PET_SECTIONS = ["/home", "/check", "/journal", "/records", "/recovery"];

export function sectionFor(pathname: string): string {
  return (
    PET_SECTIONS.find(
      (section) => pathname === section || pathname.startsWith(`${section}/`),
    ) ?? "/home"
  );
}

/**
 * The owner's pets in the desktop sidebar, with the one on screen picked.
 * Like the pet menu on smaller screens, the chosen pet lives in the `pet`
 * search parameter, and the first pet is shown when there's none. Folded
 * into the rail, only the pets' faces show (names stay as tooltips and
 * link names).
 */
export function SidebarPets({
  pets,
  collapsed = false,
}: {
  pets: readonly SidebarPet[];
  collapsed?: boolean;
}) {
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
      <p
        id="sidebar-pets"
        className="mx-2.5 mb-2 text-[15px] font-extrabold whitespace-nowrap text-muted transition-opacity duration-150 ease-out-strong group-data-[collapsed=true]/sidebar:opacity-0 reduce-motion:transition-none"
      >
        Your pets
      </p>
      {/* Many pets scroll here, so the places below never move. */}
      <ul className="flex max-h-[min(40dvh,19rem)] [scrollbar-width:none] flex-col gap-1.5 overflow-x-hidden overflow-y-auto [&::-webkit-scrollbar]:hidden">
        {pets.map((pet) => {
          const current = pet.id === currentId;
          return (
            <li key={pet.id}>
              <Link
                href={`${section}?pet=${pet.id}`}
                aria-current={current ? "true" : undefined}
                title={collapsed ? pet.name : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border-2 p-1.5 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid",
                  // Picked quietly, with a border and a tick: the current
                  // place above is the sidebar's one ube "you are here".
                  current
                    ? "border-line bg-cloud"
                    : "border-transparent hover:bg-cloud",
                )}
              >
                <PetPhoto
                  species={pet.species}
                  photoUrl={pet.photoUrl}
                  coat={pet.coat}
                  traits={pet.traits}
                  size={36}
                  // Emergency screens hide the pet, here too.
                  className="emergency:invisible"
                />
                <span className="min-w-0 flex-1 transition-opacity duration-150 ease-out-strong group-data-[collapsed=true]/sidebar:opacity-0 reduce-motion:transition-none">
                  <span className="block truncate text-[15px] font-extrabold">
                    {pet.name}
                  </span>
                  <span className="block truncate text-[13px] text-muted">
                    {pet.subtitle}
                  </span>
                </span>
                {current && !collapsed && (
                  <span className="mr-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-ube text-white emergency:bg-ink">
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
            title={collapsed ? "Add a pet" : undefined}
            className="flex items-center gap-3 rounded-2xl px-4 py-2 text-[15px] font-bold whitespace-nowrap text-muted outline-hidden hover:bg-cloud hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
          >
            <PlusIcon className="size-5 shrink-0" />
            <span className="transition-opacity duration-150 ease-out-strong group-data-[collapsed=true]/sidebar:opacity-0 reduce-motion:transition-none">
              Add a pet
            </span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
