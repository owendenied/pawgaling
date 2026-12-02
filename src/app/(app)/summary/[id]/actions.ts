"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import { aiMode } from "@/lib/ai/models";
import {
  mockVetSummary,
  writeVetSummary,
} from "@/lib/ai/pipelines/vet-summary";
import { VET_SUMMARY_PROMPT_VERSION } from "@/lib/ai/prompts/vet-summary.v1";
import { AiUnavailableError, type AiUnavailableReason } from "@/lib/ai/router";
import type { VetSummaryOutput } from "@/lib/ai/schemas/writing";
import { getViewer } from "@/lib/auth/viewer";
import { getVetSummary } from "@/lib/data/summary";
import { createSummaryLink, SHARE_DAYS } from "@/lib/summary/links";
import { qrCode, type QrCode } from "@/lib/summary/qr";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/types/common";
import { writtenInputSchema, type WrittenInput } from "@/lib/types/summary";

const shareSchema = z.object({
  /** The summary page's id: a pet, check or plan. */
  id: z.string().min(1).max(64),
  days: z.union(SHARE_DAYS.map((days) => z.literal(days))),
});

export type ShareResult =
  { url: string; expiresAt: string; qr: QrCode } | { error: string };

// The address the owner is using, so the link and its QR code open the
// same site; the share link itself never depends on it.
async function siteOrigin(): Promise<string> {
  const origin = (await headers()).get("origin");
  return origin ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

/**
 * Makes a link to the summary as it is now, for the vet. The summary is
 * built here from the owner's own rows, never sent from the browser, and
 * frozen into the link.
 *
 * @param input - The summary page's id and how many days the link works.
 * @returns The link (with its token, shown once), a QR code of it for the
 *   vet to scan, and when it stops working; or an error to show.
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
    const url = new URL(`/s/${token}`, await siteOrigin()).toString();
    return { url, expiresAt, qr: qrCode(url) };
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

export type DraftResult =
  { status: "done" } | { status: "demo" } | { status: AiUnavailableReason };

/**
 * Drafts the written part of the summary with AI, from the pet's records,
 * and saves it in place of any earlier one. Mock mode puts a draft
 * together from the records instead. Either way it goes through the
 * medication filter, and the owner checks it before sharing.
 *
 * @param id - The summary page's id: a pet, check or plan.
 * @returns "done", "demo", or why no draft came back.
 */
export async function draftWrittenSummary(id: string): Promise<DraftResult> {
  const viewer = await getViewer();
  if (viewer?.kind !== "owner") return { status: "demo" };
  const found = await getVetSummary(id);
  if (!found) return { status: "error" };

  let written: VetSummaryOutput;
  let model: string;
  if (aiMode() === "mock") {
    written = mockVetSummary(found.summary);
    model = "mock";
  } else {
    try {
      ({ output: written, model } = await writeVetSummary({
        ownerId: viewer.userId,
        summary: found.summary,
      }));
    } catch (caught) {
      if (caught instanceof AiUnavailableError) {
        return { status: caught.reason };
      }
      console.error(caught);
      return { status: "error" };
    }
  }

  const supabase = await createClient();
  const { error } = await supabase.from("vet_summaries").upsert(
    {
      pet_id: found.pet.id,
      written,
      model,
      prompt_version: VET_SUMMARY_PROMPT_VERSION,
      edited_at: null,
    },
    { onConflict: "pet_id" },
  );
  if (error) {
    console.error(error);
    return { status: "error" };
  }
  refresh();
  return { status: "done" };
}

/**
 * Saves the owner's changes to the written part. It's their own words, so
 * it's kept as typed, within the length limits.
 *
 * @param input - The summary page's id and the written part.
 * @returns An error to show, or nothing when it's saved.
 */
export async function saveWrittenSummary(input: {
  id: string;
  written: WrittenInput;
}): Promise<{ error: string } | undefined> {
  const viewer = await getViewer();
  if (viewer?.kind !== "owner") {
    return { error: "Create an account to save summaries." };
  }
  const parsed = writtenInputSchema.safeParse(input.written);
  if (!parsed.success) {
    return {
      error: "Some lines are empty or too long. Check them and try again.",
    };
  }
  const found = await getVetSummary(input.id);
  if (!found) return { error: "This summary isn't there any more." };

  const supabase = await createClient();
  const { error } = await supabase.from("vet_summaries").upsert(
    {
      pet_id: found.pet.id,
      written: parsed.data,
      edited_at: new Date().toISOString(),
    },
    { onConflict: "pet_id" },
  );
  if (error) {
    return {
      error: "We couldn't save that. Check your connection and try again.",
    };
  }
  refresh();
}

/**
 * Removes the written part, so the summary is the records alone.
 *
 * @param id - The summary page's id.
 * @returns Whether it was removed.
 */
export async function removeWrittenSummary(id: string): Promise<boolean> {
  const viewer = await getViewer();
  if (viewer?.kind !== "owner") return false;
  const found = await getVetSummary(id);
  if (!found) return false;
  const supabase = await createClient();
  const { error } = await supabase
    .from("vet_summaries")
    .delete()
    .eq("owner_id", viewer.userId)
    .eq("pet_id", found.pet.id);
  if (error) return false;
  refresh();
  return true;
}
