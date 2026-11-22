"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Wordmark } from "@/components/brand/wordmark";
import { leaveDemo, signOut } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

import type { ShellViewer } from "./app-shell";
import { DESKTOP_NAV, isCurrentSection } from "./nav-items";

/**
 * Top navigation bar:
 * - phones (< 768px): slim brand strip with 1-click Sign Out / Leave Demo
 *   so account exit is never buried inside Settings
 * - tablets (768–1023px): Duolingo-style top nav with full-color icons + sign out
 * - desktop (1024px+): hidden (left sidebar takes over)
 */
export function TopBar({ viewer }: { viewer?: ShellViewer }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b-2 border-line bg-snow px-4 py-2.5 md:px-6 md:py-3 lg:hidden print:hidden in-flow:hidden">
      <Link
        href="/home"
        aria-label="pawgaling, home"
        className="shrink-0 rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
      >
        <Wordmark className="text-[24px] md:text-[26px]" />
      </Link>

      <nav aria-label="Main" className="ml-auto hidden md:block">
        <ul className="flex items-center gap-1">
          {DESKTOP_NAV.map((item) => {
            const { href, label, icon: Icon } = item;
            const current = isCurrentSection(pathname, item);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center gap-2 rounded-2xl border-2 px-3 text-[13px] font-extrabold tracking-[0.05em] uppercase outline-hidden transition-transform duration-90 ease-out-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.97] reduce-motion:transition-none",
                    current
                      ? "border-sky bg-sky-tint text-sky-ink emergency:border-line emergency:bg-cloud emergency:text-ink"
                      : "border-transparent text-ink-soft hover:bg-cloud",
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

      {viewer?.canSignOut && (
        <form
          action={viewer.kind === "owner" ? signOut : leaveDemo}
          className="shrink-0"
        >
          <button
            type="submit"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-line bg-snow px-3 text-xs font-extrabold tracking-[0.05em] text-ink-soft uppercase outline-hidden hover:bg-cloud hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.97]"
          >
            <LogOut aria-hidden className="size-3.5 shrink-0" />
            {viewer.kind === "owner" ? "Sign out" : "Leave demo"}
          </button>
        </form>
      )}
    </header>
  );
}
