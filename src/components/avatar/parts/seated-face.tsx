import { motion } from "motion/react";

import type { Species } from "@/lib/types/common";
import type { AvatarTraits } from "@/lib/types/pet";

import { SEATED_CONTOURS } from "../artwork/seated-contours";
import { AVATAR_MOODS } from "../types";

import { mixHex } from "./coat";
import { pivot } from "./pivot";
import { SEATED_MUZZLES } from "./seated-anatomy";

const EYE_CENTERS = {
  dog: [
    [419, 424],
    [653, 424],
  ],
  cat: [
    [408, 473],
    [664, 473],
  ],
} as const;

export function SeatedFace({
  species,
  muzzle,
  mood,
  idle,
  eyes,
  markings,
  accent,
  muzzleColor,
  secondary,
  dark,
  id,
}: {
  species: Species;
  muzzle: "standard" | keyof typeof SEATED_MUZZLES;
  mood: number;
  idle: boolean;
  eyes: readonly [AvatarTraits["eyeColorRight"], AvatarTraits["eyeColorLeft"]];
  markings: NonNullable<AvatarTraits["markings"]>;
  accent?: string;
  muzzleColor: string;
  secondary: string;
  dark: boolean;
  id: string;
}) {
  const drawing = SEATED_CONTOURS[species];
  const dog = species === "dog";
  const ink = dark ? "#E3D2C0" : dog ? "#63402D" : "#65584F";
  const mouthInk = dog ? "#925343" : "#955B5F";
  const muzzleShape =
    muzzle === "standard" ? undefined : SEATED_MUZZLES[muzzle];
  const tired = mood === AVATAR_MOODS.unwell;
  const worried = mood === AVATAR_MOODS.worried;
  const hasMask = markings.includes("muzzleMask");
  const fur = hasMask
    ? mixHex(accent ?? secondary, "#FFFFFF", 0.46)
    : muzzleColor;

  return (
    <g data-muzzle={muzzle}>
      {drawing.eyes.map(
        ([aperture, iris, highlight, glint, rim, brow], index) => {
          const clip = `${id}-eye-${index}`;
          const [x, y] = EYE_CENTERS[species][index];
          const color = eyes[index];
          return (
            <g key={clip}>
              {!tired && (
                <path
                  d={brow}
                  fill={ink}
                  transform={
                    worried
                      ? `rotate(${index === 0 ? -8 : 8} ${x} ${y - 88})`
                      : undefined
                  }
                />
              )}
              <g
                transform={
                  tired
                    ? `translate(0 ${y}) scale(1 .58) translate(0 ${-y})`
                    : undefined
                }
              >
                <motion.g
                  style={pivot(x, y)}
                  animate={
                    idle && !tired
                      ? {
                          scaleY: dog ? [1, 1, 0.08, 1] : [1, 1, 0.45, 0.07, 1],
                        }
                      : { scaleY: 1 }
                  }
                  transition={
                    idle && !tired
                      ? {
                          duration: dog ? 4.1 : 6,
                          times: dog
                            ? [0, 0.91, 0.94, 1]
                            : [0, 0.74, 0.86, 0.91, 1],
                          repeat: Infinity,
                        }
                      : { duration: 0 }
                  }
                >
                  <clipPath id={clip}>
                    <path d={aperture} />
                  </clipPath>
                  <path d={aperture} fill="#FFFCF6" />
                  <g clipPath={`url(#${clip})`}>
                    <path
                      d={iris}
                      data-iris={color ?? undefined}
                      fill={color ?? (dog ? "#4A3025" : "#566645")}
                    />
                    {color && (
                      <ellipse
                        cx={x}
                        cy={y}
                        rx={dog ? 26 : 24}
                        ry={dog ? 39 : 32}
                        fill="#332A2A"
                      />
                    )}
                    <path d={highlight} fill="white" />
                    <path d={glint} fill="#FFFAEE" />
                  </g>
                  <path
                    d={rim}
                    fill="none"
                    stroke={ink}
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </motion.g>
              </g>
            </g>
          );
        },
      )}
      {markings.includes("eyebrows") && (
        <g fill={accent ?? (dog ? "#E8B773" : ink)} data-marking="eyebrows">
          {dog ? (
            <>
              <ellipse cx="406" cy={320} rx="24" ry="11" />
              <ellipse cx="666" cy={320} rx="24" ry="11" />
            </>
          ) : (
            <path
              d="M466 378 L486 312 L512 358 L536 306 L560 358 L586 312 L606 378 L582 378 L572 346 L548 386 L536 346 L524 386 L500 346 L490 378 Z"
              opacity={accent ? 0.85 : 0.45}
            />
          )}
        </g>
      )}
      <path
        d={muzzleShape?.path ?? drawing.muzzle}
        fill={fur}
        data-marking={hasMask ? "muzzleMask" : undefined}
      />
      {!muzzleShape && drawing.muzzleShade && (
        <path d={drawing.muzzleShade} fill={mixHex(fur, "#805B40", 0.13)} />
      )}
      <g
        transform={muzzleShape ? `translate(0 ${muzzleShape.drop})` : undefined}
      >
        <path d={drawing.nose} fill={dog ? "#493022" : "#BC7879"} />
        {tired || worried ? (
          <path
            d="M492 628 Q536 605 580 628"
            stroke={mouthInk}
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
        ) : (
          <path d={drawing.mouth} fill={mouthInk} />
        )}
        {drawing.whiskers.map((path) => (
          <path key={path} d={path} fill={ink} opacity=".75" />
        ))}
      </g>
    </g>
  );
}
