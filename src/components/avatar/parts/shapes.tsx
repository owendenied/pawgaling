import { motion } from "motion/react";

import type { BodyRegion } from "@/lib/types/body-regions";
import type { Species } from "@/lib/types/common";
import { cn } from "@/lib/utils";

import { AVATAR_MOODS } from "../types";

import type { CoatTone } from "./coat";

/*
 * The SVG pet, in the vinyl-toy style: chunky shapes in a 240 × 200 box,
 * the body facing left, so the visible ("near") legs are the pet's left
 * legs. Each part has up to three tones: the coat, an ink shade of 8–12%
 * where the light doesn't reach, and a white highlight from the top left.
 * The shapes keep to the hit areas in ./regions.tsx, so a tap lands on the
 * part it looks like. The Rive file replaces this art; the props stay.
 */

/** Picks a variant, falling back to 0 for numbers the art doesn't have yet. */
export function variantOf<T>(options: readonly T[], value: number): T {
  return options[value] ?? options[0];
}

const TAILS: Record<Species, readonly string[]> = {
  // 0 straight, 1 curled (common in Aspins)
  dog: [
    "M176 122 Q200 108 206 82",
    "M176 120 C200 114 214 94 202 80 C192 70 180 82 190 92",
  ],
  // 0 long and upright, its tip inside the tail's hit area; 1 short
  cat: ["M180 114 C204 112 212 90 204 70", "M178 122 Q194 116 198 104"],
};

export function Tail({
  species,
  variant,
  color,
  wagging,
}: {
  species: Species;
  variant: number;
  color: string;
  wagging: boolean;
}) {
  const speed = species === "dog" ? 0.35 : 1.6;
  return (
    <motion.path
      d={variantOf(TAILS[species], variant)}
      stroke={color}
      strokeWidth={species === "dog" ? 14 : 10}
      strokeLinecap="round"
      fill="none"
      style={{ originX: 0, originY: 1 }}
      animate={wagging ? { rotate: [-8, 8] } : { rotate: 0 }}
      transition={
        wagging
          ? {
              duration: speed,
              repeat: Infinity,
              repeatType: "reverse",
              ease: "easeInOut",
            }
          : undefined
      }
    />
  );
}

/** Dog ears 0 are floppy and hang in front of the head; the rest stand up behind it. */
export function earsHangInFront(species: Species, variant: number): boolean {
  return species === "dog" && variantOf([0, 1], variant) === 0;
}

export function Ears({
  species,
  variant,
  color,
  tone,
}: {
  species: Species;
  variant: number;
  color: string;
  tone: CoatTone;
}) {
  if (earsHangInFront(species, variant)) {
    // A slight tilt, so the tips stay inside the ears' upright hit areas.
    const near = {
      cx: 34,
      cy: 86,
      rx: 12,
      ry: 26,
      transform: "rotate(8 34 86)",
    };
    const far = {
      cx: 110,
      cy: 86,
      rx: 12,
      ry: 26,
      transform: "rotate(-8 110 86)",
    };
    return (
      <g>
        <g fill={color}>
          <ellipse {...near} />
          <ellipse {...far} />
        </g>
        {/* The ear on the far side is in the shade. */}
        <ellipse {...far} className="fill-ink" opacity="0.12" />
        <ellipse
          cx="31"
          cy="72"
          rx="4"
          ry="9"
          transform="rotate(8 31 72)"
          className="fill-white"
          opacity={tone === "dark" ? 0.16 : 0.3}
        />
      </g>
    );
  }
  if (species === "cat" && variantOf([0, 1], variant) === 1) {
    // Folded ears.
    const far = {
      cx: 96,
      cy: 52,
      rx: 16,
      ry: 10,
      transform: "rotate(25 96 52)",
    };
    return (
      <g>
        <g fill={color}>
          <ellipse
            cx="48"
            cy="52"
            rx="16"
            ry="10"
            transform="rotate(-25 48 52)"
          />
          <ellipse {...far} />
        </g>
        <ellipse {...far} className="fill-ink" opacity="0.1" />
      </g>
    );
  }
  // Pointy ears: dog ears 1 and cat ears 0. A stroke in the same color
  // rounds the tips; the far ear is in the shade, and so is the inside of
  // both. Each group's opacity applies once, so strokes don't double up.
  const tall = species === "cat";
  const near = tall ? "M42 64 L48 21 L70 50 Z" : "M40 64 L46 24 L70 52 Z";
  const far = tall ? "M74 50 L96 21 L102 64 Z" : "M74 52 L98 24 L104 64 Z";
  return (
    <g strokeWidth="4" strokeLinejoin="round">
      <g fill={color} stroke={color}>
        <path d={near} />
        <path d={far} />
      </g>
      <path d={far} className="fill-ink stroke-ink" opacity="0.08" />
      <g className="fill-ink stroke-ink" strokeWidth="2" opacity="0.12">
        <path d={tall ? "M48 57 L51 33 L63 50 Z" : "M47 58 L50 36 L63 52 Z"} />
        <path d={tall ? "M81 50 L93 33 L96 57 Z" : "M81 52 L94 36 L97 58 Z"} />
      </g>
    </g>
  );
}

/**
 * The ube collar with its mango tag. Drawn just before the head, so the
 * head covers its top and only the band under the chin shows; it moves
 * with the head.
 */
export function Collar() {
  return (
    <g>
      <path
        d="M50 122 Q72 147 94 122"
        fill="none"
        className="stroke-ube"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <circle cx="72" cy="143" r="6" className="fill-mango" />
      <circle
        cx="70.2"
        cy="141.2"
        r="1.8"
        className="fill-white"
        opacity="0.8"
      />
    </g>
  );
}

/** Coat markings, drawn inside the clip path of the body or the head. */
export function Markings({
  part,
  pattern,
  color,
}: {
  part: "body" | "head";
  pattern: number;
  color: string;
}) {
  // 0 solid, 1 patches, 2 tabby; unknown patterns fall back to solid.
  const kind = variantOf(["solid", "patches", "tabby"] as const, pattern);
  if (kind === "patches") {
    return part === "body" ? (
      <g fill={color}>
        <circle cx="156" cy="122" r="15" />
        <circle cx="116" cy="130" r="10" />
      </g>
    ) : (
      <circle cx="96" cy="70" r="14" fill={color} />
    );
  }
  if (kind === "tabby") {
    return (
      <g stroke={color} strokeWidth="6" strokeLinecap="round" fill="none">
        {part === "body" ? (
          <>
            <path d="M112 106 q6 14 2 26" />
            <path d="M134 104 q6 16 2 28" />
            <path d="M156 106 q6 14 2 26" />
          </>
        ) : (
          <>
            <path d="M62 48 l2 12" />
            <path d="M72 44 l0 14" />
            <path d="M82 48 l-2 12" />
          </>
        )}
      </g>
    );
  }
  return null;
}

/**
 * A glossy toy eye: a big highlight top left and a small one bottom right.
 * On a dark coat it sits on a light rim, so it doesn't vanish into the fur.
 * `lidded` closes it halfway, for a pet that feels unwell: each lid droops
 * toward its outer corner, so the face looks tired and poorly, never cross.
 */
function Eye({
  cx,
  cy,
  rim,
  lidded,
  outer,
  clipId,
  lidClass,
}: {
  cx: number;
  cy: number;
  rim: boolean;
  lidded: boolean;
  /** Which way the eye's outer corner points: -1 left, 1 right. */
  outer: -1 | 1;
  clipId: string;
  lidClass: string;
}) {
  return (
    <g>
      {lidded && (
        <clipPath id={clipId}>
          <path
            d={`M${cx - 12 * outer} ${cy - 3.5} L${cx + 12 * outer} ${cy + 2.5} L${cx + 12 * outer} ${cy + 13} L${cx - 12 * outer} ${cy + 13} Z`}
          />
        </clipPath>
      )}
      <g clipPath={lidded ? `url(#${clipId})` : undefined}>
        {rim && (
          <ellipse
            cx={cx}
            cy={cy}
            rx="9.75"
            ry="11.25"
            className="fill-muzzle"
          />
        )}
        <ellipse cx={cx} cy={cy} rx="7.5" ry="9" className="fill-ink" />
        <circle cx={cx - 2.6} cy={cy - 3.4} r="2.9" className="fill-white" />
        <circle
          cx={cx + 2.8}
          cy={cy + 4}
          r="1.3"
          className="fill-white"
          opacity="0.85"
        />
      </g>
      {lidded && (
        <path
          d={`M${cx - 8 * outer} ${cy - 2.5} Q${cx} ${cy - 2.5} ${cx + 8 * outer} ${cy + 1.5}`}
          fill="none"
          className={lidClass}
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

const MOUTHS = [
  "M62 110 Q72 121 82 110", // happy
  "M65 112 Q72 115.5 79 112", // neutral: a faint smile, calm rather than flat
  "M62 115 Q67 110 72 115 Q77 120 82 115", // worried
  "M65 116 Q72 112 79 116", // unwell: a small, soft frown
] as const;

export function Face({
  species,
  mood,
  blinking,
  tone,
  rims,
  clipId,
}: {
  species: Species;
  mood: number;
  blinking: boolean;
  /** How the head's coat reads; see `coatTone`. */
  tone: CoatTone;
  /** Whether each eye (left, right) needs a light rim on a dark coat. */
  rims: readonly [boolean, boolean];
  /** A unique prefix for the face's clip paths. */
  clipId: string;
}) {
  const unwell = mood === AVATAR_MOODS.unwell;
  const happy = mood === AVATAR_MOODS.happy;
  // Brows, lids and whiskers are drawn on the fur, so they turn light on a
  // dark coat. The mouth and nose sit on the muzzle and stay ink.
  const onFur = tone === "dark" ? "stroke-muzzle" : "stroke-ink";
  // Big enough that every mouth lands on it, and inside the mouth's hit area.
  const muzzle =
    species === "dog"
      ? { cx: 72, cy: 104, rx: 22, ry: 15 }
      : { cx: 72, cy: 105, rx: 17, ry: 13 };
  const eyes = [
    { cx: 54, cy: 80, outer: -1 },
    { cx: 90, cy: 80, outer: 1 },
  ] as const;
  return (
    <g>
      <clipPath id={`${clipId}-muzzle`}>
        <ellipse {...muzzle} />
      </clipPath>
      {/* The white muzzle, shaded underneath like the rest of the toy. On
          a light coat it's pure white, so it still stands out. */}
      <ellipse
        {...muzzle}
        className={tone === "light" ? "fill-white" : "fill-muzzle"}
      />
      <ellipse
        cx="74"
        cy={muzzle.cy + muzzle.ry}
        rx={muzzle.rx + 4}
        ry={muzzle.ry * 0.55}
        clipPath={`url(#${clipId}-muzzle)`}
        className="fill-ink"
        opacity="0.07"
      />

      {unwell ? (
        // Tired, half-closed eyes. No brows: a pet that feels unwell looks
        // sleepy, never cross.
        <g>
          {eyes.map((eye, index) => (
            <Eye
              key={eye.cx}
              {...eye}
              rim={rims[index]}
              lidded
              clipId={`${clipId}-eye-${index}`}
              lidClass={onFur}
            />
          ))}
        </g>
      ) : (
        <motion.g
          style={{ originY: 0.5 }}
          animate={blinking ? { scaleY: [1, 1, 0.1, 1] } : { scaleY: 1 }}
          transition={
            blinking
              ? { duration: 4, times: [0, 0.92, 0.96, 1], repeat: Infinity }
              : undefined
          }
        >
          {eyes.map((eye, index) => (
            <Eye
              key={eye.cx}
              {...eye}
              rim={rims[index]}
              lidded={false}
              clipId={`${clipId}-eye-${index}`}
              lidClass={onFur}
            />
          ))}
        </motion.g>
      )}

      {mood === AVATAR_MOODS.worried && (
        <g className={onFur} strokeWidth="3" strokeLinecap="round">
          <path d="M44 68 L60 63" />
          <path d="M100 68 L84 63" />
        </g>
      )}
      {happy && (
        <g className="fill-papaya" opacity={tone === "dark" ? 0.55 : 0.35}>
          <ellipse cx="43" cy="99" rx="7" ry="4.5" />
          <ellipse cx="101" cy="99" rx="7" ry="4.5" />
        </g>
      )}
      {mood === AVATAR_MOODS.worried && (
        <path d="M108 58 q5 8 0 12 q-5 -4 0 -12 Z" className="fill-sky-ink" />
      )}

      {/* A glossy nose. */}
      {species === "dog" ? (
        <>
          <ellipse cx="72" cy="96" rx="7.5" ry="5.5" className="fill-ink" />
          <ellipse
            cx="69.6"
            cy="94.2"
            rx="2.4"
            ry="1.4"
            className="fill-white"
            opacity="0.7"
          />
        </>
      ) : (
        <>
          <path
            d="M67 96 L77 96 L72 102 Z"
            className="fill-ink stroke-ink"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse
            cx="70"
            cy="97"
            rx="1.8"
            ry="1"
            className="fill-white"
            opacity="0.7"
          />
        </>
      )}
      {happy && species === "dog" && (
        // A happy dog's tongue, under the smile.
        <path d="M67 114 Q72 124 77 114 Z" className="fill-tongue" />
      )}
      <path
        d={variantOf(MOUTHS, mood)}
        className="stroke-ink"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      {species === "cat" && (
        <g
          className={cn(
            tone === "dark" ? "stroke-muzzle" : "stroke-ink",
            "opacity-40",
          )}
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M56 103 H36" />
          <path d="M56 107 L38 112" />
          <path d="M88 103 H108" />
          <path d="M88 107 L106 112" />
        </g>
      )}
    </g>
  );
}

/** Where a bandage sits on each region: x, y and rotation in degrees. */
const BANDAGE_SPOTS: Record<BodyRegion, readonly [number, number, number]> = {
  head: [66, 50, -12],
  eyes: [90, 80, 0],
  ears: [98, 44, 35],
  mouth: [82, 110, -15],
  chest: [100, 136, 75],
  belly: [134, 162, 0],
  back: [138, 110, 0],
  // On the legs' visible part, below the body.
  front_left_leg: [92, 178, 0],
  front_right_leg: [109, 177, 0],
  back_left_leg: [156, 178, 0],
  back_right_leg: [171, 177, 0],
  tail: [198, 96, -50],
};

const LEG_REGIONS: readonly BodyRegion[] = [
  "front_left_leg",
  "front_right_leg",
  "back_left_leg",
  "back_right_leg",
];

/** The far legs (the pet's right) sit behind the near ones, and so do their bandages. */
export const FAR_LEG_REGIONS: readonly BodyRegion[] = [
  "front_right_leg",
  "back_right_leg",
];

export const HEAD_REGIONS: readonly BodyRegion[] = [
  "head",
  "eyes",
  "ears",
  "mouth",
];

/**
 * A bandage on the hurt region, in the toy's own style (shaded, no
 * outline). Legs get a wrap around them; everywhere else an adhesive
 * strip with its pad.
 */
export function Bandage({
  region,
  floppyEars,
}: {
  region: BodyRegion;
  floppyEars: boolean;
}) {
  // Floppy ears hang at the sides, so their bandage sits lower.
  const [x, y, rotation] =
    region === "ears" && floppyEars ? [110, 94, 80] : BANDAGE_SPOTS[region];
  if (LEG_REGIONS.includes(region)) {
    return (
      <g data-bandage={region} transform={`translate(${x} ${y})`}>
        <rect
          x="-12"
          y="-7"
          width="24"
          height="14"
          rx="5"
          className="fill-white"
        />
        <rect
          x="-12"
          y="1"
          width="24"
          height="6"
          rx="3"
          className="fill-ink"
          opacity="0.1"
        />
        <path
          d="M-11 0 H11"
          className="stroke-ink"
          strokeWidth="1.5"
          opacity="0.12"
        />
      </g>
    );
  }
  return (
    <g
      data-bandage={region}
      transform={`translate(${x} ${y}) rotate(${rotation})`}
    >
      <rect
        x="-14"
        y="-6"
        width="28"
        height="12"
        rx="6"
        className="fill-white"
      />
      <rect
        x="-14"
        y="1"
        width="28"
        height="5"
        rx="2.5"
        className="fill-ink"
        opacity="0.08"
      />
      <rect
        x="-5"
        y="-4"
        width="10"
        height="8"
        rx="2"
        className="fill-mango"
        opacity="0.4"
      />
    </g>
  );
}
