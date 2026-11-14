"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import { isCurrentSection, PHONE_NAV, type NavItem } from "./nav-items";

// Taps only press, with no motion between sections: people switch
// between them all day. Every icon is drawn in the tab's own text colour.
// The current tab's icon is the filled weight in a tinted, bordered
// rounded square and its label turns ube-ink, so it doesn't rely on
// colour alone.
const TAB =
  "group flex h-full w-full flex-col items-center justify-center gap-1 text-[13px] font-bold text-muted outline-hidden focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-solid focus-visible:outline-ube aria-[current=page]:font-extrabold aria-[current=page]:text-ube-ink emergency:aria-[current=page]:text-ink";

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
            "flex h-9 w-12 items-center justify-center rounded-xl border-2 transition-transform duration-90 ease-out-strong group-active:scale-[0.94] reduce-motion:transition-none",
            current
              ? "border-ube bg-ube-tint emergency:border-line emergency:bg-cloud"
              : "border-transparent",
          )}
        >
          <Icon filled={current} className="size-[26px]" />
        </span>
        {item.label}
      </Link>
    </li>
  );
}

/**
 * The phone's navigation: five places along the bottom with labels on
 * white, and Check raised in the middle on its own 5px solid edge, where
 * the thumb rests: it's the "something is wrong" button, so it's the
 * most tactile thing on the phone. It hides during a guided flow. On an
 * emergency screen the raised Check lies flat like the other tabs, so
 * "Go to a vet now" stays the one clear action. Hidden from the tablet
 * size up, where the top bar and the sidebar take over.
 */
export function BottomNav() {
  const pathname = usePathname();
  const { start, raised, end } = PHONE_NAV;
  const Raised = raised.icon;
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
            // The ring goes around the disc, not the whole column.
            className="group -mt-6 flex flex-col items-center gap-1 text-[13px] font-extrabold text-ink outline-hidden aria-[current=page]:text-ube-ink emergency:mt-0 emergency:justify-center emergency:pt-2 emergency:font-bold emergency:text-muted emergency:aria-[current=page]:text-ink"
          >
            <span
              className={cn(
                "flex size-[58px] edge items-center justify-center rounded-full bg-ube text-white [--depth:5px] [--edge:var(--color-ube-edge)]",
                "group-focus-visible:outline-3 group-focus-visible:outline-offset-2 group-focus-visible:outline-ube group-focus-visible:outline-solid",
                "emergency:size-9 emergency:bg-transparent emergency:text-current emergency:[--edge:transparent]",
              )}
            >
              <Raised className="size-7 emergency:size-6" strokeWidth={2.4} />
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
