import "server-only";

import { requireViewer } from "@/lib/auth/viewer";
import { createMockData } from "@/lib/mock";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { symptomCheckSchema, type SymptomCheck } from "@/lib/types/check";

type CheckRow = Tables<"symptom_checks"> & {
  check_media: Tables<"check_media">[];
};

const CHECK_COLUMNS = "*, check_media(*)";

/**
 * @param row - A row from `symptom_checks` with its `check_media`.
 * @returns The check in the shared shape, its result validated.
 * @throws ZodError when the row doesn't match.
 */
export function checkFromRow(row: CheckRow): SymptomCheck {
  return symptomCheckSchema.parse({
    id: row.id,
    petId: row.pet_id,
    createdAt: row.created_at,
    status: row.status,
    description: row.description,
    bodyRegion: row.body_region,
    personBitten: row.person_bitten,
    answers: row.answers,
    media: row.check_media.map((media) => ({
      id: media.id,
      kind: media.kind,
      path: media.path,
      durationSeconds: media.duration_seconds,
    })),
    result: row.result,
  });
}

/**
 * One check, if the viewer may see it: a sample check in the demo, the
 * owner's own otherwise.
 *
 * @param id - The check's id.
 * @returns The check, or null when there's no such check for this viewer.
 * @throws Error when the database can't be read.
 */
export async function getCheck(id: string): Promise<SymptomCheck | null> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") {
    return createMockData().checks.find((check) => check.id === id) ?? null;
  }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("symptom_checks")
    .select(CHECK_COLUMNS)
    .eq("owner_id", viewer.userId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load the check: ${error.message}`);
  return data ? checkFromRow(data) : null;
}

/**
 * A pet's checks, newest first.
 *
 * @param petId - The pet, from `getPets`.
 * @returns Every check for that pet, including unfinished ones.
 * @throws Error when the database can't be read.
 */
export async function getChecks(petId: string): Promise<SymptomCheck[]> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") {
    return createMockData()
      .checks.filter((check) => check.petId === petId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("symptom_checks")
    .select(CHECK_COLUMNS)
    .eq("owner_id", viewer.userId)
    .eq("pet_id", petId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Couldn't load checks: ${error.message}`);
  return data.map(checkFromRow);
}
