import type { CSSProperties } from "react";

import type { Sky } from "@/lib/format/time-of-day";
import { cn } from "@/lib/utils";

/*
 * The living room's furniture, drawn as flat inline SVG so every color is
 * a token. One light from the top left, at most three tones an object, no
 * outlines and no gradients. All of it is decoration: the room's heading
 * names the place, and the pet carries its own label.
 */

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
        <clipPath id="room-window">
          <rect x="10" y="10" width="180" height="200" rx="10" />
        </clipPath>
      </defs>
      <rect width="200" height="220" rx="16" className="fill-wood" />
      <g clipPath="url(#room-window)">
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
 * A polaroid on the wall: a little drawing of the pet, in its own coat
 * color, with a Fredoka caption (never under 12px).
 */
export function WallPolaroid({
  coat,
  caption,
  scene = "hill",
  className,
}: {
  coat: string;
  caption: string;
  /**
   * "hill" outdoors on a sunny day; "sky" in front of a pale sky;
   * "portrait" a close photo of the pet's face, the kind an owner adds.
   */
  scene?: "hill" | "sky" | "portrait";
  className?: string;
}) {
  // The pet's coat is data, not a design color, so it comes in as a style.
  const coatStyle: CSSProperties = { fill: coat };
  return (
    <div
      aria-hidden
      className={cn(
        "bg-card px-[7px] pt-[7px] pb-2.5 shadow-polaroid",
        className,
      )}
    >
      <svg viewBox="0 0 82 70" className="block w-full">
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
            <ellipse cx="32" cy="42" rx="7" ry="5.5" className="fill-muzzle" />
            <circle cx="39" cy="35" r="2.3" className="fill-ink" />
          </>
        )}
      </svg>
      <p className="mt-1 text-center font-heading text-xs font-semibold whitespace-nowrap text-muted md:text-[clamp(12px,2cqw,13px)]">
        {caption}
      </p>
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
  return (
    <svg
      viewBox="0 0 390 80"
      aria-hidden
      focusable="false"
      className={className}
    >
      <defs>
        <pattern
          id="room-banig"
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
      <ellipse cx="195" cy="38" rx="186" ry="34" fill="url(#room-banig)" />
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
