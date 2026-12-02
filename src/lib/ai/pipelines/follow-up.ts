import "server-only";

import { generateText, Output } from "ai";

import type { TriageAnswer } from "@/lib/safety/finalize";
import type { CheckInAnswers } from "@/lib/types/recovery";

import { hashInput, readCache, writeCache } from "../cache";
import { fixtures } from "../fixtures";
import {
  FOLLOW_UP_PROMPT_VERSION,
  followUpPrompt,
  type FollowUpPromptInput,
} from "../prompts/follow-up.v1";
import { routeCall } from "../router";
import {
  followUpOutputSchema,
  type FollowUpOutput,
} from "../schemas/follow-up";

/**
 * How long the last model left gets; earlier ones get FAIL_FAST_MS. A
 * triage clip with a voice note took 3.6 Flash about 10 s; under heavy
 * demand a model can hang for minutes, so past this the next one is
 * tried. The route allows for every model in turn.
 */
const TIMEOUT_MS = 45_000;

/**
 * How long each model but the last gets. A check-in comparison usually
 * comes back within this; past it the next model starts.
 */
const FAIL_FAST_MS = 20_000;

/** Mock answers wait a moment, so the waiting screen shows its steps. */
const MOCK_DELAY_MS = 1500;

export interface FollowUpInput extends FollowUpPromptInput {
  ownerId: string;
}

/** A follow-up answer that already passed the follow-up schema once. */
export type ValidFollowUpAnswer = TriageAnswer & { output: FollowUpOutput };

/**
 * The recorded answer for `AI_MODE=mock` and the demo: the sample limp
 * getting worse when the owner says worse, not eating or a watched sign,
 * and getting better otherwise.
 *
 * @param answers - The owner's answers at this check-in.
 * @returns The fixture, validated like a live answer, after a short pause.
 */
export async function mockFollowUp(
  answers: CheckInAnswers,
): Promise<ValidFollowUpAnswer> {
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
  const worse =
    answers.trend === "worse" ||
    answers.watchSeen ||
    answers.eating === "not_eating";
  return {
    output: followUpOutputSchema.parse(
      worse ? fixtures.followUp.worse : fixtures.followUp.better,
    ),
    model: "mock",
    promptVersion: "mock",
  };
}

// The same files with the same story are the same question.
async function hashFollowUpInput(input: FollowUpInput): Promise<string> {
  const { media, ...story } = input;
  const text = new TextEncoder().encode(
    JSON.stringify({
      ...story,
      media: media.map(({ when, kind, type, bytes }) => [
        when,
        kind,
        type,
        bytes.length,
      ]),
    }),
  );
  const parts = [text, ...media.map((item) => item.bytes)];
  const all = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    all.set(part, offset);
    offset += part.length;
  }
  return hashInput(all);
}

/**
 * The follow-up comparison, live: one routed call to the
 * AI_MODELS_FOLLOWUP models with the story so far, today's answers and
 * the first and new clips or photos together. Answers from the cache
 * when this exact check-in was compared before with this prompt version.
 *
 * @param input - The owner, the pet, the plan's story and the media
 *   bytes as the server read them from storage.
 * @returns The validated answer and the model that gave it. It still has
 *   to go through `finalizeCheckIn` before anyone sees it.
 * @throws AiUnavailableError when no model answered usefully.
 */
export async function runFollowUp(
  input: FollowUpInput,
): Promise<ValidFollowUpAnswer> {
  const key = {
    ownerId: input.ownerId,
    task: "followup" as const,
    inputHash: await hashFollowUpInput(input),
    promptVersion: FOLLOW_UP_PROMPT_VERSION,
  };
  const cached = await readCache(key, followUpOutputSchema);
  if (cached) {
    return {
      output: cached.output,
      model: cached.model,
      promptVersion: FOLLOW_UP_PROMPT_VERSION,
    };
  }

  const { result, model } = await routeCall({
    task: "followup",
    ownerId: input.ownerId,
    timeoutMs: TIMEOUT_MS,
    failFastMs: FAIL_FAST_MS,
    call: async (languageModel, attempt) => {
      const answer = await generateText({
        model: languageModel,
        ...followUpPrompt(input, new Date()),
        output: Output.object({ schema: followUpOutputSchema }),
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
    // The owner still gets the answer; the next run just isn't cached.
    console.error(error);
  }
  return {
    output: result.output,
    model,
    promptVersion: FOLLOW_UP_PROMPT_VERSION,
  };
}
