import "server-only";

import { generateText, Output } from "ai";

import { formatAge, formatFullDate, manilaDay } from "@/lib/format/dates";
import { filterVetSummaryOutput } from "@/lib/safety/writing-filter";
import type { VetSummary } from "@/lib/types/summary";
import { URGENCY_LABELS } from "@/lib/types/urgency";

import { hashInput, readCache, writeCache } from "../cache";
import { fixtures } from "../fixtures";
import {
  VET_SUMMARY_PROMPT_VERSION,
  vetSummaryFacts,
  vetSummaryPrompt,
} from "../prompts/vet-summary.v1";
import { routeCall } from "../router";
import {
  vetSummaryOutputSchema,
  type VetSummaryOutput,
} from "../schemas/writing";

/** Text-only and short; past this, offer a retry. */
const TIMEOUT_MS = 30_000;

/**
 * How long each model but the last gets. A summary usually comes back
 * in a few seconds; past this the next model starts.
 */
const FAIL_FAST_MS = 10_000;

/**
 * The recorded draft for the demo's sample pet (Bantay's limp), through
 * the medication filter like a live answer.
 *
 * @returns The draft.
 */
export function sampleVetSummary(): VetSummaryOutput {
  return filterVetSummaryOutput(
    vetSummaryOutputSchema.parse(fixtures.writing.vetSummary),
  );
}

/**
 * A stand-in draft for mock mode, put together from the pet's own facts,
 * so mock mode never shows another pet's story. It goes through the
 * medication filter like a live answer.
 *
 * @param summary - The vet summary as built from the records.
 * @returns A draft in the same shape as a live answer.
 */
export function mockVetSummary(summary: VetSummary): VetSummaryOutput {
  const { pet, checks, recovery, records } = summary;
  const at = new Date(summary.preparedAt);
  const latest = checks[0];
  const overview = [
    `${pet.name}: ${pet.breed} ${pet.species}, ${formatAge(pet.birthDate, at)} old.`,
    latest
      ? `The owner ran ${checks.length} symptom ${checks.length === 1 ? "check" : "checks"} in the last 90 days; the latest, on ${formatFullDate(manilaDay(latest.at))}, came back as "${URGENCY_LABELS[latest.urgency]}".`
      : "The records show no symptom checks in the last 90 days.",
    recovery[0] ? `A recovery for "${recovery[0].title}" is on file.` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const timeline = [
    ...checks.map((check) => ({
      date: manilaDay(check.at),
      event: `Symptom check: ${URGENCY_LABELS[check.urgency]}`,
    })),
    ...records.map((record) => ({
      date: record.givenOn,
      event: record.name,
    })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-10);
  // Owner-typed names go through the same filter as a live answer.
  return filterVetSummaryOutput({
    overview,
    timeline,
    questionsForVet: [
      "What should we watch for at home?",
      "When should we come back?",
    ],
  });
}

/**
 * Records → the written part of the vet summary, live. Answers from the
 * cache when the same facts were written before with this prompt
 * version; otherwise makes one routed call to the AI_MODELS_WRITING
 * models. The answer goes through the medication filter before anyone
 * sees it, and the raw text is cached with it.
 *
 * @param input - The owner and the summary built from their records.
 * @returns The filtered draft and the model that wrote it.
 * @throws AiUnavailableError when no model answered usefully.
 */
export async function writeVetSummary(input: {
  ownerId: string;
  summary: VetSummary;
}): Promise<{ output: VetSummaryOutput; model: string }> {
  const facts = JSON.stringify({
    pet: input.summary.pet,
    day: manilaDay(input.summary.preparedAt),
    ...vetSummaryFacts(input.summary),
  });
  const key = {
    ownerId: input.ownerId,
    task: "vet_summary" as const,
    inputHash: await hashInput(new TextEncoder().encode(facts)),
    promptVersion: VET_SUMMARY_PROMPT_VERSION,
  };
  const cached = await readCache(key, vetSummaryOutputSchema);
  if (cached) {
    return {
      output: filterVetSummaryOutput(cached.output),
      model: cached.model,
    };
  }

  const { result, model } = await routeCall({
    task: "vet_summary",
    ownerId: input.ownerId,
    timeoutMs: TIMEOUT_MS,
    failFastMs: FAIL_FAST_MS,
    call: async (languageModel, attempt) => {
      const answer = await generateText({
        model: languageModel,
        ...vetSummaryPrompt(input.summary),
        output: Output.object({ schema: vetSummaryOutputSchema }),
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
    // The owner still gets the draft; the next one just isn't cached.
    console.error(error);
  }
  return { output: filterVetSummaryOutput(result.output), model };
}
