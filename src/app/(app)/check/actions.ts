"use server";

import { requireOwnerId } from "@/lib/auth/viewer";
import { checkFolder } from "@/lib/media/storage";
import { createClient } from "@/lib/supabase/server";
import { newCheckSchema, type NewCheck } from "@/lib/types/check";

export type SaveCheckResult = { checkId: string } | { error: string };

/**
 * Saves a symptom check for the signed-in owner once its media is
 * uploaded. The check starts as "analyzing"; only the server's finalize
 * step can add a result.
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
    check.media.some((item) => !item.path.startsWith(checkFolder(ownerId)))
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
      await supabase.from("symptom_checks").delete().eq("id", data.id);
      return { error: "We couldn't save the video or voice note. Try again." };
    }
  }
  return { checkId: data.id };
}
