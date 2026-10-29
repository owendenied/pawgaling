import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { checkResultSchema, type CheckResult } from "@/lib/types/check";
import type { RedFlagMatch } from "@/lib/types/results";

import { DISCLAIMERS } from "./disclaimers";

export interface FinalizeInput {
  checkId: string;
  ownerId: string;
  /** Rules that matched the owner's answers or description. */
  redFlagMatches: RedFlagMatch[];
}

/**
 * Builds a finalized result: the red-flag override, the bilingual
 * disclaimer, then validation against the result schema, which refuses
 * a red-flag match that isn't `go_now` and a result with no AI answer
 * unless a rule matched first.
 *
 * @param input - The red-flag matches.
 * @returns The result as it will be saved and shown.
 * @throws ZodError when the result would break a safety rule.
 */
export function buildCheckResult(
  input: Pick<FinalizeInput, "redFlagMatches">,
): CheckResult {
  return checkResultSchema.parse({
    urgency: "go_now",
    redFlagMatches: input.redFlagMatches,
    ai: null,
    model: null,
    promptVersion: null,
    disclaimer: DISCLAIMERS,
  });
}

/**
 * Finalizes a symptom check and saves its result. This is the only code
 * that writes a result: owners can't update checks, so it saves with the
 * secret key, and only a check that is still being analyzed.
 *
 * A red-flag match on the owner's own answers or words finalizes the
 * check as "Go to a vet now" without calling the AI.
 *
 * @param input - The check, its owner and the red-flag matches.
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
