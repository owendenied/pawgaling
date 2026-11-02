"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Wordmark } from "@/components/brand/wordmark";
import { cn } from "@/lib/utils";

import { NAV_ITEMS } from "./nav-items";

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * The main navigation: a bottom tab bar on phones and a side rail from
 * the `md` breakpoint up. One `<nav>` landmark for both layouts.
 */
export function AppNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-border bg-card pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-64 md:border-t-0 md:border-r-2 md:pb-0 print:hidden"
    >
      <Link
        href="/home"
        aria-label="pawgaling, home"
        className="mx-4 mt-8 mb-6 hidden w-fit rounded-lg outline-hidden focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ube focus-visible:outline-solid md:flex"
      >
        <Wordmark className="text-[32px]" />
      </Link>
      <ul className="grid grid-cols-5 items-end md:flex md:flex-col md:items-stretch md:gap-2 md:px-4">
        {NAV_ITEMS.map(({ href, label, icon: Icon, primary }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-extrabold text-muted outline-hidden focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ube focus-visible:outline-solid md:min-h-12 md:flex-row md:justify-start md:gap-3 md:rounded-2xl md:px-4 md:text-base md:focus-visible:outline-offset-0",
                  active && "text-ube",
                  active && !primary && "md:bg-secondary md:text-ube-press",
                  primary &&
                    "md:bg-primary md:text-primary-foreground md:shadow-[0_4px_0_var(--color-ube-press)] md:active:translate-y-1 md:active:shadow-none",
                )}
              >
                {primary ? (
                  // On phones, Check is a raised round button in the middle.
                  <span className="-mt-7 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_4px_0_var(--color-ube-press)] group-active:translate-y-1 group-active:shadow-none md:mt-0 md:size-auto md:bg-transparent md:shadow-none md:group-active:translate-y-0">
                    <Icon aria-hidden className="size-7 md:size-5" />
                  </span>
                ) : (
                  <Icon aria-hidden className="size-6 md:size-5" />
                )}
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
