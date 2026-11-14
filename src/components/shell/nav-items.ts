import type { ComponentType } from "react";

import {
  CheckPlaceIcon,
  HomePlaceIcon,
  JournalPlaceIcon,
  RecordsPlaceIcon,
  SettingsPlaceIcon,
  type PlaceIconProps,
} from "@/components/icons/place-icons";

export interface NavItem {
  href: string;
  label: string;
  /**
   * The place's icon, in the current text colour: a line for places you
   * aren't in, `filled` for the one you are.
   */
  icon: ComponentType<PlaceIconProps>;
  /** Other sections that count as this place, e.g. Recovery as Home. */
  also?: readonly string[];
}

const HOME: NavItem = {
  href: "/home",
  label: "Home",
  icon: HomePlaceIcon,
  // A recovery is followed from Home.
  also: ["/recovery"],
};
const CHECK: NavItem = {
  href: "/check",
  label: "Check",
  icon: CheckPlaceIcon,
};
const JOURNAL: NavItem = {
  href: "/journal",
  label: "Journal",
  icon: JournalPlaceIcon,
};
const RECORDS: NavItem = {
  href: "/records",
  label: "Records",
  icon: RecordsPlaceIcon,
  // The vet summary is made from the records.
  also: ["/summary"],
};
const SETTINGS: NavItem = {
  href: "/settings",
  label: "Settings",
  icon: SettingsPlaceIcon,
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
 * of the thumb, as a white line icon on an ube disc. Settings has the
 * same name as on desktop.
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
