import {
  BookHeart,
  CalendarDays,
  House,
  Settings,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** The symptom check: the raised center action on phones. */
  primary?: boolean;
}

/**
 * The main sections, in tab order. Recovery is reached from Home and the
 * journal while a plan is active, so it isn't a tab of its own.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/home", label: "Home", icon: House },
  { href: "/journal", label: "Journal", icon: BookHeart },
  { href: "/check", label: "Check", icon: Stethoscope, primary: true },
  { href: "/records", label: "Records", icon: CalendarDays },
  { href: "/settings", label: "Settings", icon: Settings },
];
