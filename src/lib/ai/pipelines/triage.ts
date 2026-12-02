import "server-only";

import { generateText, Output } from "ai";

import type { TriageAnswer } from "@/lib/safety/finalize";

import { hashInput, readCache, writeCache } from "../cache";
import { fixtures } from "../fixtures";
import { routeCall } from "../router";
import {
  TRIAGE_PROMPT_VERSION,
  triagePrompt,
  type TriagePromptInput,
} from "../prompts/triage.v3";
import { triageOutputSchema, type TriageOutput } from "../schemas/triage";

/**
 * How long the last model left gets; earlier ones get FAIL_FAST_MS. A
 * clip and a voice note took 3.6 Flash about 10 s; under heavy demand a
 * model can hang for minutes, so past this the next one is tried. The
 * route allows for every model in turn.
 */
const TIMEOUT_MS = 45_000;

/**
 * How long each model but the last gets. A clip with a voice note
 * usually comes back within this; a model still thinking past it is
 * likely stuck under demand, so the next one starts.
 */
const FAIL_FAST_MS = 20_000;

/** Mock answers wait a moment, so the waiting screen shows its steps. */
const MOCK_DELAY_MS = 1500;

export interface TriageInput extends TriagePromptInput {
  ownerId: string;
}

/** A triage answer that already passed the triage schema once. */
export type ValidTriageAnswer = TriageAnswer & { output: TriageOutput };

/**
 * The recorded answer for `AI_MODE=mock`: the sample cat's sneeze or the
 * sample dog's limp, without video moments when there was no video and
 * without a voice note when none was sent.
 *
 * @param input - The check; its species and media pick and trim the fixture.
 * @returns The fixture, validated like a live answer, after a short pause.
 */
export async function mockTriage(
  input: Pick<TriageInput, "pet" | "media">,
): Promise<ValidTriageAnswer> {
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
  const fixture = triageOutputSchema.parse(
    input.pet.species === "cat"
      ? fixtures.triage.monitorSneeze
      : fixtures.triage.seeVetSoonLimp,
  );
  const sent = new Set(input.media.map((item) => item.kind));
  return {
    output: {
      ...fixture,
      moments: sent.has("video") ? fixture.moments : [],
      voiceNote: sent.has("voice_note") ? fixture.voiceNote : null,
    },
    model: "mock",
    promptVersion: "mock",
  };
}

/*
 * The cache key covers everything the prompt says about this check, not
 * just the clip: the same clip with a different description is a new
 * question.
 */
async function hashTriageInput(input: TriageInput): Promise<string> {
  const { pet, description, bodyRegion, personBitten, breedRisks, media } =
    input;
  const text = new TextEncoder().encode(
    JSON.stringify({
      pet,
      description,
      bodyRegion,
      personBitten,
      breedRisks,
      media: media.map(({ kind, type, bytes }) => [kind, type, bytes.length]),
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
 * Symptom triage, live: one routed call to the AI_MODELS_TRIAGE models
 * with the clip or photo, the voice note and the owner's words together.
 * Answers from the cache when this owner sent exactly the same check
 * before with this prompt version, and caches each new answer with its
 * raw text.
 *
 * @param input - The owner, the pet, what the owner said, and the media
 *   bytes as the server read them from storage.
 * @returns The validated answer and the model that gave it. It still has
 *   to go through `finalizeCheck` before anyone sees it.
 * @throws AiUnavailableError when no model answered usefully.
 */
export async function runTriage(
  input: TriageInput,
): Promise<ValidTriageAnswer> {
  const key = {
    ownerId: input.ownerId,
    task: "triage" as const,
    inputHash: await hashTriageInput(input),
    promptVersion: TRIAGE_PROMPT_VERSION,
  };
  const cached = await readCache(key, triageOutputSchema);
  if (cached) {
    return {
      output: cached.output,
      model: cached.model,
      promptVersion: TRIAGE_PROMPT_VERSION,
    };
  }

  const { result, model } = await routeCall({
    task: "triage",
    ownerId: input.ownerId,
    timeoutMs: TIMEOUT_MS,
    failFastMs: FAIL_FAST_MS,
    call: async (languageModel, attempt) => {
      const answer = await generateText({
        model: languageModel,
        ...triagePrompt(input, new Date()),
        output: Output.object({ schema: triageOutputSchema }),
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
    promptVersion: TRIAGE_PROMPT_VERSION,
  };
}
