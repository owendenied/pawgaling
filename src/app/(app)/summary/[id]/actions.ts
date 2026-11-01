"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { getViewer } from "@/lib/auth/viewer";
import { getVetSummary } from "@/lib/data/summary";
import { createSummaryLink, SHARE_DAYS } from "@/lib/summary/links";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/types/common";

const shareSchema = z.object({
  /** The summary page's id: a pet, check or plan. */
  id: z.string().min(1).max(64),
  days: z.union(SHARE_DAYS.map((days) => z.literal(days))),
});

export type ShareResult =
  { path: string; expiresAt: string } | { error: string };

/**
 * Makes a link to the summary as it is now, for the vet. The summary is
 * built here from the owner's own rows, never sent from the browser, and
 * frozen into the link.
 *
 * @param input - The summary page's id and how many days the link works.
 * @returns The link's path (with its token, shown once) and when it stops
 *   working, or an error to show.
 */
export async function shareSummary(input: {
  id: string;
  days: number;
}): Promise<ShareResult> {
  const viewer = await getViewer();
  if (viewer?.kind !== "owner") {
    return { error: "Create an account to share summaries." };
  }
  const parsed = shareSchema.safeParse(input);
  if (!parsed.success) return { error: "Pick how long the link works." };

  const found = await getVetSummary(parsed.data.id);
  if (!found) return { error: "This summary isn't there any more." };
  try {
    const { token, expiresAt } = await createSummaryLink({
      ownerId: viewer.userId,
      petId: found.pet.id,
      summary: found.summary,
      days: parsed.data.days,
    });
    refresh();
    return { path: `/s/${token}`, expiresAt };
  } catch (error) {
    console.error(error);
    return {
      error: "We couldn't make the link. Check your connection and try again.",
    };
  }
}

/**
 * Stops a share link from opening, straight away.
 *
 * @param linkId - One of the owner's links.
 * @returns Whether it was turned off.
 */
export async function revokeSummaryLink(linkId: string): Promise<boolean> {
  const viewer = await getViewer();
  if (viewer?.kind !== "owner" || !idSchema.safeParse(linkId).success) {
    return false;
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("summary_links")
    .update({ revoked_at: new Date().toISOString() })
    .eq("owner_id", viewer.userId)
    .eq("id", linkId)
    .select("id");
  if (error || data.length === 0) return false;
  refresh();
  return true;
}
