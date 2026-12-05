"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { PetMenu } from "@/components/home/pet-menu";
import { SettingsPlaceIcon } from "@/components/icons/place-icons";
import { signOut } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

import type { ShellViewer } from "./app-shell";
import { SETTINGS } from "./nav-items";
import { DemoChip } from "./demo-chip";
import { sectionFor, type SidebarPet } from "./sidebar-pets";
import { useCurrentNav } from "./use-current-nav";

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

/**
 * The pet the screen is about, as the top bar's switch: its face and
 * name, opening the menu of pets. Switching stays in the same section
 * (Records stays Records); anywhere else it goes to that pet's Home.
 */
function TopBarPet({ pets }: { pets: readonly SidebarPet[] }) {
  const pathname = usePathname();
  const requested = useSearchParams().get("pet");
  const current = pets.find((pet) => pet.id === requested) ?? pets[0];
  if (!current) return <Wordmark className="text-[24px]" />;
  return (
    <PetMenu pets={pets} currentId={current.id} path={sectionFor(pathname)} />
  );
}

/**
 * Whether the page has scrolled past its top, so the top bar can stay
 * see-through over Home's room only while nothing scrolls under it.
 */
function useScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return scrolled;
}

/**
 * The bar above the content on phones and tablets (below 1024px). It
 * names whose day you're looking at: the pet's face and name on the
 * left, a switch to the other pets in one tap. On the right, Settings (a
 * gear, since the bottom bar keeps its five slots for the daily places)
 * and Sign out; in the demo, the "Sample pets" chip in its place. It
 * sits on the canvas and blurs what scrolls under it, so the screen's
 * own title is the first thing below it. On Home the room runs up
 * behind it, so it lets the wall show through until the page scrolls.
 * Desktop has the sidebar.
 */
export function TopBar({
  pets,
  viewer,
}: {
  pets: readonly SidebarPet[];
  viewer?: ShellViewer;
}) {
  const { isCurrent, press } = useCurrentNav();
  const settingsCurrent = isCurrent(SETTINGS);
  const scrolled = useScrolled();

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-16 items-center gap-2 bg-canvas/85 px-3 backdrop-blur-xl transition-colors duration-150 md:px-6 lg:hidden print:hidden reduce-motion:transition-none emergency:bg-white in-flow:hidden",
        !scrolled && "on-room:bg-transparent on-room:backdrop-blur-none",
      )}
    >
      {/* An emergency screen hides the pet, so the bar shows the
          wordmark there instead of the pet's face. */}
      <div className="min-w-0 emergency:hidden">
        <Suspense
          fallback={
            <Link href="/home" className={FOCUS}>
              <Wordmark className="text-[24px]" />
              <span className="sr-only">, home</span>
            </Link>
          }
        >
          <TopBarPet pets={pets} />
        </Suspense>
      </div>
      <Link href="/home" className={cn("hidden emergency:block", FOCUS)}>
        <Wordmark className="text-[24px]" />
        <span className="sr-only">, home</span>
      </Link>

      <Link
        href={SETTINGS.href}
        aria-label="Settings"
        aria-current={settingsCurrent ? "page" : undefined}
        onClick={() => press(SETTINGS)}
        className={cn(
          "ml-auto flex size-11 press items-center justify-center rounded-full bg-snow text-ink-soft shadow-card [--icon-knockout:var(--color-ube-tint)] aria-[current=page]:bg-ube-tint aria-[current=page]:text-ube-ink aria-[current=page]:shadow-none",
          FOCUS,
        )}
      >
        <SettingsPlaceIcon filled={settingsCurrent} className="size-6" />
      </Link>

      {viewer?.canSignOut &&
        (viewer.kind === "owner" ? (
          <form action={signOut} className="shrink-0">
            <button
              type="submit"
              className={cn(
                "inline-flex h-11 press items-center rounded-full bg-snow px-4 text-[14px] font-bold text-ink-soft shadow-card hover:text-ink",
                FOCUS,
              )}
            >
              Sign out
            </button>
          </form>
        ) : (
          <DemoChip />
        ))}
    </header>
  );
}
