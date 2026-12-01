import "server-only";

import { sampleVetSummary } from "@/lib/ai/pipelines/vet-summary";
import { vetSummaryOutputSchema } from "@/lib/ai/schemas/writing";
import { requireViewer } from "@/lib/auth/viewer";
import { getPetRecords, getPets } from "@/lib/data";
import { MOCK_IDS } from "@/lib/mock";
import { manilaDate } from "@/lib/mock/dates";
import { buildVetSummary } from "@/lib/summary/build";
import { createClient } from "@/lib/supabase/server";
import type { Pet } from "@/lib/types/pet";
import type { SummaryWritten, VetSummary } from "@/lib/types/summary";

import { getCheck, getChecks } from "./checks";
import { getVetQuestions } from "./questions";
import { getPetRecovery, getPlan } from "./recovery";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The recorded summary for the demo's sample pet, with its timeline moved
 * onto the sample data's days. The recording has fixed dates, while the
 * sample pet's limp check is always two days ago, so without this the
 * summary told the vet about the wrong month.
 *
 * @param now - When the summary is prepared.
 * @returns The recorded summary, dated like the sample data.
 */
export function datedSampleSummary(now: Date): SummaryWritten {
  const sample = sampleVetSummary();
  const first = sample.timeline[0]?.date;
  // The sample limp check is made two days ago (see src/lib/mock/checks).
  const shift = first
    ? Math.round(
        (Date.parse(`${manilaDate(now, -2)}T00:00:00Z`) -
          Date.parse(`${first}T00:00:00Z`)) /
          DAY_MS,
      )
    : 0;
  return {
    ...sample,
    timeline: sample.timeline.map((item) => ({
      ...item,
      date: new Date(Date.parse(`${item.date}T00:00:00Z`) + shift * DAY_MS)
        .toISOString()
        .slice(0, 10),
    })),
    model: "sample",
    edited: false,
  };
}

/**
 * The written part of a pet's summary, as the owner last saved it. The
 * demo's sample pet has the recorded one, dated like the sample data.
 *
 * @param petId - The pet.
 * @returns The written part, or null when there is none yet.
 * @throws Error when the database can't be read.
 */
async function getWritten(
  petId: string,
  now: Date,
): Promise<SummaryWritten | null> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") {
    return petId === MOCK_IDS.pets.bantay ? datedSampleSummary(now) : null;
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vet_summaries")
    .select("written, model, edited_at")
    .eq("owner_id", viewer.userId)
    .eq("pet_id", petId)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load the summary: ${error.message}`);
  if (!data) return null;
  return {
    ...vetSummaryOutputSchema.parse(data.written),
    model: data.model,
    edited: data.edited_at !== null,
  };
}

/**
 * The vet summary a link points at. Links come from three places, so the
 * id may be a pet's (Records), a check's (a result) or a recovery plan's
 * (Recovery); a check or plan makes sure that check is in the summary.
 *
 * @param id - A pet, check or recovery plan id.
 * @param now - When the summary is prepared.
 * @returns The summary and its pet, or null when the viewer has no such
 *   pet, check or plan.
 * @throws Error when the database can't be read.
 */
export async function getVetSummary(
  id: string,
  now: Date = new Date(),
): Promise<{ summary: VetSummary; pet: Pet } | null> {
  const pets = await getPets();
  let pet = pets.find((item) => item.id === id);
  let focusCheckId: string | null = null;
  if (!pet) {
    const check = await getCheck(id);
    if (check) {
      pet = pets.find((item) => item.id === check.petId);
      focusCheckId = check.id;
    }
  }
  if (!pet) {
    const plan = await getPlan(id);
    if (plan) {
      pet = pets.find((item) => item.id === plan.petId);
      focusCheckId = plan.sourceCheckId;
    }
  }
  if (!pet) return null;

  const [checks, recovery, { healthRecords }, written, ownerQuestions] =
    await Promise.all([
      getChecks(pet.id),
      getPetRecovery(pet.id),
      getPetRecords(pet.id),
      getWritten(pet.id, now),
      getVetQuestions(pet.id),
    ]);
  const summary = buildVetSummary(
    {
      pet,
      checks,
      recovery,
      records: healthRecords,
      written,
      ownerQuestions,
      focusCheckId,
    },
    now,
  );
  return { summary, pet };
}

export interface SummaryLinkInfo {
  id: string;
  createdAt: string;
  expiresAt: string;
}

/**
 * The share links of a pet's summary that still open, newest first. The
 * links themselves can't be shown again: only their tokens' hashes are
 * kept.
 *
 * @param petId - The pet.
 * @param now - The current time.
 * @returns The open links; none in the demo, which can't share.
 * @throws Error when the database can't be read.
 */
export async function getSummaryLinks(
  petId: string,
  now: Date = new Date(),
): Promise<SummaryLinkInfo[]> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("summary_links")
    .select("id, created_at, expires_at")
    .eq("owner_id", viewer.userId)
    .eq("pet_id", petId)
    .is("revoked_at", null)
    .gt("expires_at", now.toISOString())
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Couldn't load share links: ${error.message}`);
  return data.map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  }));
}
