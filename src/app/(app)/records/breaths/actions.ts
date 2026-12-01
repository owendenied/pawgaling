"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireOwnerId } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/types/common";
import { breathContextSchema } from "@/lib/types/measurements";

const inputSchema = z.object({
  petId: idSchema,
  context: breathContextSchema,
  // The database's range: what a dog or cat can breathe in a minute.
  perMinute: z.number().int().min(4).max(150),
});

export type BreathCountResult = { ok: true } | { error: string };

/**
 * Saves a breath count the owner tapped out, with what the pet was doing.
 * The comparison with the measurement rules happens on the page, from the
 * same rules; this only records.
 *
 * @param input - The pet, asleep/resting/awake, and breaths a minute.
 * @returns ok, or a message to show.
 */
export async function recordBreathCount(input: {
  petId: string;
  context: string;
  perMinute: number;
}): Promise<BreathCountResult> {
  await requireOwnerId();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error:
        "That count looks off. Count again, tapping once for each breath in.",
    };
  }
  const { petId, context, perMinute } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.from("pet_measurements").insert({
    pet_id: petId,
    kind: "breaths_per_min",
    value: perMinute,
    method: "tap",
    context,
  });
  if (error) {
    return {
      error: "We couldn't save the count. Check your connection and try again.",
    };
  }
  revalidatePath("/records/breaths");
  return { ok: true };
}
