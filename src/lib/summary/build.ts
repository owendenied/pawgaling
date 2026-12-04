import { manilaDay } from "@/lib/format/dates";
import type { SymptomCheck } from "@/lib/types/check";
import type { Pet } from "@/lib/types/pet";
import type { HealthRecord } from "@/lib/types/records";
import type {
  CheckIn,
  DoseLog,
  Medication,
  RecoveryPlan,
} from "@/lib/types/recovery";
import type {
  SummaryCheck,
  SummaryMedication,
  SummaryRecovery,
  SummaryWritten,
  VetSummary,
} from "@/lib/types/summary";

/** How far back checks and recoveries go into a summary. */
export const SUMMARY_DAYS = 90;
/** Enough recent checks for a vet; older ones are in the journal. */
const MAX_CHECKS = 5;
const MAX_RECORDS = 30;
const MAX_RECOVERY_PLANS = 10;
const MAX_CHECK_INS_PER_PLAN = 30;
const MAX_MEDICATIONS_PER_PLAN = 20;
const MAX_OWNER_QUESTIONS = 20;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface SummaryInput {
  pet: Pet;
  checks: readonly SymptomCheck[];
  recovery: {
    plans: readonly RecoveryPlan[];
    checkIns: readonly CheckIn[];
    medications: readonly Medication[];
    doseLogs: readonly DoseLog[];
  };
  records: readonly HealthRecord[];
  written: SummaryWritten | null;
  /** "Add to vet questions" questions, in the owner's words, oldest first. */
  ownerQuestions?: readonly string[];
  /** A check the summary was opened from; always included. */
  focusCheckId?: string | null;
}

function summaryCheck(check: SymptomCheck): SummaryCheck | null {
  const result = check.result;
  if (!result) return null;
  const ai = result.ai;
  return {
    at: check.createdAt,
    urgency: result.urgency,
    ownerWords: ai?.voiceNote?.englishSummary ?? (check.description || null),
    bodyRegion: check.bodyRegion,
    personBitten: check.personBitten,
    redFlags: result.redFlagMatches.map((match) => match.message),
    summary: ai?.summary ?? null,
    moments: ai?.moments ?? [],
    watchFor: ai?.watchFor ?? [],
  };
}

/**
 * How many doses a prescription had due by now: each dose time on each
 * day from its start to its end (or today), in Manila time.
 *
 * @param medication - The medicine as the owner entered it.
 * @param now - The current time.
 * @returns The number of doses due so far.
 */
export function dosesDue(medication: Medication, now: Date): number {
  const today = manilaDay(now);
  const last =
    medication.endOn && medication.endOn < today ? medication.endOn : today;
  let due = 0;
  let day = medication.startOn;
  // A year is far longer than any recovery; the cap keeps a bad date cheap.
  for (let count = 0; day <= last && count < 366; count += 1) {
    for (const time of medication.doseTimes) {
      if (Date.parse(`${day}T${time}:00+08:00`) <= now.getTime()) due += 1;
    }
    day = new Date(Date.parse(`${day}T00:00:00Z`) + DAY_MS)
      .toISOString()
      .slice(0, 10);
  }
  return due;
}

function summaryMedication(
  medication: Medication,
  doseLogs: readonly DoseLog[],
  now: Date,
): SummaryMedication {
  const given = doseLogs
    .filter(
      (log) =>
        log.medicationId === medication.id &&
        Date.parse(log.givenAt) <= now.getTime(),
    )
    .map((log) => log.givenAt)
    .sort();
  return {
    name: medication.name,
    instructions: medication.instructions,
    startOn: medication.startOn,
    endOn: medication.endOn,
    dosesDue: dosesDue(medication, now),
    dosesGiven: given.length,
    lastGivenAt: given.at(-1) ?? null,
  };
}

/**
 * Puts a pet's records together as a vet summary: the pet, its finalized
 * checks from the last 90 days (at most 5, newest first, always including
 * the one it was opened from), recoveries active or ended in that time
 * with their completed check-ins and doses, and its health records.
 *
 * @param input - The pet's data, as the loaders return it.
 * @param now - When the summary is prepared.
 * @returns The summary, ready to show, print or share.
 */
export function buildVetSummary(input: SummaryInput, now: Date): VetSummary {
  const since = now.getTime() - SUMMARY_DAYS * DAY_MS;
  const sinceDay = manilaDay(new Date(since));
  const { pet, recovery } = input;

  const checks = input.checks
    .filter(
      (check) =>
        check.id === input.focusCheckId || Date.parse(check.createdAt) >= since,
    )
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
  const focus = checks.find((check) => check.id === input.focusCheckId);
  const chosen = checks.slice(0, MAX_CHECKS);
  if (focus && !chosen.includes(focus)) chosen[MAX_CHECKS - 1] = focus;

  const plans = recovery.plans
    .filter(
      (plan) =>
        plan.status === "active" ||
        plan.startedOn >= sinceDay ||
        (plan.endedOn !== null && plan.endedOn >= sinceDay),
    )
    .toSorted((a, b) => b.startedOn.localeCompare(a.startedOn))
    .slice(0, MAX_RECOVERY_PLANS);

  return {
    preparedAt: now.toISOString(),
    pet: {
      name: pet.name,
      species: pet.species,
      breed: pet.breed,
      isMixedBreed: pet.isMixedBreed,
      birthDate: pet.birthDate,
      sex: pet.sex,
      weightKg: pet.weightKg,
    },
    checks: chosen
      .map(summaryCheck)
      .filter((check): check is SummaryCheck => check !== null)
      .toSorted((a, b) => b.at.localeCompare(a.at)),
    recovery: plans.map((plan): SummaryRecovery => ({
      title: plan.title,
      status: plan.status,
      urgency: plan.urgency,
      startedOn: plan.startedOn,
      endedOn: plan.endedOn,
      checkIns: recovery.checkIns
        .filter((checkIn) => checkIn.planId === plan.id)
        .flatMap((checkIn) =>
          checkIn.completedAt === null
            ? []
            : [
                {
                  at: checkIn.completedAt,
                  trend: checkIn.result?.ai?.trend ?? null,
                  eating: checkIn.answers?.eating ?? null,
                  energy: checkIn.answers?.energy ?? null,
                },
              ],
        )
        .toSorted((a, b) => a.at.localeCompare(b.at))
        .slice(-MAX_CHECK_INS_PER_PLAN),
      medications: recovery.medications
        .filter((medication) => medication.planId === plan.id)
        .slice(0, MAX_MEDICATIONS_PER_PLAN)
        .map((medication) =>
          summaryMedication(medication, recovery.doseLogs, now),
        ),
    })),
    records: input.records
      .toSorted((a, b) => b.givenOn.localeCompare(a.givenOn))
      .slice(0, MAX_RECORDS)
      .map((record) => ({
        kind: record.kind,
        name: record.name,
        givenOn: record.givenOn,
        nextDueOn: record.nextDueOn,
      })),
    written: input.written,
    ownerQuestions: [...(input.ownerQuestions ?? [])].slice(
      0,
      MAX_OWNER_QUESTIONS,
    ),
  };
}
