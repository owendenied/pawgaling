import "server-only";

import { generateText, Output } from "ai";

import type { AskAnswer } from "@/lib/safety/finalize";

import { fixtures } from "../fixtures";
import {
  ASK_PROMPT_VERSION,
  askPrompt,
  type AskPromptInput,
} from "../prompts/ask.v1";
import { routeCall } from "../router";
import { askOutputSchema, type AskOutput } from "../schemas/ask";

/**
 * Text only and short, so it's quick; past this the panel offers a retry.
 * Two writing models in turn still finish well inside a minute.
 */
const TIMEOUT_MS = 20_000;

/**
 * How long each model but the last gets. A text answer usually comes
 * back in 2 s; past this the next model starts.
 */
const FAIL_FAST_MS = 10_000;

/** A recorded answer: a demo question's, or `general` for mock mode. */
export type AskFixture = keyof typeof fixtures.ask;

export interface AskInput extends AskPromptInput {
  ownerId: string;
}

/** An answer that already passed its schema once. */
export type ValidAskAnswer = AskAnswer & { output: AskOutput };

/**
 * A recorded answer, for `AI_MODE=mock` and the demo's suggested
 * questions.
 *
 * @param fixture - Which recorded answer; `general` for any other question.
 * @returns The fixture, validated like a live answer.
 */
export function mockAsk(fixture: AskFixture = "general"): ValidAskAnswer {
  const output = askOutputSchema.parse(fixtures.ask[fixture]);
  return {
    output,
    raw: JSON.stringify(output),
    model: "mock",
    promptVersion: "mock",
  };
}

/**
 * One question, live: one routed call to the AI_MODELS_WRITING models with
 * the pet's context. Never cached: an answer depends on the conversation,
 * and the raw output is saved with each one.
 *
 * Run `screenQuestion` first: a red-flag or medicine question never comes
 * here.
 *
 * @param input - The owner, the pet's context and the question.
 * @returns The validated answer, its raw output and the model. It still
 *   has to go through `finalizeAnswer` before anyone sees it.
 * @throws AiUnavailableError when no model answered usefully.
 */
export async function runAsk(input: AskInput): Promise<ValidAskAnswer> {
  const { result, model } = await routeCall({
    task: "ask",
    ownerId: input.ownerId,
    timeoutMs: TIMEOUT_MS,
    failFastMs: FAIL_FAST_MS,
    call: async (languageModel, attempt) => {
      const answer = await generateText({
        model: languageModel,
        ...askPrompt(input, new Date()),
        output: Output.object({ schema: askOutputSchema }),
        maxRetries: 0,
        timeout: attempt.timeoutMs,
        providerOptions: attempt.providerOptions,
      });
      return { output: answer.output, raw: answer.text };
    },
  });
  return {
    output: result.output,
    raw: result.raw,
    model,
    promptVersion: ASK_PROMPT_VERSION,
  };
}
