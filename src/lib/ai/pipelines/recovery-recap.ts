import "server-only";

import { generateText, Output } from "ai";

import type { TriageAnswer } from "@/lib/safety/finalize";

import { hashInput, readCache, writeCache } from "../cache";
import { fixtures } from "../fixtures";
import {
  RECOVERY_RECAP_PROMPT_VERSION,
  recoveryRecapPrompt,
  type RecoveryRecapPromptInput,
} from "../prompts/recovery-recap.v1";
import { routeCall } from "../router";
import {
  recoveryRecapOutputSchema,
  type RecoveryRecapOutput,
} from "../schemas/writing";

/** Text only, so it's quick; past this, the card shows without a story. */
const TIMEOUT_MS = 30_000;

/**
 * How long each model but the last gets. A recap usually comes back in
 * a few seconds; past this the next model starts.
 */
const FAIL_FAST_MS = 10_000;

export interface RecoveryRecapInput extends RecoveryRecapPromptInput {
  ownerId: string;
}

/** A recap that already passed its schema once. */
export type ValidRecapAnswer = TriageAnswer & { output: RecoveryRecapOutput };

/**
 * The recorded recap, for `AI_MODE=mock` and the demo.
 *
 * @returns The fixture, validated like a live answer.
 */
export function mockRecap(): ValidRecapAnswer {
  return {
    output: recoveryRecapOutputSchema.parse(fixtures.writing.recoveryRecap),
    model: "mock",
    promptVersion: "mock",
  };
}

/**
 * The recovery recap, live: one routed call to the AI_MODELS_WRITING
 * models with the plan's story. Answers from the cache when the same
 * story was written up before with this prompt version.
 *
 * @param input - The owner, the pet and the plan's story.
 * @returns The validated recap and the model that wrote it. It still has
 *   to go through `finalizeRecap` before anyone sees it.
 * @throws AiUnavailableError when no model answered usefully.
 */
export async function runRecap(
  input: RecoveryRecapInput,
): Promise<ValidRecapAnswer> {
  const key = {
    ownerId: input.ownerId,
    task: "recovery_recap" as const,
    inputHash: await hashInput(new TextEncoder().encode(JSON.stringify(input))),
    promptVersion: RECOVERY_RECAP_PROMPT_VERSION,
  };
  const cached = await readCache(key, recoveryRecapOutputSchema);
  if (cached) {
    return {
      output: cached.output,
      model: cached.model,
      promptVersion: RECOVERY_RECAP_PROMPT_VERSION,
    };
  }

  const { result, model } = await routeCall({
    task: "recovery_recap",
    ownerId: input.ownerId,
    timeoutMs: TIMEOUT_MS,
    failFastMs: FAIL_FAST_MS,
    call: async (languageModel, attempt) => {
      const answer = await generateText({
        model: languageModel,
        ...recoveryRecapPrompt(input, new Date()),
        output: Output.object({ schema: recoveryRecapOutputSchema }),
        maxRetries: 0,
        timeout: attempt.timeoutMs,
        providerOptions: attempt.providerOptions,
      });
      return { output: answer.output, raw: answer.text };
    },
  });

  try {
    await writeCache(key, {
      model,
      rawOutput: result.raw,
      output: result.output,
    });
  } catch (error) {
    // The owner still gets the recap; the next one just isn't cached.
    console.error(error);
  }
  return {
    output: result.output,
    model,
    promptVersion: RECOVERY_RECAP_PROMPT_VERSION,
  };
}
