import "server-only";

import { requireViewer } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import {
  petAnswerSchema,
  petQuestionSchema,
  type PetQuestion,
} from "@/lib/types/ask";
import { idSchema } from "@/lib/types/common";

/** How many questions a conversation shows, newest kept. */
export const CONVERSATION_LENGTH = 20;

// The questions migration may not be pushed yet: Supabase's API says so
// with PGRST205 (no such table in its schema cache), Postgres with 42P01.
// The panel then shows no earlier questions; asking still fails loudly.
const missingTable = (code: string | undefined) =>
  code === "PGRST205" || code === "42P01";

const COLUMNS =
  "id, pet_id, check_id, plan_id, question, answer, for_vet, created_at";

interface QuestionRow {
  id: string;
  pet_id: string;
  check_id: string | null;
  plan_id: string | null;
  question: string;
  answer: unknown;
  for_vet: boolean;
  created_at: string;
}

function questionFromRow(row: QuestionRow): PetQuestion {
  return petQuestionSchema.parse({
    id: row.id,
    petId: row.pet_id,
    checkId: row.check_id,
    planId: row.plan_id,
    question: row.question,
    answer: petAnswerSchema.parse(row.answer),
    forVet: row.for_vet,
    askedAt: row.created_at,
  });
}

/**
 * The questions asked about a pet from one place, oldest first: the
 * conversation on a check's result or on a recovery plan.
 *
 * @param petId - One of the owner's pets.
 * @param place - The check or plan the questions were asked from.
 * @returns The last `CONVERSATION_LENGTH` questions; none in the demo,
 *   which keeps its conversation on the page and saves nothing.
 * @throws Error when the database can't be read.
 */
export async function getPetQuestions(
  petId: string,
  place: { checkId: string } | { planId: string },
): Promise<PetQuestion[]> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") return [];
  const placeId = "checkId" in place ? place.checkId : place.planId;
  if (
    !idSchema.safeParse(petId).success ||
    !idSchema.safeParse(placeId).success
  ) {
    return [];
  }

  const supabase = await createClient();
  let query = supabase
    .from("pet_questions")
    .select(COLUMNS)
    .eq("owner_id", viewer.userId)
    .eq("pet_id", petId);
  query =
    "checkId" in place
      ? query.eq("check_id", place.checkId)
      : query.eq("plan_id", place.planId);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(CONVERSATION_LENGTH);
  if (missingTable(error?.code)) return [];
  if (error) throw new Error(`Couldn't load questions: ${error.message}`);
  return data.map(questionFromRow).reverse();
}

/**
 * One of the owner's questions, for emergency mode after an answer listed
 * an emergency sign.
 *
 * @param id - The question's id, from the URL.
 * @returns The question, or null when it isn't the viewer's (or in the demo).
 * @throws Error when the database can't be read.
 */
export async function getPetQuestion(id: string): Promise<PetQuestion | null> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo" || !idSchema.safeParse(id).success) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pet_questions")
    .select(COLUMNS)
    .eq("owner_id", viewer.userId)
    .eq("id", id)
    .maybeSingle();
  if (missingTable(error?.code)) return null;
  if (error) throw new Error(`Couldn't load the question: ${error.message}`);
  return data && questionFromRow(data);
}

/**
 * The questions the owner added to their vet questions, oldest first, in
 * their own words, for the vet summary.
 *
 * @param petId - One of the owner's pets.
 * @returns The questions as typed; none in the demo.
 * @throws Error when the database can't be read.
 */
export async function getVetQuestions(petId: string): Promise<string[]> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo" || !idSchema.safeParse(petId).success) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pet_questions")
    .select("question")
    .eq("owner_id", viewer.userId)
    .eq("pet_id", petId)
    .eq("for_vet", true)
    .order("created_at");
  if (missingTable(error?.code)) return [];
  if (error) throw new Error(`Couldn't load vet questions: ${error.message}`);
  return data.map((row) => row.question);
}
