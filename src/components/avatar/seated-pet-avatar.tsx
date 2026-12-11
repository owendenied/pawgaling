"use client";

import {
  motion,
  useAnimationControls,
  useReducedMotionConfig,
} from "motion/react";
import { useEffect, useId, useImperativeHandle, type ReactNode } from "react";

import { useScreenMood } from "@/components/design/screen-mood";
import { MOOD_RULES } from "@/lib/design/moods";
import {
  bodyRegionFromNumber,
  type BodyRegion,
} from "@/lib/types/body-regions";
import {
  AVATAR_FIGURES,
  AVATAR_PATTERNS,
  DEFAULT_AVATAR_SKIN,
} from "@/lib/types/pet";
import { cn } from "@/lib/utils";

import { SEATED_CONTOURS } from "./artwork/seated-contours";
import { earShape, furShape, muzzleShape, tailShape } from "./parts/anatomy";
import { CoatPattern } from "./parts/coat-art";
import { coatPalette, coatTone, mixHex, relativeLuminance } from "./parts/coat";
import {
  SEATED_BODIES,
  SEATED_CAT_EARS,
  SEATED_CAT_PLUSH_TEXTURE,
  SEATED_EARS,
  SEATED_HEAD_PROFILES,
  SEATED_TAILS,
  SEATED_TEXTURES,
  flickTailTip,
  seatedBody,
} from "./parts/seated-anatomy";
import { SeatedFace } from "./parts/seated-face";
import { Bandage, Collar, HEAD_REGIONS, variantOf } from "./parts/shapes";
import type { SvgPetAvatarProps } from "./svg-pet-avatar";
import { AVATAR_MOODS } from "./types";

const P = AVATAR_PATTERNS;
const HEAD_PATTERN = "translate(218 226) scale(7.25 5.85) translate(-28 -42)";
const BODY_PATTERN = "translate(210 643) scale(6.1 9.4) translate(-82 -106)";
const NECK = "translate(536 725) scale(4.9) translate(-72 -122)";
const SCALES = [0.9, 1, 1.08];
const TAIL_FLICK = [0, 0, -56, 17, -9, 0, 0];
const FLICK_TIMING = {
  duration: 6,
  times: [0, 0.69, 0.73, 0.76, 0.8, 0.85, 1],
  repeat: Infinity,
};
const SPOTS = {
  head: [536, 311, -10],
  ears: [807, 310, 36],
  eyes: [650, 450, 0],
  mouth: [606, 611, -12],
  chest: [536, 824, -12],
  belly: [536, 1045, 0],
  back: [386, 890, -23],
  front_left_leg: [627, 1202, 0],
  front_right_leg: [442, 1202, 0],
  back_left_leg: [768, 1100, -25],
  back_right_leg: [304, 1100, 25],
  tail: [916, 1010, -60],
} as const satisfies Record<BodyRegion, readonly [number, number, number]>;

function Paths({ paths }: { paths: readonly string[] }) {
  return paths.map((path) => <path d={path} key={path} />);
}

function RegionHit({
  region,
  active,
  onTap,
  children,
}: {
  region: BodyRegion;
  active: boolean;
  onTap: (region: BodyRegion) => void;
  children: ReactNode;
}) {
  return (
    <g
      data-region={region}
      data-selected={active || undefined}
      className={cn(
        "cursor-pointer",
        active
          ? "fill-ube/20 text-ube/25"
          : "fill-transparent text-transparent hover:fill-ube/15 hover:text-ube/15",
      )}
      onClick={() => onTap(region)}
    >
      {children}
    </g>
  );
}

export function SeatedPetAvatar(props: SvgPetAvatarProps) {
  const {
    species,
    pattern,
    ears,
    tail,
    build,
    coatType,
    muzzle,
    customSkin,
    examined,
    markings = [],
    coatTertiary,
    onRegionTap,
    selectedRegion,
    ref,
    className,
  } = props;
  const dog = species === "dog";
  const drawing = SEATED_CONTOURS[species];
  const body = seatedBody(props.figure) ?? SEATED_BODIES[AVATAR_FIGURES.seated];
  const fur = furShape(coatType, species).name;
  const texture =
    !dog && fur === "wire" ? SEATED_CAT_PLUSH_TEXTURE : SEATED_TEXTURES[fur];
  const muzzleKind = muzzleShape(species, muzzle).name;
  const headPath =
    muzzleKind === "standard" || muzzleKind === "bearded"
      ? drawing.head
      : SEATED_HEAD_PROFILES[muzzleKind];
  const bodyPath = body.path || drawing.body;
  const ear = earShape(species, ears).name;
  const tailName = tailShape(species, tail).name;
  const tailArt =
    SEATED_TAILS[tailName === "straight" && !dog ? "upright" : tailName];
  const canonicalEars = dog ? ear === "button" : ear === "pointy";
  const canonicalTail = dog ? tailName === "curled" : tailName === "kinked";
  const earPath = (!dog ? SEATED_CAT_EARS[ear] : undefined) ?? SEATED_EARS[ear];
  const earPaths = canonicalEars
    ? [drawing.ears[0][0], drawing.ears[1][0]]
    : [earPath, ear === "earTipped" ? SEATED_EARS.pointy : earPath];
  const mirror = !canonicalEars ? "translate(1072 0) scale(-1 1)" : undefined;
  const tailPath = canonicalTail ? drawing.tail[0] : tailArt.path;
  const tailWidth = canonicalTail ? 0 : tailArt.width;
  const bandage = bodyRegionFromNumber(props.bandage);
  const onHead = bandage !== null && HEAD_REGIONS.includes(bandage);
  const id = useId().replace(/[^\w-]/g, "");
  const rules = MOOD_RULES[useScreenMood()];
  const reduced = useReducedMotionConfig() ?? false;
  const mood =
    props.mood >= 0 &&
    props.mood <= AVATAR_MOODS.unwell &&
    Number.isInteger(props.mood)
      ? props.mood
      : AVATAR_MOODS.neutral;
  const allowMotion =
    !reduced && rules.motion === "full" && !examined && !onRegionTap;
  const lively =
    allowMotion && mood <= AVATAR_MOODS.neutral && props.energy >= 40;
  const flicking = lively && !dog && canonicalTail;
  const tip = (path: string) => ({
    d: flicking ? TAIL_FLICK.map((bend) => flickTailTip(path, bend)) : path,
  });
  const tailTiming = flicking ? FLICK_TIMING : { duration: 0 };
  const wagging = lively && !flicking;
  const breathe = allowMotion
    ? { scaleY: dog ? [1, 1.015, 1] : [1, 1.009, 1] }
    : { scaleY: 1 };
  const jump = useAnimationControls();
  const nod = useAnimationControls();
  const wave = useAnimationControls();
  const headY =
    body.headDrop +
    (!dog && muzzleKind === "snub" ? 33 : 0) +
    (mood >= AVATAR_MOODS.worried ? 18 : 0);

  useEffect(() => {
    if (allowMotion) return;
    jump.stop();
    nod.stop();
    wave.stop();
    jump.set({ y: 0 });
    nod.set({ y: 0 });
    wave.set({ rotate: 0 });
  }, [allowMotion, jump, nod, wave]);

  useImperativeHandle(
    ref,
    () => ({
      celebrate: () => {
        if (allowMotion)
          void jump.start({ y: [0, -55, 0], transition: { duration: 0.55 } });
      },
      eat: () => {
        if (allowMotion)
          void nod.start({
            y: [0, 38, 0, 28, 0],
            transition: { duration: 0.85 },
          });
      },
      wave: () => {
        if (allowMotion)
          void wave.start({
            rotate: [0, -32, -18, -32, 0],
            transition: { duration: 0.9 },
          });
      },
    }),
    [allowMotion, jump, nod, wave],
  );

  const { primary, secondary, accent, accessory } = coatPalette(
    props,
    Math.max(0, Math.min(100, props.health)),
  );
  const pointed = pattern === P.pointed;
  const custom = pattern === P.custom;
  const tabby = !dog && pattern === P.tabby;
  const darkMask =
    dog &&
    pattern === P.mask &&
    (relativeLuminance(secondary) ?? 1) < (relativeLuminance(primary) ?? 0);
  const pale = coatTone(primary) === "light";
  const bodyColor = pale ? mixHex(primary, "#746257", 0.14) : primary;
  const shade = mixHex(bodyColor, "#332A30", 0.18);
  const face = pale
    ? mixHex(primary, "#746257", 0.1)
    : mixHex(primary, "#FFFFFF", dog ? 0.09 : 0.11);
  const faceMask = (dog && pattern === P.mask && !darkMask) || pointed;
  const paws = markings.includes("socks")
    ? coatTertiary
      ? accent
      : "#FBF2E6"
    : pointed
      ? secondary
      : mixHex(primary, "#FFF8EF", 0.68);
  const muzzleColor = mixHex(
    darkMask ? secondary : primary,
    "#FFF8EF",
    darkMask ? 0.48 : 0.73,
  );
  const earColor = pointed
    ? secondary
    : dog
      ? mixHex(primary, "#562E20", 0.55)
      : primary;
  const tailColor =
    pointed || (!dog && pattern === P.saddle) ? secondary : primary;
  const withCollar =
    customSkin?.bandana ||
    (customSkin?.charm ?? DEFAULT_AVATAR_SKIN.charm) !== "none";
  const scale = variantOf(SCALES, build);
  const partBandage =
    bandage &&
    (() => {
      const [x, y, angle] = bandage === "tail" ? tailArt.spot : SPOTS[bandage];
      return (
        <g transform={`translate(${x} ${y}) scale(5.2)`} pointerEvents="none">
          <Bandage
            region={bandage}
            spot={[0, 0, angle]}
            healing={props.healing}
          />
        </g>
      );
    })();
  const hit = (region: BodyRegion, child: ReactNode) =>
    onRegionTap && (
      <RegionHit
        region={region}
        active={selectedRegion === region}
        onTap={onRegionTap}
      >
        {child}
      </RegionHit>
    );

  return (
    <svg
      viewBox="0 0 1560 1300"
      aria-hidden
      className={cn("overflow-visible", className)}
    >
      <defs>
        <clipPath id={`${id}-face`}>
          {texture && <path d={texture} />}
          <path d={headPath} />
        </clipPath>
        <clipPath id={`${id}-body`}>
          <path d={bodyPath} />
        </clipPath>
        <clipPath id={`${id}-tail`}>
          <motion.path
            d={tailPath}
            animate={tip(tailPath)}
            transition={tailTiming}
          />
        </clipPath>
      </defs>
      <g
        transform="translate(202 -20)"
        data-figure={body.name}
        data-character={dog ? "aspin" : "puspin"}
      >
        <ellipse
          cx="536"
          cy="1241"
          rx="356"
          ry="44"
          fill="var(--color-ink)"
          opacity=".16"
        />
        <g
          transform={`translate(536 1257) scale(${scale}) translate(-536 -1257)`}
        >
          <motion.g animate={jump} data-coat={fur}>
            <motion.g
              style={{ transformOrigin: "760px 1195px" }}
              animate={
                wagging
                  ? {
                      rotate: dog
                        ? [0, 0, 5, -8, 4, -5, 0]
                        : [0, 0, -2.8, 1.5, 0],
                    }
                  : { rotate: 0 }
              }
              transition={
                wagging
                  ? {
                      duration: dog ? 4.1 : 6,
                      times: dog
                        ? [0, 0.36, 0.42, 0.47, 0.52, 0.57, 1]
                        : [0, 0.69, 0.74, 0.79, 1],
                      repeat: Infinity,
                    }
                  : { duration: 0 }
              }
            >
              <g data-tail={tailName}>
                <motion.path
                  d={tailPath}
                  animate={tip(tailPath)}
                  transition={tailTiming}
                  fill={tailWidth ? "none" : tailColor}
                  stroke={tailWidth ? tailColor : undefined}
                  strokeWidth={tailWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {canonicalTail && (
                  <g clipPath={`url(#${id}-tail)`}>
                    <motion.path
                      d={drawing.tail[1]}
                      fill={shade}
                      animate={tip(drawing.tail[1])}
                      transition={tailTiming}
                    />
                    {(dog ? !pointed && !darkMask : tabby || custom) && (
                      <g fill={custom ? accent : secondary}>
                        {drawing.tail.slice(2).map((path) => (
                          <motion.path
                            key={path}
                            d={path}
                            animate={tip(path)}
                            transition={tailTiming}
                          />
                        ))}
                      </g>
                    )}
                  </g>
                )}
                {bandage === "tail" && partBandage}
              </g>
            </motion.g>
            <motion.g
              style={{ transformOrigin: "536px 1257px" }}
              animate={breathe}
              transition={
                allowMotion
                  ? {
                      duration: dog ? 3.3 : 4.6,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }
                  : { duration: 0 }
              }
            >
              <path d={bodyPath} fill={bodyColor} />
              <g clipPath={`url(#${id}-body)`}>
                <g fill={shade}>
                  <Paths paths={drawing.bodyShades} />
                </g>
                <path
                  d={drawing.chest}
                  fill={
                    pointed || darkMask
                      ? bodyColor
                      : mixHex(primary, dog ? secondary : "#FFF8EF", 0.7)
                  }
                />
                {tabby ? (
                  <g data-pattern={pattern} fill={secondary}>
                    <Paths paths={drawing.tabbyBody} />
                  </g>
                ) : (
                  !darkMask && (
                    <g transform={BODY_PATTERN}>
                      <CoatPattern
                        part="body"
                        pattern={pattern}
                        color={secondary}
                        accent={accent}
                        species={species}
                      />
                    </g>
                  )
                )}
              </g>
            </motion.g>
            {drawing.paws.map(([paw, toe, otherToe], i) => (
              <motion.g
                key={paw}
                animate={i === 0 ? wave : undefined}
                style={{
                  transformOrigin: i === 0 ? "447px 1163px" : "622px 1163px",
                }}
              >
                <path
                  d={paw}
                  fill={paws}
                  data-marking={
                    markings.includes("socks") ? "socks" : undefined
                  }
                />
                <g fill={mixHex(paws, "#795C45", 0.27)}>
                  <Paths paths={[toe, otherToe]} />
                </g>
                {bandage === (i === 0 ? "front_right_leg" : "front_left_leg") &&
                  partBandage}
              </motion.g>
            ))}
            {bandage &&
              bandage !== "tail" &&
              bandage !== "front_right_leg" &&
              bandage !== "front_left_leg" &&
              !onHead &&
              partBandage}
            <g transform={`translate(0 ${headY})`}>
              <motion.g animate={nod}>
                <motion.g
                  style={{ transformOrigin: "536px 715px" }}
                  animate={
                    lively && dog
                      ? { rotate: [0, 0, -5, 1.2, 0] }
                      : { rotate: 0 }
                  }
                  transition={
                    lively && dog
                      ? {
                          duration: 4.1,
                          times: [0, 0.34, 0.43, 0.54, 1],
                          repeat: Infinity,
                        }
                      : { duration: 0 }
                  }
                >
                  {customSkin?.recoveryCone && (
                    <path
                      data-accessory="recovery-cone"
                      d="M397 731 L166 509 C130 470 173 444 240 427 Q536 378 832 427 C899 444 942 470 906 509 L675 731 Q536 841 397 731 Z"
                      className="fill-sky-tint stroke-sky-ink"
                      strokeWidth="10"
                    />
                  )}
                  {withCollar && (
                    <g transform={NECK}>
                      <Collar skin={customSkin} accent={accessory} />
                    </g>
                  )}
                  <g data-ears={ear}>
                    {earPaths.map((path, i) => (
                      <motion.g
                        key={i}
                        style={{
                          transformOrigin:
                            i === 0 ? "301px 333px" : "756px 348px",
                        }}
                        animate={
                          lively && dog
                            ? {
                                rotate:
                                  i === 0 ? [0, 0, 7, -2, 0] : [0, 0, -9, 2, 0],
                              }
                            : { rotate: 0 }
                        }
                        transition={
                          lively && dog
                            ? {
                                duration: 4.1,
                                times:
                                  i === 0
                                    ? [0, 0.35, 0.44, 0.52, 1]
                                    : [0, 0.4, 0.49, 0.57, 1],
                                repeat: Infinity,
                              }
                            : { duration: 0 }
                        }
                      >
                        <g transform={i === 1 ? mirror : undefined}>
                          <path d={path} fill={earColor} />
                          {canonicalEars && (
                            <path
                              d={drawing.ears[i][1]}
                              fill={
                                dog ? shade : mixHex(primary, "#D98080", 0.67)
                              }
                            />
                          )}
                        </g>
                      </motion.g>
                    ))}
                  </g>
                  {texture && <path d={texture} fill={face} />}
                  <path d={headPath} fill={face} />
                  <g clipPath={`url(#${id}-face)`}>
                    <path d={drawing.headShade} fill={bodyColor} />
                    {tabby ? (
                      <g data-pattern={pattern} fill={secondary}>
                        <Paths paths={drawing.tabbyHead} />
                      </g>
                    ) : darkMask ? (
                      <path
                        data-pattern={pattern}
                        d="M536 483 C485 478 425 492 397 536 C359 588 381 653 428 683 C484 719 588 719 644 683 C691 653 713 588 675 536 C647 492 587 478 536 483 Z"
                        fill={secondary}
                      />
                    ) : (
                      <g transform={HEAD_PATTERN}>
                        <CoatPattern
                          part="head"
                          pattern={pattern}
                          color={secondary}
                          accent={accent}
                          species={species}
                        />
                      </g>
                    )}
                    {markings.includes("blaze") && (
                      <path
                        data-marking="blaze"
                        d={
                          drawing.blaze ||
                          "M536 291 Q564 334 551 387 L570 454 L544 516 L510 495 L518 454 L500 402 Q520 352 536 291 Z"
                        }
                        fill={
                          coatTertiary
                            ? accent
                            : mixHex(secondary, "#FFF8EF", 0.38)
                        }
                      />
                    )}
                  </g>
                  <SeatedFace
                    species={species}
                    muzzle={muzzleKind}
                    mood={mood}
                    idle={allowMotion}
                    eyes={[props.eyeColorRight, props.eyeColorLeft]}
                    markings={markings}
                    accent={coatTertiary ? accent : undefined}
                    muzzleColor={muzzleColor}
                    secondary={secondary}
                    dark={coatTone(faceMask ? secondary : face) === "dark"}
                    id={id}
                  />
                  {onHead && partBandage}
                </motion.g>
              </motion.g>
            </g>
          </motion.g>
          {onRegionTap && (
            <g>
              {hit(
                "tail",
                <path
                  d={tailPath}
                  fill={tailWidth ? "none" : undefined}
                  stroke={tailWidth ? "currentColor" : undefined}
                  strokeWidth={tailWidth + 20}
                />,
              )}
              {hit("back", <ellipse cx="386" cy="885" rx="59" ry="62" />)}
              {hit("chest", <ellipse cx="536" cy="819" rx="108" ry="76" />)}
              {hit("belly", <ellipse cx="536" cy="1048" rx="130" ry="84" />)}
              {hit(
                "back_right_leg",
                <ellipse cx="304" cy="1107" rx="68" ry="104" />,
              )}
              {hit(
                "back_left_leg",
                <ellipse cx="768" cy="1107" rx="68" ry="104" />,
              )}
              {hit("front_right_leg", <path d={drawing.paws[0][0]} />)}
              {hit("front_left_leg", <path d={drawing.paws[1][0]} />)}
              <g transform={`translate(0 ${headY})`}>
                {hit(
                  "ears",
                  <>
                    <path d={earPaths[0]} />
                    <path d={earPaths[1]} transform={mirror} />
                  </>,
                )}
                {hit(
                  "head",
                  <>
                    <path d={headPath} />
                    {texture && <path d={texture} />}
                  </>,
                )}
                {hit(
                  "eyes",
                  <g>
                    <path d={drawing.eyes[0][0]} />
                    <path d={drawing.eyes[1][0]} />
                  </g>,
                )}
                {hit("mouth", <ellipse cx="536" cy="611" rx="129" ry="66" />)}
              </g>
            </g>
          )}
        </g>
      </g>
      {examined && (
        <ellipse
          data-examined
          cx="741"
          cy="695"
          rx="537"
          ry="553"
          className="stroke-ube"
          strokeWidth="16"
          fill="none"
          opacity=".2"
        />
      )}
    </svg>
  );
}
