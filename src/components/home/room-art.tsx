"use client";

import Link from "next/link";
import { useId, useState, type CSSProperties, type ReactNode } from "react";

import { useScreenMood } from "@/components/design/screen-mood";
import { MOOD_RULES } from "@/lib/design/moods";
import type { Sky } from "@/lib/format/time-of-day";
import { KEEPSAKES, type Keepsake } from "@/lib/recovery/keepsakes";
import type { CheckInAnswers } from "@/lib/types/recovery";
import { cn } from "@/lib/utils";

/*
 * The living room's furniture and shared decor, drawn as flat inline SVG
 * so every color is a brand token. One light from the top left, at most
 * three tones an object, no outlines and no gradients. Decorative pieces
 * stay inside an aria-hidden layer; interactive pieces (photo frame link,
 * keepsake links, food bowl) render outside it with proper labels.
 */

const MANILA_TIME_ZONE = "Asia/Manila";

const manilaClock = new Intl.DateTimeFormat("en-PH", {
  timeZone: MANILA_TIME_ZONE,
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});

/** Minutes since midnight in Manila, 0–1439. */
function manilaMinutes(now: Date): number {
  const parts = manilaClock.formatToParts(now);
  const part = (type: "hour" | "minute") =>
    Number(parts.find((item) => item.type === type)?.value ?? 0);
  return (part("hour") % 24) * 60 + part("minute");
}

/** The four ambient light states for the living room, following Manila time. */
export const ROOM_LIGHTINGS = [
  "morning",
  "midday",
  "golden",
  "evening",
] as const;
export type RoomLighting = (typeof ROOM_LIGHTINGS)[number];

/**
 * Resolves the room's ambient light from Manila time:
 * - morning: 5:30 AM – 10:59 AM
 * - midday: 11:00 AM – 3:29 PM
 * - golden: 3:30 PM – 5:59 PM
 * - evening: 6:00 PM – 5:29 AM
 *
 * @param now - The current time.
 * @returns The matching ambient room lighting.
 */
export function roomLightingAt(now: Date): RoomLighting {
  const minutes = manilaMinutes(now);
  if (minutes >= 5 * 60 + 30 && minutes < 11 * 60) return "morning";
  if (minutes >= 11 * 60 && minutes < 15 * 60 + 30) return "midday";
  if (minutes >= 15 * 60 + 30 && minutes < 18 * 60) return "golden";
  return "evening";
}

/**
 * Fallback mapping when a screen passes only the window's 3-band `Sky`.
 *
 * @param sky - The window sky.
 * @returns The matching ambient room lighting.
 */
export function roomLightingFromSky(sky: Sky): RoomLighting {
  if (sky === "golden") return "golden";
  if (sky === "night") return "evening";
  return "morning";
}

/** The three visual fill states of the living room's food bowl. */
export const BOWL_STATES = ["full", "half", "untouched"] as const;
export type BowlState = (typeof BOWL_STATES)[number];

/**
 * Maps a check-in or daily-check eating answer to the food bowl state.
 *
 * @param eating - Latest eating answer ("normal", "less", or "not_eating").
 * @returns "full", "half", or "untouched".
 */
export function bowlFromEating(
  eating: CheckInAnswers["eating"] | null | undefined,
): BowlState {
  if (eating === "less") return "half";
  if (eating === "not_eating") return "untouched";
  return "full";
}

export interface KeepsakeLink {
  href: string;
  label?: string;
}

export type KeepsakeLinks = Partial<Record<Keepsake, KeepsakeLink>>;

/** Narrows a string to a known earned keepsake identifier. */
export function isKeepsake(value: string): value is Keepsake {
  return (KEEPSAKES as readonly string[]).includes(value);
}

const FOCUS_RING =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ube";

const BOWL_DESCRIPTIONS: Record<BowlState, string> = {
  full: "eating normally",
  half: "eating less than usual",
  untouched: "not eating",
};

/**
 * The food bowl's accessible name, which says how the pet is eating.
 *
 * @param state - The bowl's fill state.
 * @param petName - The pet's name, when known.
 * @returns For example "Bantay's food bowl: eating less than usual".
 */
export function bowlLabel(state: BowlState, petName?: string): string {
  return `${petName ? `${petName}'s food bowl` : "Food bowl"}: ${BOWL_DESCRIPTIONS[state]}`;
}

/** Accessible names for the keepsakes when no link label is given. */
export const KEEPSAKE_LABELS: Record<Keepsake, string> = {
  medal: "Recovery medal",
  star: "Care streak star",
  cup: "Two-recovery cup",
};

// Flat bands from the top of the window down, then the sun or moon.
const SKIES: Record<Sky, { bands: [string, string, string, string] }> = {
  morning: {
    bands: [
      "fill-sky-morning-1",
      "fill-sky-morning-2",
      "fill-sky-morning-3",
      "fill-sky-morning-4",
    ],
  },
  golden: {
    bands: [
      "fill-sky-golden-1",
      "fill-sky-golden-2",
      "fill-sky-golden-3",
      "fill-sky-golden-4",
    ],
  },
  night: {
    bands: [
      "fill-sky-night-1",
      "fill-sky-night-2",
      "fill-sky-night-3",
      "fill-sky-night-4",
    ],
  },
};

/**
 * Flat ambient light cast across the room wall and floor, following Manila
 * time. Uses flat token fills and geometric light shafts—no gradients or blur.
 */
export function RoomAmbientLight({
  lighting,
  className,
}: {
  lighting: RoomLighting;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 1000 700"
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
      data-room-lighting={lighting}
      className={cn(
        "pointer-events-none absolute inset-0 size-full",
        className,
      )}
    >
      {lighting === "morning" && (
        <>
          <rect
            width="1000"
            height="700"
            className="fill-sky-morning-4"
            opacity="0.16"
          />
          <polygon
            points="90,190 380,190 660,700 220,700"
            className="fill-sun"
            opacity="0.34"
          />
        </>
      )}
      {lighting === "midday" && (
        <>
          <rect
            width="1000"
            height="700"
            className="fill-white"
            opacity="0.14"
          />
          <polygon
            points="100,190 390,190 470,700 130,700"
            className="fill-sun"
            opacity="0.28"
          />
        </>
      )}
      {lighting === "golden" && (
        <>
          <rect
            width="1000"
            height="700"
            className="fill-sky-golden-2"
            opacity="0.18"
          />
          <polygon
            points="85,195 385,195 820,700 320,700"
            className="fill-mango"
            opacity="0.16"
          />
          <polygon
            points="120,220 350,220 680,700 360,700"
            className="fill-sun"
            opacity="0.24"
          />
        </>
      )}
      {lighting === "evening" && (
        <>
          <rect
            width="1000"
            height="700"
            className="fill-sky-night-2"
            opacity="0.18"
          />
          <polygon
            points="90,195 380,195 620,700 210,700"
            className="fill-sun"
            opacity="0.15"
          />
        </>
      )}
    </svg>
  );
}

/**
 * The capiz window: Manila's sky in flat bands for the time of day, with
 * sari-sari rooftops and a mango tree, behind the window's grid of panes.
 */
export function CapizWindow({
  sky,
  className,
}: {
  sky: Sky;
  className?: string;
}) {
  const clipId = useId();
  const [b1, b2, b3, b4] = SKIES[sky].bands;
  const night = sky === "night";
  return (
    <svg
      viewBox="0 0 200 226"
      aria-hidden
      focusable="false"
      className={className}
      data-sky={sky}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="10" y="10" width="180" height="200" rx="10" />
        </clipPath>
      </defs>
      <rect width="200" height="220" rx="16" className="fill-wood" />
      <g clipPath={`url(#${clipId})`}>
        <rect x="10" y="10" width="180" height="60" className={b1} />
        <rect x="10" y="70" width="180" height="45" className={b2} />
        <rect x="10" y="115" width="180" height="40" className={b3} />
        <rect x="10" y="155" width="180" height="60" className={b4} />
        {sky === "morning" && (
          <circle cx="150" cy="52" r="18" className="fill-mango" />
        )}
        {sky === "golden" && (
          <circle cx="132" cy="132" r="24" className="fill-sun" />
        )}
        {night && (
          <>
            <circle cx="140" cy="48" r="14" className="fill-sun" />
            <g className="fill-white">
              <circle cx="40" cy="30" r="1.6" />
              <circle cx="88" cy="52" r="1.2" />
              <circle cx="168" cy="96" r="1.4" />
              <circle cx="112" cy="24" r="1.1" />
              <circle cx="64" cy="98" r="1.3" />
            </g>
          </>
        )}
        <path
          d="M10 182 h40 v-14 l14 -10 l14 10 v14 h22 v-22 h26 v22 h18 v-12 l12 -8 l12 8 v12 h22 v40 h-180 z"
          className={night ? "fill-rooftop-night" : "fill-rooftop"}
        />
        <circle
          cx="40"
          cy="148"
          r="26"
          className={night ? "fill-tree-night" : "fill-leaf"}
        />
        <circle
          cx="64"
          cy="160"
          r="20"
          className={night ? "fill-tree-night-dark" : "fill-leaf-dark"}
        />
        <rect x="44" y="160" width="7" height="40" className="fill-trunk" />
        {/* The capiz panes: a fine grid over the glass. */}
        <g
          className="stroke-white"
          strokeOpacity={night ? 0.12 : 0.22}
          strokeWidth="1"
        >
          <path d="M10 30 H190 M10 50 H190 M10 90 H190 M10 110 H190 M10 130 H190 M10 170 H190 M10 190 H190" />
          <path d="M30 10 V210 M50 10 V210 M90 10 V210 M110 10 V210 M150 10 V210 M170 10 V210" />
        </g>
      </g>
      <path
        d="M70 10 V210 M130 10 V210 M10 76 H190 M10 143 H190"
        className="stroke-wood"
        strokeWidth="6"
      />
      <rect
        x="-4"
        y="212"
        width="208"
        height="12"
        rx="6"
        className="fill-wood-dark"
      />
    </svg>
  );
}

/**
 * A polaroid on the wall: shows the pet's profile photo when available
 * (falling back gracefully to a little coat-colored portrait if there is
 * no photo or the link fails), with a Fredoka caption.
 */
export function WallPolaroid({
  coat,
  caption,
  photoUrl,
  scene = "hill",
  decorative = true,
  className,
}: {
  coat: string;
  caption: string;
  /** Profile photo URL ONLY (never a check or wound photo). */
  photoUrl?: string | null;
  /**
   * "hill" outdoors on a sunny day; "sky" in front of a pale sky;
   * "portrait" a close photo of the pet's face, the kind an owner adds.
   */
  scene?: "hill" | "sky" | "portrait";
  /** True when the polaroid sits inside the decorative layer. */
  decorative?: boolean;
  className?: string;
}) {
  // The link that failed, not a flag, so a new signed link gets its own try.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPhoto = Boolean(photoUrl) && failedUrl !== photoUrl;

  // The pet's coat is data, not a design color, so it comes in as a style.
  const coatStyle: CSSProperties = { fill: coat };
  return (
    <div
      aria-hidden={decorative ? true : undefined}
      data-frame-photo={showPhoto ? "profile" : "illustration"}
      className={cn(
        "bg-card px-[7px] pt-[7px] pb-2.5 shadow-polaroid",
        className,
      )}
    >
      {showPhoto ? (
        // Signed Supabase storage URLs expire, so keep a plain <img>.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl ?? undefined}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className="block aspect-[82/70] w-full object-cover"
          onError={() => setFailedUrl(photoUrl ?? null)}
          ref={(image) => {
            if (image?.complete && image.naturalWidth === 0) {
              setFailedUrl(photoUrl ?? null);
            }
          }}
        />
      ) : (
        <svg
          viewBox="0 0 82 70"
          aria-hidden
          focusable="false"
          className="block w-full"
        >
          {scene === "hill" ? (
            <>
              <rect width="82" height="70" className="fill-photo-sky" />
              <circle cx="58" cy="22" r="10" className="fill-photo-sun" />
              <path
                d="M0 54 Q22 40 44 52 T82 48 V70 H0 Z"
                className="fill-leaf-light"
              />
              <circle cx="30" cy="46" r="9" style={coatStyle} />
              <ellipse
                cx="25"
                cy="48"
                rx="4.5"
                ry="3.5"
                className="fill-muzzle"
              />
            </>
          ) : scene === "sky" ? (
            <>
              <rect width="82" height="70" className="fill-sky-morning-2" />
              <path d="M0 50 H82 V70 H0 Z" className="fill-floor" />
              <circle cx="42" cy="44" r="10" style={coatStyle} />
              <ellipse cx="37" cy="46" rx="4" ry="3" className="fill-muzzle" />
            </>
          ) : (
            <>
              <rect width="82" height="70" className="fill-sky-morning-2" />
              <path
                d="M0 52 Q26 43 52 52 T82 49 V70 H0 Z"
                className="fill-leaf-light"
              />
              <path d="M48 26 q8 -2 10 8 q-6 4 -10 -2 z" style={coatStyle} />
              <path
                d="M48 26 q8 -2 10 8 q-6 4 -10 -2 z"
                className="fill-ink"
                opacity="0.25"
              />
              <circle cx="41" cy="38" r="15" style={coatStyle} />
              <ellipse
                cx="32"
                cy="42"
                rx="7"
                ry="5.5"
                className="fill-muzzle"
              />
              <circle cx="39" cy="35" r="2.3" className="fill-ink" />
            </>
          )}
        </svg>
      )}
      <p className="mt-1 text-center font-heading text-xs font-semibold whitespace-nowrap text-muted md:text-[clamp(12px,2cqw,13px)]">
        {caption}
      </p>
    </div>
  );
}

/** Flat SVG food bowl showing full, half, or untouched eating state. */
function FoodBowlGraphic({ state }: { state: BowlState }) {
  return (
    <svg
      viewBox="0 0 88 54"
      aria-hidden
      focusable="false"
      data-bowl={state}
      className="block w-full"
    >
      {/* Ground shadow on the wooden floor. */}
      <ellipse
        cx="44"
        cy="47"
        rx="37"
        ry="6.5"
        className="fill-mat-shadow"
        opacity="0.6"
      />
      {/* Kibble mound rising above the rim when eating normally. */}
      {state === "full" && (
        <g data-bowl-fill="full">
          <ellipse cx="44" cy="18" rx="25" ry="9" className="fill-wood" />
          <circle cx="33" cy="16" r="5.5" className="fill-wood-dark" />
          <circle cx="45" cy="13" r="6" className="fill-wood" />
          <circle cx="55" cy="16" r="5" className="fill-wood-dark" />
          <circle cx="41" cy="14" r="2.2" className="fill-banig" />
          <circle cx="51" cy="15" r="1.8" className="fill-banig" />
        </g>
      )}
      {/* Bowl opening. */}
      <ellipse cx="44" cy="21" rx="28" ry="8" className="fill-sky-ink" />
      {/* Half-level kibble sitting partway inside the rim. */}
      {state === "half" && (
        <g data-bowl-fill="half">
          <ellipse cx="44" cy="22" rx="21" ry="5.5" className="fill-wood" />
          <circle cx="38" cy="21" r="3" className="fill-wood-dark" />
          <circle cx="49" cy="21.5" r="2.8" className="fill-banig" />
        </g>
      )}
      {/* Untouched flat surface inside the rim. */}
      {state === "untouched" && (
        <g data-bowl-fill="untouched">
          <ellipse cx="44" cy="22.5" rx="22" ry="5.5" className="fill-planks" />
          <rect
            x="33"
            y="21"
            width="22"
            height="3"
            rx="1.5"
            className="fill-banig-shade"
          />
        </g>
      )}
      {/* Ceramic bowl body: flat fills in sky tones, solid lower shade. */}
      <path
        d="M15 21 L10 43 C10 47 24 50 44 50 C64 50 78 47 78 43 L73 21 C73 26 60 29 44 29 C28 29 15 26 15 21 Z"
        className="fill-sky"
      />
      <path
        d="M12 36 L10 43 C10 47 24 50 44 50 C64 50 78 47 78 43 L76 36 C76 41 62 44 44 44 C26 44 12 41 12 36 Z"
        className="fill-sky-edge"
      />
      {/* Top-left rim highlight. */}
      <ellipse
        cx="26"
        cy="33"
        rx="4"
        ry="2"
        className="fill-sky-tint"
        opacity="0.7"
      />
      {/* Small emblem on the front of the dish. */}
      <circle
        cx="44"
        cy="37.5"
        r="3.2"
        className={
          state === "full"
            ? "fill-mango"
            : state === "half"
              ? "fill-sky-tint"
              : "fill-snow"
        }
      />
    </svg>
  );
}

/**
 * The pet's food bowl on the living-room floor. When given `href` or `onTap`,
 * renders as an accessible link or button outside the decorative layer.
 */
export function FoodBowl({
  state,
  petName,
  href,
  onTap,
  className,
}: {
  state: BowlState;
  petName?: string;
  href?: string;
  onTap?: () => void;
  className?: string;
}) {
  const label = bowlLabel(state, petName);

  if (href) {
    return (
      <Link
        href={href}
        aria-label={label}
        data-room-bowl={state}
        className={cn("block press rounded-2xl p-1", FOCUS_RING, className)}
      >
        <FoodBowlGraphic state={state} />
      </Link>
    );
  }

  if (onTap) {
    return (
      <button
        type="button"
        onClick={onTap}
        aria-label={label}
        data-room-bowl={state}
        className={cn(
          "block press cursor-pointer rounded-2xl p-1",
          FOCUS_RING,
          className,
        )}
      >
        <FoodBowlGraphic state={state} />
      </button>
    );
  }

  return (
    <div aria-hidden data-room-bowl={state} className={className}>
      <FoodBowlGraphic state={state} />
    </div>
  );
}

/** Flat SVG icon for an individual earned keepsake on the wall shelf. */
export function KeepsakeGraphic({ kind }: { kind: Keepsake }) {
  if (kind === "medal") {
    return (
      <svg
        viewBox="0 0 36 42"
        aria-hidden
        focusable="false"
        data-keepsake="medal"
        className="block size-full"
      >
        <path d="M10 3 H17 L20 18 H14 Z" className="fill-ube" />
        <path d="M26 3 H19 L16 18 H22 Z" className="fill-ube-edge" />
        <circle cx="18" cy="27" r="11" className="fill-mango-edge" />
        <circle cx="18" cy="26" r="10" className="fill-mango" />
        <circle cx="15" cy="23" r="3" className="fill-sun" />
      </svg>
    );
  }
  if (kind === "star") {
    return (
      <svg
        viewBox="0 0 36 42"
        aria-hidden
        focusable="false"
        data-keepsake="star"
        className="block size-full"
      >
        <path
          d="M18 7 L21.7 15.2 L30.6 16.2 L23.8 22.3 L25.7 31.1 L18 26.6 L10.3 31.1 L12.2 22.3 L5.4 16.2 L14.3 15.2 Z"
          className="fill-mango-edge"
          transform="translate(0 1.5)"
        />
        <path
          d="M18 7 L21.7 15.2 L30.6 16.2 L23.8 22.3 L25.7 31.1 L18 26.6 L10.3 31.1 L12.2 22.3 L5.4 16.2 L14.3 15.2 Z"
          className="fill-mango"
        />
        <circle cx="16" cy="17.5" r="2.2" className="fill-sun" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 36 42"
      aria-hidden
      focusable="false"
      data-keepsake="cup"
      className="block size-full"
    >
      {/* Cup handles */}
      <path
        d="M9 11 C4 11 4 21 10 21"
        fill="none"
        className="stroke-mango-edge"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M27 11 C32 11 32 21 26 21"
        fill="none"
        className="stroke-mango-edge"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Cup bowl */}
      <path
        d="M9 8 H27 V18 C27 23.5 23 27 18 27 C13 27 9 23.5 9 18 Z"
        className="fill-mango"
      />
      <rect
        x="13"
        y="11"
        width="3.5"
        height="9"
        rx="1.75"
        className="fill-sun"
      />
      {/* Stem and wooden base */}
      <rect x="15.5" y="26" width="5" height="7" className="fill-mango-edge" />
      <rect
        x="11"
        y="32"
        width="14"
        height="5"
        rx="2.5"
        className="fill-wood-dark"
      />
    </svg>
  );
}

/**
 * Floating wooden shelf on the living-room wall displaying the pet's earned
 * keepsakes (`medal`, `star`, `cup`). Renders nothing until at least one is
 * earned. Interactive items render outside `aria-hidden`.
 */
export function KeepsakeShelf({
  keepsakes,
  links,
  onKeepsakeTap,
  className,
}: {
  keepsakes: readonly string[];
  links?: KeepsakeLinks;
  onKeepsakeTap?: (keepsake: Keepsake) => void;
  className?: string;
}) {
  const unique = KEEPSAKES.filter((kind) => keepsakes.includes(kind));
  if (unique.length === 0) return null;

  const interactive = Boolean(links || onKeepsakeTap);

  return (
    <div
      aria-hidden={interactive ? undefined : true}
      data-keepsake-shelf
      className={cn("flex flex-col items-center", className)}
    >
      <div className="flex items-end justify-center gap-1.5 px-2">
        {unique.map((kind) => {
          const link = links?.[kind];
          const label = link?.label ?? KEEPSAKE_LABELS[kind];
          if (link?.href) {
            return (
              <Link
                key={kind}
                href={link.href}
                aria-label={label}
                className={cn(
                  "block w-[6.5cqw] max-w-[36px] min-w-[24px] press rounded-xl p-0.5",
                  FOCUS_RING,
                )}
              >
                <KeepsakeGraphic kind={kind} />
              </Link>
            );
          }
          if (onKeepsakeTap) {
            return (
              <button
                key={kind}
                type="button"
                onClick={() => onKeepsakeTap(kind)}
                aria-label={label}
                className={cn(
                  "block w-[6.5cqw] max-w-[36px] min-w-[24px] press cursor-pointer rounded-xl p-0.5",
                  FOCUS_RING,
                )}
              >
                <KeepsakeGraphic kind={kind} />
              </button>
            );
          }
          return (
            <span
              key={kind}
              className="block w-[6.5cqw] max-w-[36px] min-w-[24px]"
            >
              <KeepsakeGraphic kind={kind} />
            </span>
          );
        })}
      </div>
      {/* Wooden shelf plank sitting right under the keepsakes. */}
      <svg
        viewBox="0 0 140 16"
        aria-hidden
        focusable="false"
        className="-mt-0.5 block w-full"
      >
        <rect
          x="6"
          y="10"
          width="128"
          height="5"
          rx="2.5"
          className="fill-mat-shadow"
          opacity="0.45"
        />
        <rect
          x="0"
          y="0"
          width="140"
          height="9"
          rx="4.5"
          className="fill-wood"
        />
        <rect
          x="0"
          y="6"
          width="140"
          height="5"
          rx="2.5"
          className="fill-wood-dark"
        />
      </svg>
    </div>
  );
}

/** A potted plant in the corner of the room. */
export function Plant({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 62 98"
      aria-hidden
      focusable="false"
      className={className}
    >
      <path
        d="M31 60 C10 50 6 30 14 18 C22 32 28 44 31 60 Z"
        className="fill-leaf-mid"
      />
      <path
        d="M31 60 C52 48 58 28 48 14 C40 30 34 44 31 60 Z"
        className="fill-leaf"
      />
      <path
        d="M31 60 C26 40 28 18 34 4 C40 20 38 42 31 60 Z"
        className="fill-leaf-light"
      />
      <path d="M14 62 H48 L44 96 H18 Z" className="fill-pot" />
      <rect
        x="11"
        y="58"
        width="40"
        height="9"
        rx="4.5"
        className="fill-pot-rim"
      />
    </svg>
  );
}

/** The wooden floor, with a few plank joints. */
export function Floor({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 900 210"
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
      className={cn("bg-floor", className)}
    >
      <g
        className="stroke-planks"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      >
        <path
          d="M0 50 H900 M0 110 H900 M0 170 H900"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M200 0 V50 M560 50 V110 M120 110 V170 M700 170 V210 M420 0 V50"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}

/** The banig: a woven mat in a diagonal weave, where the pet stands. */
export function BanigMat({ className }: { className?: string }) {
  const patternId = useId();
  return (
    <svg
      viewBox="0 0 390 80"
      aria-hidden
      focusable="false"
      className={className}
    >
      <defs>
        <pattern
          id={patternId}
          width="14"
          height="14"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="14" height="14" className="fill-banig" />
          <rect width="7" height="14" className="fill-banig-shade" />
          <rect
            width="14"
            height="2"
            className="fill-banig-weave"
            opacity="0.5"
          />
        </pattern>
      </defs>
      <ellipse
        cx="195"
        cy="42"
        rx="190"
        ry="36"
        className="fill-mat-shadow"
        opacity="0.5"
      />
      <ellipse cx="195" cy="38" rx="186" ry="34" fill={`url(#${patternId})`} />
      <ellipse
        cx="195"
        cy="38"
        rx="186"
        ry="34"
        fill="none"
        className="stroke-banig-rim"
        strokeWidth="5"
      />
    </svg>
  );
}

export interface RoomDecorProps {
  sky: Sky;
  /** Four-part Manila-time ambient light; derived from `sky` when omitted. */
  lighting?: RoomLighting;
  /** Layout geometry matching Home's stage or Galing!'s celebration room. */
  variant?: "home" | "galing";
  /** Pet coat color for the fallback wall portrait. */
  coat: string;
  /** Pet name for polaroid caption and accessible labels. */
  petName: string;
  /** Profile photo URL ONLY (never a wound or check photo). */
  profilePhotoUrl?: string | null;
  /** When set, renders the wall portrait as a labelled link outside aria-hidden. */
  photoHref?: string;
  /** Optional control tucked beneath the wall frame (e.g. Compare with photo). */
  photoAction?: ReactNode;
  /** Food bowl level driven by today's daily check or latest check-in. */
  bowl?: BowlState | null;
  /** Destination when tapping the food bowl. */
  bowlHref?: string;
  /** Optional handler when tapping the food bowl. */
  onBowlTap?: () => void;
  /** Earned keepsakes to display on the wall shelf. */
  keepsakes?: readonly string[];
  /** Destinations per keepsake so tapping one opens that recovery's recap/plan. */
  keepsakeLinks?: KeepsakeLinks;
  /** Optional handler when tapping a keepsake. */
  onKeepsakeTap?: (keepsake: Keepsake) => void;
}

const LAYOUT = {
  home: {
    window:
      "absolute top-[24cqw] left-[8cqw] w-[30cqw] max-w-[260px] md:top-[max(6rem,15cqw)] md:w-[20cqw] xl:w-[34cqw]",
    polaroidWrap:
      "absolute top-[27cqw] right-[9cqw] flex flex-col items-end gap-1.5 md:top-[max(7rem,17cqw)]",
    polaroid:
      "w-[17cqw] max-w-[130px] rotate-[5deg] md:w-[13cqw] xl:w-[17cqw] [&_p]:text-[clamp(12px,2.2cqw,14px)]",
    shelf:
      "absolute top-[24cqw] left-[44cqw] w-[24cqw] max-w-[152px] md:top-[max(6.25rem,15.5cqw)] md:left-[38cqw] md:w-[20cqw] xl:left-[45cqw] xl:w-[23cqw]",
    bowl: "absolute bottom-[14cqw] left-[6cqw] w-[16cqw] max-w-[100px] md:bottom-[9cqw] md:left-[9cqw] md:w-[11cqw] xl:bottom-[14cqw] xl:left-[7cqw] xl:w-[15cqw]",
    plant:
      "absolute right-[5cqw] bottom-[21cqw] w-[11cqw] max-w-[84px] md:bottom-[15cqw] md:w-[8cqw] xl:bottom-[21cqw] xl:w-[11cqw]",
    floor:
      "absolute inset-x-0 bottom-0 h-[26cqw] w-full md:h-[19cqw] xl:h-[26cqw]",
    mat: "absolute bottom-[4cqw] left-1/2 w-[70cqw] max-w-[540px] -translate-x-1/2 md:bottom-[3cqw] md:w-[52cqw] xl:bottom-[4cqw] xl:w-[70cqw]",
  },
  galing: {
    window:
      "absolute top-[34cqw] left-[7cqw] w-[30cqw] max-w-[220px] md:top-[17cqw] md:left-[9cqw] md:w-[15cqw]",
    polaroidWrap:
      "absolute top-[30cqw] right-[9cqw] flex flex-col items-end gap-1.5 md:top-[12cqw]",
    polaroid:
      "w-[17cqw] max-w-[120px] rotate-[5deg] md:w-[13cqw] [&_p]:text-[clamp(12px,2.2cqw,14px)]",
    shelf:
      "absolute top-[30cqw] left-[42cqw] w-[24cqw] max-w-[144px] md:top-[14cqw] md:left-[34cqw] md:w-[18cqw]",
    bowl: "absolute bottom-[14cqw] left-[6cqw] w-[15cqw] max-w-[92px] md:bottom-[9cqw] md:left-[9cqw] md:w-[10cqw]",
    plant:
      "absolute right-[5cqw] bottom-[21cqw] w-[11cqw] max-w-[84px] md:bottom-[15cqw] md:w-[8cqw]",
    floor: "absolute inset-x-0 bottom-0 h-[26cqw] w-full md:h-[19cqw]",
    mat: "absolute bottom-[4cqw] left-1/2 w-[70cqw] max-w-[540px] -translate-x-1/2 md:bottom-[3cqw] md:w-[52cqw]",
  },
} as const;

/**
 * Shared living-room backdrop and objects used by both Home's `PetStage`
 * and Galing!'s celebration room. Keeps purely decorative pieces inside an
 * `aria-hidden` layer and promotes interactive pieces (framed portrait link,
 * keepsake shelf links, food bowl) onto an accessible layer above it.
 * Steps aside completely in emergency mode.
 */
export function RoomDecor({
  sky,
  lighting,
  variant = "home",
  coat,
  petName,
  profilePhotoUrl,
  photoHref,
  photoAction,
  bowl,
  bowlHref,
  onBowlTap,
  keepsakes = [],
  keepsakeLinks,
  onKeepsakeTap,
}: RoomDecorProps) {
  const rules = MOOD_RULES[useScreenMood()];
  if (!rules.avatar) return null;

  const resolvedLighting = lighting ?? roomLightingFromSky(sky);
  const pos = LAYOUT[variant];
  const earned = keepsakes.filter(isKeepsake);
  const interactiveKeepsakes = Boolean(keepsakeLinks || onKeepsakeTap);
  const interactiveBowl = Boolean(bowl && (bowlHref || onBowlTap));
  const interactiveFrame = Boolean(photoHref || photoAction);

  return (
    <>
      {/* Decorative room backdrop: ambient light, window, floor, mat, plant,
          and any non-interactive room objects. */}
      <div
        aria-hidden
        data-room-decor={variant}
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <Floor className={pos.floor} />
        <RoomAmbientLight lighting={resolvedLighting} />
        <CapizWindow sky={sky} className={pos.window} />
        {!interactiveFrame && (
          <div className={pos.polaroidWrap}>
            <WallPolaroid
              coat={coat}
              caption={petName}
              photoUrl={profilePhotoUrl}
              scene="portrait"
              className={pos.polaroid}
            />
          </div>
        )}
        {earned.length > 0 && !interactiveKeepsakes && (
          <KeepsakeShelf keepsakes={earned} className={pos.shelf} />
        )}
        <Plant className={pos.plant} />
        <BanigMat className={pos.mat} />
        {bowl && !interactiveBowl && (
          <FoodBowl state={bowl} petName={petName} className={pos.bowl} />
        )}
      </div>

      {/* Interactive room objects outside aria-hidden so keyboard and screen
          readers reach the framed portrait, earned keepsakes, and food bowl. */}
      {(interactiveFrame ||
        (earned.length > 0 && interactiveKeepsakes) ||
        interactiveBowl) && (
        <div className="pointer-events-none absolute inset-0 z-[5]">
          {interactiveFrame && (
            <div className={cn(pos.polaroidWrap, "pointer-events-auto")}>
              {photoHref ? (
                <Link
                  href={photoHref}
                  aria-label={`${petName}'s photo — edit look`}
                  className={cn(
                    "block rounded-sm transition-transform duration-150 ease-[var(--ease-out-strong)] hover:-translate-y-0.5 reduce-motion:transition-none reduce-motion:hover:translate-y-0",
                    FOCUS_RING,
                  )}
                >
                  <WallPolaroid
                    coat={coat}
                    caption={petName}
                    photoUrl={profilePhotoUrl}
                    scene="portrait"
                    decorative={false}
                    className={pos.polaroid}
                  />
                </Link>
              ) : (
                <WallPolaroid
                  coat={coat}
                  caption={petName}
                  photoUrl={profilePhotoUrl}
                  scene="portrait"
                  decorative={false}
                  className={pos.polaroid}
                />
              )}
              {photoAction}
            </div>
          )}

          {earned.length > 0 && interactiveKeepsakes && (
            <KeepsakeShelf
              keepsakes={earned}
              links={keepsakeLinks}
              onKeepsakeTap={onKeepsakeTap}
              className={cn(pos.shelf, "pointer-events-auto")}
            />
          )}

          {bowl && interactiveBowl && (
            <FoodBowl
              state={bowl}
              petName={petName}
              href={bowlHref}
              onTap={onBowlTap}
              className={cn(pos.bowl, "pointer-events-auto")}
            />
          )}
        </div>
      )}
    </>
  );
}
