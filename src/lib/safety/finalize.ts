import "server-only";

import { followUpOutputSchema } from "@/lib/ai/schemas/follow-up";
import { triageOutputSchema, type TriageOutput } from "@/lib/ai/schemas/triage";
import { recoveryRecapOutputSchema } from "@/lib/ai/schemas/writing";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkResultSchema, type CheckResult } from "@/lib/types/check";
import type { Species } from "@/lib/types/common";
import {
  checkInResultSchema,
  type CheckInAnswers,
  type CheckInResult,
  recoveryRecapSchema,
  type RecoveryRecap,
} from "@/lib/types/recovery";
import type { RedFlagMatch } from "@/lib/types/results";
import { URGENCY_LEVELS, type Urgency } from "@/lib/types/urgency";

import { DISCLAIMERS } from "./disclaimers";
import {
  filterFollowUpOutput,
  filterRecapOutput,
  filterTriageOutput,
} from "./medication-filter";
import { matchRedFlags, type RedFlagRule } from "./red-flags";

/** The AI's triage answer, before any safety step. */
export interface TriageAnswer {
  /** The answer as the pipeline returned it; validated again here. */
  output: unknown;
  /** The model that answered. */
  model: string;
  promptVersion: string;
}

export interface ResultInput {
  /** Rules that matched the owner's answers or description before the AI. */
  redFlagMatches: RedFlagMatch[];
  /**
   * The AI's answer, with what the red-flag re-check needs. Omitted when
   * a rule matched first and no AI call was made.
   */
  triage?: {
    answer: TriageAnswer;
    rules: readonly RedFlagRule[];
    species: Species;
  };
}

export interface FinalizeInput extends ResultInput {
  checkId: string;
  ownerId: string;
}

/*
 * Everything the AI wrote or heard, for the re-check. "See a vet if…"
 * signs are left out: they name emergencies that haven't happened.
 */
function textsToRecheck(ai: TriageOutput): string[] {
  return [
    ai.summary,
    ...ai.reasoning,
    ...ai.moments.map((moment) => moment.observation),
    ...ai.redFlags,
    ...(ai.voiceNote
      ? [ai.voiceNote.transcript, ai.voiceNote.englishSummary]
      : []),
  ];
}

function mergeMatches(...lists: RedFlagMatch[][]): RedFlagMatch[] {
  const merged = new Map<string, RedFlagMatch>();
  for (const match of lists.flat()) merged.set(match.ruleId, match);
  return [...merged.values()];
}

/**
 * Builds a finalized result, in the order the safety rules set:
 *
 * 1. The AI's answer is validated against the triage schema.
 * 2. The red-flag rules run again on what the AI wrote and on the voice
 *    note's transcript, before anything is removed. Any match, or any red
 *    flag the AI noticed itself, means `go_now`.
 * 3. The medication filter removes medicine, dose, treatment and "no vet
 *    needed" wording.
 * 4. The bilingual disclaimer is attached, and the whole result is
 *    validated against `checkResultSchema`, which refuses a red-flag
 *    match that isn't `go_now` and a result with no AI answer unless a
 *    rule matched first.
 *
 * @param input - The red-flag matches before the AI, and the AI's answer.
 * @returns The result as it will be saved and shown.
 * @throws ZodError when the answer doesn't fit or the result would break
 *   a safety rule.
 */
export function buildCheckResult({
  redFlagMatches,
  triage,
}: ResultInput): CheckResult {
  if (!triage) {
    return checkResultSchema.parse({
      urgency: "go_now",
      redFlagMatches,
      ai: null,
      model: null,
      promptVersion: null,
      disclaimer: DISCLAIMERS,
    });
  }

  const ai = triageOutputSchema.parse(triage.answer.output);
  const matches = mergeMatches(
    redFlagMatches,
    matchRedFlags(triage.rules, {
      species: triage.species,
      answers: {},
      texts: textsToRecheck(ai),
    }),
  );
  return checkResultSchema.parse({
    urgency:
      matches.length > 0 || ai.redFlags.length > 0 ? "go_now" : ai.urgency,
    redFlagMatches: matches,
    ai: filterTriageOutput(ai),
    model: triage.answer.model,
    promptVersion: triage.answer.promptVersion,
    disclaimer: DISCLAIMERS,
  });
}

/**
 * Finalizes a symptom check and saves its result. This is the only code
 * that writes a result: owners can't update checks, so it saves with the
 * secret key, and only a check that is still being analyzed.
 *
 * A red-flag match on the owner's own answers or words finalizes the
 * check as "Go to a vet now" without calling the AI. Otherwise the AI's
 * answer goes through every step of `buildCheckResult` first.
 *
 * @param input - The check, its owner, the red-flag matches and the AI's answer.
 * @returns The saved result.
 * @throws Error when the check is missing, already finalized, or the save fails.
 */
export async function finalizeCheck(
  input: FinalizeInput,
): Promise<CheckResult> {
  const result = buildCheckResult(input);
  const { data, error } = await createAdminClient()
    .from("symptom_checks")
    .update({
      status: "done",
      urgency: result.urgency,
      result,
      finalized_at: new Date().toISOString(),
    })
    .eq("id", input.checkId)
    .eq("owner_id", input.ownerId)
    .eq("status", "analyzing")
    .select("pet_id");
  if (error) throw new Error(`Couldn't save the result: ${error.message}`);
  if (data.length === 0) {
    throw new Error(`Check ${input.checkId} isn't waiting for a result`);
  }
  if (result.urgency === "go_now") {
    await raiseActivePlan(input.ownerId, data[0].pet_id);
  }
  return result;
}

/*
 * An emergency during a recovery means the plan is at "Go to a vet now"
 * too, whatever its check-ins said. A failure is logged: the check's own
 * result, which the owner sees, is already saved.
 */
async function raiseActivePlan(ownerId: string, petId: string) {
  const { error } = await createAdminClient()
    .from("recovery_plans")
    .update({ urgency: "go_now" })
    .eq("owner_id", ownerId)
    .eq("pet_id", petId)
    .eq("status", "active");
  if (error)
    console.error(`Couldn't raise the recovery plan: ${error.message}`);
}

const rank = (urgency: Urgency) => URGENCY_LEVELS.indexOf(urgency);

/** The more urgent of two levels. */
function moreUrgent(a: Urgency, b: Urgency): Urgency {
  return rank(a) <= rank(b) ? a : b;
}

/** One level more urgent, e.g. "monitor" → "see_vet_soon". */
function oneLevelUp(urgency: Urgency): Urgency {
  return URGENCY_LEVELS[Math.max(0, rank(urgency) - 1)];
}

export interface CheckInResultInput {
  /**
   * The follow-up comparison, before any safety step; null when the
   * owner's notes matched a red flag and no AI call was made.
   */
  answer: TriageAnswer | null;
  rules: readonly RedFlagRule[];
  species: Species;
  /** What the owner answered at this check-in. */
  answers: CheckInAnswers;
  notes: string | null;
  /** The plan's urgency before this check-in. */
  planUrgency: Urgency;
}

/**
 * Builds a finalized check-in result, in the same order as a symptom
 * check's:
 *
 * 1. The comparison is validated against the follow-up schema.
 * 2. The red-flag rules run on what the AI wrote and the owner's notes,
 *    before anything is removed. Any match, or a red flag the AI noticed
 *    itself, means `go_now`.
 * 3. Otherwise, when it's worse (the AI or the owner says so) or one of
 *    the plan's "See a vet if…" signs appeared, the urgency goes at least
 *    one level above the plan's. When it's better, the AI's re-assessed
 *    urgency stands, so a plan can come down as the pet heals.
 * 4. The medication filter, the disclaimer, and the result schema.
 *
 * Without a comparison (the owner's notes matched a red flag first), the
 * result is `go_now` with the rule's message; the schema refuses this
 * when no rule matched.
 *
 * @param input - The comparison, the rules, and the check-in.
 * @returns The result as it will be saved and shown.
 * @throws ZodError when the answer doesn't fit or the result would break
 *   a safety rule.
 */
export function buildCheckInResult(input: CheckInResultInput): CheckInResult {
  if (!input.answer) {
    return checkInResultSchema.parse({
      urgency: "go_now",
      redFlagMatches: matchRedFlags(input.rules, {
        species: input.species,
        answers: {},
        texts: [input.notes ?? ""],
      }),
      ai: null,
      model: null,
      promptVersion: null,
      disclaimer: DISCLAIMERS,
    });
  }
  const ai = followUpOutputSchema.parse(input.answer.output);
  const redFlagMatches = matchRedFlags(input.rules, {
    species: input.species,
    answers: {},
    texts: [ai.summary, ...ai.observations, ...ai.redFlags, input.notes ?? ""],
  });
  const worse =
    ai.trend === "worse" ||
    input.answers.trend === "worse" ||
    input.answers.watchSeen;
  const urgency =
    redFlagMatches.length > 0 || ai.redFlags.length > 0
      ? "go_now"
      : worse
        ? moreUrgent(ai.urgency, oneLevelUp(input.planUrgency))
        : ai.urgency;
  return checkInResultSchema.parse({
    urgency,
    redFlagMatches,
    ai: filterFollowUpOutput(ai),
    model: input.answer.model,
    promptVersion: input.answer.promptVersion,
    disclaimer: DISCLAIMERS,
  });
}

/**
 * Finalizes an answered check-in and saves its result, then sets the
 * plan's urgency to the result's. Like `finalizeCheck`, it's the only
 * code that writes a check-in result, with the secret key, and only for
 * a check-in that was answered and has no result yet.
 *
 * @param input - The check-in, its plan and owner, and the comparison.
 * @returns The saved result.
 * @throws Error when the check-in isn't waiting for a result, or the save fails.
 */
export async function finalizeCheckIn(
  input: CheckInResultInput & {
    checkInId: string;
    planId: string;
    ownerId: string;
  },
): Promise<CheckInResult> {
  const result = buildCheckInResult(input);
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("check_ins")
    .update({
      urgency: result.urgency,
      result,
      finalized_at: new Date().toISOString(),
    })
    .eq("id", input.checkInId)
    .eq("owner_id", input.ownerId)
    .not("completed_at", "is", null)
    .is("result", null)
    .select("id");
  if (error) throw new Error(`Couldn't save the result: ${error.message}`);
  if (data.length === 0) {
    throw new Error(`Check-in ${input.checkInId} isn't waiting for a result`);
  }

  const plan = await admin
    .from("recovery_plans")
    .update({ urgency: result.urgency })
    .eq("id", input.planId)
    .eq("owner_id", input.ownerId)
    .eq("status", "active");
  if (plan.error) {
    console.error(`Couldn't update the plan's urgency: ${plan.error.message}`);
  }
  return result;
}

/**
 * Builds a finished plan's recap: validated, medicine and "no vet needed"
 * wording filtered, the disclaimer attached, then checked against
 * `recoveryRecapSchema`. There's no urgency to raise, so the red-flag
 * rules don't apply: the plan has already ended in recovery.
 *
 * @param answer - The recap as the pipeline returned it.
 * @returns The recap as it will be saved and shown.
 * @throws ZodError when it doesn't fit.
 */
export function buildRecap(answer: TriageAnswer): RecoveryRecap {
  const ai = recoveryRecapOutputSchema.parse(answer.output);
  return recoveryRecapSchema.parse({
    ai: filterRecapOutput(ai),
    model: answer.model,
    promptVersion: answer.promptVersion,
    disclaimer: DISCLAIMERS,
  });
}

/**
 * Finalizes a recovered plan's recap and saves it on the plan, the only
 * code that writes one (owners can't). Only a recovered plan without a
 * recap yet takes one.
 *
 * @param input - The plan, its owner and the recap.
 * @returns The saved recap.
 * @throws Error when the plan isn't waiting for a recap, or the save fails.
 */
export async function finalizeRecap(input: {
  planId: string;
  ownerId: string;
  answer: TriageAnswer;
}): Promise<RecoveryRecap> {
  const recap = buildRecap(input.answer);
  const { data, error } = await createAdminClient()
    .from("recovery_plans")
    .update({ recap })
    .eq("id", input.planId)
    .eq("owner_id", input.ownerId)
    .eq("status", "recovered")
    .is("recap", null)
    .select("id");
  if (error) throw new Error(`Couldn't save the recap: ${error.message}`);
  if (data.length === 0) {
    throw new Error(`Plan ${input.planId} isn't waiting for a recap`);
  }
  return recap;
}
