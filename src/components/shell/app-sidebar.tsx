"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { PawMark } from "@/components/brand/paw-mark";
import { Wordmark } from "@/components/brand/wordmark";
import { useMoodTransition } from "@/components/design/screen-mood";
import { ChevronLeftIcon, LeaveIcon } from "@/components/icons/place-icons";
import { buttonVariants } from "@/components/ui/button";
import { leaveDemo, signOut } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

import type { ShellViewer } from "./app-shell";
import { DESKTOP_NAV, withPetHref, type NavItem } from "./nav-items";
import { SidebarPets, type SidebarPet } from "./sidebar-pets";
import { useCurrentNav } from "./use-current-nav";

const SIDEBAR_KEY = "pawgaling-sidebar-collapsed";

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

// Labels fade out quickly as the rail narrows, and back in once it has
// room again, so text never squeezes or wraps mid-slide.
const LABEL =
  "whitespace-nowrap transition-opacity duration-150 ease-out-strong group-data-[collapsed=true]/sidebar:pointer-events-none group-data-[collapsed=true]/sidebar:opacity-0 reduce-motion:transition-none";

function SidebarNavList({
  collapsed,
  pets,
  isCurrent,
  press,
  slide,
}: {
  collapsed: boolean;
  pets: readonly SidebarPet[];
  isCurrent: (item: NavItem) => boolean;
  press: (item: NavItem) => void;
  slide: ReturnType<typeof useMoodTransition>;
}) {
  const requested = useSearchParams().get("pet");
  const activePetId = pets.some((pet) => pet.id === requested)
    ? requested
    : null;
  return (
    <ul className="flex flex-col gap-1">
      {DESKTOP_NAV.map((item) => {
        const { href, label, icon: Icon } = item;
        const current = isCurrent(item);
        return (
          <li key={href}>
            <Link
              href={withPetHref(href, activePetId)}
              aria-current={current ? "page" : undefined}
              onClick={() => press(item)}
              title={collapsed ? label : undefined}
              className={cn(
                "relative flex h-12 items-center gap-3.5 rounded-2xl px-4 text-[16px] font-bold transition-transform duration-100 ease-out-strong active:scale-[0.97] reduce-motion:transition-none",
                FOCUS,
                current
                  ? "text-ube-ink [--icon-knockout:var(--color-ube-tint)] emergency:text-ink emergency:[--icon-knockout:var(--color-cloud)]"
                  : "text-ink-soft hover:bg-cloud hover:text-ink",
              )}
            >
              {current && (
                <motion.span
                  layoutId="sidebar-pill"
                  transition={slide}
                  aria-hidden
                  className="absolute inset-0 rounded-2xl bg-ube-tint emergency:bg-cloud"
                />
              )}
              <Icon filled={current} className="relative size-6 shrink-0" />
              <span className={cn("relative", LABEL)}>{label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The desktop sidebar (1024px and up): the wordmark, the places, the
 * owner's pets, and the account at the foot. It folds into an 80px rail
 * of icons and pet faces with the round tab on its edge (remembered in
 * this browser). The rail slides in 240ms with the strong ease-out while
 * labels fade in 150ms; with reduced motion it switches at once. The
 * current place sits on one ube-tint pill that slides between places.
 * Its own scrollbar is hidden: the places never scroll, and a long pet
 * list scrolls on its own.
 */
export function AppSidebar({
  pets,
  viewer,
}: {
  pets: readonly SidebarPet[];
  viewer?: ShellViewer;
}) {
  const { isCurrent, press } = useCurrentNav();
  const [collapsed, setCollapsed] = useState(false);
  const slide = useMoodTransition("snappy");

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SIDEBAR_KEY) === "1") {
        const frame = window.requestAnimationFrame(() => setCollapsed(true));
        return () => window.cancelAnimationFrame(frame);
      }
    } catch {
      // Private browsing or blocked storage: stay open.
    }
  }, []);

  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
    } catch {
      // Ignore storage failures.
    }
  }

  const demo = viewer?.kind === "demo";

  return (
    <div
      data-collapsed={collapsed}
      className={cn(
        "group/sidebar sticky top-0 z-30 hidden h-dvh shrink-0 border-r border-line bg-snow transition-[width] duration-240 ease-out-strong lg:block print:hidden reduce-motion:transition-none in-flow:hidden",
        collapsed ? "w-20" : "w-64",
      )}
    >
      {/* The tab on the edge: always there when folded, and on hover or
          focus when open, so it never competes with the places. */}
      <button
        type="button"
        onClick={toggle}
        aria-label={collapsed ? "Show the sidebar" : "Fold the sidebar"}
        aria-expanded={!collapsed}
        className={cn(
          "absolute top-9 -right-4 z-10 flex size-8 items-center justify-center rounded-full bg-snow text-muted shadow-card ring-1 ring-line transition-opacity duration-150 hover:text-ink",
          FOCUS,
          collapsed
            ? "opacity-100"
            : "opacity-0 group-focus-within/sidebar:opacity-100 group-hover/sidebar:opacity-100",
        )}
      >
        <ChevronLeftIcon
          className={cn(
            "size-4 transition-transform duration-200 ease-out-strong reduce-motion:transition-none",
            collapsed && "rotate-180",
          )}
          strokeWidth={2.6}
        />
      </button>

      <div className="flex h-full [scrollbar-width:none] flex-col gap-6 overflow-x-hidden overflow-y-auto px-3 py-6 [&::-webkit-scrollbar]:hidden">
        <Link
          href="/home"
          className={cn(
            "relative flex h-10 items-center rounded-lg px-2.5",
            FOCUS,
          )}
        >
          {/* Folded, the w-paw alone stands for the wordmark. One leaves
              before the other arrives, so they never overlap mid-fold. */}
          <Wordmark
            className={cn(
              "text-[28px] whitespace-nowrap transition-opacity ease-out-strong reduce-motion:transition-none",
              collapsed
                ? "pointer-events-none opacity-0 duration-100"
                : "opacity-100 [transition-delay:100ms] duration-150",
            )}
          />
          <PawMark
            className={cn(
              "absolute left-3 h-7 w-9 text-ube transition-opacity ease-out-strong reduce-motion:transition-none",
              collapsed
                ? "opacity-100 [transition-delay:100ms] duration-150"
                : "pointer-events-none opacity-0 duration-100",
            )}
          />
          <span className="sr-only">, home</span>
        </Link>

        <nav aria-label="Main">
          <Suspense
            fallback={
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
                        title={collapsed ? label : undefined}
                        className={cn(
                          "relative flex h-12 items-center gap-3.5 rounded-2xl px-4 text-[16px] font-bold transition-transform duration-100 ease-out-strong active:scale-[0.97] reduce-motion:transition-none",
                          FOCUS,
                          current
                            ? "text-ube-ink [--icon-knockout:var(--color-ube-tint)] emergency:text-ink emergency:[--icon-knockout:var(--color-cloud)]"
                            : "text-ink-soft hover:bg-cloud hover:text-ink",
                        )}
                      >
                        <Icon
                          filled={current}
                          className="relative size-6 shrink-0"
                        />
                        <span className={cn("relative", LABEL)}>{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            }
          >
            <SidebarNavList
              collapsed={collapsed}
              pets={pets}
              isCurrent={isCurrent}
              press={press}
              slide={slide}
            />
          </Suspense>
        </nav>

        <Suspense fallback={null}>
          <SidebarPets pets={pets} collapsed={collapsed} />
        </Suspense>

        {viewer?.canSignOut && (
          <div className="mt-auto flex flex-col gap-2">
            {demo && collapsed && (
              // Folded, a small marker keeps the demo visible.
              <Link
                href="/sign-up"
                title="Sample pets: nothing is saved. Create an account"
                aria-label="Sample pets: nothing is saved. Create an account"
                className={cn(
                  "mx-auto flex h-8 items-center gap-1 rounded-full bg-ube-tint px-2.5 text-[12px] font-extrabold text-ube-ink emergency:hidden",
                  FOCUS,
                )}
              >
                <span aria-hidden className="size-1.5 rounded-full bg-ube" />
                Demo
              </Link>
            )}
            {demo && !collapsed && (
              // How the demo says it's a demo: one quiet card here, not a
              // banner across every screen. It steps aside in an emergency,
              // where "Go to a vet now" is the one action.
              <section
                role="region"
                aria-label="Demo"
                className="rounded-2xl bg-cloud p-3.5 emergency:hidden"
              >
                <p className="text-[15px] font-bold whitespace-nowrap text-ink">
                  Sample pets
                </p>
                <p className="mt-0.5 type-caption text-muted">
                  Nothing you do here is saved.
                </p>
                <Link
                  href="/sign-up"
                  className={buttonVariants({
                    size: "sm",
                    className: "mt-3 w-full",
                  })}
                >
                  Create an account
                </Link>
              </section>
            )}
            {viewer.email && (
              <p
                className={cn(
                  "truncate px-2.5 text-[13px] font-semibold text-muted",
                  LABEL,
                )}
              >
                {viewer.email}
              </p>
            )}
            <form action={viewer.kind === "owner" ? signOut : leaveDemo}>
              <button
                type="submit"
                title={
                  collapsed ? (demo ? "Leave demo" : "Sign out") : undefined
                }
                className={cn(
                  "flex h-11 w-full items-center gap-3.5 rounded-2xl px-4 text-[15px] font-bold text-muted transition-transform duration-100 ease-out-strong hover:bg-cloud hover:text-ink active:scale-[0.97] reduce-motion:transition-none",
                  FOCUS,
                )}
              >
                <LeaveIcon className="size-5 shrink-0" />
                <span className={LABEL}>
                  {demo ? "Leave demo" : "Sign out"}
                </span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
