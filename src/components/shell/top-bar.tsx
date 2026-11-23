"use client";

import Link from "next/link";

import { Wordmark } from "@/components/brand/wordmark";
import { SettingsPlaceIcon } from "@/components/icons/place-icons";
import { signOut } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

import type { ShellViewer } from "./app-shell";
import { SETTINGS } from "./nav-items";
import { DemoChip } from "./demo-chip";
import { useCurrentNav } from "./use-current-nav";

const FOCUS =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid";

/**
 * The bar above the content on phones and tablets (below 1024px): the
 * wordmark, then Settings (a gear, since the bottom bar keeps its five
 * slots for the daily places) and Sign out, one tap each; in the demo,
 * the "Sample pets" chip in place of Sign out. Desktop has
 * the sidebar instead.
 */
export function TopBar({ viewer }: { viewer?: ShellViewer }) {
  const { isCurrent, press } = useCurrentNav();
  const settingsCurrent = isCurrent(SETTINGS);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b-2 border-line bg-snow px-4 md:h-16 md:px-6 lg:hidden print:hidden in-flow:hidden">
      <Link
        href="/home"
        aria-label="pawgaling, home"
        className={cn("shrink-0 rounded-lg", FOCUS)}
      >
        <Wordmark className="text-[24px]" />
      </Link>

      <Link
        href={SETTINGS.href}
        aria-label="Settings"
        aria-current={settingsCurrent ? "page" : undefined}
        onClick={() => press(SETTINGS)}
        className={cn(
          "ml-auto flex size-10 items-center justify-center rounded-full text-ink-soft transition-transform duration-100 ease-out-strong [--icon-knockout:var(--color-ube-tint)] hover:bg-cloud active:scale-90 aria-[current=page]:bg-ube-tint aria-[current=page]:text-ube-ink reduce-motion:transition-none",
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
                "inline-flex h-10 items-center rounded-full border-2 border-line bg-snow px-3.5 text-[14px] font-bold text-ink-soft transition-transform duration-100 ease-out-strong hover:bg-cloud hover:text-ink active:scale-[0.97] reduce-motion:transition-none",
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
