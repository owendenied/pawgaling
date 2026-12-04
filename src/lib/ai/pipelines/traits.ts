import "server-only";

import { generateText, Output } from "ai";

import { AVATAR_FIGURES } from "@/lib/types/pet";

import { readCache, hashInput, writeCache } from "../cache";
import { fixtures } from "../fixtures";
import { routeCall } from "../router";
import type { PetContext } from "../prompts/safety";
import { TRAITS_PROMPT_VERSION, traitsPrompt } from "../prompts/traits.v1";
import { traitsOutputSchema, type TraitsOutput } from "../schemas/traits";

/** Gemini usually answers in a few seconds; past this, offer a retry. */
const TIMEOUT_MS = 30_000;

/**
 * How long each model but the last gets. A pet photo usually comes back
 * in a few seconds; past this the next model starts.
 */
const FAIL_FAST_MS = 10_000;

/**
 * The recorded answer for mock mode and the demo: the sample Aspin's or
 * Puspin's traits.
 *
 * @param pet - The pet; only its species is used.
 * @returns The fixture, validated like a live answer.
 */
export function mockTraits(pet: Pick<PetContext, "species">): TraitsOutput {
  return traitsOutputSchema.parse(
    pet.species === "dog" ? fixtures.traits.aspin : fixtures.traits.puspin,
  );
}

/**
 * Keeps a photo-made avatar standing. The prompt asks for the body type
 * only, but if a model still answers "seated" (a pose the owner picks in
 * the editor), it becomes the typical standing figure so the pet can walk
 * and play like the sample pets.
 *
 * @param output - A validated traits answer.
 * @returns The same answer, with a seated figure changed to the side view.
 */
export function standingFigure(output: TraitsOutput): TraitsOutput {
  if (output.traits?.figure !== AVATAR_FIGURES.seated) return output;
  return {
    ...output,
    traits: { ...output.traits, figure: AVATAR_FIGURES.side },
  };
}

/**
 * Photo → avatar traits, live. Answers from the cache when this owner's
 * photo was read before with this prompt version; otherwise makes one
 * routed call to the AI_MODELS_LIGHT models and caches the answer with
 * its raw text.
 *
 * @param input - The owner, the pet as described, and the photo's bytes
 *   as the server read them from storage.
 * @returns The validated answer.
 * @throws AiUnavailableError when no model answered usefully.
 */
export async function readTraits(input: {
  ownerId: string;
  pet: PetContext;
  photo: Uint8Array<ArrayBuffer>;
}): Promise<TraitsOutput> {
  const meta = new TextEncoder().encode(JSON.stringify(input.pet));
  const combined = new Uint8Array(meta.length + input.photo.length);
  combined.set(meta);
  combined.set(input.photo, meta.length);
  const key = {
    ownerId: input.ownerId,
    task: "traits" as const,
    inputHash: await hashInput(combined),
    promptVersion: TRAITS_PROMPT_VERSION,
  };
  const cached = await readCache(key, traitsOutputSchema);
  if (cached) return standingFigure(cached.output);

  const { result, model } = await routeCall({
    task: "traits",
    ownerId: input.ownerId,
    timeoutMs: TIMEOUT_MS,
    failFastMs: FAIL_FAST_MS,
    call: async (languageModel, attempt) => {
      const answer = await generateText({
        model: languageModel,
        ...traitsPrompt(input.pet, input.photo, new Date()),
        output: Output.object({ schema: traitsOutputSchema }),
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
    // The owner still gets the answer; the next read just isn't cached.
    console.error(error);
  }
  return standingFigure(result.output);
}
