"use client";

import { LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { leaveDemo, signOut } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

import type { ShellViewer } from "./app-shell";
import { DESKTOP_NAV } from "./nav-items";
import { SidebarPets, type SidebarPet } from "./sidebar-pets";
import { useCurrentNav } from "./use-current-nav";

const SIDEBAR_KEY = "pawgaling-sidebar-hidden";

/**
 * The desktop sidebar (1024px and up): the wordmark, the places with the
 * current one on an ube-tint pill, the owner's pets, and Sign out at the
 * foot. It can be hidden (remembered in localStorage); it hides at once
 * rather than animating its width, which would re-lay the page out on
 * every frame.
 */
export function AppSidebar({
  pets,
  viewer,
}: {
  pets: readonly SidebarPet[];
  viewer?: ShellViewer;
}) {
  const { isCurrent, press } = useCurrentNav();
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
          className="fixed top-4 left-4 z-40 hidden h-11 edge items-center gap-2 rounded-full border-2 border-line bg-snow px-4 text-[15px] font-bold text-ink outline-hidden depth-1 hover:bg-cloud focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid lg:inline-flex print:hidden in-flow:hidden"
        >
          <PanelLeftOpen aria-hidden className="size-4 text-ube" />
          Menu
        </button>
      )}

      <div
        data-sidebar-hidden={hidden ? "true" : "false"}
        className={cn(
          "sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r-2 border-line bg-snow print:hidden in-flow:hidden",
          !hidden && "lg:flex",
        )}
      >
        <div className="flex h-full flex-col gap-6 overflow-y-auto px-4 py-6">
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
            <ul className="flex flex-col gap-1">
              {DESKTOP_NAV.map((item) => {
                const { href, label, icon: Icon } = item;
                const current = isCurrent(item);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={current ? "page" : undefined}
                      onClick={() => press(item)}
                      className={cn(
                        "flex h-12 items-center gap-3.5 rounded-2xl px-3.5 text-[16px] font-bold outline-hidden transition-transform duration-100 ease-out-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.98] reduce-motion:transition-none",
                        current
                          ? "bg-ube-tint text-ube-ink [--icon-knockout:var(--color-ube-tint)] emergency:bg-cloud emergency:text-ink emergency:[--icon-knockout:var(--color-cloud)]"
                          : "text-ink-soft hover:bg-cloud hover:text-ink",
                      )}
                    >
                      <Icon filled={current} className="size-6 shrink-0" />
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
                <p className="mb-2 truncate px-2 text-[13px] font-semibold text-muted">
                  {viewer.email}
                </p>
              )}
              <form action={viewer.kind === "owner" ? signOut : leaveDemo}>
                <button
                  type="submit"
                  className="flex h-11 w-full items-center gap-3 rounded-2xl px-3.5 text-[15px] font-bold text-muted outline-hidden transition-transform duration-100 ease-out-strong hover:bg-cloud hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.98]"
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
