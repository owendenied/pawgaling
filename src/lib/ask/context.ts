import "server-only";

import type { AskPromptInput } from "@/lib/ai/prompts/ask.v1";
import { getPetRecords } from "@/lib/data";
import { getCheck } from "@/lib/data/checks";
import { getPetQuestions } from "@/lib/data/questions";
import { getPetRecovery } from "@/lib/data/recovery";
import { manilaDay } from "@/lib/format/dates";
import { MEDICINE_REPLY } from "@/lib/safety/answer-filter";
import type { PetAnswer } from "@/lib/types/ask";
import type { SymptomCheck } from "@/lib/types/check";
import type { Pet } from "@/lib/types/pet";
import type { RecoveryPlan } from "@/lib/types/recovery";

/** Where a question is asked from: a check's result or a recovery plan. */
export type AskPlace = { checkId: string } | { planId: string };

/** What an earlier answer said, in a line, for the next question. */
function answerLine(answer: PetAnswer): string {
  if (answer.kind === "answer") return answer.text;
  if (answer.kind === "medicine") return MEDICINE_REPLY;
  return "Go to a vet now.";
}

/**
 * Everything the ask prompt gets about a pet, read with the viewer's own
 * access: the check or plan the question is asked from, the pet's
 * records, and the last few questions there. A check or plan that isn't
 * the owner's is left out, so its id is never saved with the question.
 *
 * @param pet - One of the owner's pets.
 * @param place - The check or plan the question is asked from.
 * @returns The prompt's context without the question, and the check and
 *   plan that were found.
 * @throws Error when the database can't be read.
 */
export async function askContext(
  pet: Pet,
  place: AskPlace,
): Promise<{
  context: Omit<AskPromptInput, "question">;
  check: SymptomCheck | null;
  plan: RecoveryPlan | null;
}> {
  const [found, recovery, { healthRecords }, earlier] = await Promise.all([
    "checkId" in place ? getCheck(place.checkId) : Promise.resolve(null),
    getPetRecovery(pet.id),
    getPetRecords(pet.id),
    getPetQuestions(pet.id, place),
  ]);
  const check = found?.petId === pet.id ? found : null;
  const plan =
    "planId" in place
      ? (recovery.plans.find((item) => item.id === place.planId) ?? null)
      : (recovery.plans.find((item) => item.status === "active") ?? null);
  const ai = check?.result?.ai ?? null;

  return {
    check,
    plan,
    context: {
      pet: {
        name: pet.name,
        species: pet.species,
        breed: pet.breed,
        isMixedBreed: pet.isMixedBreed,
        birthDate: pet.birthDate,
        sex: pet.sex,
      },
      check:
        check?.result && ai
          ? {
              on: manilaDay(check.createdAt),
              urgency: check.result.urgency,
              summary: ai.summary,
              watchFor: ai.watchFor,
            }
          : null,
      plan: plan && {
        title: plan.title,
        status: plan.status,
        startedOn: plan.startedOn,
        urgency: plan.urgency,
        watchFor: plan.watchFor,
        checkIns: recovery.checkIns
          .filter(
            (checkIn) =>
              checkIn.planId === plan.id &&
              checkIn.completedAt !== null &&
              checkIn.result?.ai,
          )
          .toSorted((a, b) => a.dueAt.localeCompare(b.dueAt))
          .map((checkIn) => ({
            on: manilaDay(checkIn.completedAt!),
            trend: checkIn.result!.ai!.trend,
            summary: checkIn.result!.ai!.summary,
          })),
      },
      records: healthRecords
        .toSorted((a, b) => a.givenOn.localeCompare(b.givenOn))
        .map(({ kind, name, givenOn, nextDueOn }) => ({
          kind,
          name,
          givenOn,
          nextDueOn,
        })),
      earlier: earlier.map((item) => ({
        question: item.question,
        answer: answerLine(item.answer),
      })),
    },
  };
}
