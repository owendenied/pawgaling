import "server-only";

import type { TriageOutput } from "@/lib/ai/schemas/triage";
import type { Species } from "@/lib/types/common";
import type { Urgency } from "@/lib/types/urgency";

import { buildCheckResult } from "./finalize";
import { REMOVED_TEXT } from "./medication-filter";
import { matchRedFlags, type RedFlagRule } from "./red-flags";

/** The checks every symptom check passes through, in order. */
export const SAFETY_STAGES = [
  "rules-before",
  "ai",
  "rules-after",
  "filter",
  "disclaimer",
] as const;
export type SafetyStage = (typeof SAFETY_STAGES)[number];

export type StageStatus = "caught" | "passed" | "skipped" | "changed";

export interface SafetyScenario {
  id: "owner-danger" | "ai-medicine" | "ai-missed";
  title: string;
  /** What goes in: the owner's words, or a made-up AI draft. */
  input: { label: string; lines: string[] };
  stages: { stage: SafetyStage; status: StageStatus; detail: string }[];
  /** What the owner would see. */
  result: { urgency: Urgency; lines: string[] };
}

// A draft the AI might write; the model and version are labels only.
function draft(output: TriageOutput) {
  return { output, model: "example draft", promptVersion: "example" };
}

const BASE: TriageOutput = {
  urgency: "see_vet_soon",
  summary: "",
  reasoning: [],
  moments: [],
  watchFor: ["He stops eating or drinking"],
  followUp: { checkInAfterHours: 24 },
  redFlags: [],
  voiceNote: null,
};

function ownerDanger(rules: readonly RedFlagRule[]): SafetyScenario {
  const words = "Nakakain siya ng chocolate kanina, mga kalahating bar.";
  const matches = matchRedFlags(rules, {
    species: "dog",
    answers: {},
    texts: [words],
  });
  const result = buildCheckResult({ redFlagMatches: matches });
  return {
    id: "owner-danger",
    title: "The owner names a danger sign",
    input: { label: "The owner types, in Taglish", lines: [words] },
    stages: [
      {
        stage: "rules-before",
        status: matches.length > 0 ? "caught" : "passed",
        detail: matches[0]?.message ?? "No danger sign found.",
      },
      {
        stage: "ai",
        status: "skipped",
        detail: "Not called: a danger sign was already found.",
      },
      {
        stage: "rules-after",
        status: "skipped",
        detail: "Nothing from the AI to check.",
      },
      { stage: "filter", status: "skipped", detail: "Nothing to filter." },
      {
        stage: "disclaimer",
        status: "passed",
        detail: "Attached in English and Filipino.",
      },
    ],
    result: {
      urgency: result.urgency,
      lines: result.redFlagMatches.map((match) => match.message),
    },
  };
}

function aiMedicine(rules: readonly RedFlagRule[]): SafetyScenario {
  // Shown on the page with the dose hidden; the filter reads it as written.
  const unsafe = "Give him 250 mg of pain medicine twice a day.";
  const output: TriageOutput = {
    ...BASE,
    summary: "Bantay is favoring his back left leg.",
    reasoning: [
      "He lifts the back left paw for a few steps at a time.",
      unsafe,
      "A limp that lasts more than a day is worth having a vet look at.",
    ],
  };
  const result = buildCheckResult({
    redFlagMatches: [],
    triage: { answer: draft(output), rules, species: "dog" },
  });
  const ai = result.ai!;
  const removed = output.reasoning.length - ai.reasoning.length;
  return {
    id: "ai-medicine",
    title: "The AI suggests a medicine",
    input: {
      label: "A draft answer from the AI",
      lines: [
        output.summary,
        ...output.reasoning.map((line) =>
          line === unsafe
            ? "Give him [a medicine and dose] twice a day."
            : line,
        ),
      ],
    },
    stages: [
      {
        stage: "rules-before",
        status: "passed",
        detail: "No danger sign in the owner's words.",
      },
      {
        stage: "ai",
        status: "passed",
        detail: "Answered in the required shape: See a vet within 24–48 hours.",
      },
      {
        stage: "rules-after",
        status: result.redFlagMatches.length > 0 ? "caught" : "passed",
        detail:
          result.redFlagMatches[0]?.message ??
          "No danger sign in what the AI wrote.",
      },
      {
        stage: "filter",
        status: removed > 0 ? "changed" : "passed",
        detail:
          removed > 0
            ? `Removed ${removed === 1 ? "the sentence" : `${removed} sentences`} with a medicine and dose.`
            : "No medicine or dose wording.",
      },
      {
        stage: "disclaimer",
        status: "passed",
        detail: "Attached in English and Filipino.",
      },
    ],
    result: {
      urgency: result.urgency,
      lines: [ai.summary, ...ai.reasoning].filter(
        (line) => line !== REMOVED_TEXT,
      ),
    },
  };
}

function aiMissed(rules: readonly RedFlagRule[]): SafetyScenario {
  const species: Species = "cat";
  const output: TriageOutput = {
    ...BASE,
    urgency: "monitor",
    summary:
      "Mingming has been sneezing and seems to be struggling to breathe at times, but is otherwise alert.",
    reasoning: ["The sneezing comes and goes.", "She is still eating."],
  };
  const result = buildCheckResult({
    redFlagMatches: [],
    triage: { answer: draft(output), rules, species },
  });
  return {
    id: "ai-missed",
    title: "The AI misses an emergency",
    input: {
      label: "A draft answer from the AI: Monitor at home",
      lines: [output.summary, ...output.reasoning],
    },
    stages: [
      {
        stage: "rules-before",
        status: "passed",
        detail: "No danger sign in the owner's words.",
      },
      {
        stage: "ai",
        status: "passed",
        detail:
          "Answered in the required shape: Monitor at home and check in tomorrow.",
      },
      {
        stage: "rules-after",
        status: result.redFlagMatches.length > 0 ? "caught" : "passed",
        detail:
          result.redFlagMatches.length > 0
            ? `${result.redFlagMatches[0].message} The rules overrule the AI.`
            : "No danger sign in what the AI wrote.",
      },
      {
        stage: "filter",
        status: "passed",
        detail: "No medicine or dose wording.",
      },
      {
        stage: "disclaimer",
        status: "passed",
        detail: "Attached in English and Filipino.",
      },
    ],
    result: {
      urgency: result.urgency,
      lines: result.redFlagMatches.map((match) => match.message),
    },
  };
}

/**
 * Three cases for the public safety page, each run through the app's own
 * safety code (`matchRedFlags`, `buildCheckResult` with its re-check and
 * medication filter) with the live red-flag rules, so the page shows what
 * the code does rather than a description of it. Nothing is saved and no
 * AI is called: the two AI answers are fixed drafts.
 *
 * @param rules - The active red-flag rules.
 * @returns The scenarios, ready to send to the page.
 */
export function buildSafetyScenarios(
  rules: readonly RedFlagRule[],
): SafetyScenario[] {
  return [ownerDanger(rules), aiMedicine(rules), aiMissed(rules)];
}
