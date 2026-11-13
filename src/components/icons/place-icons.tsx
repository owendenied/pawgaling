import type { ReactNode, SVGProps } from "react";

/*
 * The app's own line icons: 24px, a 2px stroke with round caps and
 * joins, drawn in the current text color. Decorative, so whatever holds
 * them carries the name.
 */
export type IconProps = Omit<SVGProps<SVGSVGElement>, "children">;

function Icon({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Home: the living room. */
export function HomeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" />
    </Icon>
  );
}

/** Check: the clinic corner, a stethoscope. */
export function CheckIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 3v5a4 4 0 0 0 8 0V3" />
      <path d="M9 12v2.5a4.5 4.5 0 0 0 9 0V12" />
      <circle cx="18" cy="10" r="2" />
    </Icon>
  );
}

/** Journal: the scrapbook. */
export function JournalIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 4.5h9.5A3.5 3.5 0 0 1 18 8v11.5H8.5A3.5 3.5 0 0 1 5 16z" />
      <path d="M5 16a3 3 0 0 1 3-3h10" />
    </Icon>
  );
}

/** Records: the drawer by the door, a folder. */
export function RecordsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
    </Icon>
  );
}

/** Me and Settings. */
export function MeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="9" r="3.5" />
      <path d="M5 19.5a7 7 0 0 1 14 0" />
    </Icon>
  );
}

/** Something due on a day: reminders. */
export function CalendarIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="5" width="17" height="15" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </Icon>
  );
}

/** Adding something. */
export function PlusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

/** Getting the app on a phone. */
export function PhoneDownloadIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M12 8v6m-3-3 3 3 3-3M10 18.5h4" />
    </Icon>
  );
}

/*
 * The five places in the navigation, as filled two-tone icons on the
 * same 24px grid, each in its own colour: Home ube, Check papaya,
 * Journal mango, Records sky, Settings ink. Colour here is identity, not
 * state; the current place is marked by its border and tint.
 */

/** Home, filled: an ube house with a darker roof and a door. */
export function HomePlaceIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      aria-hidden
      focusable="false"
      {...props}
    >
      <path
        d="M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"
        fill="var(--color-ube)"
      />
      <path
        d="M2.8 11.6 12 3.8l9.2 7.8"
        fill="none"
        stroke="var(--color-ube-edge)"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="9.6"
        y="13.6"
        width="4.8"
        height="6.9"
        rx="1.4"
        fill="var(--color-ube-edge)"
      />
    </svg>
  );
}

/** Check, filled: a papaya stethoscope with a darker chest piece. */
export function CheckPlaceIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      aria-hidden
      focusable="false"
      {...props}
    >
      <path
        d="M5 3v5a4 4 0 0 0 8 0V3"
        fill="none"
        stroke="var(--color-papaya)"
        strokeWidth={2.6}
        strokeLinecap="round"
      />
      <path
        d="M9 12v2.5a4.5 4.5 0 0 0 9 0V13"
        fill="none"
        stroke="var(--color-papaya)"
        strokeWidth={2.6}
        strokeLinecap="round"
      />
      <circle cx="18" cy="10" r="3" fill="var(--color-papaya-edge)" />
      <circle cx="18" cy="10" r="1.1" fill="var(--color-white)" />
    </svg>
  );
}

/** Journal, filled: a mango scrapbook with a darker spine. */
export function JournalPlaceIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      aria-hidden
      focusable="false"
      {...props}
    >
      <rect
        x="5"
        y="3.5"
        width="14.5"
        height="17"
        rx="2.5"
        fill="var(--color-mango)"
      />
      <path
        d="M5 6a2.5 2.5 0 0 1 2.5-2.5H9v17H7.5A2.5 2.5 0 0 1 5 18z"
        fill="var(--color-mango-edge)"
      />
      <path
        d="M12 9h4.5M12 12.5h3"
        stroke="var(--color-mango-ink)"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Records, filled: a sky folder with a darker back. */
export function RecordsPlaceIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      aria-hidden
      focusable="false"
      {...props}
    >
      <path
        d="M3 6.5a2 2 0 0 1 2-2h4.2l2 2.2H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
        fill="var(--color-sky-edge)"
      />
      <path
        d="M3 10a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
        fill="var(--color-sky)"
      />
    </svg>
  );
}

/** Settings, filled: an ink person with a softer body. */
export function SettingsPlaceIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      aria-hidden
      focusable="false"
      {...props}
    >
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0z" fill="var(--color-muted)" />
      <circle cx="12" cy="8.5" r="4" fill="var(--color-ink)" />
    </svg>
  );
}
