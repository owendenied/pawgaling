"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Wordmark } from "@/components/brand/wordmark";
import { cn } from "@/lib/utils";

import { DESKTOP_NAV, isCurrentSection } from "./nav-items";

/**
 * The tablet's navigation, from 768 to 1023px: the sidebar laid out as a
 * bar across the top, with the same places in the same order and no
 * captions, so it fits on one line. Like the sidebar, it steps back on
 * an emergency screen.
 */
export function TopBar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 hidden items-center gap-4 border-b border-divider bg-paper px-6 py-3 md:flex lg:hidden print:hidden">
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
                    "flex h-11 items-center gap-1.5 rounded-2xl px-2.5 text-[15px] font-extrabold outline-hidden transition-transform duration-80 ease-out-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ube focus-visible:outline-solid active:scale-[0.98] reduce-motion:transition-none",
                    current
                      ? "bg-ube text-white emergency:bg-ube-tint emergency:text-ink"
                      : "text-ink hover:bg-ube-tint",
                  )}
                >
                  <Icon className="size-5 shrink-0" />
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
