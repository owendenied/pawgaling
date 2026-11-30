"use client";

import type { PetAvatarTraits } from "@/components/avatar/types";
import { Menu } from "@base-ui/react/menu";
import { ChevronDown } from "lucide-react";
import Link from "next/link";

import { PlusIcon } from "@/components/icons/place-icons";
import { PetPhoto } from "@/components/pets/pet-photo";
import { Tick } from "@/components/ui/option-card";
import type { Species } from "@/lib/types/common";
import { cn } from "@/lib/utils";

/** What the chip and its menu show for each pet. */
export interface PetMenuPet {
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

const ITEM =
  "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[15px] outline-hidden data-highlighted:bg-ube-tint";

/**
 * The pet switcher on phones and tablets: the pet's photo and name in a
 * chip (`variant="chip"`, Records and Journal), or a chevron on Home's
 * greeting plate (`variant="plate"`) whose tap area covers the whole
 * plate, so the room's title is the switch. Either opens a menu to
 * switch to another pet or add one; the pet on screen is ticked. On
 * desktop the sidebar lists the pets, so it's hidden there. It opens
 * from the button itself, scaling up from 97% in 200ms, and closes a
 * little faster, in 150ms, both inside the 150–250ms the app's UI moves
 * in. With reduced motion it only fades.
 */
export function PetMenu({
  pets,
  currentId,
  path = "/home",
  variant = "chip",
  className,
}: {
  pets: readonly PetMenuPet[];
  currentId: string;
  /** The screen to stay on when switching pets. */
  path?: string;
  /**
   * `plate`: only a chevron, for the end of a title. Its tap area (an
   * `::after`) fills the nearest positioned ancestor, so put it inside a
   * `relative` plate.
   */
  variant?: "chip" | "plate";
  className?: string;
}) {
  const current = pets.find((pet) => pet.id === currentId);
  return (
    <Menu.Root>
      <Menu.Trigger
        // The visible name starts the label, so voice control finds it.
        data-variant={variant}
        aria-label={`${current?.name ?? "Pet"}, switch pet`}
        className={cn(
          "group/menu",
          variant === "chip"
            ? "flex h-12 max-w-full min-w-0 shrink press items-center gap-2.5 rounded-full py-1 pr-3 pl-1 text-ink outline-hidden hover:bg-snow/70 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid data-popup-open:bg-snow"
            : "flex size-8 shrink-0 items-center justify-center rounded-full bg-cloud text-ink outline-hidden after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-ube focus-visible:after:outline-solid",
          className,
        )}
      >
        {variant === "plate" ? (
          <ChevronDown aria-hidden className="size-4" strokeWidth={2.8} />
        ) : (
          <>
            {current && (
              <PetPhoto
                species={current.species}
                photoUrl={current.photoUrl}
                coat={current.coat}
                traits={current.traits}
                size={44}
              />
            )}
            <span className="truncate font-heading text-[20px] font-semibold">
              {current?.name}
            </span>
            <ChevronDown
              aria-hidden
              className="size-4 shrink-0 text-muted transition-transform duration-200 ease-out-strong group-data-popup-open/menu:rotate-180 reduce-motion:transition-none"
              strokeWidth={2.8}
            />
          </>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="start" className="z-50">
          <Menu.Popup className="min-w-64 origin-(--transform-origin) rounded-[22px] bg-snow p-1.5 text-ink shadow-float ring-1 ring-ink/5 outline-hidden transition-[scale,opacity] duration-200 ease-out-strong data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:scale-[0.97] data-starting-style:opacity-0 reduce-motion:data-ending-style:scale-100 reduce-motion:data-starting-style:scale-100">
            <Menu.Group>
              <Menu.GroupLabel className="px-3 pt-2 pb-1 text-[15px] font-extrabold text-muted">
                Your pets
              </Menu.GroupLabel>
              {pets.map((pet) => (
                <Menu.LinkItem
                  key={pet.id}
                  // Switching stays on the same screen, so the menu has
                  // to close itself; nothing else would unmount it.
                  closeOnClick
                  render={<Link href={`${path}?pet=${pet.id}`} />}
                  aria-current={pet.id === currentId ? "true" : undefined}
                  className={cn(
                    ITEM,
                    "aria-[current=true]:bg-ube-tint aria-[current=true]:text-ube-ink",
                  )}
                >
                  <PetPhoto
                    species={pet.species}
                    photoUrl={pet.photoUrl}
                    coat={pet.coat}
                    traits={pet.traits}
                    size={36}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-extrabold">{pet.name}</span>
                    <span className="block text-[13px] text-muted">
                      {pet.subtitle}
                    </span>
                  </span>
                  {pet.id === currentId && (
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-ube text-white">
                      <Tick className="size-3" />
                    </span>
                  )}
                </Menu.LinkItem>
              ))}
              <Menu.LinkItem
                render={<Link href="/onboarding" />}
                className={cn(ITEM, "font-bold text-muted")}
              >
                <PlusIcon className="size-5" />
                Add a pet
              </Menu.LinkItem>
            </Menu.Group>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
