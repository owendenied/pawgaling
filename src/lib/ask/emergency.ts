import type { RedFlagRule } from "@/lib/safety/red-flags";
import type { PetAnswer } from "@/lib/types/ask";

/**
 * Where emergency mode is for an emergency answer. Rule matches go by
 * code, like a ticked sign. An owner's saved answer with signs the AI
 * listed goes by the question's id, so the signs come from the database,
 * never from the URL.
 *
 * @param answer - The finalized answer.
 * @param petId - The pet it's about.
 * @param rules - The active red-flag rules, to find each match's code.
 * @param savedId - The saved question's id; null in the demo.
 * @returns The emergency page's link, or null when it isn't an emergency.
 */
export function emergencyHref(
  answer: PetAnswer,
  petId: string,
  rules: readonly RedFlagRule[],
  savedId: string | null,
): string | null {
  if (answer.kind !== "emergency") return null;
  const bitten = answer.bite ? "&bitten=1" : "";
  if (savedId && answer.signs.length > 0) {
    return `/check/urgent?pet=${petId}&question=${savedId}${bitten}`;
  }
  const codes = rules
    .filter((rule) =>
      answer.redFlagMatches.some((match) => match.ruleId === rule.id),
    )
    .map((rule) => rule.code);
  return `/check/urgent?pet=${petId}&flags=${codes.join(",")}${bitten}`;
}
