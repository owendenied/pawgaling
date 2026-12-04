import type { ComponentType } from "react";

import {
  CheckPlaceIcon,
  HomePlaceIcon,
  JournalPlaceIcon,
  RecordsPlaceIcon,
  RecoveryPlaceIcon,
  SettingsPlaceIcon,
  type PlaceIconProps,
} from "@/components/icons/place-icons";

export interface NavItem {
  href: string;
  label: string;
  /** A place icon: a 2px line, or `filled` for the current place. */
  icon: ComponentType<PlaceIconProps>;
  /** Other sections that count as this place, e.g. the summary as Records. */
  also?: readonly string[];
}

const HOME: NavItem = { href: "/home", label: "Home", icon: HomePlaceIcon };
export const CHECK: NavItem = {
  href: "/check",
  label: "Check",
  icon: CheckPlaceIcon,
};
const RECOVERY: NavItem = {
  href: "/recovery",
  label: "Recovery",
  icon: RecoveryPlaceIcon,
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
export const SETTINGS: NavItem = {
  href: "/settings",
  label: "Settings",
  icon: SettingsPlaceIcon,
};

/**
 * The sidebar and the tablet top bar, in the order of the care loop:
 * home, check, follow the recovery, look back, keep records.
 */
export const DESKTOP_NAV: readonly NavItem[] = [
  HOME,
  CHECK,
  RECOVERY,
  JOURNAL,
  RECORDS,
  SETTINGS,
];

/**
 * The phone's bottom bar: Check sits raised in the middle, within reach
 * of the thumb. Settings is the gear in the top bar, so the five slots
 * stay for the places an owner visits every day.
 */
export const PHONE_NAV = {
  start: [HOME, RECORDS],
  raised: CHECK,
  end: [RECOVERY, JOURNAL],
} as const satisfies {
  start: readonly NavItem[];
  raised: NavItem;
  end: readonly NavItem[];
};

/**
 * The Lambing look's dock: Today (Recovery is part of it), Story (the
 * journal) and Records, with Check set apart as the dock's action.
 */
export const LAMBING_NAV: readonly NavItem[] = [
  { ...HOME, label: "Today", also: ["/recovery"] },
  { ...JOURNAL, label: "Story" },
  RECORDS,
];

/**
 * Whether a nav item is the place the viewer is in.
 */
export function isCurrentSection(pathname: string, item: NavItem): boolean {
  return [item.href, ...(item.also ?? [])].some(
    (href) => pathname === href || pathname.startsWith(`${href}/`),
  );
}
