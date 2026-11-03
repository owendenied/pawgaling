"use client";

import { Menu } from "@base-ui/react/menu";
import { ChevronDown } from "lucide-react";
import Link from "next/link";

import { PlusIcon } from "@/components/icons/place-icons";
import { cn } from "@/lib/utils";

// The pet's own coat color, shaded like the sidebar's.
const COAT =
  "shrink-0 rounded-full shadow-[inset_-5px_-5px_0_color-mix(in_srgb,var(--color-ink)_8%,transparent),inset_0_0_0_1px_color-mix(in_srgb,var(--color-ink)_10%,transparent)]";

const ITEM =
  "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[15px] outline-hidden data-highlighted:bg-ube-tint";

/**
 * The button at the top of the room on phones and tablets, showing the
 * pet's coat: switch to another pet or add one. Settings is in the nav.
 * On desktop the sidebar lists the pets, so it's hidden there. It opens
 * from the button itself, scaling up from 97% in 200ms, and closes a
 * little faster, in 150ms, both inside the 150–250ms the app's UI moves
 * in. With reduced motion it only fades.
 */
export function PetMenu({
  pets,
  currentId,
  className,
}: {
  pets: readonly { id: string; name: string; subtitle: string; coat: string }[];
  currentId: string;
  className?: string;
}) {
  const current = pets.find((pet) => pet.id === currentId);
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Switch pet"
        className={cn(
          "flex h-11 shrink-0 items-center gap-1 rounded-full bg-paper pr-2 pl-1.5 text-muted shadow-chip outline-hidden transition-transform duration-80 ease-out-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.97] reduce-motion:transition-none",
          className,
        )}
      >
        <span
          aria-hidden
          style={{ backgroundColor: current?.coat }}
          className={cn(COAT, "size-8")}
        />
        <ChevronDown aria-hidden className="size-4" strokeWidth={2.5} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="end" className="z-50">
          <Menu.Popup className="min-w-60 origin-(--transform-origin) rounded-2xl border-2 border-line bg-card p-1.5 text-ink shadow-card outline-hidden transition-[scale,opacity] duration-200 ease-out-strong data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:scale-[0.97] data-starting-style:opacity-0 reduce-motion:data-ending-style:scale-100 reduce-motion:data-starting-style:scale-100">
            <Menu.Group>
              <Menu.GroupLabel className="px-3 pt-2 pb-1 text-xs font-extrabold tracking-[0.08em] text-muted uppercase">
                Your pets
              </Menu.GroupLabel>
              {pets.map((pet) => (
                <Menu.LinkItem
                  key={pet.id}
                  render={<Link href={`/home?pet=${pet.id}`} />}
                  aria-current={pet.id === currentId ? "true" : undefined}
                  className={cn(ITEM, "aria-[current=true]:bg-ube-tint")}
                >
                  <span
                    aria-hidden
                    style={{ backgroundColor: pet.coat }}
                    className={cn(COAT, "size-8")}
                  />
                  <span className="min-w-0">
                    <span className="block font-extrabold">{pet.name}</span>
                    <span className="block text-[13px] text-muted">
                      {pet.subtitle}
                    </span>
                  </span>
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
