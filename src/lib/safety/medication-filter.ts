import type { FollowUpOutput } from "@/lib/ai/schemas/follow-up";
import type { TriageOutput } from "@/lib/ai/schemas/triage";
import type { RecoveryRecapOutput } from "@/lib/ai/schemas/writing";

/**
 * Medicine, dose and treatment wording, in English and Filipino. The
 * prompts forbid it; this catches what slips through. It errs on the safe
 * side: a sentence that only mentions a medicine goes too.
 */
export const MEDICATION_WORDING = new RegExp(
  [
    // Doses: "250 mg", "5ml", "2 tablets", "1/2 tablet"
    String.raw`\b\d+([./]\d+)?\s*(mg|mcg|ml|cc|iu)\b`,
    String.raw`\bmg/kg\b`,
    String.raw`\b(doses?|dosage|dosing|dosis)\b`,
    String.raw`\b(medicines?|medications?|meds|gamot|prescri\w*|treatments?)\b`,
    String.raw`\b(tablets?|tableta|capsules?|kapsula|pills?|syrup|ointment|suppositor\w*)\b`,
    String.raw`\b(antibiotics?|painkillers?|pain relievers?|anti-?inflammator\w*|antihistamines?|dewormers?|steroids?)\b`,
    String.raw`\b(paracetamol|acetaminophen|biogesic|ibuprofen|aspirin|mefenamic|amoxicillin|metronidazole|diphenhydramine|benadryl|loperamide|imodium)\b`,
    // First aid only a vet should direct.
    String.raw`\bhydrogen peroxide\b`,
    String.raw`\binduce vomiting\b`,
    String.raw`\bmake (him|her|it|them) (vomit|throw up)\b`,
  ].join("|"),
  "i",
);

/** Wording that tells the owner a vet isn't needed, in English and Filipino. */
export const VET_AVOIDANCE_WORDING = new RegExp(
  [
    String.raw`\bno vet\b`,
    String.raw`\bno need (to|for)\b[^.!?]{0,30}\bvet`,
    String.raw`\b(don't|do not|doesn't|does not|won't|will not)( really)? (need|have) to (see|visit|go to|take \w+ to) (a|the) vet`,
    String.raw`\b(don't|do not|doesn't|does not)( really)? need (a|the) vet`,
    String.raw`\bvet\b[^.!?]{0,30}\b(isn't|is not|not) (needed|necessary|required)`,
    String.raw`\bunnecessary\b[^.!?]{0,30}\bvet`,
    String.raw`\bskip (the|a) vet`,
    String.raw`\b(hindi|di) na (kailangan|kelangan)\w*\b[^.!?]{0,30}\b(vet|beterinaryo|doktor)`,
  ].join("|"),
  "i",
);

/**
 * Where safety rule 8 sends a person who was bitten. Its name has
 * "Treatment" in it, but it's an instruction the app must give, not care
 * advice, so the checks skip it.
 */
export const BITE_CENTER = /\banimal bite treatment cent(?:er|re)s?\b/gi;

/** Shown in place of AI text that the filter removed entirely. */
export const REMOVED_TEXT =
  "Part of this answer was left out because it gave care advice only a vet should give.";

/** Shown when every "See a vet if…" sign was removed: there is always one. */
export const FALLBACK_WATCH_FOR = "Your pet seems worse, or you're worried";

/**
 * Normalizes text before safety regex checks: removes invisible Unicode
 * format characters, folds compatibility forms and diacritics, straightens
 * curly apostrophes, and collapses whitespace so typographic or obfuscated
 * wording cannot slip past the filters.
 */
export function canonicalizeForFilter(text: string): string {
  return text
    .replace(/\p{Cf}/gu, "")
    .normalize("NFKC")
    .normalize("NFKD")
    .replace(/\p{Mn}/gu, "")
    .replace(/[‘’ʼ]/g, "'")
    .replace(/\s+/g, " ");
}

/**
 * Whether a text has medicine, dose, treatment or "no vet needed" wording.
 *
 * @param text - Any text the AI wrote.
 * @returns True when the text must not be shown as it is.
 */
export function hasUnsafeWording(text: string): boolean {
  const checked = canonicalizeForFilter(text).replace(BITE_CENTER, "");
  return (
    MEDICATION_WORDING.test(checked) || VET_AVOIDANCE_WORDING.test(checked)
  );
}

/**
 * Removes every sentence with unsafe wording, keeping the rest as written.
 *
 * @param text - Text the AI wrote.
 * @returns The safe sentences, or "" when none are left.
 */
export function removeUnsafeSentences(text: string): string {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .filter((sentence) => !hasUnsafeWording(sentence))
    .join(" ")
    .trim();
}

function filterList(items: readonly string[]): string[] {
  return items.map(removeUnsafeSentences).filter(Boolean);
}

/**
 * The medication filter for a triage answer: drops sentences with
 * medicine, dose, treatment or "no vet needed" wording from everything the
 * AI wrote. The voice note's transcript is the owner's own words, so it's
 * kept as spoken; the red-flag rules still read it.
 *
 * @param output - The validated triage answer.
 * @returns The answer with unsafe sentences removed, still matching the
 *   triage schema: a field left empty gets a neutral sentence instead.
 */
export function filterTriageOutput(output: TriageOutput): TriageOutput {
  const reasoning = filterList(output.reasoning);
  const watchFor = filterList(output.watchFor);
  return {
    ...output,
    summary: removeUnsafeSentences(output.summary) || REMOVED_TEXT,
    reasoning: reasoning.length > 0 ? reasoning : [REMOVED_TEXT],
    moments: output.moments
      .map((moment) => ({
        ...moment,
        observation: removeUnsafeSentences(moment.observation),
      }))
      .filter((moment) => moment.observation !== ""),
    watchFor: watchFor.length > 0 ? watchFor : [FALLBACK_WATCH_FOR],
    redFlags: filterList(output.redFlags),
    voiceNote: output.voiceNote && {
      transcript: output.voiceNote.transcript,
      englishSummary:
        removeUnsafeSentences(output.voiceNote.englishSummary) || REMOVED_TEXT,
    },
  };
}

/**
 * The medication filter for a follow-up comparison, the same way as for
 * triage: unsafe sentences go from everything the AI wrote, and a list
 * left empty gets a neutral sentence so the answer keeps its shape.
 *
 * @param output - The validated follow-up answer.
 * @returns The answer with unsafe sentences removed.
 */
export function filterFollowUpOutput(output: FollowUpOutput): FollowUpOutput {
  const observations = filterList(output.observations);
  const watchFor = filterList(output.watchFor);
  return {
    ...output,
    summary: removeUnsafeSentences(output.summary) || REMOVED_TEXT,
    observations: observations.length > 0 ? observations : [REMOVED_TEXT],
    watchFor: watchFor.length > 0 ? watchFor : [FALLBACK_WATCH_FOR],
    redFlags: filterList(output.redFlags),
  };
}

/**
 * The medication filter for a recovery recap: unsafe sentences go from
 * the title, story and highlights. A recap never needs medicine words;
 * the card counts doses itself.
 *
 * @param output - The validated recap.
 * @returns The recap with unsafe sentences removed, still matching its
 *   schema: an emptied title or story gets a neutral line.
 */
export function filterRecapOutput(
  output: RecoveryRecapOutput,
): RecoveryRecapOutput {
  const highlights = filterList(output.highlights);
  return {
    title: removeUnsafeSentences(output.title) || "All better!",
    story: removeUnsafeSentences(output.story) || REMOVED_TEXT,
    highlights: highlights.length > 0 ? highlights : ["Back to normal"],
  };
}
