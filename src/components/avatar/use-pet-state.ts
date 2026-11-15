import { useMemo } from "react";

import {
  BODY_REGION_LABELS,
  bodyRegionFromNumber,
  bodyRegionNumber,
  type BodyRegion,
} from "@/lib/types/body-regions";
import type { SymptomCheck } from "@/lib/types/check";
import {
  AVATAR_COAT_TYPES,
  AVATAR_FIGURES,
  AVATAR_MUZZLES,
  DEFAULT_AVATAR_SKIN,
  type Pet,
} from "@/lib/types/pet";
import type {
  CheckIn,
  CheckInAnswers,
  RecoveryPlan,
} from "@/lib/types/recovery";
import type { Urgency } from "@/lib/types/urgency";

import { parseHex } from "./parts/coat";
import {
  AVATAR_MOODS,
  PET_AREAS,
  PET_BUILDS,
  PET_MOODS,
  PET_PATTERNS,
  type PetAvatarState,
  type PetAvatarTraits,
  type PetViewModel,
  type Rgb,
} from "./types";

export interface PetStateInput {
  pet: Pet;
  /** The pet's active recovery plan, if it has one. */
  activePlan?: RecoveryPlan | null;
  /** The plan's most recent completed check-in. */
  latestCheckIn?: CheckIn | null;
  /** A recent symptom check that hasn't started a recovery plan. */
  recentCheck?: SymptomCheck | null;
  /** True while a symptom check is being analyzed. */
  examining?: boolean;
}

const HEALTHY = { health: 100, energy: 90, mood: AVATAR_MOODS.happy };

const BY_URGENCY: Record<
  Urgency,
  { health: number; energy: number; mood: number }
> = {
  go_now: { health: 25, energy: 25, mood: AVATAR_MOODS.unwell },
  see_vet_soon: { health: 50, energy: 50, mood: AVATAR_MOODS.worried },
  monitor: { health: 75, energy: 70, mood: AVATAR_MOODS.neutral },
};

const ENERGY_FROM_ANSWER: Record<CheckInAnswers["energy"], number> = {
  normal: 85,
  lower: 50,
  very_low: 25,
};

// Each check-in's trend nudges health up or down from the plan's level.
const TREND_STEP = 15;

/**
 * Maps the app's data to the avatar's props. This is the only place that
 * decides how the avatar looks for a given situation:
 * - an active recovery plan sets it by the plan's urgency, nudged by the
 *   latest check-in's trend, with a bandage on the affected region
 * - otherwise a recent check sets it by its urgency (no bandage yet)
 * - otherwise the pet is happy and healthy
 *
 * Missed check-ins and doses deliberately change nothing: they get a
 * gentle nudge elsewhere, never a sad avatar.
 *
 * @param input - The pet and whatever is going on with it.
 * @returns Every avatar prop except the label and handlers.
 */
export function derivePetState(
  input: PetStateInput,
): PetAvatarTraits & PetAvatarState {
  const { pet, activePlan, latestCheckIn, recentCheck } = input;
  const traits = { species: pet.species, ...pet.traits };
  const examined =
    (input.examining ?? false) || recentCheck?.status === "analyzing";

  if (activePlan) {
    const base = BY_URGENCY[activePlan.urgency];
    const trend = latestCheckIn?.result?.ai?.trend;
    const step =
      trend === "better" ? TREND_STEP : trend === "worse" ? -TREND_STEP : 0;
    const answers = latestCheckIn?.answers;
    return {
      ...traits,
      health: Math.min(100, Math.max(0, base.health + step)),
      energy: answers ? ENERGY_FROM_ANSWER[answers.energy] : base.energy,
      mood: base.mood,
      bandage: bodyRegionNumber(activePlan.bodyRegion),
      examined,
    };
  }

  if (recentCheck?.result) {
    return {
      ...traits,
      ...BY_URGENCY[recentCheck.result.urgency],
      bandage: 0,
      examined,
    };
  }

  return { ...traits, ...HEALTHY, bandage: 0, examined };
}

/**
 * `derivePetState` for components, recomputed only when its inputs change.
 *
 * @param input - The pet and whatever is going on with it.
 * @returns Every avatar prop except the label and handlers.
 */
export function usePetState(
  input: PetStateInput,
): PetAvatarTraits & PetAvatarState {
  const { pet, activePlan, latestCheckIn, recentCheck, examining } = input;
  return useMemo(
    () =>
      derivePetState({
        pet,
        activePlan,
        latestCheckIn,
        recentCheck,
        examining,
      }),
    [pet, activePlan, latestCheckIn, recentCheck, examining],
  );
}

// A plain tan coat, so a color that can't be read still draws a pet.
const FALLBACK_COAT: Rgb = { r: 0xc6, g: 0x86, b: 0x42 };

// The shipped Rive view model only knows the original two ear and tail slots.
const RIVE_EARS = [0, 1] as const;
const RIVE_TAILS = [0, 1] as const;

// Negative, fractional and out-of-range numbers all miss the list.
function option<T>(options: readonly T[], index: number): T {
  return options[index] ?? options[0];
}

function percent(value: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : fallback;
}

export function supportsRiveTraits(traits: PetAvatarTraits): boolean {
  const skin = traits.customSkin;
  return (
    (traits.figure ?? AVATAR_FIGURES.side) === AVATAR_FIGURES.side &&
    PET_PATTERNS[traits.pattern] !== undefined &&
    PET_BUILDS[traits.build] !== undefined &&
    RIVE_EARS[traits.ears] !== undefined &&
    RIVE_TAILS[traits.tail] !== undefined &&
    (traits.muzzle ?? AVATAR_MUZZLES.standard) === AVATAR_MUZZLES.standard &&
    (traits.coatType ?? AVATAR_COAT_TYPES.smooth) ===
      AVATAR_COAT_TYPES.smooth &&
    !traits.coatTertiary &&
    !traits.eyeColorLeft &&
    !traits.eyeColorRight &&
    !traits.markings?.length &&
    !skin?.bandana &&
    !skin?.recoveryCone &&
    (skin?.charm ?? DEFAULT_AVATAR_SKIN.charm) === DEFAULT_AVATAR_SKIN.charm
  );
}

/**
 * Maps the avatar's props to the Rive file's `Pet` view model. This is the
 * only place that knows the view model's values. A value this version
 * doesn't know (a newer trait variant, a mood or body area number out of
 * range) falls back to the first option, so the art never breaks on it.
 * Health and energy are clamped to 0–100, and read as healthy when they
 * aren't numbers.
 *
 * @param props - The avatar's traits and state, as from `derivePetState`.
 * @returns The values to write to the view model.
 */
export function toPetViewModel(
  props: PetAvatarTraits & PetAvatarState,
): PetViewModel {
  return {
    coatPrimary: parseHex(props.coatPrimary) ?? FALLBACK_COAT,
    coatSecondary: parseHex(props.coatSecondary) ?? FALLBACK_COAT,
    pattern: option(PET_PATTERNS, props.pattern),
    build: option(PET_BUILDS, props.build),
    ears: option(RIVE_EARS, props.ears),
    tail: option(RIVE_TAILS, props.tail),
    health: percent(props.health, HEALTHY.health),
    energy: percent(props.energy, HEALTHY.energy),
    mood: option(PET_MOODS, props.mood),
    bandageArea: option(PET_AREAS, props.bandage),
    examined: props.examined,
  };
}

/**
 * Converts the view model's `tappedArea` back to a body region.
 *
 * @param area - The enum value Rive reported.
 * @returns The tapped region, or null for "none" or a value this version
 *   doesn't know.
 */
export function regionFromTappedArea(area: string | null): BodyRegion | null {
  if (area === null) return null;
  return bodyRegionFromNumber((PET_AREAS as readonly string[]).indexOf(area));
}

const MOOD_WORDS: Record<number, string> = {
  [AVATAR_MOODS.happy]: "looking happy",
  [AVATAR_MOODS.neutral]: "doing okay",
  [AVATAR_MOODS.worried]: "looking a little worried",
  [AVATAR_MOODS.unwell]: "not feeling well",
};

/**
 * Describes the avatar for screen readers, since it's a picture.
 *
 * @param name - The pet's name.
 * @param state - The avatar state from `derivePetState`.
 * @returns e.g. "Bantay, doing okay, with a bandage on the back left leg".
 */
export function avatarLabel(
  name: string,
  state: Pick<PetAvatarState, "mood" | "bandage" | "examined">,
): string {
  const parts = [
    name,
    MOOD_WORDS[state.mood] ?? MOOD_WORDS[AVATAR_MOODS.neutral],
  ];
  const region = bodyRegionFromNumber(state.bandage);
  if (region) {
    parts.push(
      `with a bandage on the ${BODY_REGION_LABELS[region].toLowerCase()}`,
    );
  }
  if (state.examined) parts.push("being examined");
  return parts.join(", ");
}
