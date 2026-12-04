import { z } from "zod";

import type { CheckAnswers } from "@/lib/types/check";
import { idSchema, speciesSchema, type Species } from "@/lib/types/common";
import type { RedFlagMatch } from "@/lib/types/results";

/**
 * A red-flag rule from the red_flag_rules table. Rules are safety data,
 * never code: see docs/safety.md before changing one.
 */
export const redFlagRuleSchema = z.object({
  id: idSchema,
  code: z.string().regex(/^[a-z][a-z0-9_]{1,39}$/),
  /** Null when the rule is for both dogs and cats. */
  species: speciesSchema.nullable(),
  /** The yes/no question owners answer; null for keyword-only rules. */
  question: z.string().min(1).nullable(),
  keywords: z.array(z.string().min(1)),
  message: z.string().min(1),
  vetReviewed: z.boolean(),
});
export type RedFlagRule = z.infer<typeof redFlagRuleSchema>;

/** Words that, just before a keyword, mean the sign is absent. */
const NEGATIONS = new Set([
  "no",
  "not",
  "never",
  "without",
  "hindi",
  "di",
  "wala",
  "walang",
]);
/** How many words before a keyword are checked for a negation. */
const NEGATION_WINDOW = 3;

/**
 * Text as the rules compare it: invisible format characters removed,
 * lowercase, no accents, curly quotes made straight, and only letters,
 * digits, apostrophes and hyphens kept.
 */
export function normalizeText(text: string): string {
  return text
    .replace(/\p{Cf}/gu, "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[^a-z0-9'-]+/g, " ")
    .trim();
}

/**
 * Whether a keyword appears in the text as whole words, and not just
 * after a negation ("hindi nagsusuka", "no blood").
 *
 * @param text - Normalized text.
 * @param keyword - The rule's keyword.
 * @returns True for at least one un-negated, whole-word match.
 */
export function mentions(text: string, keyword: string): boolean {
  const words = text.split(" ");
  const phrase = normalizeText(keyword).split(" ");
  for (let i = 0; i + phrase.length <= words.length; i++) {
    if (phrase.some((word, j) => words[i + j] !== word)) continue;
    const before = words.slice(Math.max(0, i - NEGATION_WINDOW), i);
    if (!before.some((word) => NEGATIONS.has(word))) return true;
  }
  return false;
}

export interface RedFlagInput {
  species: Species;
  /** Yes/no answers to the rule questions, by rule code. */
  answers: CheckAnswers;
  /**
   * Free text to scan: before the AI, the owner's description; after it,
   * the AI's answer and the voice note's transcript.
   */
  texts: readonly string[];
}

/**
 * Runs the red-flag rules. A rule matches when the owner answered its
 * question "yes", or when one of its keywords appears in the text. Any
 * match means "Go to a vet now", whatever the AI says.
 *
 * @param rules - The active rules.
 * @param input - The pet's species, the answers and the text to scan.
 * @returns One match per rule that matched, in the rules' order.
 */
export function matchRedFlags(
  rules: readonly RedFlagRule[],
  input: RedFlagInput,
): RedFlagMatch[] {
  // Split into clauses before normalizing so a negation in one clause
  // ("Hindi kumakain, collapsed") cannot negate an emergency sign in the next.
  const clauses = input.texts
    .flatMap((text) => text.split(/[.!?;\n,]+/))
    .map(normalizeText)
    .filter(Boolean);
  return rules
    .filter((rule) => rule.species === null || rule.species === input.species)
    .filter(
      (rule) =>
        input.answers[rule.code] === true ||
        rule.keywords.some((keyword) =>
          clauses.some((clause) => mentions(clause, keyword)),
        ),
    )
    .map((rule) => ({ ruleId: rule.id, message: rule.message }));
}

/**
 * The questions to ask before a check, for one species.
 *
 * @param rules - The active rules, in order.
 * @param species - The pet's species.
 * @returns The rules that have a question and apply to this species.
 */
export function questionsFor(
  rules: readonly RedFlagRule[],
  species: Species,
): (RedFlagRule & { question: string })[] {
  return rules.filter(
    (rule): rule is RedFlagRule & { question: string } =>
      rule.question !== null &&
      (rule.species === null || rule.species === species),
  );
}
