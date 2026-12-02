"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireOwnerId } from "@/lib/auth/viewer";
import { manilaDay } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/types/common";
import { DAILY_LEVELS, dailyCheckSchema } from "@/lib/types/measurements";

const inputSchema = z.object({ petId: idSchema, answers: dailyCheckSchema });

export type DailyCheckResult = { ok: true } | { error: string };

/**
 * Saves today's daily check for one of the owner's pets: energy and
 * appetite as levels. Answering again today changes the saved answers;
 * the database keeps one per kind, pet and Manila day, and sets the day
 * itself.
 *
 * @param input - The pet and the two answers.
 * @returns ok, or a message to show.
 */
export async function saveDailyCheck(input: {
  petId: string;
  answers: { energy: string; eating: string };
}): Promise<DailyCheckResult> {
  const ownerId = await requireOwnerId();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { error: "Pick an answer for both questions." };
  const { petId, answers } = parsed.data;

  const supabase = await createClient();
  const today = manilaDay(new Date());
  const rows = [
    { kind: "energy_level", value: DAILY_LEVELS.energy[answers.energy] },
    { kind: "appetite_level", value: DAILY_LEVELS.eating[answers.eating] },
  ] as const;

  for (const { kind, value } of rows) {
    // Change today's answer if there is one, otherwise add it. Row-level
    // security keeps both to the owner's own pets.
    const updated = await supabase
      .from("pet_measurements")
      .update({ value })
      .eq("owner_id", ownerId)
      .eq("pet_id", petId)
      .eq("kind", kind)
      .eq("method", "daily_check")
      .eq("measured_on", today)
      .select("id");
    if (updated.error) {
      return {
        error: "We couldn't save that. Check your connection and try again.",
      };
    }
    if (updated.data.length > 0) continue;

    const inserted = await supabase
      .from("pet_measurements")
      .insert({ pet_id: petId, kind, value, method: "daily_check" });
    if (inserted.error) {
      return {
        error: "We couldn't save that. Check your connection and try again.",
      };
    }
  }

  revalidatePath("/home");
  return { ok: true };
}
