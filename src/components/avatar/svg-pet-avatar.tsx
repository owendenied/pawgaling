"use client";

import {
  motion,
  useAnimationControls,
  useReducedMotionConfig,
} from "motion/react";
import { useEffect, useId, useImperativeHandle } from "react";

import { useScreenMood } from "@/components/design/screen-mood";
import { BRAND_COLORS } from "@/lib/design/brand-colors";
import { MOOD_RULES } from "@/lib/design/moods";
import {
  bodyRegionFromNumber,
  type BodyRegion,
} from "@/lib/types/body-regions";
import { AVATAR_PATTERNS } from "@/lib/types/pet";
import { cn } from "@/lib/utils";

import {
  BODY,
  HEAD,
  earShape,
  furShape,
  muzzleShape,
  tailShape,
} from "./parts/anatomy";
import { CoatPattern } from "./parts/coat-art";
import { coatPalette, coatTone, mixHex } from "./parts/coat";
import { pivot } from "./parts/pivot";
import { TapRegions } from "./parts/regions";
import {
  Bandage,
  Collar,
  Ears,
  Face,
  FAR_LEG_REGIONS,
  HEAD_REGIONS,
  RecoveryCone,
  Tail,
  variantOf,
} from "./parts/shapes";
import { AVATAR_MOODS, type PetAvatarProps } from "./types";

export type SvgPetAvatarProps = Omit<PetAvatarProps, "aria-label"> & {
  selectedRegion?: BodyRegion | null;
};

// small, medium, large
const BUILD_SCALES = [0.88, 1, 1.12] as const;
const KNOWN_MOODS: readonly number[] = Object.values(AVATAR_MOODS);

// The body is a chunky pill sitting low on short legs; the head is a ball
// in front of it.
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
 * The avatar drawn in SVG, a vinyl toy of the pet, from the side.
 * Mirrors the pet's health through the contract props in ./types.ts and
 * idles while the screen allows motion. `PetAvatar` gives it its label
 * and hides it on emergency screens.
 */
export function SvgPetAvatar(props: SvgPetAvatarProps) {
  const {
    species,
    pattern,
    ears,
    tail,
    build,
    coatType,
    muzzle,
    eyeColorLeft,
    eyeColorRight,
    markings = [],
    customSkin,
    examined,
    onRegionTap,
    selectedRegion,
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
  const gestures =
    !reduceMotion && rules.motion === "full" && !examined && !onRegionTap;

  useEffect(() => {
    if (gestures) return;
    jump.stop();
    head.stop();
    paw.stop();
    jump.set({ y: 0 });
    head.set({ y: 0 });
    paw.set({ rotate: 0 });
  }, [gestures, jump, head, paw]);

  useImperativeHandle(
    ref,
    () => ({
      celebrate: () => {
        if (!gestures) return;
        void jump.start({
          y: [0, -26, 0, -12, 0],
          transition: { duration: 0.9, ease: "easeOut" },
        });
      },
      eat: () => {
        if (!gestures) return;
        void head.start({ y: [0, 7, 0, 7, 0], transition: { duration: 0.9 } });
      },
      wave: () => {
        if (!gestures) return;
        void paw.start({
          rotate: [0, 55, 35, 55, 0],
          transition: { duration: 1.1 },
        });
      },
    }),
    [jump, head, paw, gestures],
  );

  const idle = !reduceMotion && rules.motion !== "none";
  const wagging =
    idle && gestures && mood <= AVATAR_MOODS.neutral && energy >= 40;
  // Low energy breathes slower: 2 s when full of energy, 4 s when drained.
  const breathSeconds = 2 + ((100 - energy) / 100) * 2;
  const ear = earShape(species, ears);
  const tailArt = tailShape(species, tail);
  const snout = muzzleShape(species, muzzle);
  const fur = furShape(coatType, species);
  const patched = pattern === AVATAR_PATTERNS.patches;
  const pointed = pattern === AVATAR_PATTERNS.pointed;
  const bandageRegion = bodyRegionFromNumber(props.bandage);
  const bandageOnHead =
    bandageRegion !== null && HEAD_REGIONS.includes(bandageRegion);
  const bandageOnFarLeg =
    bandageRegion !== null && FAR_LEG_REGIONS.includes(bandageRegion);
  const scale = variantOf(BUILD_SCALES, build);

  const {
    primary: coat,
    secondary,
    accent,
    accessory,
    tail: tailColor,
    tone,
  } = coatPalette(props, health);
  const light = tone === "light";
  const dark = tone === "dark";
  const patternTone = coatTone(secondary);
  const fullMask =
    pointed || (species === "dog" && pattern === AVATAR_PATTERNS.mask);
  const faceTone = fullMask ? patternTone : tone;
  const rims = [
    faceTone === "dark",
    faceTone === "dark" || (patched && patternTone === "dark"),
  ] as const;
  const sock = light ? "fill-white" : "fill-muzzle";
  const shine = dark ? 0.15 : 0.32;
  const sockMarking = markings.includes("socks");
  const boots = sockMarking || pointed;
  const bootColor = sockMarking
    ? props.coatTertiary
      ? accent
      : BRAND_COLORS.white
    : secondary;
  const muzzleColor = markings.includes("muzzleMask")
    ? mixHex(props.coatTertiary ? accent : secondary, BRAND_COLORS.white, 0.42)
    : undefined;
  const bandageSpot =
    bandageRegion === "ears"
      ? ear.bandage
      : bandageRegion === "tail"
        ? tailArt.bandage
        : bandageRegion === "mouth"
          ? ([
              82 + (snout.mouthX ?? 0),
              110 + (snout.mouthY ?? 0),
              -15,
            ] as const)
          : undefined;

  const bandage = bandageRegion && (
    <Bandage
      region={bandageRegion}
      spot={bandageSpot}
      healing={props.healing}
    />
  );
  const headShape = fur.head ? <path d={fur.head} /> : <circle {...HEAD} />;
  const bodyShape = fur.body ? <path d={fur.body} /> : <rect {...BODY} />;

  return (
    <svg
      viewBox="0 0 240 200"
      aria-hidden
      className={cn("overflow-visible", className)}
    >
      <defs>
        <clipPath id={`${id}-body`}>{bodyShape}</clipPath>
        <clipPath id={`${id}-head`}>{headShape}</clipPath>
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
            data-coat={fur.name}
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
              shape={tailArt}
              color={
                pointed ||
                (species === "cat" && pattern === AVATAR_PATTERNS.saddle)
                  ? secondary
                  : tailColor
              }
              tip={pattern === AVATAR_PATTERNS.custom ? accent : undefined}
              wagging={wagging}
            >
              {bandageRegion === "tail" && bandage}
            </Tail>

            {/* Far legs (the pet's right), in the shade behind the body. */}
            <g fill={coat}>
              {FAR_LEGS.map((x) => (
                <rect key={x} x={x} y="140" width="18" height="46" rx="9" />
              ))}
            </g>
            {boots && (
              <g fill={bootColor}>
                {FAR_LEGS.map((x) => (
                  <rect key={x} x={x} y="171" width="18" height="15" rx="7.5" />
                ))}
              </g>
            )}
            <g className="fill-ink" opacity="0.12">
              {FAR_LEGS.map((x) => (
                <rect key={x} x={x} y="140" width="18" height="46" rx="9" />
              ))}
            </g>
            {bandageOnFarLeg && bandage}

            <g fill={coat}>{bodyShape}</g>
            <g clipPath={`url(#${id}-body)`}>
              <CoatPattern
                part="body"
                pattern={pattern}
                color={secondary}
                accent={accent}
                species={species}
              />
              {patched && (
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
            <motion.g animate={paw} style={pivot(92, 142)}>
              <rect
                x={NEAR_LEGS[0]}
                y="142"
                width="20"
                height="44"
                rx="10"
                fill={coat}
              />
              {boots ? (
                <rect
                  data-marking={sockMarking ? "socks" : undefined}
                  x={NEAR_LEGS[0]}
                  y="169"
                  width="20"
                  height="17"
                  rx="8.5"
                  fill={bootColor}
                />
              ) : (
                <ellipse cx="92" cy="182.5" rx="10" ry="4.5" className={sock} />
              )}
              {bandageRegion === "front_left_leg" && bandage}
            </motion.g>
            <rect
              x={NEAR_LEGS[1]}
              y="142"
              width="20"
              height="44"
              rx="10"
              fill={coat}
            />
            {boots ? (
              <rect
                x={NEAR_LEGS[1]}
                y="169"
                width="20"
                height="17"
                rx="8.5"
                fill={bootColor}
              />
            ) : (
              <ellipse cx="156" cy="182.5" rx="10" ry="4.5" className={sock} />
            )}

            {!bandageOnHead &&
              !bandageOnFarLeg &&
              bandageRegion !== "front_left_leg" &&
              bandageRegion !== "tail" &&
              bandage}

            <motion.g animate={head}>
              <g transform={HEAD_POSTURE[mood]}>
                {customSkin?.recoveryCone && <RecoveryCone />}
                <Collar skin={customSkin} accent={accessory} />
                {!ear.front && (
                  <Ears
                    shape={ear}
                    color={pointed ? secondary : coat}
                    tone={tone}
                  />
                )}
                <g fill={coat}>{headShape}</g>
                <g clipPath={`url(#${id}-head)`}>
                  <CoatPattern
                    part="head"
                    pattern={pattern}
                    color={secondary}
                    accent={accent}
                    species={species}
                  />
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
                {ear.front && (
                  <Ears
                    shape={ear}
                    color={patched || pointed ? secondary : coat}
                    tone={tone}
                  />
                )}
                <Face
                  species={species}
                  muzzle={snout}
                  eyeColors={[eyeColorLeft, eyeColorRight]}
                  markings={markings}
                  accent={props.coatTertiary && accent}
                  muzzleColor={muzzleColor}
                  mood={mood}
                  blinking={idle}
                  tone={faceTone}
                  rims={rims}
                  clipId={`${id}-face`}
                />
                {bandageOnHead && bandage}
              </g>
            </motion.g>
          </motion.g>
        </motion.g>

        {onRegionTap && (
          <TapRegions
            ears={ear}
            tail={tailArt}
            muzzle={snout}
            fur={fur}
            headTransform={HEAD_POSTURE[mood]}
            selectedRegion={selectedRegion}
            onRegionTap={onRegionTap}
          />
        )}
      </g>

      {examined && (
        // While the AI looks at the check: a faint ube ring with one arc
        // travelling round it, slowly. Still with reduced motion.
        <g data-examined>
          <circle
            cx="124"
            cy="110"
            r="104"
            fill="none"
            className="stroke-ube"
            strokeWidth="3"
            opacity="0.15"
          />
          <motion.circle
            cx="124"
            cy="110"
            r="104"
            fill="none"
            className="stroke-ube"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="120 534"
            opacity="0.7"
            style={{ originX: 0.5, originY: 0.5 }}
            animate={idle ? { rotate: 360 } : { rotate: 0 }}
            transition={
              idle
                ? { duration: 2.4, ease: "linear", repeat: Infinity }
                : undefined
            }
          />
        </g>
      )}
    </svg>
  );
}
