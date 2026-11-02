"use client";

import {
  motion,
  useAnimationControls,
  useReducedMotionConfig,
} from "motion/react";
import { useId, useImperativeHandle } from "react";

import { useScreenMood } from "@/components/design/screen-mood";
import { MOOD_RULES } from "@/lib/design/moods";
import { bodyRegionFromNumber } from "@/lib/types/body-regions";
import { cn } from "@/lib/utils";

import { TapRegions } from "./parts/regions";
import {
  Bandage,
  Ears,
  earsHangInFront,
  Face,
  HEAD_REGIONS,
  Markings,
  Tail,
  variantOf,
} from "./parts/shapes";
import { AVATAR_MOODS, type PetAvatarProps } from "./types";

type SvgPetAvatarProps = Omit<PetAvatarProps, "aria-label">;

// small, medium, large
const BUILD_SCALES = [0.88, 1, 1.12] as const;
const KNOWN_MOODS: readonly number[] = Object.values(AVATAR_MOODS);

function clamp(value: number): number {
  return Math.min(100, Math.max(0, value));
}

/**
 * The avatar drawn in SVG (placeholder art), shown whenever the Rive file
 * can't be: while it loads, if it fails, or before it exists. Mirrors the
 * pet's health through the contract props in ./types.ts and idles while
 * the screen allows motion. `PetAvatar` gives it its label and hides it
 * on emergency screens.
 */
export function SvgPetAvatar(props: SvgPetAvatarProps) {
  const {
    species,
    coatPrimary,
    coatSecondary,
    pattern,
    ears,
    tail,
    build,
    examined,
    onRegionTap,
    ref,
    className,
  } = props;
  const health = clamp(props.health);
  const energy = clamp(props.energy);
  const mood = KNOWN_MOODS.includes(props.mood)
    ? props.mood
    : AVATAR_MOODS.neutral;

  const rules = MOOD_RULES[useScreenMood()];
  const reduceMotion = useReducedMotionConfig() ?? false;
  // SVG ids must be unique on the page and safe inside url(#…).
  const id = useId().replace(/[^\w-]/g, "");
  const jump = useAnimationControls();
  const head = useAnimationControls();
  const paw = useAnimationControls();

  useImperativeHandle(
    ref,
    () => ({
      celebrate: () => {
        void jump.start({
          y: [0, -26, 0, -12, 0],
          transition: { duration: 0.9, ease: "easeOut" },
        });
      },
      eat: () => {
        void head.start({ y: [0, 7, 0, 7, 0], transition: { duration: 0.9 } });
      },
      wave: () => {
        void paw.start({
          rotate: [0, 55, 35, 55, 0],
          transition: { duration: 1.1 },
        });
      },
    }),
    [jump, head, paw],
  );

  const idle = !reduceMotion && rules.motion !== "none";
  const wagging =
    idle &&
    rules.motion === "full" &&
    mood <= AVATAR_MOODS.neutral &&
    energy >= 40;
  // Low energy breathes slower: 2 s when full of energy, 4 s when drained.
  const breathSeconds = 2 + ((100 - energy) / 100) * 2;
  // Looks paler as health drops.
  const paleness = ((100 - health) / 100) * 0.35;
  const solid = variantOf([0, 1, 2], pattern) === 0;
  const floppyEars = earsHangInFront(species, ears);
  const bandageRegion = bodyRegionFromNumber(props.bandage);
  const bandageOnHead =
    bandageRegion !== null && HEAD_REGIONS.includes(bandageRegion);
  const scale = variantOf(BUILD_SCALES, build);
  const accent = solid ? coatPrimary : coatSecondary;

  return (
    <svg
      viewBox="0 0 240 200"
      aria-hidden
      className={cn("overflow-visible", className)}
    >
      <defs>
        <clipPath id={`${id}-body`}>
          <ellipse cx="134" cy="132" rx="56" ry="34" />
        </clipPath>
        <clipPath id={`${id}-head`}>
          <circle cx="72" cy="86" r="44" />
        </clipPath>
      </defs>

      <ellipse cx="124" cy="188" rx="72" ry="7" className="fill-ink/10" />

      {/* Size from the build, scaled around the feet. */}
      <g transform={`translate(124 188) scale(${scale}) translate(-124 -188)`}>
        <motion.g animate={jump}>
          <motion.g
            style={{ originY: 1 }}
            animate={idle ? { scaleY: [1, 1.03, 1] } : { scaleY: 1 }}
            transition={
              idle
                ? {
                    duration: breathSeconds,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }
                : undefined
            }
          >
            <Tail
              species={species}
              variant={tail}
              color={coatPrimary}
              wagging={wagging}
            />

            {/* Far legs (the pet's right), shaded to sit behind the body. */}
            <g fill={coatPrimary}>
              <rect x="100" y="140" width="18" height="46" rx="9" />
              <rect x="162" y="140" width="18" height="46" rx="9" />
            </g>
            <g className="fill-ink/15">
              <rect x="100" y="140" width="18" height="46" rx="9" />
              <rect x="162" y="140" width="18" height="46" rx="9" />
            </g>

            <ellipse cx="134" cy="132" rx="56" ry="34" fill={coatPrimary} />
            <g clipPath={`url(#${id}-body)`}>
              <Markings part="body" pattern={pattern} color={coatSecondary} />
              {!solid && (
                <ellipse
                  cx="130"
                  cy="152"
                  rx="36"
                  ry="13"
                  fill={coatSecondary}
                />
              )}
            </g>
            <ellipse
              cx="134"
              cy="132"
              rx="56"
              ry="34"
              className="fill-white"
              opacity={paleness}
            />

            {/* Near legs (the pet's left); the front one waves. */}
            <motion.g animate={paw} style={{ originX: 0.5, originY: 0 }}>
              <rect
                x="82"
                y="142"
                width="20"
                height="44"
                rx="10"
                fill={coatPrimary}
              />
              <ellipse cx="92" cy="184" rx="11" ry="5" fill={accent} />
            </motion.g>
            <rect
              x="146"
              y="142"
              width="20"
              height="44"
              rx="10"
              fill={coatPrimary}
            />
            <ellipse cx="156" cy="184" rx="11" ry="5" fill={accent} />

            {bandageRegion && !bandageOnHead && (
              <Bandage region={bandageRegion} floppyEars={floppyEars} />
            )}

            <motion.g animate={head}>
              {!floppyEars && (
                <Ears
                  species={species}
                  variant={ears}
                  color={coatPrimary}
                  innerColor={accent}
                />
              )}
              <circle cx="72" cy="86" r="44" fill={coatPrimary} />
              <g clipPath={`url(#${id}-head)`}>
                <Markings part="head" pattern={pattern} color={coatSecondary} />
              </g>
              <circle
                cx="72"
                cy="86"
                r="44"
                className="fill-white"
                opacity={paleness}
              />
              {floppyEars && (
                <Ears
                  species={species}
                  variant={ears}
                  color={pattern === 1 ? coatSecondary : coatPrimary}
                  innerColor={accent}
                />
              )}
              <Face
                species={species}
                mood={mood}
                blinking={idle}
                muzzleColor={accent}
                lightMuzzle={solid}
              />
              {bandageRegion && bandageOnHead && (
                <Bandage region={bandageRegion} floppyEars={floppyEars} />
              )}
            </motion.g>
          </motion.g>
        </motion.g>

        {onRegionTap && (
          <TapRegions floppyEars={floppyEars} onRegionTap={onRegionTap} />
        )}
      </g>

      {examined && (
        // A slow scanning ring while the AI looks at the check.
        <motion.circle
          data-examined
          cx="124"
          cy="110"
          r="104"
          fill="none"
          className="stroke-sky-ink"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="10 14"
          style={{ originX: 0.5, originY: 0.5 }}
          animate={idle ? { rotate: 360 } : { rotate: 0 }}
          transition={
            idle
              ? { duration: 10, ease: "linear", repeat: Infinity }
              : undefined
          }
        />
      )}
    </svg>
  );
}
