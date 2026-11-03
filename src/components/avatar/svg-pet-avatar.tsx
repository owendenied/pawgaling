"use client";

import {
  motion,
  useAnimationControls,
  useReducedMotionConfig,
} from "motion/react";
import { useId, useImperativeHandle } from "react";

import { useScreenMood } from "@/components/design/screen-mood";
import { BRAND_COLORS } from "@/lib/design/brand-colors";
import { MOOD_RULES } from "@/lib/design/moods";
import { bodyRegionFromNumber } from "@/lib/types/body-regions";
import { cn } from "@/lib/utils";

import { coatTone, mixHex } from "./parts/coat";
import { TapRegions } from "./parts/regions";
import {
  Bandage,
  Collar,
  Ears,
  earsHangInFront,
  Face,
  FAR_LEG_REGIONS,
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

// The body is a chunky pill sitting low on short legs; the head is a ball
// in front of it.
const BODY = { x: 82, y: 106, width: 108, height: 64, rx: 32 } as const;
const HEAD = { cx: 72, cy: 86, r: 44 } as const;
const FAR_LEGS = [100, 162] as const;
const NEAR_LEGS = [82, 146] as const;

// A worried pet's head sinks a little; an unwell one's droops and tilts.
// Small enough that the face stays inside its hit areas.
const HEAD_POSTURE: Record<number, string | undefined> = {
  [AVATAR_MOODS.worried]: "translate(0 1.5)",
  [AVATAR_MOODS.unwell]: "translate(0 3) rotate(-4 72 130)",
};

function clamp(value: number): number {
  return Math.min(100, Math.max(0, value));
}

/**
 * The avatar drawn in SVG, a vinyl toy of the pet, shown whenever the
 * Rive file can't be: while it loads, if it fails, or before it exists.
 * Mirrors the pet's health through the contract props in ./types.ts and
 * idles while the screen allows motion. `PetAvatar` gives it its label
 * and hides it on emergency screens.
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
  const kind = variantOf(["solid", "patches", "tabby"] as const, pattern);
  const floppyEars = earsHangInFront(species, ears);
  const bandageRegion = bodyRegionFromNumber(props.bandage);
  const bandageOnHead =
    bandageRegion !== null && HEAD_REGIONS.includes(bandageRegion);
  const bandageOnFarLeg =
    bandageRegion !== null && FAR_LEG_REGIONS.includes(bandageRegion);
  const scale = variantOf(BUILD_SCALES, build);

  // The whole pet looks paler as health drops: legs, ears and tail too.
  const paleness = ((100 - health) / 100) * 0.35;
  const coat = mixHex(coatPrimary, BRAND_COLORS.white, paleness);
  const markings = mixHex(coatSecondary, BRAND_COLORS.white, paleness);
  // How the coat reads decides the face's rims and the shading's strength.
  const tone = coatTone(coatPrimary);
  const light = tone === "light";
  const dark = tone === "dark";
  // The right eye sits half inside the head patch on a patched coat.
  const rims = [
    dark,
    dark || (kind === "patches" && coatTone(coatSecondary) === "dark"),
  ] as const;
  // A light coat's tail is drawn a shade darker, so it shows on the wall.
  const tailColor = light ? mixHex(coat, BRAND_COLORS.ink, 0.1) : coat;
  const sock = light ? "fill-white" : "fill-muzzle";
  const shine = dark ? 0.15 : 0.32;

  const bandage = bandageRegion && (
    <Bandage region={bandageRegion} floppyEars={floppyEars} />
  );

  return (
    <svg
      viewBox="0 0 240 200"
      aria-hidden
      className={cn("overflow-visible", className)}
    >
      <defs>
        <clipPath id={`${id}-body`}>
          <rect {...BODY} />
        </clipPath>
        <clipPath id={`${id}-head`}>
          <circle {...HEAD} />
        </clipPath>
      </defs>

      {/* The soft floor shadow. */}
      <ellipse
        cx="128"
        cy="188"
        rx="78"
        ry="7.5"
        className="fill-ink"
        opacity="0.14"
      />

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
              color={tailColor}
              wagging={wagging}
            />

            {/* Far legs (the pet's right), in the shade behind the body. */}
            <g fill={coat}>
              {FAR_LEGS.map((x) => (
                <rect key={x} x={x} y="140" width="18" height="46" rx="9" />
              ))}
            </g>
            <g className="fill-ink" opacity="0.12">
              {FAR_LEGS.map((x) => (
                <rect key={x} x={x} y="140" width="18" height="46" rx="9" />
              ))}
            </g>
            {bandageOnFarLeg && bandage}

            <rect {...BODY} fill={coat} />
            <g clipPath={`url(#${id}-body)`}>
              <Markings part="body" pattern={pattern} color={markings} />
              {kind === "patches" && (
                // A light belly, like the muzzle and socks.
                <ellipse cx="130" cy="166" rx="34" ry="10" className={sock} />
              )}
              {/* The underside, out of the light. */}
              <ellipse
                cx="142"
                cy="176"
                rx="80"
                ry="20"
                className="fill-ink"
                opacity="0.12"
              />
            </g>
            {/* The shine along the back. */}
            <ellipse
              cx="138"
              cy="114"
              rx="30"
              ry="4.5"
              className="fill-white"
              opacity={shine}
            />

            {/* Near legs (the pet's left), in white socks; the front one
                waves. */}
            <motion.g animate={paw} style={{ originX: 0.5, originY: 0 }}>
              <rect
                x={NEAR_LEGS[0]}
                y="142"
                width="20"
                height="44"
                rx="10"
                fill={coat}
              />
              <ellipse cx="92" cy="182.5" rx="10" ry="4.5" className={sock} />
            </motion.g>
            <rect
              x={NEAR_LEGS[1]}
              y="142"
              width="20"
              height="44"
              rx="10"
              fill={coat}
            />
            <ellipse cx="156" cy="182.5" rx="10" ry="4.5" className={sock} />

            {!bandageOnHead && !bandageOnFarLeg && bandage}

            <motion.g animate={head}>
              <g transform={HEAD_POSTURE[mood]}>
                {!floppyEars && (
                  <Ears
                    species={species}
                    variant={ears}
                    color={coat}
                    tone={tone}
                  />
                )}
                <Collar />
                <circle {...HEAD} fill={coat} />
                <g clipPath={`url(#${id}-head)`}>
                  <Markings part="head" pattern={pattern} color={markings} />
                  {/* The light comes from the top left, so the lower right
                      of the head is a little darker; more on a light coat,
                      so its edge shows against the wall. */}
                  <circle
                    cx="94"
                    cy="106"
                    r="42"
                    className="fill-ink"
                    opacity={light ? 0.12 : 0.08}
                  />
                </g>
                <ellipse
                  cx="54"
                  cy="58"
                  rx="17"
                  ry="8.5"
                  transform="rotate(-24 54 58)"
                  className="fill-white"
                  opacity={dark ? 0.16 : 0.34}
                />
                {floppyEars && (
                  <Ears
                    species={species}
                    variant={ears}
                    color={kind === "patches" ? markings : coat}
                    tone={tone}
                  />
                )}
                <Face
                  species={species}
                  mood={mood}
                  blinking={idle}
                  tone={tone}
                  rims={rims}
                  clipId={`${id}-face`}
                />
                {bandageOnHead && bandage}
              </g>
            </motion.g>
          </motion.g>
        </motion.g>

        {onRegionTap && (
          <TapRegions floppyEars={floppyEars} onRegionTap={onRegionTap} />
        )}
      </g>

      {examined && (
        // A slow, light scanning ring while the AI looks at the check.
        <motion.circle
          data-examined
          cx="124"
          cy="110"
          r="104"
          fill="none"
          className="stroke-sky-ink"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="10 14"
          opacity="0.6"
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
