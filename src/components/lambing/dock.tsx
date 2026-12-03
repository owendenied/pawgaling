"use client";

import Link from "next/link";

import { CheckPlaceIcon } from "@/components/icons/place-icons";
import { CHECK, LAMBING_NAV } from "@/components/shell/nav-items";
import type { SidebarPet } from "@/components/shell/sidebar-pets";
import { useCurrentNav } from "@/components/shell/use-current-nav";
import { cn } from "@/lib/utils";

import { useCurrentPet } from "./use-current-pet";

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ube";

/**
 * The floating dock: Today, Story and Records, then Check for the pet on
 * screen. The current place sits on the ube tint; Check is ink, so it
 * never competes with the one ube action a screen offers. Phones get the
 * dock across the bottom; desktop centres it on the stage, beside
 * Today's panel. Flows have their own header, and an emergency screen
 * hides the dock: one action only.
 */
export function Dock({ pets }: { pets: readonly SidebarPet[] }) {
  const { isCurrent, press } = useCurrentNav();
  const { current } = useCurrentPet(pets);
  const checkHref = current ? `${CHECK.href}?pet=${current.id}` : CHECK.href;

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-3 bottom-[calc(0.875rem+env(safe-area-inset-bottom))] z-40 md:inset-x-auto md:left-[calc((100%-var(--stage-inset,0px))/2)] md:-translate-x-1/2 print:hidden emergency:hidden in-flow:hidden"
    >
      <ul className="grid h-16 grid-cols-[1fr_1fr_1fr_1.55fr] items-center gap-1 rounded-[24px] bg-snow p-1.5 shadow-float ring-1 ring-ink/5 md:flex md:h-[66px] md:gap-1.5">
        {LAMBING_NAV.map((item) => {
          const Icon = item.icon;
          const here = isCurrent(item);
          return (
            <li key={item.href} className="h-full">
              <Link
                href={item.href}
                onClick={() => press(item)}
                aria-current={here ? "page" : undefined}
                className={cn(
                  "flex h-full press flex-col items-center justify-center gap-0.5 rounded-[18px] font-heading text-[12px] font-semibold text-muted md:flex-row md:gap-2 md:px-4 md:text-[16px]",
                  // The filled icon cuts its details out in the tint.
                  here &&
                    "bg-ube-tint text-ube-ink [--icon-knockout:var(--color-ube-tint)]",
                  FOCUS,
                )}
              >
                <Icon filled={here} className="size-5" aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
        <li aria-hidden className="hidden h-7 w-px bg-paper-line md:block" />
        <li className="h-full">
          <Link
            href={checkHref}
            onClick={() => press(CHECK)}
            aria-current={isCurrent(CHECK) ? "page" : undefined}
            className={cn(
              "flex h-[calc(100%-4px)] press items-center justify-center gap-2 rounded-[18px] bg-ink px-4 font-heading text-[16px] font-semibold text-white shadow-[0_4px_0_var(--color-black)]",
              FOCUS,
            )}
          >
            <CheckPlaceIcon className="size-5" aria-hidden />
            <span>
              Check
              {current && (
                <span className="hidden md:inline"> {current.name}</span>
              )}
            </span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
