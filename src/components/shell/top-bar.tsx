"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Wordmark } from "@/components/brand/wordmark";
import { cn } from "@/lib/utils";

import { DESKTOP_NAV, isCurrentSection } from "./nav-items";

/**
 * The tablet's navigation, from 768 to 1023px: the sidebar laid out as a
 * bar across the top, with the same places in the same order. Like the
 * sidebar, it hides during a guided flow and steps back on an emergency
 * screen.
 */
export function TopBar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 hidden items-center gap-4 border-b-2 border-line bg-snow px-6 py-3 md:flex lg:hidden print:hidden in-flow:hidden">
      <Link
        href="/home"
        aria-label="pawgaling, home"
        className="shrink-0 rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid"
      >
        <Wordmark className="text-[26px]" />
      </Link>
      <nav aria-label="Main" className="ml-auto">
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
                    "flex h-11 items-center gap-2 rounded-2xl border-2 px-2.5 text-[15px] font-extrabold outline-hidden transition-transform duration-90 ease-out-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.97] reduce-motion:transition-none",
                    current
                      ? "border-ube bg-ube-tint text-ube-ink emergency:border-line emergency:bg-cloud emergency:text-ink"
                      : "border-transparent text-ink-soft hover:bg-cloud",
                  )}
                >
                  <Icon
                    filled={current}
                    className={cn("size-6 shrink-0", !current && "text-muted")}
                  />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
