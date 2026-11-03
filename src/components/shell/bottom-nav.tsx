"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import { isCurrentSection, PHONE_NAV, type NavItem } from "./nav-items";

// Taps answer at once: a small shrink in 80ms, never a slide, and no
// motion between sections, which people switch between all day. The
// current tab is ube with a short bar above its icon, so it doesn't rely
// on color alone.
const TAB =
  "relative flex h-full w-full flex-col items-center gap-[3px] rounded-2xl pt-2.5 text-xs font-bold text-muted outline-hidden transition-transform duration-80 ease-out-strong before:absolute before:top-0 before:h-[3px] before:w-6 before:rounded-full focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-solid focus-visible:outline-ube active:scale-[0.97] aria-[current=page]:font-extrabold aria-[current=page]:text-ube aria-[current=page]:before:bg-ube reduce-motion:transition-none";

function Tab({ item, current }: { item: NavItem; current: boolean }) {
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        aria-current={current ? "page" : undefined}
        className={TAB}
      >
        <Icon />
        {item.label}
      </Link>
    </li>
  );
}

/**
 * The phone's navigation: five places along the bottom with plain
 * labels, and Check raised in the middle on its own solid edge, where the
 * thumb rests. On an emergency screen the raised Check lies flat like the
 * other tabs, so "Go to a vet now" stays the one clear action. Hidden from
 * the tablet size up, where the top bar and the sidebar take over.
 */
export function BottomNav() {
  const pathname = usePathname();
  const { start, raised, end } = PHONE_NAV;
  const Raised = raised.icon;
  const raisedCurrent = isCurrentSection(pathname, raised);

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-divider bg-paper pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      <ul className="grid h-20 grid-cols-5">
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
            className="group -mt-[26px] flex flex-col items-center gap-[3px] text-xs font-extrabold text-ink outline-hidden aria-[current=page]:text-ube emergency:mt-0 emergency:pt-2.5 emergency:font-bold emergency:text-muted"
          >
            <span
              className={cn(
                "flex size-[58px] items-center justify-center rounded-full bg-ube text-white shadow-[0_4px_0_var(--color-ube-press)] transition-transform duration-80 ease-out-strong",
                "group-focus-visible:outline-3 group-focus-visible:outline-offset-2 group-focus-visible:outline-ube group-focus-visible:outline-solid",
                "group-active:translate-y-0.5 group-active:shadow-[0_2px_0_var(--color-ube-press)] reduce-motion:transition-none",
                "emergency:size-6 emergency:bg-transparent emergency:text-current emergency:shadow-none",
              )}
            >
              <Raised
                className="size-[26px] emergency:size-6"
                strokeWidth={2.2}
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
