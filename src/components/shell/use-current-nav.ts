"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import { isCurrentSection, type NavItem } from "./nav-items";

/**
 * Which nav item is current, answering the tap before the next page has
 * loaded: a pressed item counts as current until the pathname changes,
 * so the indicator moves on press instead of a second later.
 *
 * @returns `isCurrent(item)` for rendering, and `press(item)` for the
 * item's `onClick`.
 */
export function useCurrentNav() {
  const pathname = usePathname();
  // The press is tied to the page it happened on, so it lapses on its own
  // once navigation lands (or the owner ends up somewhere else).
  const [pressed, setPressed] = useState<{ href: string; from: string }>();
  const pending = pressed && pressed.from === pathname ? pressed.href : null;

  return {
    isCurrent: (item: NavItem) =>
      pending ? item.href === pending : isCurrentSection(pathname, item),
    press: (item: NavItem) => {
      if (!isCurrentSection(pathname, item)) {
        setPressed({ href: item.href, from: pathname });
      }
    },
  };
}
