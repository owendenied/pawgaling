"use client";

import { Menu } from "@base-ui/react/menu";
import Link from "next/link";

import { MeIcon, PlusIcon } from "@/components/icons/place-icons";
import { cn } from "@/lib/utils";

const ITEM =
  "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[15px] outline-hidden data-highlighted:bg-ube-tint";

/**
 * The round button at the top of the room on phones and tablets: switch
 * to another pet, add one, or open settings. On desktop the sidebar does
 * this, so it's hidden there. It opens from the button itself, scaling up
 * from 97% in 200ms, and closes a little faster, in 150ms, both inside
 * the 150–250ms the app's UI moves in. With reduced motion it only fades.
 */
export function PetMenu({
  pets,
  currentId,
  initial,
  className,
}: {
  pets: readonly { id: string; name: string; subtitle: string; coat: string }[];
  currentId: string;
  /** The owner's initial, when the account has a name. */
  initial: string | null;
  className?: string;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Switch pet or open your account"
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full bg-paper font-heading text-[17px] text-ube shadow-chip outline-hidden transition-transform duration-80 ease-out-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.97] reduce-motion:transition-none",
          className,
        )}
      >
        {initial ?? <MeIcon className="size-[22px]" />}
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
                    // The pet's own coat color, as in the sidebar.
                    style={{ backgroundColor: pet.coat }}
                    className="size-8 shrink-0 rounded-full shadow-[inset_-5px_-5px_0_color-mix(in_srgb,var(--color-ink)_8%,transparent),inset_0_0_0_1px_color-mix(in_srgb,var(--color-ink)_10%,transparent)]"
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
            <Menu.Separator className="mx-2 my-1.5 h-px bg-divider" />
            <Menu.LinkItem
              render={<Link href="/settings" />}
              className={cn(ITEM, "font-bold")}
            >
              <MeIcon className="size-5" />
              Settings
            </Menu.LinkItem>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
