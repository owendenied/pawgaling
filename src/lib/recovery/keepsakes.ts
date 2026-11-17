import { manilaDay } from "@/lib/format/dates";
import type { DoseLog, Medication, RecoveryPlan } from "@/lib/types/recovery";

/**
 * Keepsakes for the living room, earned and never taken away: a medal on
 * the wall for the first finished recovery, a star on the shelf for 3
 * days in a row with every dose given, a cup for 2 finished recoveries.
 */
export const KEEPSAKES = ["medal", "star", "cup"] as const;
export type Keepsake = (typeof KEEPSAKES)[number];

const RULES = {
  /** Finished recoveries for the medal and the cup. */
  medal: 1,
  cup: 2,
  /** Days in a row with every dose given, for the star. */
  star: 3,
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The longest run of days in a row, ever, on which every dose of a
 * medicine was given. Unlike the streak badge it never drops, so a
 * keepsake earned with it stays.
 *
 * @param scheduledFor - The dose time each given dose was for.
 * @param dosesPerDay - How many doses the prescription has per day.
 * @returns The number of days in the longest run.
 */
export function bestDoseStreak(
  scheduledFor: readonly string[],
  dosesPerDay: number,
): number {
  const perDay = new Map<string, number>();
  for (const time of scheduledFor) {
    const day = manilaDay(time);
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }
  const complete = [...perDay]
    .filter(([, count]) => count >= dosesPerDay)
    .map(([day]) => Date.parse(`${day}T00:00:00Z`))
    .sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  complete.forEach((day, index) => {
    run = index > 0 && day - complete[index - 1] === DAY_MS ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

/**
 * The keepsakes a pet has earned, from its recoveries and doses.
 *
 * @param recovery - The pet's plans, medicines and dose logs.
 * @returns The keepsakes, in `KEEPSAKES` order.
 */
export function earnedKeepsakes(recovery: {
  plans: readonly Pick<RecoveryPlan, "status">[];
  medications: readonly Pick<Medication, "id" | "doseTimes">[];
  doseLogs: readonly Pick<DoseLog, "medicationId" | "scheduledFor">[];
}): Keepsake[] {
  const recovered = recovery.plans.filter(
    (plan) => plan.status === "recovered",
  ).length;
  const streak = Math.max(
    0,
    ...recovery.medications.map((medication) =>
      bestDoseStreak(
        recovery.doseLogs
          .filter((log) => log.medicationId === medication.id)
          .map((log) => log.scheduledFor),
        medication.doseTimes.length,
      ),
    ),
  );
  const earned: Record<Keepsake, boolean> = {
    medal: recovered >= RULES.medal,
    star: streak >= RULES.star,
    cup: recovered >= RULES.cup,
  };
  return KEEPSAKES.filter((keepsake) => earned[keepsake]);
}
