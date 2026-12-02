/**
 * Symptom triage, version 3.
 *
 * - Version: triage.v3 (2026-12-02)
 * - What changed: adds the pet's sex (male, female, or unknown) so answers
 *   use the right pronouns and have sex context when relevant. Everything
 *   else matches triage.v2, preserving every safety rule verbatim.
 * - Latest eval: pending batch run (evals/triage/).
 *
 * Breed risks remain context, never a diagnosis: they tell the model which
 * signs matter more for this pet. Mixed breeds, Aspin and Puspin included,
 * have none.
 */
import type { ModelMessage } from "ai";

import { BODY_REGION_LABELS } from "@/lib/types/body-regions";
import type { Pet } from "@/lib/types/pet";

import { describePet, type PetContext } from "./safety";
import {
  TRIAGE_V1_SYSTEM,
  triageMediaParts,
  type TriagePromptInput as TriageV1Input,
} from "./triage.v1";

export const TRIAGE_PROMPT_VERSION = "triage.v3";

const SYSTEM = `${TRIAGE_V1_SYSTEM}

The message may list what this pet's breed is prone to. Use it only to judge which signs matter more for this pet. Never name a condition from it, and never lower the urgency because of it.

Use the pet's sex for pronouns ("he" for male, "she" for female, and the pet's name or "they" when sex isn't recorded).`;

const SEX_DESCRIPTION: Record<Pet["sex"], string> = {
  male: "he is male",
  female: "she is female",
  unknown: "its sex isn't recorded",
};

export interface TriagePromptInput extends Omit<TriageV1Input, "pet"> {
  pet: PetContext & Pick<Pet, "name" | "sex">;
  /** What the pet's breed is prone to; empty for mixed breeds. */
  breedRisks: readonly { risk: string; note: string }[];
}

/**
 * The text that opens the user message: the pet (including sex), the
 * tapped region, the bite answer, the owner's description and any breed
 * risks.
 *
 * @param input - The check without media bytes.
 * @param today - The current date, for the pet's age.
 * @returns The text, one fact per line.
 */
export function triageContext(
  input: Omit<TriagePromptInput, "media">,
  today: Date,
): string {
  const risks = input.breedRisks.map(({ risk, note }) => `- ${risk}: ${note}`);
  return [
    `${describePet(input.pet, today)} Its name is ${input.pet.name}; ${SEX_DESCRIPTION[input.pet.sex]}.`,
    `Where the owner thinks the problem is: ${
      input.bodyRegion ? BODY_REGION_LABELS[input.bodyRegion] : "not given"
    }.`,
    ...(input.personBitten ? ["The pet bit a person."] : []),
    input.description
      ? `The owner's description:\n"""\n${input.description}\n"""`
      : "The owner didn't type a description.",
    ...(risks.length > 0
      ? [`What this pet's breed is prone to:\n${risks.join("\n")}`]
      : []),
  ].join("\n");
}

/**
 * The messages for one triage call.
 *
 * @param input - The pet (with sex) and its breed risks, what the owner
 *   said, and the media.
 * @param today - The current date, for the pet's age.
 * @returns The system prompt and the user message with every media part.
 */
export function triagePrompt(
  input: TriagePromptInput,
  today: Date,
): { system: string; messages: ModelMessage[] } {
  return {
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: triageContext(input, today) },
          ...triageMediaParts(input.media),
        ],
      },
    ],
  };
}
