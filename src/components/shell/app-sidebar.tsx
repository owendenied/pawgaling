"use client";

import { LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { leaveDemo, signOut } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

import type { ShellViewer } from "./app-shell";
import { DESKTOP_NAV, isCurrentSection } from "./nav-items";
import { SidebarPets, type SidebarPet } from "./sidebar-pets";

const SIDEBAR_KEY = "pawgaling-sidebar-hidden";

/**
 * Duolingo-style desktop left sidebar (1024px+):
 * - Lowercase brand wordmark + 1-click full-hide toggle (`localStorage` persisted)
 * - Full-color geometric icons + uppercase tracking-wide labels
 * - Crisp sky-tint active pill with 2px sky border (steps back in emergency mode)
 * - Compact pet list + 1-click Sign Out / Leave Demo footer outside Settings
 */
export function AppSidebar({
  pets,
  viewer,
}: {
  pets: readonly SidebarPet[];
  viewer?: ShellViewer;
}) {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SIDEBAR_KEY) === "1") {
        const frame = window.requestAnimationFrame(() => setHidden(true));
        return () => window.cancelAnimationFrame(frame);
      }
    } catch {
      // Private browsing / blocked storage: stay visible.
    }
  }, []);

  function toggleHidden(next: boolean) {
    setHidden(next);
    try {
      window.localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
    } catch {
      // Ignore storage failures.
    }
  }

  return (
    <>
      {hidden && (
        <button
          type="button"
          onClick={() => toggleHidden(false)}
          aria-label="Show navigation menu"
          className="fixed top-4 left-4 z-40 hidden h-11 edge items-center gap-2 rounded-2xl border-2 border-line bg-snow px-3.5 text-xs font-extrabold tracking-[0.06em] text-ink uppercase outline-hidden [--depth:3px] [--edge:var(--color-line-edge)] hover:bg-cloud focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid lg:inline-flex print:hidden in-flow:hidden"
        >
          <PanelLeftOpen aria-hidden className="size-4 text-ube" />
          Menu
        </button>
      )}

      <div
        data-sidebar-hidden={hidden ? "true" : "false"}
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col overflow-hidden border-r-2 border-line bg-snow transition-[width,opacity,border-color] duration-220 ease-out-strong lg:flex print:hidden reduce-motion:transition-none in-flow:hidden",
          hidden
            ? "pointer-events-none w-0 border-r-0 opacity-0"
            : "w-64 opacity-100",
        )}
      >
        <div className="flex h-full w-64 flex-col gap-6 overflow-y-auto px-4 py-6">
          <div className="flex items-center justify-between gap-2 px-1">
            <Link
              href="/home"
              aria-label="pawgaling, home"
              className="rounded-lg px-1 outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
            >
              <Wordmark className="text-[28px]" />
            </Link>
            <button
              type="button"
              onClick={() => toggleHidden(true)}
              aria-label="Hide sidebar"
              title="Hide sidebar"
              className="flex size-9 items-center justify-center rounded-xl border-2 border-transparent text-muted outline-hidden hover:border-line hover:bg-cloud hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid"
            >
              <PanelLeftClose aria-hidden className="size-5" />
            </button>
          </div>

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
                        "flex h-[52px] items-center gap-4 rounded-2xl border-2 px-3.5 text-[14px] font-extrabold tracking-[0.06em] uppercase outline-hidden transition-transform duration-90 ease-out-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.98] reduce-motion:transition-none",
                        current
                          ? "border-sky bg-sky-tint text-sky-ink emergency:border-line emergency:bg-cloud emergency:text-ink"
                          : "border-transparent text-ink-soft hover:bg-cloud",
                      )}
                    >
                      <Icon filled={current} className="size-8 shrink-0" />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <Suspense fallback={null}>
            <SidebarPets pets={pets} />
          </Suspense>

          {viewer?.canSignOut && (
            <div className="mt-auto border-t-2 border-line pt-4">
              {viewer.email && (
                <p className="mb-2 truncate px-2 text-xs font-bold text-muted">
                  {viewer.email}
                </p>
              )}
              <form action={viewer.kind === "owner" ? signOut : leaveDemo}>
                <button
                  type="submit"
                  className="flex h-11 w-full items-center gap-3 rounded-2xl border-2 border-transparent px-3.5 text-[13px] font-extrabold tracking-[0.06em] text-muted uppercase outline-hidden hover:border-line hover:bg-cloud hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.98]"
                >
                  <LogOut aria-hidden className="size-5 shrink-0" />
                  {viewer.kind === "owner" ? "Sign out" : "Leave demo"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
