import { motion } from "motion/react";
import type { ReactNode } from "react";

import type { BodyRegion } from "@/lib/types/body-regions";
import type { Species } from "@/lib/types/common";
import { DEFAULT_AVATAR_SKIN, type AvatarTraits } from "@/lib/types/pet";
import { cn } from "@/lib/utils";

import { AVATAR_MOODS } from "../types";

import type { earShape, muzzleShape, tailShape } from "./anatomy";
import type { CoatTone } from "./coat";

/*
 * The SVG pet, in the vinyl-toy style: chunky shapes in a 240 × 200 box,
 * the body facing left, so the visible ("near") legs are the pet's left
 * legs. Each part has up to three tones: the coat, an ink shade of 8–12%
 * where the light doesn't reach, and a white highlight from the top left.
 * The shapes keep to the hit areas in ./regions.tsx, so a tap lands on the
 * part it looks like.
 */

/** Picks a variant, falling back to 0 for numbers the art doesn't have yet. */
export function variantOf<T>(options: readonly T[], value: number): T {
  return options[value] ?? options[0];
}

export function Tail({
  shape,
  species,
  color,
  tip,
  wagging,
  children,
}: {
  shape: ReturnType<typeof tailShape>;
  species: Species;
  color: string;
  tip?: string;
  wagging: boolean;
  children?: ReactNode;
}) {
  return (
    <motion.g
      data-tail={shape.name}
      style={{ transformOrigin: `${shape.pivot[0]}px ${shape.pivot[1]}px` }}
      animate={wagging ? { rotate: [0, 8, -8, 0] } : { rotate: 0 }}
      transition={
        wagging
          ? {
              duration: species === "dog" ? 0.7 : 3.2,
              times: [0, 0.25, 0.75, 1],
              ease: ["easeOut", "easeInOut", "easeIn"],
              repeat: Infinity,
            }
          : undefined
      }
    >
      <path
        d={shape.path}
        stroke={color}
        strokeWidth={shape.width}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill={shape.filled ? color : "none"}
      />
      {tip && (
        <path
          d={shape.path}
          pathLength={100}
          stroke={tip}
          strokeWidth={shape.width}
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeDasharray="0 78 22 100"
          fill="none"
        />
      )}
      {children}
    </motion.g>
  );
}

export function Ears({
  shape,
  color,
  tone,
}: {
  shape: ReturnType<typeof earShape>;
  color: string;
  tone: CoatTone;
}) {
  return (
    <g data-ears={shape.name}>
      <path d={shape.near} fill={color} />
      <g transform="translate(144 0) scale(-1 1)">
        <path d={shape.far} fill={color} />
        <path d={shape.far} className="fill-ink" opacity="0.12" />
      </g>
      {shape.front ? (
        <ellipse
          cx="37"
          cy={shape.name === "floppy" || shape.name === "hound" ? 77 : 56}
          rx="4"
          ry="7"
          className="fill-white"
          opacity={tone === "dark" ? 0.16 : 0.28}
        />
      ) : (
        <path
          d={
            shape.name === "rounded"
              ? "M39 55 Q35 42 46 40 Q55 43 57 57 Z"
              : "M46 54 L50 35 L62 52 Z"
          }
          className="fill-ink"
          opacity="0.18"
        />
      )}
    </g>
  );
}

export function Collar({
  skin,
  accent,
}: {
  skin: AvatarTraits["customSkin"];
  accent: string;
}) {
  const charm = skin?.charm ?? DEFAULT_AVATAR_SKIN.charm;
  return (
    <g>
      {skin?.bandana && (
        <g data-accessory="bandana">
          <path
            d="M50 122 Q71 136 96 122 Q87 147 72 157 Q59 146 50 122 Z"
            fill={accent}
          />
          <path
            d="M56 133 Q70 148 87 137"
            fill="none"
            className="stroke-white"
            strokeWidth="2"
            opacity="0.6"
          />
        </g>
      )}
      <path
        d="M50 122 Q72 147 94 122"
        fill="none"
        className="stroke-ube"
        strokeWidth="8"
        strokeLinecap="round"
      />
      {charm !== "none" && (
        <g data-charm={charm} className="fill-mango">
          {charm === "tag" && <circle cx="72" cy="143" r="6" />}
          {charm === "heart" && (
            <path d="M72 150 C69 148 63 145 65 140 Q68 136 72 140 Q76 136 79 140 C81 145 75 148 72 150 Z" />
          )}
          {charm === "star" && (
            <path d="M72 135 L74.5 140 L80 141 L76 145 L77 151 L72 148 L67 151 L68 145 L64 141 L69.5 140 Z" />
          )}
          {charm === "bell" && (
            <>
              <circle cx="72" cy="143" r="6.5" />
              <path
                d="M66.5 144.5 H77.5"
                className="stroke-ink"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.35"
              />
              <circle
                cx="72"
                cy="146.5"
                r="1.4"
                className="fill-ink"
                opacity="0.45"
              />
            </>
          )}
          {charm === "fish" && (
            <path d="M64 143 Q69 138 75 141 L80 138.5 L78.5 143 L80 147.5 L75 145 Q69 148 64 143 Z" />
          )}
          {charm === "bow" && (
            <g fill={accent}>
              <path d="M72 142 L62.5 137.5 Q60.5 142.5 62.5 147.5 Z" />
              <path d="M72 142 L81.5 137.5 Q83.5 142.5 81.5 147.5 Z" />
              <circle cx="72" cy="142.5" r="2.7" className="fill-mango" />
            </g>
          )}
          <circle
            cx="70"
            cy="141"
            r="1.3"
            className="fill-white"
            opacity="0.8"
          />
        </g>
      )}
    </g>
  );
}

export function RecoveryCone() {
  return (
    <g data-accessory="recovery-cone">
      <path
        d="M45 125 L12 75 Q5 65 22 60 Q72 50 122 60 Q139 65 132 75 L99 125 Q72 151 45 125 Z"
        className="fill-sky-tint stroke-sky-ink"
        strokeWidth="2"
      />
    </g>
  );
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
  iris,
}: {
  cx: number;
  cy: number;
  rim: boolean;
  lidded: boolean;
  /** Which way the eye's outer corner points: -1 left, 1 right. */
  outer: -1 | 1;
  clipId: string;
  lidClass: string;
  iris: string | null | undefined;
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
        {iris && (
          <>
            <ellipse
              data-iris={iris}
              cx={cx}
              cy={cy}
              rx="6.25"
              ry="7.75"
              fill={iris}
            />
            <ellipse cx={cx} cy={cy} rx="3.2" ry="4.6" className="fill-ink" />
          </>
        )}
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
  muzzle,
  eyeColors,
  markings,
  accent,
  muzzleColor,
  mood,
  blinking,
  tone,
  rims,
  clipId,
}: {
  species: Species;
  muzzle: ReturnType<typeof muzzleShape>;
  eyeColors: readonly [
    AvatarTraits["eyeColorLeft"],
    AvatarTraits["eyeColorRight"],
  ];
  markings: NonNullable<AvatarTraits["markings"]>;
  accent?: string | null;
  muzzleColor?: string;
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
  const { name, cx, cy, rx, ry, box, beard, mouthX, mouthY } = muzzle;
  const outline = box ? (
    <rect x={cx - rx} y={cy - ry} width={rx * 2} height={ry * 2} rx="9" />
  ) : (
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
  );
  const eyes = [
    { cx: 54, cy: 80, outer: -1, iris: eyeColors[1] },
    { cx: 90, cy: 80, outer: 1, iris: eyeColors[0] },
  ] as const;
  return (
    <g data-muzzle={name}>
      {markings.includes("blaze") && (
        <path
          data-marking="blaze"
          d="M70 49 L74 61 L81 67 L76 74 L77 89 L67 91 L68 74 L63 67 L68 61 Z"
          fill={accent ?? "var(--color-muzzle)"}
        />
      )}
      {markings.includes("eyebrows") &&
        (species === "cat" ? (
          <g
            data-marking="eyebrows"
            fill={accent ?? "var(--color-ink)"}
            opacity={accent ? 0.85 : 0.42}
          >
            <path d="M62 63 L65 53 L69 60 L72 52 L75 60 L79 53 L82 63 L78.5 63 L77 58 L73.5 64 L72 58 L70.5 64 L67 58 L65.5 63 Z" />
          </g>
        ) : (
          <g data-marking="eyebrows" fill={accent ?? "var(--color-mango)"}>
            <ellipse
              cx="54"
              cy="63"
              rx="6"
              ry="3.5"
              transform="rotate(-14 54 63)"
            />
            <ellipse
              cx="90"
              cy="63"
              rx="6"
              ry="3.5"
              transform="rotate(14 90 63)"
            />
          </g>
        ))}
      <clipPath id={`${clipId}-muzzle`}>{outline}</clipPath>
      <g
        data-marking={
          markings.includes("muzzleMask") ? "muzzleMask" : undefined
        }
        fill={
          muzzleColor ?? (tone === "light" ? "white" : "var(--color-muzzle)")
        }
      >
        {beard &&
          (species === "cat" ? (
            <path d="M40 96 Q36 111 49 120 Q58 128 72 126 Q86 128 95 120 Q108 111 104 96 Q98 106 88 104 H56 Q46 106 40 96 Z" />
          ) : (
            <path d="M46 100 Q50 92 64 94 H81 Q96 94 98 105 Q98 116 89 124 L84 119 L80 129 L72 123 L64 129 L59 119 L54 124 Q46 117 46 100 Z" />
          ))}
        {outline}
      </g>
      <ellipse
        cx={cx + 2}
        cy={cy + ry}
        rx={rx + 4}
        ry={ry * 0.55}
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

      <g
        transform={
          mouthX || mouthY
            ? `translate(${mouthX ?? 0} ${mouthY ?? 0})`
            : undefined
        }
      >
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
            className={cn(onFur, "opacity-40")}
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
  spot = BANDAGE_SPOTS[region],
  healing = 0,
}: {
  region: BodyRegion;
  spot?: readonly [number, number, number];
  healing?: number;
}) {
  const [x, y, rotation] = spot;
  // Both Rive scenes shrink around the dressing's centre, down to 20%.
  const scale = 1 - 0.8 * Math.max(0, Math.min(1, healing));
  const transform = `translate(${x} ${y}) rotate(${rotation}) scale(${scale})`;
  if (LEG_REGIONS.includes(region)) {
    return (
      <g data-bandage={region} transform={transform}>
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
    <g data-bandage={region} transform={transform}>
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
