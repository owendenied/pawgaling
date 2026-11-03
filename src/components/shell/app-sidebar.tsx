"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { cn } from "@/lib/utils";

import { DESKTOP_NAV, isCurrentSection } from "./nav-items";
import { SidebarPets, type SidebarPet } from "./sidebar-pets";

/**
 * The desktop sidebar, from 1024px up: the wordmark, the owner's pets,
 * and the places in the pet's home, each with its place as a caption
 * ("Home", the living room). The current place is filled ube. It comes
 * first in the page, so keyboard users reach it before the content.
 *
 * On an emergency screen it steps back: the current place is only tinted
 * and the captions go, so "Go to a vet now" stays the one clear action.
 */
export function AppSidebar({ pets }: { pets: readonly SidebarPet[] }) {
  const pathname = usePathname();

  return (
    // Not an <aside>: this is the app's own navigation, not content
    // related to the page.
    <div className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col gap-[30px] overflow-y-auto border-r border-divider bg-paper px-[18px] py-7 lg:flex print:hidden">
      <Link
        href="/home"
        aria-label="pawgaling, home"
        className="self-start rounded-lg px-2 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
      >
        <Wordmark className="text-[32px]" />
      </Link>

      {/* The chosen pet comes from the URL, which a static render can't
          see; until it's read, no pet shows as picked. */}
      <Suspense fallback={null}>
        <SidebarPets pets={pets} />
      </Suspense>

      <nav aria-label="Main">
        <ul className="flex flex-col gap-1">
          {DESKTOP_NAV.map((item) => {
            const { href, label, place, icon: Icon } = item;
            const current = isCurrentSection(pathname, item);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-3 py-[11px] outline-hidden transition-transform duration-80 ease-out-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.98] reduce-motion:transition-none",
                    current
                      ? "bg-ube text-white emergency:bg-ube-tint emergency:text-ink"
                      : "text-ink hover:bg-ube-tint",
                  )}
                >
                  <Icon className="size-[22px] shrink-0" />
                  <span>
                    <span className="block text-[15px] font-extrabold">
                      {label}
                    </span>
                    {place && (
                      // Part of the story, not the name: screen readers
                      // read just the label.
                      <span
                        aria-hidden
                        className={cn(
                          "block text-xs emergency:hidden",
                          current ? "text-ube-tint" : "text-muted",
                        )}
                      >
                        {place}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
