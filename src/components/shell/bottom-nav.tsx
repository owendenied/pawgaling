"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { CheckPlaceIcon } from "@/components/icons/place-icons";
import { cn } from "@/lib/utils";

import { isCurrentSection, PHONE_NAV, type NavItem } from "./nav-items";

const TAB =
  "group flex h-full w-full flex-col items-center justify-center gap-1 text-[12px] font-extrabold tracking-[0.02em] text-muted outline-hidden focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-solid focus-visible:outline-ube aria-[current=page]:text-sky-ink emergency:aria-[current=page]:text-ink";

function Tab({ item, current }: { item: NavItem; current: boolean }) {
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        aria-current={current ? "page" : undefined}
        className={TAB}
      >
        <span
          className={cn(
            "flex h-10 w-12 items-center justify-center rounded-xl border-2 transition-transform duration-90 ease-out-strong group-active:scale-[0.94] reduce-motion:transition-none",
            current
              ? "border-sky bg-sky-tint emergency:border-line emergency:bg-cloud"
              : "border-transparent",
          )}
        >
          <Icon filled={current} className="size-7" />
        </span>
        {item.label}
      </Link>
    </li>
  );
}

/**
 * Duolingo-style phone bottom bar: full-color geometric icons in crisp
 * sky-bordered active pills, with Pawgaling's tactile raised `ube` Check disc
 * centered for 1-thumb triage access.
 */
export function BottomNav() {
  const pathname = usePathname();
  const { start, raised, end } = PHONE_NAV;
  const raisedCurrent = isCurrentSection(pathname, raised);

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-snow pb-[env(safe-area-inset-bottom)] md:hidden print:hidden in-flow:hidden"
    >
      <ul className="grid h-[76px] grid-cols-5">
        {start.map((item) => (
          <Tab
            key={item.href}
            item={item}
            current={isCurrentSection(pathname, item)}
          />
        ))}
        <li>
          <Link
            href={raised.href}
            aria-current={raisedCurrent ? "page" : undefined}
            className="group -mt-6 flex flex-col items-center gap-1 text-[12px] font-extrabold text-ink outline-hidden aria-[current=page]:text-ube-ink emergency:mt-0 emergency:justify-center emergency:pt-2 emergency:font-bold emergency:text-muted emergency:aria-[current=page]:text-ink"
          >
            <span
              className={cn(
                "flex size-[58px] edge items-center justify-center rounded-full bg-ube text-white [--depth:5px] [--edge:var(--color-ube-edge)]",
                "group-focus-visible:outline-3 group-focus-visible:outline-offset-2 group-focus-visible:outline-ube group-focus-visible:outline-solid",
                "emergency:size-9 emergency:bg-transparent emergency:text-current emergency:[--edge:transparent]",
              )}
            >
              <CheckPlaceIcon
                className="size-7 emergency:size-6"
                strokeWidth={2.4}
              />
            </span>
            {raised.label}
          </Link>
        </li>
        {end.map((item) => (
          <Tab
            key={item.href}
            item={item}
            current={isCurrentSection(pathname, item)}
          />
        ))}
      </ul>
    </nav>
  );
}
