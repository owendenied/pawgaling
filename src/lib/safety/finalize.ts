import "server-only";

import { triageOutputSchema, type TriageOutput } from "@/lib/ai/schemas/triage";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkResultSchema, type CheckResult } from "@/lib/types/check";
import type { Species } from "@/lib/types/common";
import type { RedFlagMatch } from "@/lib/types/results";

import { DISCLAIMERS } from "./disclaimers";
import { filterTriageOutput } from "./medication-filter";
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
    .select("id");
  if (error) throw new Error(`Couldn't save the result: ${error.message}`);
  if (data.length === 0) {
    throw new Error(`Check ${input.checkId} isn't waiting for a result`);
  }
  return result;
}
