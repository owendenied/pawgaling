import { motion } from "motion/react";

import type { BodyRegion } from "@/lib/types/body-regions";
import type { Species } from "@/lib/types/common";

import { AVATAR_MOODS } from "../types";

/*
 * Placeholder art: simple flat shapes in a 240 × 200 box, pet facing left,
 * so the visible ("near") legs are the pet's left legs. The real art
 * replaces this folder; the props stay the same.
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
  // 0 long and upright, 1 short
  cat: ["M178 124 C214 120 220 74 204 52", "M178 122 Q194 116 198 104"],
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
  innerColor,
}: {
  species: Species;
  variant: number;
  color: string;
  innerColor: string;
}) {
  if (earsHangInFront(species, variant)) {
    return (
      <g fill={color}>
        <ellipse cx="34" cy="86" rx="12" ry="26" transform="rotate(18 34 86)" />
        <ellipse
          cx="110"
          cy="86"
          rx="12"
          ry="26"
          transform="rotate(-18 110 86)"
        />
        <g className="fill-ink/10">
          <ellipse
            cx="34"
            cy="86"
            rx="12"
            ry="26"
            transform="rotate(18 34 86)"
          />
          <ellipse
            cx="110"
            cy="86"
            rx="12"
            ry="26"
            transform="rotate(-18 110 86)"
          />
        </g>
      </g>
    );
  }
  if (species === "cat" && variantOf([0, 1], variant) === 1) {
    // Folded ears.
    return (
      <g fill={color}>
        <ellipse
          cx="48"
          cy="52"
          rx="16"
          ry="10"
          transform="rotate(-25 48 52)"
        />
        <ellipse cx="96" cy="52" rx="16" ry="10" transform="rotate(25 96 52)" />
      </g>
    );
  }
  // Pointy ears: dog ears 1 and cat ears 0.
  const tall = species === "cat";
  return (
    <g>
      <g fill={color}>
        <path d={tall ? "M36 66 L40 18 L70 50 Z" : "M40 64 L46 24 L70 52 Z"} />
        <path
          d={tall ? "M74 50 L104 18 L108 66 Z" : "M74 52 L98 24 L104 64 Z"}
        />
      </g>
      <g fill={innerColor}>
        <path d={tall ? "M44 58 L46 32 L62 50 Z" : "M47 58 L50 36 L63 52 Z"} />
        <path d={tall ? "M82 50 L98 32 L100 58 Z" : "M81 52 L94 36 L97 58 Z"} />
      </g>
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
        <circle cx="156" cy="116" r="15" />
        <circle cx="116" cy="124" r="10" />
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
            <path d="M112 100 q6 14 2 26" />
            <path d="M134 98 q6 16 2 28" />
            <path d="M156 100 q6 14 2 26" />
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

const MOUTHS = [
  "M62 110 Q72 121 82 110", // happy
  "M64 113 H80", // neutral
  "M62 115 Q67 110 72 115 Q77 120 82 115", // worried
  "M63 117 Q72 109 81 117", // unwell
] as const;

export function Face({
  species,
  mood,
  blinking,
  muzzleColor,
  lightMuzzle,
}: {
  species: Species;
  mood: number;
  blinking: boolean;
  muzzleColor: string;
  /** Lightens a muzzle in the coat color, for solid coats. */
  lightMuzzle: boolean;
}) {
  const unwell = mood === AVATAR_MOODS.unwell;
  const muzzle =
    species === "dog"
      ? { cx: 72, cy: 104, rx: 22, ry: 15 }
      : { cx: 72, cy: 102, rx: 16, ry: 11 };
  return (
    <g>
      <ellipse {...muzzle} fill={muzzleColor} />
      {lightMuzzle && <ellipse {...muzzle} className="fill-white/25" />}

      {unwell ? (
        // Tired, half-closed eyes.
        <g
          className="stroke-ink"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        >
          <path d="M47 81 Q54 86 61 81" />
          <path d="M83 81 Q90 86 97 81" />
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
          <circle cx="54" cy="80" r="7" className="fill-ink" />
          <circle cx="90" cy="80" r="7" className="fill-ink" />
          <circle cx="56" cy="78" r="2.2" className="fill-white" />
          <circle cx="92" cy="78" r="2.2" className="fill-white" />
        </motion.g>
      )}

      {mood === AVATAR_MOODS.worried && (
        <g className="stroke-ink" strokeWidth="3" strokeLinecap="round">
          <path d="M44 68 L60 63" />
          <path d="M100 68 L84 63" />
        </g>
      )}
      {unwell && (
        <g className="stroke-ink" strokeWidth="3" strokeLinecap="round">
          <path d="M44 66 L60 69" />
          <path d="M100 66 L84 69" />
        </g>
      )}
      {mood === AVATAR_MOODS.happy && (
        <g className="fill-papaya/40">
          <circle cx="44" cy="100" r="6" />
          <circle cx="100" cy="100" r="6" />
        </g>
      )}
      {mood === AVATAR_MOODS.worried && (
        <path d="M108 58 q5 8 0 12 q-5 -4 0 -12 Z" className="fill-sky-ink" />
      )}

      {species === "dog" ? (
        <ellipse cx="72" cy="96" rx="7" ry="5" className="fill-ink" />
      ) : (
        <path d="M67 96 L77 96 L72 102 Z" className="fill-ink" />
      )}
      <path
        d={variantOf(MOUTHS, mood)}
        className="stroke-ink"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      {species === "cat" && (
        <g className="stroke-ink/40" strokeWidth="2" strokeLinecap="round">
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
  chest: [100, 132, 75],
  belly: [134, 156, 0],
  back: [138, 102, 0],
  front_left_leg: [92, 166, 90],
  front_right_leg: [109, 160, 90],
  back_left_leg: [156, 166, 90],
  back_right_leg: [171, 160, 90],
  tail: [198, 96, -50],
};

export const HEAD_REGIONS: readonly BodyRegion[] = [
  "head",
  "eyes",
  "ears",
  "mouth",
];

export function Bandage({
  region,
  floppyEars,
}: {
  region: BodyRegion;
  floppyEars: boolean;
}) {
  // Floppy ears hang at the sides, so their bandage sits lower.
  const [x, y, rotation] =
    region === "ears" && floppyEars ? [110, 92, 72] : BANDAGE_SPOTS[region];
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
        className="fill-white stroke-ink/25"
        strokeWidth="1.5"
      />
      <rect
        x="-5"
        y="-4"
        width="10"
        height="8"
        rx="2"
        className="fill-mango/40"
      />
    </g>
  );
}
