import { useId, type ReactNode, type SVGProps } from "react";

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
 * around its solid shape, so both have exactly the same outline, and
 * cuts its details out with a mask so they show whatever is behind.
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
  const mask = useId();
  return (
    <Icon {...props}>
      {filled ? (
        <>
          <mask
            id={mask}
            maskUnits="userSpaceOnUse"
            x={0}
            y={0}
            width={24}
            height={24}
            stroke="none"
          >
            <rect width={24} height={24} fill="#fff" />
            <g fill="#000">{cutout}</g>
          </mask>
          <g fill="currentColor" mask={`url(#${mask})`}>
            {solid}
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
          <path d="M7.6 16.6H20" fill="none" stroke="#000" strokeWidth={1.6} />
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
      cutout={<path d="M2 11h20" fill="none" stroke="#000" strokeWidth={1.6} />}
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
