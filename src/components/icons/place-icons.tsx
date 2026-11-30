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

/** The owner: their account. */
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

/** Signs to watch for: an open eye. */
export function WatchIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2.8 12s3.4-6.2 9.2-6.2 9.2 6.2 9.2 6.2-3.4 6.2-9.2 6.2S2.8 12 2.8 12z" />
      <circle cx="12" cy="12" r="2.6" />
    </Icon>
  );
}

/** A page for the vet: a sheet with a folded corner and lines. */
export function SummaryIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z" />
      <path d="M14 3.5V8h4.5M9 12.5h6M9 16h4" />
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
 * The five places in the navigation: one family on the same 24px grid,
 * drawn in the current text colour, so colour always comes from state
 * (muted, the current place's ube-ink, ink in an emergency) and never
 * from the icon. Each has two weights: a 2px line for places you aren't
 * in, and `filled`, the same silhouette solid with its details knocked
 * out, for the place you are in.
 */
export type PlaceIconProps = IconProps & {
  /** The solid weight, for the current place. */
  filled?: boolean;
};

/**
 * Draws one place icon. The filled weight keeps the line weight's stroke
 * around its solid shape, so both have exactly the same outline, then
 * paints its details on top in `--icon-knockout` (the colour behind the
 * icon, snow unless the holder sets it), so they read as cut out. An SVG
 * mask would be the textbook way, but it silently drew nothing in our
 * target browsers, leaving every filled icon a plain silhouette.
 */
function PlaceIcon({
  filled = false,
  line,
  solid,
  cutout,
  ...props
}: PlaceIconProps & {
  line: ReactNode;
  solid: ReactNode;
  cutout: ReactNode;
}) {
  return (
    <Icon {...props}>
      {filled ? (
        <>
          <g fill="currentColor">{solid}</g>
          <g
            fill="currentColor"
            stroke="none"
            style={{ color: "var(--icon-knockout, var(--color-snow))" }}
          >
            {cutout}
          </g>
        </>
      ) : (
        line
      )}
    </Icon>
  );
}

const HOUSE = "M4 10.6 12 4l8 6.6V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z";

// The door is a paw print: toe beans over a pad, like the wordmark's w.
// Three, not the wordmark's four: four merge into a bar at 24px.
const PAW = (
  <>
    <path d="M12 14.3c1.7 0 3 1.2 3 2.5 0 1-.9 1.5-1.8 1.4-.5-.1-.8-.2-1.2-.2s-.7.1-1.2.2c-.9.1-1.8-.4-1.8-1.4 0-1.3 1.3-2.5 3-2.5z" />
    <circle cx="9.3" cy="12.7" r="1.1" />
    <circle cx="12" cy="11.6" r="1.1" />
    <circle cx="14.7" cy="12.7" r="1.1" />
  </>
);

/** Home: a house with a paw print for a door. */
export function HomePlaceIcon(props: PlaceIconProps) {
  return (
    <PlaceIcon
      {...props}
      line={
        <>
          <path d={HOUSE} />
          <g fill="currentColor" stroke="none">
            {PAW}
          </g>
        </>
      }
      solid={<path d={HOUSE} />}
      cutout={PAW}
    />
  );
}

const EARPIECES = "M4.5 4v4.5a4.5 4.5 0 0 0 9 0V4";
const TUBE = "M9 13v2a4.5 4.5 0 0 0 9 0v-1.4";

/** Check: a stethoscope. */
export function CheckPlaceIcon(props: PlaceIconProps) {
  return (
    <PlaceIcon
      {...props}
      line={
        <>
          <path d={EARPIECES} />
          <path d={TUBE} />
          <circle cx="18" cy="10.8" r="2.6" />
        </>
      }
      // A stethoscope is all tube, so the solid weight thickens it and
      // fills the chest piece.
      solid={
        <>
          <path d={EARPIECES} fill="none" strokeWidth={3.2} />
          <path d={TUBE} fill="none" strokeWidth={3.2} />
          <circle cx="18" cy="10.6" r="2.8" />
        </>
      }
      cutout={<circle cx="18" cy="10.6" r="1.2" />}
    />
  );
}

const BOOK =
  "M7.5 3.5H17a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7.5A2.5 2.5 0 0 1 5 18V6a2.5 2.5 0 0 1 2.5-2.5z";

/** Journal: a book with a ribbon bookmark. */
export function JournalPlaceIcon(props: PlaceIconProps) {
  return (
    <PlaceIcon
      {...props}
      line={
        <>
          <path d={BOOK} />
          <path d="M5 18a2.5 2.5 0 0 1 2.5-2.5H19" />
          <path d="M11.5 3.5v6.3l2-1.5 2 1.5V3.5z" fill="currentColor" />
        </>
      }
      solid={<path d={BOOK} />}
      cutout={
        <>
          <path d="M11.2 2v8.4l2.3-1.7 2.3 1.7V2z" />
          <path
            d="M7.6 16.6H20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
          />
        </>
      }
    />
  );
}

const FOLDER =
  "M3.5 7a2 2 0 0 1 2-2h3.7a2 2 0 0 1 1.5.7L12 7h6.5a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z";

/** Records: a folder with a tab. */
export function RecordsPlaceIcon(props: PlaceIconProps) {
  return (
    <PlaceIcon
      {...props}
      line={
        <>
          <path d={FOLDER} />
          <path d="M3.5 11h17" />
        </>
      }
      solid={<path d={FOLDER} />}
      cutout={
        <path
          d="M2 11h20"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
        />
      }
    />
  );
}

// Eight teeth around the 24px grid's centre.
const GEAR =
  "M10.7 6.14L10.94 3.97L13.06 3.97L13.3 6.14A6 6 0 0 1 15.22 6.94L16.93 5.57L18.43 7.07L17.06 8.78A6 6 0 0 1 17.86 10.7L20.03 10.94L20.03 13.06L17.86 13.3A6 6 0 0 1 17.06 15.22L18.43 16.93L16.93 18.43L15.22 17.06A6 6 0 0 1 13.3 17.86L13.06 20.03L10.94 20.03L10.7 17.86A6 6 0 0 1 8.78 17.06L7.07 18.43L5.57 16.93L6.94 15.22A6 6 0 0 1 6.14 13.3L3.97 13.06L3.97 10.94L6.14 10.7A6 6 0 0 1 6.94 8.78L5.57 7.07L7.07 5.57L8.78 6.94A6 6 0 0 1 10.7 6.14Z";

/** Settings: a gear. */
export function SettingsPlaceIcon(props: PlaceIconProps) {
  return (
    <PlaceIcon
      {...props}
      line={
        <>
          <path d={GEAR} />
          <circle cx="12" cy="12" r="2.4" />
        </>
      }
      solid={<path d={GEAR} />}
      cutout={<circle cx="12" cy="12" r="2.4" />}
    />
  );
}

// A bandage lying corner to corner, drawn upright and turned 45°: a long
// slim strip with its pad marked by two lines and two holes.
const STRIP =
  "M12 2a4.5 4.5 0 0 1 4.5 4.5v11a4.5 4.5 0 0 1-9 0v-11A4.5 4.5 0 0 1 12 2z";
const PAD_LINES = "M7.5 8.8h9M7.5 15.2h9";
const HOLES = (
  <>
    <circle cx="10.4" cy="12" r="1.15" />
    <circle cx="13.6" cy="12" r="1.15" />
  </>
);
// The filled weight is one even-odd path: the strip grown by half a
// stroke (so it matches the line weight's outline), with the pad's two
// slots and two holes punched through it.
const SOLID_BANDAGE = [
  "M12 1a5.5 5.5 0 0 1 5.5 5.5v11a5.5 5.5 0 0 1-11 0v-11A5.5 5.5 0 0 1 12 1z",
  "M6.5 8h11v1.6h-11zM6.5 14.4h11v1.6h-11z",
  "M9.25 12a1.15 1.15 0 1 0 2.3 0a1.15 1.15 0 1 0-2.3 0z",
  "M12.45 12a1.15 1.15 0 1 0 2.3 0a1.15 1.15 0 1 0-2.3 0z",
].join("");

/** Recovery: a bandage, for getting better. */
export function RecoveryPlaceIcon({
  filled = false,
  ...props
}: PlaceIconProps) {
  return (
    <Icon {...props}>
      <g transform="rotate(45 12 12)">
        {filled ? (
          <path
            d={SOLID_BANDAGE}
            fill="currentColor"
            fillRule="evenodd"
            stroke="none"
          />
        ) : (
          <>
            <path d={STRIP} />
            <path d={PAD_LINES} />
            <g fill="currentColor" stroke="none">
              {HOLES}
            </g>
          </>
        )}
      </g>
    </Icon>
  );
}

/** The care streak: a flame, for days in a row of care given. */
export function StreakIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3c.4 2.8 4.8 5.2 4.8 10a4.8 4.8 0 0 1-9.6 0c0-2.5 1.4-4 2.5-5.2.2 1.8 1.1 2.8 2.2 3-.5-2.6-.4-5.4.1-7.8z" />
    </Icon>
  );
}

/** Leaving: an arrow stepping out of a door, for signing out. */
export function LeaveIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M10 4.5H7a2.5 2.5 0 0 0-2.5 2.5v10A2.5 2.5 0 0 0 7 19.5h3" />
      <path d="M14 8l4 4-4 4M18 12H9.5" />
    </Icon>
  );
}

/** A chevron pointing left, for folding a panel away. */
export function ChevronLeftIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M14.5 6.5 9 12l5.5 5.5" />
    </Icon>
  );
}
