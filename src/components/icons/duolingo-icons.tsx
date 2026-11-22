import type { SVGProps } from "react";

export type DuoIconProps = Omit<SVGProps<SVGSVGElement>, "children"> & {
  /** Kept for compatibility with PlaceIconProps. */
  filled?: boolean;
};

/**
 * Full-color Duolingo-inspired geometric icons using Pawgaling's brand tokens.
 * Drawn on a 36x36 grid with crisp rounded geometry and solid flat shading.
 */
function DuoSvg({
  children,
  filled: _filled,
  ...props
}: DuoIconProps & { children: React.ReactNode }) {
  void _filled;
  return (
    <svg
      viewBox="0 0 36 36"
      width={32}
      height={32}
      fill="none"
      aria-hidden
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Home: warm mango house, papaya roof, ube paw doorway. */
export function DuoHomeIcon(props: DuoIconProps) {
  return (
    <DuoSvg {...props}>
      <rect x="6" y="15" width="24" height="16" rx="4" fill="#FFC21A" />
      <path d="M6 27h24v1a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-1Z" fill="#E09F00" />
      <path
        d="M3.5 16.5 16.5 5.4a2.3 2.3 0 0 1 3 0l13 11.1a1.6 1.6 0 0 1-1 2.8H4.5a1.6 1.6 0 0 1-1-2.8Z"
        fill="#FF8A3D"
      />
      <path
        d="M18 6.4 29.8 16.5h-3.6L18 9.6l-8.2 6.9H6.2L18 6.4Z"
        fill="#FFB076"
        opacity="0.55"
      />
      <path d="M14 23.5a4 4 0 0 1 8 0V31h-8v-7.5Z" fill="#7A4FF0" />
      <circle cx="15.4" cy="21" r="1.4" fill="#FFFFFF" />
      <circle cx="18" cy="19.8" r="1.4" fill="#FFFFFF" />
      <circle cx="20.6" cy="21" r="1.4" fill="#FFFFFF" />
      <ellipse cx="18" cy="24.2" rx="2.4" ry="1.9" fill="#FFFFFF" />
    </DuoSvg>
  );
}

/** Check: sky-blue stethoscope with glossy ube chestpiece & heart beat. */
export function DuoCheckIcon(props: DuoIconProps) {
  return (
    <DuoSvg {...props}>
      <rect x="4" y="4" width="28" height="28" rx="9" fill="#DDF3FF" />
      <path
        d="M10.5 9v6.5a5.5 5.5 0 0 0 11 0V9"
        stroke="#1EAEF0"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="10.5" cy="9" r="2.1" fill="#0B6A9C" />
      <circle cx="21.5" cy="9" r="2.1" fill="#0B6A9C" />
      <path
        d="M16 21v3a4.5 4.5 0 0 0 9 0v-2.2"
        stroke="#7A4FF0"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="25" cy="19" r="4.2" fill="#7A4FF0" />
      <circle cx="25" cy="19" r="2" fill="#FFFFFF" />
    </DuoSvg>
  );
}

/** Journal: purple storybook with mango ribbon and gold clasp. */
export function DuoJournalIcon(props: DuoIconProps) {
  return (
    <DuoSvg {...props}>
      <rect x="6" y="5" width="24" height="26" rx="5" fill="#7A4FF0" />
      <rect x="6" y="5" width="6" height="26" rx="3" fill="#5A34C4" />
      <rect x="11" y="25" width="19" height="4.5" rx="2.2" fill="#EFE9FF" />
      <path d="M18 5h6.5v11.5l-3.25-2.4L18 16.5V5Z" fill="#FFC21A" />
      <rect
        x="14.5"
        y="19"
        width="11"
        height="2.4"
        rx="1.2"
        fill="#FFFFFF"
        opacity="0.85"
      />
    </DuoSvg>
  );
}

/** Records: calamansi & sky medical folder with shield badge. */
export function DuoRecordsIcon(props: DuoIconProps) {
  return (
    <DuoSvg {...props}>
      <path
        d="M4 11a4 4 0 0 1 4-4h6.2a3 3 0 0 1 2.2 1l1.8 2H28a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V11Z"
        fill="#429C14"
      />
      <rect x="4" y="12.5" width="28" height="18.5" rx="4" fill="#58C322" />
      <rect x="15.5" y="16.5" width="5" height="10.5" rx="1.5" fill="#FFFFFF" />
      <rect
        x="12.75"
        y="19.25"
        width="10.5"
        height="5"
        rx="1.5"
        fill="#FFFFFF"
      />
    </DuoSvg>
  );
}

/** Settings / More: crisp Duolingo-style purple circle with 3 white dots. */
export function DuoSettingsIcon(props: DuoIconProps) {
  return (
    <DuoSvg {...props}>
      <circle cx="18" cy="18" r="13.5" fill="#7A4FF0" />
      <path
        d="M18 31.5A13.5 13.5 0 0 1 5.4 22.8a13.5 13.5 0 0 0 25.2 0A13.5 13.5 0 0 1 18 31.5Z"
        fill="#5A34C4"
      />
      <circle cx="12" cy="18" r="2.2" fill="#FFFFFF" />
      <circle cx="18" cy="18" r="2.2" fill="#FFFFFF" />
      <circle cx="24" cy="18" r="2.2" fill="#FFFFFF" />
    </DuoSvg>
  );
}

/** Streak flame / Manila sun icon for top bar & statistics. */
export function DuoStreakIcon(props: DuoIconProps) {
  return (
    <DuoSvg {...props}>
      <path
        d="M18.6 3.5c.8 4.4-2.1 7.2-4 9.2-2 2.1-3.6 4.1-3.6 7.4a7 7 0 0 0 14 0c0-4.9-2.8-9.3-6.4-16.6Z"
        fill="#FF8A3D"
      />
      <path
        d="M18.2 14.2c.5 2.4-1.2 4-2.2 5.1-1 1.1-1.7 2.2-1.7 3.8a3.7 3.7 0 0 0 7.4 0c0-2.6-1.4-5-3.5-8.9Z"
        fill="#FFC21A"
      />
    </DuoSvg>
  );
}

/** Vaccine / shield stat icon for Records & Quests. */
export function DuoShieldIcon(props: DuoIconProps) {
  return (
    <DuoSvg {...props}>
      <path
        d="M18 4 6.5 8.5v9c0 6.8 4.9 12.6 11.5 14.5 6.6-1.9 11.5-7.7 11.5-14.5v-9L18 4Z"
        fill="#1EAEF0"
      />
      <path d="M18 4v28c6.6-1.9 11.5-7.7 11.5-14.5v-9L18 4Z" fill="#1490CB" />
      <path
        d="m13 18.2 3.3 3.3L23.5 14"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </DuoSvg>
  );
}

/** Lightning bolt / quick check icon for Quests & Stats. */
export function DuoBoltIcon(props: DuoIconProps) {
  return (
    <DuoSvg {...props}>
      <path
        d="M20.5 3.5 8.5 19.5h8.2L15 32.5l12.5-16.5h-8.3l1.3-12.5Z"
        fill="#FFC21A"
        stroke="#E09F00"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </DuoSvg>
  );
}

/** Reward / keepsake chest for Daily Care Quests progress bars. */
export function DuoChestIcon({
  open = false,
  ...props
}: DuoIconProps & { open?: boolean }) {
  return (
    <DuoSvg {...props}>
      <rect
        x="5"
        y="14"
        width="26"
        height="16"
        rx="4"
        fill={open ? "#FFC21A" : "#C47A4E"}
      />
      <path
        d="M5 12a5 5 0 0 1 5-5h16a5 5 0 0 1 5 5v4H5v-4Z"
        fill={open ? "#FFE380" : "#D9825E"}
      />
      <rect x="5" y="15" width="26" height="3" fill="#8E5F3C" />
      <rect
        x="15"
        y="13"
        width="6"
        height="7"
        rx="1.5"
        fill="#FFC21A"
        stroke="#8E5F3C"
        strokeWidth="1.5"
      />
    </DuoSvg>
  );
}
