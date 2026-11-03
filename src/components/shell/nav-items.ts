import type { ComponentType } from "react";

import {
  CheckIcon,
  HomeIcon,
  JournalIcon,
  MeIcon,
  RecordsIcon,
  type IconProps,
} from "@/components/icons/place-icons";

export interface NavItem {
  href: string;
  label: string;
  /** The place in the pet's home, shown under the label on desktop. */
  place?: string;
  icon: ComponentType<IconProps>;
  /** Other sections that count as this place, e.g. Recovery as Home. */
  also?: readonly string[];
}

const HOME: NavItem = {
  href: "/home",
  label: "Home",
  place: "the living room",
  icon: HomeIcon,
  // A recovery is followed from Home.
  also: ["/recovery"],
};
const CHECK: NavItem = {
  href: "/check",
  label: "Check",
  place: "the clinic corner",
  icon: CheckIcon,
};
const JOURNAL: NavItem = {
  href: "/journal",
  label: "Journal",
  place: "the scrapbook",
  icon: JournalIcon,
};
const RECORDS: NavItem = {
  href: "/records",
  label: "Records",
  place: "the drawer by the door",
  icon: RecordsIcon,
  // The vet summary is made from the records.
  also: ["/summary"],
};
const SETTINGS: NavItem = {
  href: "/settings",
  label: "Settings",
  icon: MeIcon,
};

/**
 * The sidebar and the tablet top bar, in reading order: the places, then
 * Settings. Recovery is reached from Home and the journal while a plan is
 * active, so it isn't a nav item of its own.
 */
export const DESKTOP_NAV: readonly NavItem[] = [
  HOME,
  CHECK,
  JOURNAL,
  RECORDS,
  SETTINGS,
];

/**
 * The phone's bottom bar: Check sits raised in the middle, within reach
 * of the thumb. Settings has the same name as on desktop.
 */
export const PHONE_NAV = {
  start: [HOME, JOURNAL],
  raised: CHECK,
  end: [RECORDS, SETTINGS],
} as const satisfies {
  start: readonly NavItem[];
  raised: NavItem;
  end: readonly NavItem[];
};

/**
 * Whether a nav item is the place the viewer is in.
 *
 * @param pathname - The current path.
 * @param item - The nav item.
 * @returns True on the item's section, the sections it also covers, and
 *   every page under them.
 */
export function isCurrentSection(pathname: string, item: NavItem): boolean {
  return [item.href, ...(item.also ?? [])].some(
    (href) => pathname === href || pathname.startsWith(`${href}/`),
  );
}
