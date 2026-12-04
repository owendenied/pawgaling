"use client";

import { useState } from "react";

import { PetAvatar } from "@/components/avatar/pet-avatar";
import { seatedBody } from "@/components/avatar/parts/seated-anatomy";
import {
  rivePetConfig,
  rivePetSupports,
  rivePetValues,
} from "@/components/avatar/rive/pet-view-model";
import { useRiveSupported } from "@/components/avatar/rive/rive-support";
import { usePetStill } from "@/components/avatar/rive/use-pet-still";
import {
  AVATAR_MOODS,
  type PetAvatarState,
  type PetAvatarTraits,
} from "@/components/avatar/types";
import { useScreenMood } from "@/components/design/screen-mood";
import { MOOD_RULES } from "@/lib/design/moods";
import { usePreferences } from "@/lib/design/preferences";
import type { Species } from "@/lib/types/common";
import { cn } from "@/lib/utils";

const SIZES = {
  28: "size-7",
  36: "size-9",
  44: "size-11",
  48: "size-12",
  64: "size-16",
} as const;

export type PetPhotoSize = keyof typeof SIZES;

const HEX = /^#[0-9a-fA-F]{6}$/;

/**
 * The second tone for a silhouette's ears: a little darker than the
 * coat, or a little lighter when the coat is too dark for a shade to
 * show.
 *
 * @param coat - The coat as a 6-digit hex colour.
 * @returns A CSS colour.
 */
export function coatShade(coat: string): string {
  if (!HEX.test(coat)) return "var(--color-line-edge)";
  return coatLuminance(coat) < 0.12
    ? `color-mix(in srgb, ${coat} 74%, var(--color-white))`
    : `color-mix(in srgb, ${coat} 78%, var(--color-ink))`;
}

/** The WCAG relative luminance of a 6-digit hex colour, 0 to 1. */
function coatLuminance(coat: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(coat.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/*
 * The silhouettes, on a 48 grid: shoulders, a round head and the ears
 * that tell the species apart. No eyes, nose or mouth: it stands for
 * "a dog" or "a cat" until the owner's photo is there.
 */
const SHOULDERS = <path d="M8.5 50c0-9.5 6.6-16 15.5-16s15.5 6.5 15.5 16z" />;

const DOG = {
  shape: (
    <>
      {SHOULDERS}
      <path d="M16.6 11.4C11.8 10.2 7.4 13.6 7 19.6c-.3 5 .9 11 3.9 11.6 3 .6 4.9-4 5.4-10.2z" />
      <path d="M31.4 11.4c4.8-1.2 9.2 2.2 9.6 8.2.3 5-.9 11-3.9 11.6-3 .6-4.9-4-5.4-10.2z" />
      <ellipse cx="24" cy="21" rx="11.5" ry="10.8" />
    </>
  ),
  // Soft ears, hanging from the top of the head down its sides.
  ears: (
    <>
      <path d="M16.6 11.4C11.8 10.2 7.4 13.6 7 19.6c-.3 5 .9 11 3.9 11.6 3 .6 4.9-4 5.4-10.2z" />
      <path d="M31.4 11.4c4.8-1.2 9.2 2.2 9.6 8.2.3 5-.9 11-3.9 11.6-3 .6-4.9-4-5.4-10.2z" />
    </>
  ),
};

const CAT = {
  shape: (
    <>
      {SHOULDERS}
      <path d="M12.8 18.5 13.6 6.8l9.2 5.7z" />
      <path d="M35.2 18.5 34.4 6.8l-9.2 5.7z" />
      <ellipse cx="24" cy="22" rx="12.2" ry="10.2" />
    </>
  ),
  // The inside of two pointed ears.
  ears: (
    <>
      <path d="M15.2 14.8 15.6 10l3.8 2.4z" />
      <path d="M32.8 14.8 32.4 10l-3.8 2.4z" />
    </>
  ),
};

function Silhouette({ species, coat }: { species: Species; coat: string }) {
  const known = HEX.test(coat);
  const fill = known ? coat : "var(--color-line-edge)";
  const light = known && coatLuminance(coat) > 0.6;
  const { shape, ears } = species === "cat" ? CAT : DOG;
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden
      focusable="false"
      data-silhouette={species}
      className="size-full"
      strokeLinejoin="round"
    >
      {/* A light coat is drawn twice: a wider line-edge copy underneath
          leaves a 2px outline around the whole pet, so white and cream
          still show on cloud. Darker coats stand out on their own. */}
      {light && (
        <g
          fill="var(--color-line-edge)"
          stroke="var(--color-line-edge)"
          strokeWidth={5.5}
        >
          {shape}
        </g>
      )}
      <g fill={fill} stroke={fill} strokeWidth={1.5}>
        {shape}
      </g>
      <g fill={coatShade(coat)}>{ears}</g>
    </svg>
  );
}

/**
 * Where the drawn pet sits inside a round portrait so its head fills the
 * circle: the avatar's width as a share of the circle, and its offset.
 * The standing (side view) pet's head is on the left of its 240 × 200
 * picture, around (72, 80); a seated pet's head is near the middle of its
 * 1560 × 1300 picture, lower for figures whose head drops. Each is scaled
 * so head and ears take about 86% of the circle, centred a little above
 * the middle so the collar shows underneath, like a portrait.
 */
export function portraitFrame(figure: number | undefined): {
  width: number;
  left: number;
  top: number;
} {
  const seated = seatedBody(figure);
  if (!seated) {
    const width = 206;
    const height = (width * 5) / 6;
    return { width, left: 50 - 0.3 * width, top: 47 - 0.4 * height };
  }
  const width = 229;
  const height = (width * 5) / 6;
  const centreY = (423 + seated.headDrop) / 1300;
  return { width, left: 50 - 0.473 * width, top: 47 - centreY * height };
}

/** A portrait is a name tag, not a health report: happy and well. */
const FACE_STATE: PetAvatarState = {
  health: 100,
  energy: 90,
  mood: AVATAR_MOODS.happy,
  bandage: 0,
  examined: false,
};

/**
 * The pet's own avatar, head and shoulders, for a round photo: the face
 * still of its Rive scene (see `still-store.ts`), with nothing in the
 * circle until it's ready. The drawn pet framed on its face (see
 * `portraitFrame`) stands in where the scene can't draw: "Simple pet",
 * traits the scene lacks, or a browser without WebGL2. Like the pet
 * itself, it steps aside in an emergency.
 */
function PetFace({ traits }: { traits: PetAvatarTraits }) {
  const shown = MOOD_RULES[useScreenMood()].avatar;
  const supported = useRiveSupported();
  const { simplePet } = usePreferences();
  const sceneDraws = shown && !simplePet && rivePetSupports(traits);
  const still = usePetStill(
    rivePetConfig(traits.species),
    rivePetValues(traits, FACE_STATE),
    sceneDraws && supported === true ? "request" : "off",
  );
  if (!shown) return null;
  if (sceneDraws && supported !== false && !still.failed) {
    return still.face ? (
      // An object URL made on this device: nothing to optimize.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={still.face}
        alt=""
        draggable={false}
        className={cn(
          "size-full object-cover",
          still.fadeIn && "motion-safe:animate-fade-in",
        )}
      />
    ) : null;
  }
  const frame = portraitFrame(traits.figure);
  return (
    <span aria-hidden className="relative block size-full overflow-hidden">
      <span
        className="absolute block"
        style={{
          width: `${frame.width}%`,
          left: `${frame.left}%`,
          top: `${frame.top}%`,
        }}
      >
        <PetAvatar {...traits} {...FACE_STATE} live aria-label="" />
      </span>
    </span>
  );
}

/**
 * A pet's round photo, for wherever a pet is named: the sidebar, Home's
 * pet chip and menu, the pet chips. Decorative: the name beside it
 * carries the meaning, so the image has no alt text. Without a photo, or
 * when it fails to load, it shows the pet's own avatar when `traits` are
 * given, otherwise a faceless silhouette of the species in the pet's coat
 * colour; never a broken image.
 *
 * @param photoUrl - A signed link from `getPetPhotoUrls`, if there is one.
 * @param coat - The pet's main coat colour, for the silhouette.
 * @param traits - The pet's avatar traits, to show its avatar.
 * @param size - The diameter in pixels, ring included.
 */
export function PetPhoto({
  species,
  photoUrl,
  coat,
  traits,
  size = 36,
  className,
}: {
  species: Species;
  photoUrl?: string | null;
  coat: string;
  traits?: PetAvatarTraits;
  size?: PetPhotoSize;
  className?: string;
}) {
  // The link that failed, not a flag, so a new link gets its own try.
  const [failed, setFailed] = useState<string | null>(null);
  const showPhoto = Boolean(photoUrl) && failed !== photoUrl;

  return (
    <span
      className={cn(
        "block shrink-0 overflow-hidden rounded-full bg-ube-tint ring-2 ring-snow",
        SIZES[size],
        className,
      )}
    >
      {showPhoto ? (
        // A plain <img>: the link is signed and short-lived, so the image
        // optimizer would only cache something that expires.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrl ?? undefined}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className="size-full object-cover"
          onError={() => setFailed(photoUrl ?? null)}
          // A photo that broke before the page came alive never fires
          // onError, so check it once it's attached.
          ref={(image) => {
            if (image?.complete && image.naturalWidth === 0) {
              setFailed(photoUrl ?? null);
            }
          }}
        />
      ) : traits ? (
        <PetFace traits={traits} />
      ) : (
        <Silhouette species={species} coat={coat} />
      )}
    </span>
  );
}
