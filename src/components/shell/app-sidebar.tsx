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
 * and the five places, each with an icon in its own text colour and a
 * crisp label. The current place is tinted ube with a 2px ube border,
 * ube-ink text and the filled weight of its icon, not filled solid.
 * Switching places never animates; a tap only presses.
 * It comes first in the page, so keyboard users reach it before the
 * content. It hides during a guided flow, and on an emergency screen the
 * current place steps back to plain cloud so "Go to a vet now" stays the
 * one clear action.
 */
export function AppSidebar({ pets }: { pets: readonly SidebarPet[] }) {
  const pathname = usePathname();

  return (
    // Not an <aside>: this is the app's own navigation, not content
    // related to the page.
    <div className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-7 overflow-y-auto border-r-2 border-line bg-snow px-4 py-7 lg:flex print:hidden in-flow:hidden">
      <Link
        href="/home"
        aria-label="pawgaling, home"
        className="self-start rounded-lg px-2 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
      >
        <Wordmark className="text-[30px]" />
      </Link>

      <nav aria-label="Main">
        <ul className="flex flex-col gap-1.5">
          {DESKTOP_NAV.map((item) => {
            const { href, label, icon: Icon } = item;
            const current = isCurrentSection(pathname, item);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex h-[52px] items-center gap-3.5 rounded-2xl border-2 px-3.5 text-[15px] font-extrabold outline-hidden transition-transform duration-90 ease-out-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.98] reduce-motion:transition-none",
                    current
                      ? "border-ube bg-ube-tint text-ube-ink emergency:border-line emergency:bg-cloud emergency:text-ink"
                      : "border-transparent text-ink-soft hover:bg-cloud",
                  )}
                >
                  <Icon
                    filled={current}
                    className={cn("size-7 shrink-0", !current && "text-muted")}
                  />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* The chosen pet comes from the URL, which a static render can't
          see; until it's read, no pet shows as picked. */}
      <Suspense fallback={null}>
        <SidebarPets pets={pets} />
      </Suspense>
    </div>
  );
}
