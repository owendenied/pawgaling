import { useMemo } from "react";

import {
  BODY_REGION_LABELS,
  bodyRegionFromNumber,
  bodyRegionNumber,
} from "@/lib/types/body-regions";
import type { SymptomCheck } from "@/lib/types/check";
import type { DailyCheck } from "@/lib/types/measurements";
import type { Pet } from "@/lib/types/pet";
import type {
  CheckIn,
  CheckInAnswers,
  RecoveryPlan,
} from "@/lib/types/recovery";
import type { Urgency } from "@/lib/types/urgency";

import {
  AVATAR_MOODS,
  type PetAvatarState,
  type PetAvatarTraits,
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
  /** How far the active plan has come, from `healingProgress`. */
  healing?: number;
  /** Today's daily check, once both answers are in. */
  today?: DailyCheck | null;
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
 *   latest check-in's trend, with a bandage on the affected region that
 *   shrinks as the plan's days go by
 * - otherwise a recent check sets it by its urgency (no bandage yet)
 * - otherwise today's daily check, when an answer isn't normal: a little
 *   quieter, or a little worried for very low energy or not eating, but
 *   never "unwell", which only a result can show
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
      healing: input.healing ?? 0,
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

  const today = input.today;
  if (today && (today.energy !== "normal" || today.eating !== "normal")) {
    const lowest = today.energy === "very_low" || today.eating === "not_eating";
    return {
      ...traits,
      health: lowest ? 70 : 85,
      energy: ENERGY_FROM_ANSWER[today.energy],
      mood: lowest ? AVATAR_MOODS.worried : AVATAR_MOODS.neutral,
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
  const {
    pet,
    activePlan,
    latestCheckIn,
    recentCheck,
    examining,
    healing,
    today,
  } = input;
  return useMemo(
    () =>
      derivePetState({
        pet,
        activePlan,
        latestCheckIn,
        recentCheck,
        examining,
        healing,
        today,
      }),
    [pet, activePlan, latestCheckIn, recentCheck, examining, healing, today],
  );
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
