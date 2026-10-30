/**
 * Symptom triage, version 2.
 *
 * - Version: triage.v2 (2026-10-29)
 * - What changed: adds what the pet's breed is prone to, from the
 *   breed_risks table, and how to use it. Everything else is triage.v1.
 * - Latest eval: not run yet; the triage eval comes with the evaluation
 *   clips.
 *
 * Breed risks are context, never a diagnosis: they tell the model which
 * signs matter more for this pet. Mixed breeds, Aspin and Puspin
 * included, have none, so their prompt matches triage.v1's.
 */
import type { ModelMessage } from "ai";

import {
  TRIAGE_V1_SYSTEM,
  triageContext,
  triageMediaParts,
  type TriagePromptInput as TriageV1Input,
} from "./triage.v1";

export const TRIAGE_PROMPT_VERSION = "triage.v2";

const SYSTEM = `${TRIAGE_V1_SYSTEM}

The message may list what this pet's breed is prone to. Use it only to judge which signs matter more for this pet. Never name a condition from it, and never lower the urgency because of it.`;

export interface TriagePromptInput extends TriageV1Input {
  /** What the pet's breed is prone to; empty for mixed breeds. */
  breedRisks: readonly { risk: string; note: string }[];
}

/**
 * The messages for one triage call.
 *
 * @param input - The pet and its breed risks, what the owner said, and
 *   the media.
 * @param today - The current date, for the pet's age.
 * @returns The system prompt and the user message with every media part.
 */
export function triagePrompt(
  input: TriagePromptInput,
  today: Date,
): { system: string; messages: ModelMessage[] } {
  const risks = input.breedRisks.map(({ risk, note }) => `- ${risk}: ${note}`);
  const context = [
    triageContext(input, today),
    ...(risks.length > 0
      ? [`What this pet's breed is prone to:\n${risks.join("\n")}`]
      : []),
  ].join("\n");
  return {
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: context },
          ...triageMediaParts(input.media),
        ],
      },
    ],
  };
}
