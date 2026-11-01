import type { VetSummaryOutput } from "@/lib/ai/schemas/writing";

import { REMOVED_TEXT, removeUnsafeSentences } from "./medication-filter";

/**
 * The medication filter for a written vet summary: drops sentences with
 * medicine, dose, treatment or "no vet needed" wording from everything
 * the AI wrote, the same way as for triage. The summary's own Recovery
 * section lists medicines exactly as the owner entered them, so nothing
 * the vet needs is lost.
 *
 * @param output - The validated vet summary answer.
 * @returns The answer with unsafe sentences removed; an overview left
 *   empty gets a neutral sentence, and empty timeline lines and questions
 *   are dropped.
 */
export function filterVetSummaryOutput(
  output: VetSummaryOutput,
): VetSummaryOutput {
  return {
    overview: removeUnsafeSentences(output.overview) || REMOVED_TEXT,
    timeline: output.timeline
      .map((line) => ({ ...line, event: removeUnsafeSentences(line.event) }))
      .filter((line) => line.event !== ""),
    questionsForVet: output.questionsForVet
      .map(removeUnsafeSentences)
      .filter(Boolean),
  };
}
