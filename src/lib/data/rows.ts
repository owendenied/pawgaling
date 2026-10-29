import type { Tables } from "@/lib/supabase/database.types";
import {
  healthRecordSchema,
  reminderSchema,
  type HealthRecord,
  type Reminder,
} from "@/lib/types/records";
import { petSchema, type Pet } from "@/lib/types/pet";

/*
 * Database rows use snake_case and loose JSON; screens use the shapes in
 * src/lib/types. These turn one into the other and validate on the way,
 * so a bad row fails loudly here instead of half-rendering a screen.
 */

/**
 * @param row - A row from `pets`.
 * @returns The pet, with its traits checked.
 * @throws ZodError when the row doesn't match the pet shape.
 */
export function petFromRow(row: Tables<"pets">): Pet {
  return petSchema.parse({
    id: row.id,
    name: row.name,
    species: row.species,
    breed: row.breed,
    isMixedBreed: row.is_mixed_breed,
    birthDate: row.birth_date,
    sex: row.sex,
    weightKg: row.weight_kg,
    photoPath: row.photo_path,
    traits: row.traits,
    createdAt: row.created_at,
  });
}

/**
 * @param row - A row from `health_records`.
 * @returns The record.
 * @throws ZodError when the row doesn't match the record shape.
 */
export function healthRecordFromRow(
  row: Tables<"health_records">,
): HealthRecord {
  return healthRecordSchema.parse({
    id: row.id,
    petId: row.pet_id,
    kind: row.kind,
    name: row.name,
    givenOn: row.given_on,
    nextDueOn: row.next_due_on,
    source: row.source,
    sourceImagePath: row.source_image_path,
  });
}

/**
 * @param row - A row from `reminders`.
 * @returns The reminder.
 * @throws ZodError when the row doesn't match the reminder shape.
 */
export function reminderFromRow(row: Tables<"reminders">): Reminder {
  return reminderSchema.parse({
    id: row.id,
    petId: row.pet_id,
    healthRecordId: row.health_record_id,
    kind: row.kind,
    title: row.title,
    dueAt: row.due_at,
    channels: row.channels,
    sentAt: row.sent_at,
  });
}
