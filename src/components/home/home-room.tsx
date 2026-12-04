"use client";

import { Columns2 } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";

import type { Sky } from "@/lib/format/time-of-day";
import { KEEPSAKES, type Keepsake } from "@/lib/recovery/keepsakes";
import { cn } from "@/lib/utils";

import {
  KEEPSAKE_LABELS,
  KeepsakeGraphic,
  bowlLabel,
  type BowlState,
  type KeepsakeLinks,
} from "./room-art";

/*
 * Home's room, drawn for a stage with no frame: the wall and floor run to
 * the screen's edges, and only pieces that do something stay. The capiz
 * window shows the time of day and holds earned keepsakes on its sill,
 * the pet's real photo on the wall opens the comparison, the enamel bowl
 * shows how the pet is eating, and the banig is where it stands. Every
 * piece is drawn the way the pet is: flat fills, a darker underside
 * instead of an outline, no gradients. Colours are tokens, plus the
 * room's light (`--room-*`, set by `data-room-light` in globals.css).
 */

const FOCUS_RING =
  "outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ube";

/*
 * Where each piece sits. The room is a size container, so pieces on the
 * wall are placed from the floor up (cqh) and keep their distance from
 * it at any height. Below 1280px a 28px canvas sheet edge covers the
 * room's foot, so floor pieces sit 1.75rem higher there.
 */
const PLACE = {
  floor: "absolute inset-x-0 bottom-0 h-[34cqh] md:h-[32cqh] xl:h-[35cqh]",
  window:
    "absolute bottom-[41cqh] left-[7cqw] w-[42cqw] max-w-[340px] md:bottom-[40cqh] md:left-[9cqw] md:w-[26cqw] xl:bottom-[49cqh] xl:w-[38cqw]",
  polaroid:
    "absolute right-[9cqw] bottom-[42cqh] w-[25cqw] max-w-[170px] md:right-[11cqw] md:bottom-[41cqh] md:w-[15cqw] xl:bottom-[51cqh] xl:w-[19cqw]",
  bowl: "absolute bottom-[calc(1.75rem+9cqh)] left-[5cqw] w-[19cqw] max-w-[120px] md:left-[10cqw] md:w-[11cqw] xl:bottom-[14cqh] xl:left-[9cqw] xl:w-[14cqw]",
  mat: "absolute bottom-[calc(1.75rem+1cqh)] left-1/2 w-[84cqw] max-w-[640px] -translate-x-1/2 md:w-[54cqw] xl:bottom-[3cqh] xl:w-[62cqw]",
} as const;

// The capiz panel: 5 x 7 shell squares in a thin wood lattice.
const PANE_TONES = ["fill-capiz", "fill-capiz-rose", "fill-capiz-lilac"];
const PANES = Array.from({ length: 35 }, (_, index) => {
  const row = Math.floor(index / 5);
  const column = index % 5;
  return {
    x: Math.round((101.2 + column * 17.56) * 100) / 100,
    y: Math.round((13.2 + row * 18.26) * 100) / 100,
    tone: PANE_TONES[(row * 2 + column * 3) % 3],
  };
});

/** A four-point sparkle: a star in the night sky. */
function sparkle(x: number, y: number, size: number) {
  return `M${x} ${y - size}Q${x} ${y} ${x + size} ${y}Q${x} ${y} ${x} ${y + size}Q${x} ${y} ${x - size} ${y}Q${x} ${y} ${x} ${y - size}Z`;
}

const SKY_FILL: Record<Sky, string> = {
  morning: "fill-sky-morning-1",
  golden: "fill-sky-golden-2",
  night: "fill-sky-night-1",
};

/**
 * The capiz window, half open: the sky for the time of day and a mango
 * tree on the left, the sliding shell panel on the right, and a sill.
 */
function CapizSlider({ sky }: { sky: Sky }) {
  const clipId = useId();
  const night = sky === "night";
  return (
    <svg
      viewBox="-12 0 224 176"
      aria-hidden
      focusable="false"
      data-sky={sky}
      className="block w-full"
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="12" y="12" width="176" height="128" rx="4" />
        </clipPath>
      </defs>
      {/* The sill's shadow on the wall, then the frame on its darker edge. */}
      <rect
        x="-6"
        y="160"
        width="212"
        height="8"
        rx="3"
        className="fill-(--room-shade)"
      />
      <rect width="200" height="158" rx="10" className="fill-wood-dark" />
      <rect width="200" height="151" rx="10" className="fill-wood" />
      <g clipPath={`url(#${clipId})`}>
        <rect
          x="12"
          y="12"
          width="176"
          height="128"
          className={SKY_FILL[sky]}
        />
        {sky === "morning" && (
          <g className="fill-white">
            <circle cx="48" cy="52" r="11" />
            <circle cx="62" cy="46" r="14" />
            <circle cx="77" cy="53" r="9" />
            <rect x="40" y="52" width="44" height="10" rx="5" />
          </g>
        )}
        {sky === "golden" && (
          <circle cx="60" cy="86" r="15" className="fill-sun" />
        )}
        {night && (
          <>
            <circle cx="54" cy="44" r="12" className="fill-sun" />
            <circle cx="60" cy="39" r="11" className={SKY_FILL.night} />
            <g className="fill-sun">
              <path d={sparkle(86, 30, 4)} />
              <path d={sparkle(30, 68, 3)} />
              <path d={sparkle(76, 76, 2.5)} />
              <path d={sparkle(34, 28, 2.5)} />
            </g>
          </>
        )}
        <circle
          cx="40"
          cy="150"
          r="34"
          className={night ? "fill-tree-dusk-dark" : "fill-leaf"}
        />
        <circle
          cx="20"
          cy="128"
          r="22"
          className={night ? "fill-tree-dusk" : "fill-leaf-light"}
        />
        <circle
          cx="46"
          cy="138"
          r="24"
          className={night ? "fill-tree-dusk" : "fill-leaf-light"}
        />
        <circle
          cx="80"
          cy="152"
          r="20"
          className={night ? "fill-tree-dusk-dark" : "fill-leaf"}
        />
      </g>
      <rect
        x="99"
        y="11"
        width="90"
        height="130"
        rx="2"
        className="fill-wood-dark"
      />
      {PANES.map(({ x, y, tone }) => (
        <g key={`${x}-${y}`}>
          <rect
            x={x}
            y={y}
            width="15.36"
            height="16.06"
            rx="2"
            className={tone}
          />
          {/* The shell's sheen. */}
          <path
            d={`M${x + 3} ${y + 9}Q${x + 3} ${y + 3} ${x + 9} ${y + 3}`}
            fill="none"
            className="stroke-white"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
      ))}
      {night && (
        // After dark the shells take the room's dusk.
        <rect
          x="99"
          y="11"
          width="90"
          height="130"
          className="fill-(--room-shade)"
          opacity="0.5"
        />
      )}
      <rect
        x="-12"
        y="146"
        width="224"
        height="16"
        rx="5"
        className="fill-wood-dark"
      />
      <rect
        x="-12"
        y="146"
        width="224"
        height="11"
        rx="5"
        className="fill-wood"
      />
    </svg>
  );
}

/**
 * Earned keepsakes standing on the window sill, each a link to the
 * recovery it was earned in (or a button, or decoration).
 */
function SillKeepsakes({
  keepsakes,
  links,
  onKeepsakeTap,
}: {
  keepsakes: readonly Keepsake[];
  links?: KeepsakeLinks;
  onKeepsakeTap?: (keepsake: Keepsake) => void;
}) {
  return (
    <div
      data-keepsake-shelf
      className="absolute inset-x-[6%] bottom-[16%] flex items-end justify-end gap-[3%]"
    >
      {keepsakes.map((kind) => {
        const link = links?.[kind];
        const label = link?.label ?? KEEPSAKE_LABELS[kind];
        const size = "block w-[15%] min-w-[24px]";
        if (link?.href) {
          return (
            <Link
              key={kind}
              href={link.href}
              aria-label={label}
              className={cn(
                size,
                "pointer-events-auto press rounded-lg",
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
                size,
                "pointer-events-auto press cursor-pointer rounded-lg",
                FOCUS_RING,
              )}
            >
              <KeepsakeGraphic kind={kind} />
            </button>
          );
        }
        return (
          <span key={kind} aria-hidden className={size}>
            <KeepsakeGraphic kind={kind} />
          </span>
        );
      })}
    </div>
  );
}

/**
 * The pet's real photo, taped to the wall. It is the button that opens
 * the photo comparison. If the photo's link fails, it comes down rather
 * than show a broken picture.
 */
function RoomPolaroid({
  photoUrl,
  petName,
  expanded,
  controls,
  onToggle,
  className,
}: {
  photoUrl: string;
  petName: string;
  expanded: boolean;
  controls?: string;
  onToggle: () => void;
  className?: string;
}) {
  // The link that failed, not a flag, so a new signed link gets its own try.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (failedUrl === photoUrl) return null;

  return (
    <div
      data-room-photo
      className={cn(
        "-rotate-4 transition-[translate] duration-150 ease-out-strong pointer-fine:hover:-translate-y-1 reduce-motion:transition-none",
        className,
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-label={`Compare ${petName} with photo`}
        aria-expanded={expanded}
        aria-controls={controls}
        className={cn(
          "pointer-events-auto relative block w-full press cursor-pointer text-left",
          FOCUS_RING,
        )}
      >
        {/* Its shadow on the wall: solid and offset, like the pet's. */}
        <span
          aria-hidden
          className="absolute inset-0 translate-x-[5px] translate-y-[6px] bg-(--room-shade)"
        />
        <span className="relative block bg-card px-[7%] pt-[7%]">
          <span
            aria-hidden
            className="absolute -top-2 left-1/2 h-4 w-[44%] -translate-x-1/2 rotate-3 bg-mango/60"
          />
          {/* Signed storage links expire, so keep a plain <img>. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl}
            alt=""
            decoding="async"
            draggable={false}
            className="block aspect-[1/0.92] w-full object-cover"
            onError={() => setFailedUrl(photoUrl)}
            ref={(image) => {
              if (image?.complete && image.naturalWidth === 0) {
                setFailedUrl(photoUrl);
              }
            }}
          />
          <span className="block truncate py-[7%] text-center font-heading text-[clamp(13px,3.4cqw,16px)] leading-none font-semibold text-ink">
            {petName}
          </span>
        </span>
        <span
          aria-hidden
          className="absolute -right-2.5 -bottom-2.5 grid size-7.5 rotate-4 place-items-center rounded-full bg-snow shadow-polaroid"
        >
          <Columns2 className="size-4 text-ube-ink" />
        </span>
      </button>
    </div>
  );
}

/** The enamel bowl: white with a blue rim, food heaped, half or untouched. */
function EnamelBowl({ state }: { state: BowlState }) {
  return (
    <svg
      viewBox="0 0 120 64"
      aria-hidden
      focusable="false"
      data-bowl={state}
      className="block w-full"
    >
      <ellipse cx="60" cy="57" rx="56" ry="6" className="fill-(--room-seam)" />
      <path
        d="M8 24 L19 50 Q21 55 27 55 L93 55 Q99 55 101 50 L112 24Z"
        className="fill-white"
      />
      <path
        d="M84 24 L112 24 L101 50 Q99 55 93 55 L80 55Z"
        className="fill-enamel-shade"
      />
      <path
        d="M17.5 46 L19 50 Q21 55 27 55 L93 55 Q99 55 101 50 L102.5 46Z"
        className="fill-sky-edge"
      />
      <ellipse cx="60" cy="24" rx="54" ry="9" className="fill-sky-edge" />
      <ellipse cx="60" cy="23.5" rx="48" ry="6.5" className="fill-cloud" />
      {state === "full" && (
        <g data-bowl-fill="full">
          <ellipse cx="60" cy="22" rx="38" ry="5" className="fill-wood" />
          <ellipse cx="60" cy="18.5" rx="24" ry="5" className="fill-wood" />
          <g className="fill-wood-dark">
            <circle cx="44" cy="21" r="2.4" />
            <circle cx="55" cy="16.5" r="2.4" />
            <circle cx="67" cy="17" r="2.4" />
            <circle cx="77" cy="22" r="2.2" />
            <circle cx="50" cy="24" r="2.2" />
            <circle cx="62" cy="23.5" r="2.4" />
          </g>
          <g className="fill-banig">
            <circle cx="49" cy="18" r="1.8" />
            <circle cx="61" cy="15" r="1.8" />
            <circle cx="72" cy="19" r="1.6" />
          </g>
        </g>
      )}
      {state === "half" && (
        <g data-bowl-fill="half">
          <ellipse cx="60" cy="25.5" rx="30" ry="3.5" className="fill-wood" />
          <g className="fill-wood-dark">
            <circle cx="52" cy="25" r="2.2" />
            <circle cx="64" cy="26" r="2.2" />
          </g>
          <circle cx="58" cy="24.5" r="1.6" className="fill-banig" />
        </g>
      )}
      {state === "untouched" && (
        // Served and left as it was: level with the rim, not one gap in it.
        <g data-bowl-fill="untouched">
          <ellipse cx="60" cy="23.5" rx="44" ry="5.5" className="fill-wood" />
          <g className="fill-wood-dark">
            <circle cx="40" cy="23" r="2" />
            <circle cx="52" cy="21.5" r="2" />
            <circle cx="64" cy="22" r="2" />
            <circle cx="76" cy="23.5" r="2" />
            <circle cx="58" cy="25.5" r="2" />
            <circle cx="70" cy="26" r="2" />
            <circle cx="46" cy="26" r="2" />
          </g>
        </g>
      )}
    </svg>
  );
}

/** The food bowl, as a link, a button or decoration. */
function RoomBowl({
  state,
  petName,
  href,
  onTap,
  className,
}: {
  state: BowlState;
  petName: string;
  href?: string;
  onTap?: () => void;
  className?: string;
}) {
  const label = bowlLabel(state, petName);
  const pressable = cn(
    "pointer-events-auto block press rounded-2xl",
    FOCUS_RING,
    className,
  );
  if (href) {
    return (
      <Link
        href={href}
        aria-label={label}
        data-room-bowl={state}
        className={pressable}
      >
        <EnamelBowl state={state} />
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
        className={cn(pressable, "cursor-pointer")}
      >
        <EnamelBowl state={state} />
      </button>
    );
  }
  return (
    <div aria-hidden data-room-bowl={state} className={className}>
      <EnamelBowl state={state} />
    </div>
  );
}

/** The floor: the room's own wood, a shadow along the wall and a few seams. */
function RoomFloor({ className }: { className?: string }) {
  return (
    <div className={cn("bg-(--room-floor)", className)}>
      <span className="absolute inset-x-0 top-0 h-[7px] bg-(--room-seam)" />
      <span className="absolute top-[34%] left-[8%] h-0.5 w-[38%] rounded-full bg-(--room-seam)" />
      <span className="absolute top-[22%] left-[58%] h-0.5 w-[34%] rounded-full bg-(--room-seam)" />
      <span className="absolute top-[62%] left-0 h-0.5 w-[22%] rounded-full bg-(--room-seam)" />
      <span className="absolute top-[70%] left-[70%] h-0.5 w-[30%] rounded-full bg-(--room-seam)" />
    </div>
  );
}

/** The banig the pet stands on: a woven oval with a papaya band. */
function WovenMat({ className }: { className?: string }) {
  const weaveId = useId();
  return (
    <svg
      viewBox="0 0 300 64"
      aria-hidden
      focusable="false"
      className={className}
    >
      <defs>
        <pattern
          id={weaveId}
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="scale(1 0.5) rotate(45)"
        >
          <rect width="4" height="4" className="fill-banig-shade" />
          <rect x="4" y="4" width="4" height="4" className="fill-banig-shade" />
        </pattern>
      </defs>
      <ellipse cx="150" cy="33" rx="149" ry="31" className="fill-banig-rim" />
      <ellipse cx="150" cy="31" rx="146" ry="29" className="fill-banig" />
      <ellipse
        cx="150"
        cy="31"
        rx="146"
        ry="29"
        fill={`url(#${weaveId})`}
        opacity="0.55"
      />
      <ellipse
        cx="150"
        cy="31"
        rx="126"
        ry="23"
        fill="none"
        className="stroke-papaya-edge"
        strokeWidth="3"
        opacity="0.75"
      />
      <ellipse
        cx="150"
        cy="31"
        rx="120"
        ry="21"
        fill="none"
        className="stroke-papaya-edge"
        strokeWidth="1.2"
        opacity="0.6"
      />
    </svg>
  );
}

export interface HomeRoomProps {
  /** The window's sky for the time of day. */
  sky: Sky;
  petName: string;
  /**
   * The pet's profile photo ONLY (never a check or wound photo). Without
   * one there is no photo on the wall: nothing stands in for it.
   */
  photoUrl?: string | null;
  /** Whether the photo comparison is open. */
  comparing: boolean;
  /** The comparison's id, for the photo button's `aria-controls`. */
  compareId?: string;
  onCompare: () => void;
  /** How the pet is eating; null or undefined leaves the bowl out. */
  bowl?: BowlState | null;
  bowlHref?: string;
  onBowlTap?: () => void;
  keepsakes?: readonly string[];
  keepsakeLinks?: KeepsakeLinks;
  onKeepsakeTap?: (keepsake: Keepsake) => void;
}

/**
 * Home's room behind the pet: wall and floor, the capiz window with any
 * earned keepsakes on its sill, the pet's photo, the food bowl and the
 * banig. Decoration sits in an `aria-hidden` layer under everything; the
 * photo, bowl and keepsakes are labelled controls on a layer above it,
 * under the pet. The room (`PetStage`) paints the wall and must be a size
 * container with `data-room-light` set.
 */
export function HomeRoom({
  sky,
  petName,
  photoUrl,
  comparing,
  compareId,
  onCompare,
  bowl,
  bowlHref,
  onBowlTap,
  keepsakes = [],
  keepsakeLinks,
  onKeepsakeTap,
}: HomeRoomProps) {
  const earned = KEEPSAKES.filter((kind) => keepsakes.includes(kind));
  const interactiveKeepsakes = Boolean(keepsakeLinks || onKeepsakeTap);

  return (
    <>
      <div
        aria-hidden
        data-room-decor="home"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <RoomFloor className={PLACE.floor} />
        <WovenMat className={PLACE.mat} />
      </div>

      <div className="pointer-events-none absolute inset-0 z-[5]">
        <div className={PLACE.window}>
          <CapizSlider sky={sky} />
          {earned.length > 0 && (
            <SillKeepsakes
              keepsakes={earned}
              links={interactiveKeepsakes ? keepsakeLinks : undefined}
              onKeepsakeTap={onKeepsakeTap}
            />
          )}
        </div>
        {photoUrl && (
          <RoomPolaroid
            key={photoUrl}
            photoUrl={photoUrl}
            petName={petName}
            expanded={comparing}
            controls={compareId}
            onToggle={onCompare}
            className={PLACE.polaroid}
          />
        )}
        {bowl && (
          <RoomBowl
            state={bowl}
            petName={petName}
            href={bowlHref}
            onTap={onBowlTap}
            className={PLACE.bowl}
          />
        )}
      </div>
    </>
  );
}
