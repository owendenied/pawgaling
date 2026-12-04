"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import type { DeleteResult } from "@/components/ui/confirm-delete-button";
import { requireOwnerId, requireViewer } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { getRedFlagRules } from "@/lib/data/red-flags";
import { removeMedia } from "@/lib/media/delete";
import { isOwnedStoragePath } from "@/lib/media/storage";
import { finalizeCheck } from "@/lib/safety/finalize";
import { matchRedFlags } from "@/lib/safety/red-flags";
import { createClient } from "@/lib/supabase/server";
import {
  checkAnswersSchema,
  newCheckSchema,
  type CheckAnswers,
  type NewCheck,
} from "@/lib/types/check";
import { idSchema } from "@/lib/types/common";
import { mediaKindSchema, type MediaKind } from "@/lib/types/media";

export type SaveCheckResult =
  | {
      checkId: string;
      /** True when a red-flag rule matched: the check goes straight to emergency mode. */
      urgent: boolean;
    }
  | { error: string };

/**
 * Saves a symptom check for the signed-in owner once its media is
 * uploaded, then runs the red-flag rules on the owner's answers and
 * description. A match finalizes the check as "Go to a vet now" without
 * any AI call; otherwise it stays "analyzing" for triage.
 *
 * @param input - The check; checked again here, since it comes from the browser.
 * @returns The new check's id, or an error to show.
 */
export async function saveCheck(input: NewCheck): Promise<SaveCheckResult> {
  const ownerId = await requireOwnerId();
  const parsed = newCheckSchema.safeParse(input);
  const check = parsed.data;
  if (
    !check ||
    check.media.some(
      (item) => !isOwnedStoragePath(ownerId, "checks", item.path),
    )
  ) {
    return { error: "Something in this check doesn't look right. Try again." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("symptom_checks")
    .insert({
      pet_id: check.petId,
      description: check.description,
      body_region: check.bodyRegion,
      person_bitten: check.personBitten,
      answers: check.answers,
    })
    .select("id")
    .single();
  if (error) {
    return {
      error: "We couldn't save the check. Check your connection and try again.",
    };
  }

  if (check.media.length > 0) {
    const media = await supabase.from("check_media").insert(
      check.media.map((item) => ({
        check_id: data.id,
        kind: item.kind,
        path: item.path,
        duration_seconds: item.durationSeconds,
      })),
    );
    if (media.error) {
      // A check without the clip it was about would be misleading.
      await supabase
        .from("symptom_checks")
        .delete()
        .eq("owner_id", ownerId)
        .eq("id", data.id);
      return { error: "We couldn't save the video or voice note. Try again." };
    }
  }

  const pet = (await getPets()).find((item) => item.id === check.petId);
  if (!pet) throw new Error("The check's pet is missing");
  const redFlagMatches = matchRedFlags(await getRedFlagRules(), {
    species: pet.species,
    answers: check.answers,
    texts: [check.description],
  });
  if (redFlagMatches.length > 0) {
    try {
      await finalizeCheck({ checkId: data.id, ownerId, redFlagMatches });
    } catch (error) {
      // The result page runs the same rules on an unfinished check, so the
      // owner still sees emergency mode.
      console.error(error);
    }
  }
  return { checkId: data.id, urgent: redFlagMatches.length > 0 };
}

/**
 * The demo's red-flag check: the same rules on the same answers and
 * words, but nothing is saved.
 *
 * @param input - The pet, the answers and the description.
 * @returns The codes of the rules that matched.
 */
const previewRedFlagsSchema = z.object({
  petId: idSchema,
  answers: checkAnswersSchema,
  description: z.string().max(2000),
});

export async function previewRedFlags(input: {
  petId: string;
  answers: CheckAnswers;
  description: string;
}): Promise<string[]> {
  await requireViewer();
  const parsed = previewRedFlagsSchema.safeParse(input);
  if (!parsed.success) return [];
  const { petId, answers, description } = parsed.data;
  const pet = (await getPets()).find((item) => item.id === petId);
  if (!pet) return [];
  const rules = await getRedFlagRules();
  const matched = new Set(
    matchRedFlags(rules, {
      species: pet.species,
      answers,
      texts: [description],
    }).map((match) => match.ruleId),
  );
  return rules.filter((rule) => matched.has(rule.id)).map((rule) => rule.code);
}

/**
 * Deletes one file from a finished check: its video, photo or voice note.
 * The result stays; the result page shows the moments as a plain list, and
 * later check-ins compare against the written result instead. The row goes
 * first, so the page never links to a file that's gone.
 *
 * @param checkId - The check.
 * @param kind - Which file to delete.
 * @returns Nothing when the file is gone, or an error to show.
 */
export async function deleteCheckMedia(
  checkId: string,
  kind: MediaKind,
): Promise<DeleteResult> {
  const ownerId = await requireOwnerId();
  if (
    !idSchema.safeParse(checkId).success ||
    !mediaKindSchema.safeParse(kind).success
  ) {
    return { error: "We couldn't find that file. Try refreshing the page." };
  }

  const supabase = await createClient();
  const removed = await supabase
    .from("check_media")
    .delete()
    .eq("owner_id", ownerId)
    .eq("check_id", checkId)
    .eq("kind", kind)
    .select("path");
  if (removed.error) {
    return {
      error:
        "We couldn't delete it right now. Check your connection and try again.",
    };
  }

  const failed = await removeMedia(
    supabase,
    removed.data.map((row) => row.path),
  );
  if (failed > 0) {
    console.error(`Deleting check media left ${failed} file(s) in storage.`);
  }

  revalidatePath(`/check/${checkId}`);
  // The newest check photo hangs on Home's wall.
  revalidatePath("/home");
}
