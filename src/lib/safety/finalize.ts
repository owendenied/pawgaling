import "server-only";

import { askOutputSchema } from "@/lib/ai/schemas/ask";
import { followUpOutputSchema } from "@/lib/ai/schemas/follow-up";
import { triageOutputSchema, type TriageOutput } from "@/lib/ai/schemas/triage";
import { recoveryRecapOutputSchema } from "@/lib/ai/schemas/writing";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  petAnswerSchema,
  petQuestionSchema,
  QUESTION_MAX_LENGTH,
  type PetAnswer,
  type PetQuestion,
} from "@/lib/types/ask";
import { checkResultSchema, type CheckResult } from "@/lib/types/check";
import type { Species } from "@/lib/types/common";
import {
  checkInResultSchema,
  type CheckInAnswers,
  type CheckInResult,
  recoveryRecapSchema,
  type RecoveryRecap,
} from "@/lib/types/recovery";
import type { RedFlagMatch } from "@/lib/types/results";
import { URGENCY_LEVELS, type Urgency } from "@/lib/types/urgency";

import {
  filterAskOutput,
  isMedicineQuestion,
  mentionsBite,
} from "./answer-filter";
import { DISCLAIMERS } from "./disclaimers";
import {
  filterFollowUpOutput,
  filterRecapOutput,
  filterTriageOutput,
} from "./medication-filter";
import { matchRedFlags, type RedFlagRule } from "./red-flags";

/** The AI's triage answer, before any safety step. */
export interface TriageAnswer {
  /** The answer as the pipeline returned it; validated again here. */
  output: unknown;
  /** The model that answered. */
  model: string;
  promptVersion: string;
}

export interface ResultInput {
  /** Rules that matched the owner's answers or description before the AI. */
  redFlagMatches: RedFlagMatch[];
  /**
   * The AI's answer, with what the red-flag re-check needs. Omitted when
   * a rule matched first and no AI call was made.
   */
  triage?: {
    answer: TriageAnswer;
    rules: readonly RedFlagRule[];
    species: Species;
  };
}

export interface FinalizeInput extends ResultInput {
  checkId: string;
  ownerId: string;
}

/*
 * Everything the AI wrote or heard, for the re-check. "See a vet if…"
 * signs are left out: they name emergencies that haven't happened.
 */
function textsToRecheck(ai: TriageOutput): string[] {
  return [
    ai.summary,
    ...ai.reasoning,
    ...ai.moments.map((moment) => moment.observation),
    ...ai.redFlags,
    ...(ai.voiceNote
      ? [ai.voiceNote.transcript, ai.voiceNote.englishSummary]
      : []),
  ];
}

function mergeMatches(...lists: RedFlagMatch[][]): RedFlagMatch[] {
  const merged = new Map<string, RedFlagMatch>();
  for (const match of lists.flat()) merged.set(match.ruleId, match);
  return [...merged.values()];
}

/**
 * Builds a finalized result, in the order the safety rules set:
 *
 * 1. The AI's answer is validated against the triage schema.
 * 2. The red-flag rules run again on what the AI wrote and on the voice
 *    note's transcript, before anything is removed. Any match, or any red
 *    flag the AI noticed itself, means `go_now`.
 * 3. The medication filter removes medicine, dose, treatment and "no vet
 *    needed" wording.
 * 4. The bilingual disclaimer is attached, and the whole result is
 *    validated against `checkResultSchema`, which refuses a red-flag
 *    match that isn't `go_now` and a result with no AI answer unless a
 *    rule matched first.
 *
 * @param input - The red-flag matches before the AI, and the AI's answer.
 * @returns The result as it will be saved and shown.
 * @throws ZodError when the answer doesn't fit or the result would break
 *   a safety rule.
 */
export function buildCheckResult({
  redFlagMatches,
  triage,
}: ResultInput): CheckResult {
  if (!triage) {
    return checkResultSchema.parse({
      urgency: "go_now",
      redFlagMatches,
      ai: null,
      model: null,
      promptVersion: null,
      disclaimer: DISCLAIMERS,
    });
  }

  const ai = triageOutputSchema.parse(triage.answer.output);
  const matches = mergeMatches(
    redFlagMatches,
    matchRedFlags(triage.rules, {
      species: triage.species,
      answers: {},
      texts: textsToRecheck(ai),
    }),
  );
  return checkResultSchema.parse({
    urgency:
      matches.length > 0 || ai.redFlags.length > 0 ? "go_now" : ai.urgency,
    redFlagMatches: matches,
    ai: filterTriageOutput(ai),
    model: triage.answer.model,
    promptVersion: triage.answer.promptVersion,
    disclaimer: DISCLAIMERS,
  });
}

/**
 * Finalizes a symptom check and saves its result. This is the only code
 * that writes a result: owners can't update checks, so it saves with the
 * secret key, and only a check that is still being analyzed.
 *
 * A red-flag match on the owner's own answers or words finalizes the
 * check as "Go to a vet now" without calling the AI. Otherwise the AI's
 * answer goes through every step of `buildCheckResult` first.
 *
 * @param input - The check, its owner, the red-flag matches and the AI's answer.
 * @returns The saved result.
 * @throws Error when the check is missing, already finalized, or the save fails.
 */
export async function finalizeCheck(
  input: FinalizeInput,
): Promise<CheckResult> {
  const result = buildCheckResult(input);
  const { data, error } = await createAdminClient()
    .from("symptom_checks")
    .update({
      status: "done",
      urgency: result.urgency,
      result,
      finalized_at: new Date().toISOString(),
    })
    .eq("id", input.checkId)
    .eq("owner_id", input.ownerId)
    .eq("status", "analyzing")
    .select("pet_id");
  if (error) throw new Error(`Couldn't save the result: ${error.message}`);
  if (data.length === 0) {
    throw new Error(`Check ${input.checkId} isn't waiting for a result`);
  }
  if (result.urgency === "go_now") {
    await raiseActivePlan(input.ownerId, data[0].pet_id);
  }
  return result;
}

/*
 * An emergency during a recovery means the plan is at "Go to a vet now"
 * too, whatever its check-ins said. A failure is logged: the check's own
 * result, which the owner sees, is already saved.
 */
async function raiseActivePlan(ownerId: string, petId: string) {
  const { error } = await createAdminClient()
    .from("recovery_plans")
    .update({ urgency: "go_now" })
    .eq("owner_id", ownerId)
    .eq("pet_id", petId)
    .eq("status", "active");
  if (error)
    console.error(`Couldn't raise the recovery plan: ${error.message}`);
}

const rank = (urgency: Urgency) => URGENCY_LEVELS.indexOf(urgency);

/** The more urgent of two levels. */
function moreUrgent(a: Urgency, b: Urgency): Urgency {
  return rank(a) <= rank(b) ? a : b;
}

/** One level more urgent, e.g. "monitor" → "see_vet_soon". */
function oneLevelUp(urgency: Urgency): Urgency {
  return URGENCY_LEVELS[Math.max(0, rank(urgency) - 1)];
}

export interface CheckInResultInput {
  /**
   * The follow-up comparison, before any safety step; null when the
   * owner's notes matched a red flag and no AI call was made.
   */
  answer: TriageAnswer | null;
  rules: readonly RedFlagRule[];
  species: Species;
  /** What the owner answered at this check-in. */
  answers: CheckInAnswers;
  notes: string | null;
  /** The plan's urgency before this check-in. */
  planUrgency: Urgency;
}

/**
 * Builds a finalized check-in result, in the same order as a symptom
 * check's:
 *
 * 1. The comparison is validated against the follow-up schema.
 * 2. The red-flag rules run on what the AI wrote and the owner's notes,
 *    before anything is removed. Any match, or a red flag the AI noticed
 *    itself, means `go_now`.
 * 3. Otherwise, when it's worse (the AI or the owner says so) or one of
 *    the plan's "See a vet if…" signs appeared, the urgency goes at least
 *    one level above the plan's. When it's better, the AI's re-assessed
 *    urgency stands, so a plan can come down as the pet heals.
 * 4. The medication filter, the disclaimer, and the result schema.
 *
 * Without a comparison (the owner's notes matched a red flag first), the
 * result is `go_now` with the rule's message; the schema refuses this
 * when no rule matched.
 *
 * @param input - The comparison, the rules, and the check-in.
 * @returns The result as it will be saved and shown.
 * @throws ZodError when the answer doesn't fit or the result would break
 *   a safety rule.
 */
export function buildCheckInResult(input: CheckInResultInput): CheckInResult {
  if (!input.answer) {
    return checkInResultSchema.parse({
      urgency: "go_now",
      redFlagMatches: matchRedFlags(input.rules, {
        species: input.species,
        answers: {},
        texts: [input.notes ?? ""],
      }),
      ai: null,
      model: null,
      promptVersion: null,
      disclaimer: DISCLAIMERS,
    });
  }
  const ai = followUpOutputSchema.parse(input.answer.output);
  const redFlagMatches = matchRedFlags(input.rules, {
    species: input.species,
    answers: {},
    texts: [ai.summary, ...ai.observations, ...ai.redFlags, input.notes ?? ""],
  });
  const worse =
    ai.trend === "worse" ||
    input.answers.trend === "worse" ||
    input.answers.watchSeen;
  const urgency =
    redFlagMatches.length > 0 || ai.redFlags.length > 0
      ? "go_now"
      : worse
        ? moreUrgent(ai.urgency, oneLevelUp(input.planUrgency))
        : ai.urgency;
  return checkInResultSchema.parse({
    urgency,
    redFlagMatches,
    ai: filterFollowUpOutput(ai),
    model: input.answer.model,
    promptVersion: input.answer.promptVersion,
    disclaimer: DISCLAIMERS,
  });
}

/**
 * Finalizes an answered check-in and saves its result, then sets the
 * plan's urgency to the result's. Like `finalizeCheck`, it's the only
 * code that writes a check-in result, with the secret key, and only for
 * a check-in that was answered and has no result yet.
 *
 * @param input - The check-in, its plan and owner, and the comparison.
 * @returns The saved result.
 * @throws Error when the check-in isn't waiting for a result, or the save fails.
 */
export async function finalizeCheckIn(
  input: CheckInResultInput & {
    checkInId: string;
    planId: string;
    ownerId: string;
  },
): Promise<CheckInResult> {
  const result = buildCheckInResult(input);
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("check_ins")
    .update({
      urgency: result.urgency,
      result,
      finalized_at: new Date().toISOString(),
    })
    .eq("id", input.checkInId)
    .eq("owner_id", input.ownerId)
    .not("completed_at", "is", null)
    .is("result", null)
    .select("id");
  if (error) throw new Error(`Couldn't save the result: ${error.message}`);
  if (data.length === 0) {
    throw new Error(`Check-in ${input.checkInId} isn't waiting for a result`);
  }

  const plan = await admin
    .from("recovery_plans")
    .update({ urgency: result.urgency })
    .eq("id", input.planId)
    .eq("owner_id", input.ownerId)
    .eq("status", "active");
  if (plan.error) {
    console.error(`Couldn't update the plan's urgency: ${plan.error.message}`);
  }
  return result;
}

/**
 * Builds a finished plan's recap: validated, medicine and "no vet needed"
 * wording filtered, the disclaimer attached, then checked against
 * `recoveryRecapSchema`. There's no urgency to raise, so the red-flag
 * rules don't apply: the plan has already ended in recovery.
 *
 * @param answer - The recap as the pipeline returned it.
 * @returns The recap as it will be saved and shown.
 * @throws ZodError when it doesn't fit.
 */
export function buildRecap(answer: TriageAnswer): RecoveryRecap {
  const ai = recoveryRecapOutputSchema.parse(answer.output);
  return recoveryRecapSchema.parse({
    ai: filterRecapOutput(ai),
    model: answer.model,
    promptVersion: answer.promptVersion,
    disclaimer: DISCLAIMERS,
  });
}

/**
 * Finalizes a recovered plan's recap and saves it on the plan, the only
 * code that writes one (owners can't). Only a recovered plan without a
 * recap yet takes one.
 *
 * @param input - The plan, its owner and the recap.
 * @returns The saved recap.
 * @throws Error when the plan isn't waiting for a recap, or the save fails.
 */
export async function finalizeRecap(input: {
  planId: string;
  ownerId: string;
  answer: TriageAnswer;
}): Promise<RecoveryRecap> {
  const recap = buildRecap(input.answer);
  const { data, error } = await createAdminClient()
    .from("recovery_plans")
    .update({ recap })
    .eq("id", input.planId)
    .eq("owner_id", input.ownerId)
    .eq("status", "recovered")
    .is("recap", null)
    .select("id");
  if (error) throw new Error(`Couldn't save the recap: ${error.message}`);
  if (data.length === 0) {
    throw new Error(`Plan ${input.planId} isn't waiting for a recap`);
  }
  return recap;
}

/** An answer to a question, with the model's own words for the record. */
export type AskAnswer = TriageAnswer & { raw: string };

export interface AnswerInput {
  /** The typed question; null when it came as a voice message. */
  question: string | null;
  rules: readonly RedFlagRule[];
  species: Species;
  /**
   * The AI's answer; null when `screenQuestion` answered the question and
   * no AI call was made.
   */
  answer: AskAnswer | null;
}

/*
 * Sentences that describe what might happen ("Go to a vet now if he
 * collapses") name emergencies that haven't happened, like a result's
 * "See a vet if…" signs, so the re-check leaves them out. Emergencies the
 * owner describes are in the AI's redFlags, which always count.
 */
const CONDITIONAL_TAIL =
  /\b(?:if|unless|in case|kung|kapag|pag|sakaling)\b[\s\S]*$/i;

function statements(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.replace(CONDITIONAL_TAIL, "").trim())
    .filter(Boolean);
}

/**
 * The rules that run on a question before any AI call, in order:
 *
 * 1. The red-flag rules: a match means "Go to a vet now", and the AI is
 *    never asked.
 * 2. A medicine, dose, supplement or treatment question gets the app's
 *    fixed reply, `MEDICINE_REPLY`, without the AI.
 *
 * A bite is noted either way, so the answer also points to an Animal Bite
 * Treatment Center.
 *
 * @param question - The owner's question.
 * @param rules - The active red-flag rules.
 * @param species - The pet's species.
 * @returns The answer when the rules decide it; null when the question
 *   goes to the AI.
 */
export function screenQuestion(
  question: string,
  rules: readonly RedFlagRule[],
  species: Species,
): PetAnswer | null {
  const bite = mentionsBite(question);
  const redFlagMatches = matchRedFlags(rules, {
    species,
    answers: {},
    texts: [question],
  });
  if (redFlagMatches.length > 0) {
    return petAnswerSchema.parse({
      kind: "emergency",
      redFlagMatches,
      signs: [],
      bite,
      model: null,
      promptVersion: null,
    });
  }
  if (isMedicineQuestion(question)) {
    return petAnswerSchema.parse({ kind: "medicine", bite });
  }
  return null;
}

/**
 * The question as the owner asked it: typed, or a voice message's
 * transcript, which the same AI call wrote down. Kept within the table's
 * 500 characters.
 *
 * @param input - The question and the AI's answer.
 * @returns The question's words.
 * @throws Error when a voice question came back without a transcript.
 */
export function askedQuestion(input: AnswerInput): string {
  if (input.question !== null) return input.question;
  const heard = input.answer
    ? askOutputSchema.parse(input.answer.output).transcript
    : null;
  if (!heard) throw new Error("A voice question needs its transcript");
  return heard.slice(0, QUESTION_MAX_LENGTH);
}

/**
 * Builds a finalized answer, in the order the safety rules set:
 *
 * 1. `screenQuestion`: the red-flag rules and the medicine check on a
 *    typed question. When they decide it, the AI's answer is never used.
 * 2. The AI's answer is validated against the ask schema. A voice
 *    question meets `screenQuestion` now, on its transcript: the rules
 *    couldn't hear it before the call, and they still win.
 * 3. The red-flag rules run again on what the AI stated (not on "if…"
 *    sentences) and its own emergency signs. Any match or sign means
 *    emergency mode, and none of its wording is shown.
 * 4. The answer filter removes medicine, dose, treatment, "no vet needed"
 *    and diagnosis wording.
 * 5. The bilingual disclaimer is attached, and the whole answer is
 *    validated against `petAnswerSchema`.
 *
 * @param input - The question, the rules, the species and the AI's answer.
 * @returns The answer as it will be saved and shown.
 * @throws Error when a question the rules didn't decide has no AI answer.
 * @throws ZodError when the answer doesn't fit its schema.
 */
export function buildAnswer(input: AnswerInput): PetAnswer {
  if (input.question !== null) {
    const screened = screenQuestion(input.question, input.rules, input.species);
    if (screened) return screened;
  }
  if (!input.answer) {
    throw new Error("A question the rules didn't answer needs an AI answer");
  }

  const ai = askOutputSchema.parse(input.answer.output);
  const asked = askedQuestion(input);
  if (input.question === null) {
    const heard = screenQuestion(asked, input.rules, input.species);
    if (heard?.kind === "emergency") {
      return petAnswerSchema.parse({
        ...heard,
        model: input.answer.model,
        promptVersion: input.answer.promptVersion,
      });
    }
    if (heard) return heard;
  }
  const bite = mentionsBite(asked);
  const redFlagMatches = matchRedFlags(input.rules, {
    species: input.species,
    answers: {},
    texts: [...statements(ai.answer), ...ai.redFlags],
  });
  const filtered = filterAskOutput(ai);
  if (redFlagMatches.length > 0 || ai.redFlags.length > 0) {
    return petAnswerSchema.parse({
      kind: "emergency",
      redFlagMatches,
      // A sign the filter emptied still counts; it just isn't quoted.
      signs:
        filtered.redFlags.length > 0 || redFlagMatches.length > 0
          ? filtered.redFlags
          : ["The signs you described"],
      bite,
      model: input.answer.model,
      promptVersion: input.answer.promptVersion,
    });
  }
  return petAnswerSchema.parse({
    kind: "answer",
    text: filtered.answer,
    watchFor: filtered.watchFor,
    suggestCheck: filtered.suggestCheck,
    bite,
    model: input.answer.model,
    promptVersion: input.answer.promptVersion,
    disclaimer: DISCLAIMERS,
  });
}

/**
 * Finalizes an owner's question and saves it with its answer: the only
 * code that writes one. Owners can't insert questions, so it saves with
 * the secret key; the composite foreign keys tie the pet, check and plan
 * to the same owner. The model's raw output is saved next to the answer.
 *
 * @param input - The question and its answer, the owner, the pet, and the
 *   check or plan it was asked from.
 * @returns The saved question.
 * @throws Error when the save fails.
 */
export async function finalizeAnswer(
  input: AnswerInput & {
    ownerId: string;
    petId: string;
    checkId: string | null;
    planId: string | null;
  },
): Promise<PetQuestion> {
  const answer = buildAnswer(input);
  const { data, error } = await createAdminClient()
    .from("pet_questions")
    .insert({
      owner_id: input.ownerId,
      pet_id: input.petId,
      check_id: input.checkId,
      plan_id: input.planId,
      question: askedQuestion(input),
      kind: answer.kind,
      answer,
      raw_output:
        answer.kind === "medicine" ? null : (input.answer?.raw ?? null),
    })
    .select("id, created_at")
    .single();
  if (error) throw new Error(`Couldn't save the answer: ${error.message}`);
  return petQuestionSchema.parse({
    id: data.id,
    petId: input.petId,
    checkId: input.checkId,
    planId: input.planId,
    question: askedQuestion(input),
    answer,
    forVet: false,
    askedAt: data.created_at,
  });
}
