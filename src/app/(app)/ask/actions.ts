"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { aiMode } from "@/lib/ai/models";
import { mockAsk, runAsk, type ValidAskAnswer } from "@/lib/ai/pipelines/ask";
import { AiUnavailableError } from "@/lib/ai/router";
import { askContext } from "@/lib/ask/context";
import { emergencyHref } from "@/lib/ask/emergency";
import { requireOwnerId, requireViewer } from "@/lib/auth/viewer";
import { hasCurrentConsent } from "@/lib/consent-status";
import { getPets } from "@/lib/data";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { removeMedia } from "@/lib/media/delete";
import { readStoredFiles } from "@/lib/media/read-files";
import { isOwnedStoragePath, typeOfPath } from "@/lib/media/storage";
import { suggestedQuestions } from "@/lib/mock/questions";
import {
  buildAnswer,
  finalizeAnswer,
  screenQuestion,
} from "@/lib/safety/finalize";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { QUESTION_MAX_LENGTH, type PetQuestion } from "@/lib/types/ask";
import { idSchema, storagePathSchema } from "@/lib/types/common";

const inputSchema = z.object({
  petId: idSchema,
  place: z.union([
    z.object({ checkId: idSchema }),
    z.object({ planId: idSchema }),
  ]),
  /** Typed, or a voice message already uploaded to the owner's folder. */
  asked: z.union([
    z.object({ question: z.string().trim().min(1).max(QUESTION_MAX_LENGTH) }),
    z.object({ voicePath: storagePathSchema }),
  ]),
});

/** Why a question got no answer, as the panel explains it. */
export type AskProblem =
  | "invalid"
  | "busy"
  | "timeout"
  | "limit"
  | "error"
  /** The demo answers only its suggested questions and the rules. */
  | "demo"
  /** A voice message the AI couldn't make out. */
  | "unheard"
  /** The owner hasn't agreed to the consent that covers questions. */
  | "consent";

export type AskResult =
  | {
      ok: true;
      question: PetQuestion;
      /** Emergency mode for this answer; null unless it's an emergency. */
      emergencyHref: string | null;
    }
  | { ok: false; problem: AskProblem };

const PROBLEMS: Record<AiUnavailableError["reason"], AskProblem> = {
  busy: "busy",
  timeout: "timeout",
  limit: "limit",
  invalid: "error",
  error: "error",
};

/**
 * Answers an owner's question about one pet: the red-flag rules and the
 * medicine check first, then at most one AI call, then `finalizeAnswer`,
 * which saves it. The demo saves nothing: it answers its suggested
 * questions from recorded answers and runs the same rules on anything
 * typed, without the AI.
 *
 * A voice message is read from the owner's folder, sent with the context
 * in the same single call, which writes down what was said, and deleted
 * once it's answered: only the transcript is kept. The rules then run on
 * the transcript (in `buildAnswer`), since they couldn't hear it before.
 *
 * @param input - The pet, the check or plan it's asked from, and the typed
 *   question or the uploaded voice message.
 * @returns The saved question with its answer and, for an emergency,
 *   where emergency mode is; or why there's no answer.
 */
export async function askAboutPet(input: {
  petId: string;
  place: { checkId: string } | { planId: string };
  asked: { question: string } | { voicePath: string };
}): Promise<AskResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, problem: "invalid" };
  const { petId, place, asked } = parsed.data;
  const question = "question" in asked ? asked.question : null;
  const voicePath = "voicePath" in asked ? asked.voicePath : null;

  const viewer = await requireViewer();
  const pet = (await getPets()).find((item) => item.id === petId);
  if (!pet) return { ok: false, problem: "invalid" };
  const rules = await getRedFlagRules();

  if (viewer.kind === "demo") {
    // The demo never calls the AI, so it can't hear a voice message.
    if (question === null) return { ok: false, problem: "invalid" };
    const suggestion = suggestedQuestions(pet.id).find(
      (item) => item.question === question,
    );
    if (!suggestion && !screenQuestion(question, rules, pet.species)) {
      return { ok: false, problem: "demo" };
    }
    const answer = buildAnswer({
      question,
      rules,
      species: pet.species,
      answer: suggestion ? mockAsk(suggestion.fixture) : null,
    });
    return {
      ok: true,
      question: {
        id: crypto.randomUUID(),
        petId: pet.id,
        checkId: "checkId" in place ? place.checkId : null,
        planId: "planId" in place ? place.planId : null,
        question,
        answer,
        forVet: false,
        askedAt: new Date().toISOString(),
      },
      emergencyHref: emergencyHref(answer, pet.id, rules, null),
    };
  }

  // A question goes to Gemini, so it needs the consent that says so, like
  // every upload; the panel links to it first.
  if (!(await hasCurrentConsent())) return { ok: false, problem: "consent" };
  if (!checkRateLimit(`ask:${viewer.userId}`, 20, 60_000)) {
    return { ok: false, problem: "limit" };
  }

  // Only an audio file directly inside the owner's own checks folder.
  if (
    voicePath !== null &&
    (!isOwnedStoragePath(viewer.userId, "checks", voicePath) ||
      !typeOfPath(voicePath)?.startsWith("audio/"))
  ) {
    return { ok: false, problem: "invalid" };
  }

  const { context, check, plan } = await askContext(pet, place);
  let answer: ValidAskAnswer | null = null;
  if (question === null || !screenQuestion(question, rules, pet.species)) {
    try {
      if (aiMode() !== "live") {
        answer = mockAsk(voicePath ? "voice" : "general");
      } else {
        const [voice] = voicePath
          ? await readStoredFiles([{ kind: "voice_note", path: voicePath }])
          : [];
        answer = await runAsk({
          ...context,
          question,
          voice: voice ?? null,
          ownerId: viewer.userId,
        });
      }
    } catch (error) {
      if (error instanceof AiUnavailableError) {
        return { ok: false, problem: PROBLEMS[error.reason] };
      }
      throw error;
    } finally {
      // Remove ephemeral ask recordings, but never delete a file referenced
      // by a saved symptom check or recovery check-in.
      if (voicePath) {
        const supabase = await createClient();
        const [checkRef, checkInRef] = await Promise.all([
          supabase
            .from("check_media")
            .select("id", { count: "exact", head: true })
            .eq("owner_id", viewer.userId)
            .eq("path", voicePath),
          supabase
            .from("check_in_media")
            .select("id", { count: "exact", head: true })
            .eq("owner_id", viewer.userId)
            .eq("path", voicePath),
        ]);
        if (
          !checkRef.error &&
          !checkInRef.error &&
          checkRef.count === 0 &&
          checkInRef.count === 0
        ) {
          await removeMedia(supabase, [voicePath]);
        }
      }
    }
  }
  if (voicePath && !answer?.output.transcript) {
    return { ok: false, problem: "unheard" };
  }
  const saved = await finalizeAnswer({
    question,
    rules,
    species: pet.species,
    answer,
    ownerId: viewer.userId,
    petId: pet.id,
    checkId: check?.id ?? null,
    planId: plan?.id ?? null,
  });
  revalidatePath(check ? `/check/${check.id}` : "/recovery");
  return {
    ok: true,
    question: saved,
    emergencyHref: emergencyHref(saved.answer, pet.id, rules, saved.id),
  };
}

const vetSchema = z.object({ questionId: idSchema, forVet: z.boolean() });

/**
 * "Add to vet questions": marks one of the owner's questions so the vet
 * summary lists it in their words, or takes it off again. Row-level
 * security keeps it to the owner's own questions; `for_vet` is the only
 * column owners can change.
 *
 * @param input - The question and whether it goes on the summary.
 * @returns ok, or a message to show.
 */
export async function markForVet(input: {
  questionId: string;
  forVet: boolean;
}): Promise<{ ok: true } | { error: string }> {
  const ownerId = await requireOwnerId();
  const parsed = vetSchema.safeParse(input);
  if (!parsed.success) return { error: "That question can't be changed." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pet_questions")
    .update({ for_vet: parsed.data.forVet })
    .eq("owner_id", ownerId)
    .eq("id", parsed.data.questionId)
    .select("id");
  if (error || data.length === 0) {
    return { error: "We couldn't save that. Check your connection." };
  }
  revalidatePath("/summary/[id]", "page");
  return { ok: true };
}
