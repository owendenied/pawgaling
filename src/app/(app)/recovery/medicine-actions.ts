"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireOwnerId } from "@/lib/auth/viewer";
import { getPets } from "@/lib/data";
import { remindDoses } from "@/lib/recovery/reminders";
import { createClient } from "@/lib/supabase/server";
import { dateSchema, dateTimeSchema, idSchema } from "@/lib/types/common";

const medicineSchema = z
  .object({
    planId: idSchema,
    name: z.string().trim().min(1).max(80),
    instructions: z.string().trim().min(1).max(300),
    doseTimes: z
      .array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/))
      .min(1)
      .max(6)
      .refine((times) => new Set(times).size === times.length, {
        message: "Each time once",
      }),
    startOn: dateSchema,
    endOn: dateSchema.nullable(),
  })
  .refine((medicine) => !medicine.endOn || medicine.endOn >= medicine.startOn, {
    message: "The last day can't be before the first",
    path: ["endOn"],
  });
export type NewMedicine = z.infer<typeof medicineSchema>;

/**
 * Adds a medicine to an active plan exactly as the owner copied it from
 * the vet's prescription, and gives its upcoming doses reminders.
 * Pawgaling never suggests a medicine or a dose: it only records them.
 *
 * @param input - The plan and the medicine; checked again here, since it
 *   comes from the browser.
 * @returns The pet, to open its plan, or an error to show.
 */
export async function addMedicine(
  input: NewMedicine,
): Promise<{ petId: string } | { error: string }> {
  const ownerId = await requireOwnerId();
  const parsed = medicineSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Something in this medicine doesn't look right." };
  }
  const medicine = parsed.data;

  const supabase = await createClient();
  const plan = await supabase
    .from("recovery_plans")
    .select("pet_id")
    .eq("owner_id", ownerId)
    .eq("id", medicine.planId)
    .eq("status", "active")
    .maybeSingle();
  const pet = (await getPets()).find((item) => item.id === plan.data?.pet_id);
  if (!pet) return { error: "This recovery plan has ended." };

  const existing = await supabase
    .from("medications")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", ownerId)
    .eq("plan_id", medicine.planId);
  if (existing.error || (existing.count ?? 0) >= 20) {
    return {
      error: "This recovery plan already has the maximum number of medicines.",
    };
  }

  const saved = await supabase
    .from("medications")
    .insert({
      plan_id: medicine.planId,
      name: medicine.name,
      instructions: medicine.instructions,
      dose_times: medicine.doseTimes,
      start_on: medicine.startOn,
      end_on: medicine.endOn,
    })
    .select("id")
    .single();
  if (saved.error) {
    return {
      error:
        "We couldn't save the medicine. Check your connection and try again.",
    };
  }
  await remindDoses(ownerId, pet, { id: saved.data.id, ...medicine });
  return { petId: pet.id };
}

/**
 * Removes a medicine from its plan, with its dose logs and reminders.
 *
 * @param medicationId - The medicine.
 * @returns Nothing, or an error to show.
 */
export async function removeMedicine(
  medicationId: string,
): Promise<{ error: string } | undefined> {
  const ownerId = await requireOwnerId();
  if (!idSchema.safeParse(medicationId).success) {
    return { error: "This medicine is already gone." };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("medications")
    .delete()
    .eq("owner_id", ownerId)
    .eq("id", medicationId);
  if (error) return { error: "We couldn't remove it. Try again." };
  revalidatePath("/recovery");
}

const doseSchema = z.object({
  medicationId: idSchema,
  /** The dose time it's for, e.g. today at 08:00 Manila time. */
  scheduledFor: dateTimeSchema,
});
export type Dose = z.infer<typeof doseSchema>;

/**
 * Marks a dose as given, for the streak, and drops its reminder if it
 * hasn't gone out yet. Marking the same dose twice keeps one log.
 *
 * @param input - The medicine and the dose time.
 * @returns Nothing, or an error to show.
 */
export async function logDose(
  input: Dose,
): Promise<{ error: string } | undefined> {
  const ownerId = await requireOwnerId();
  const dose = doseSchema.safeParse(input).data;
  if (!dose) return { error: "Something doesn't look right. Try again." };
  const supabase = await createClient();
  const { error } = await supabase.from("dose_logs").upsert(
    {
      medication_id: dose.medicationId,
      scheduled_for: dose.scheduledFor,
    },
    { onConflict: "medication_id,scheduled_for", ignoreDuplicates: true },
  );
  if (error) return { error: "We couldn't save that. Try again." };

  const reminder = await supabase
    .from("reminders")
    .delete()
    .eq("owner_id", ownerId)
    .eq("medication_id", dose.medicationId)
    .eq("due_at", dose.scheduledFor)
    .is("sent_at", null);
  if (reminder.error) console.error(reminder.error);
  revalidatePath("/recovery");
}

/**
 * Undoes a dose marked as given by mistake.
 *
 * @param input - The medicine and the dose time.
 * @returns Nothing, or an error to show.
 */
export async function undoDose(
  input: Dose,
): Promise<{ error: string } | undefined> {
  const ownerId = await requireOwnerId();
  const dose = doseSchema.safeParse(input).data;
  if (!dose) return { error: "Something doesn't look right. Try again." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("dose_logs")
    .delete()
    .eq("owner_id", ownerId)
    .eq("medication_id", dose.medicationId)
    .eq("scheduled_for", dose.scheduledFor);
  if (error) return { error: "We couldn't undo that. Try again." };
  revalidatePath("/recovery");
}
