import { z } from "zod";

import {
  dateSchema,
  dateTimeSchema,
  idSchema,
  storagePathSchema,
} from "./common";

export const recordKindSchema = z.enum(["vaccine", "deworming", "vet_visit"]);
export type RecordKind = z.infer<typeof recordKindSchema>;

/** One line from a vaccine or deworming card, or a vet visit. */
export const healthRecordSchema = z.object({
  id: idSchema,
  petId: idSchema,
  kind: recordKindSchema,
  /** e.g. "Anti-rabies" or "5-in-1 (DHPPiL)". */
  name: z.string().trim().min(1).max(80),
  givenOn: dateSchema,
  nextDueOn: dateSchema.nullable(),
  /** "scan" when read from a card photo and confirmed by the owner. */
  source: z.enum(["manual", "scan"]),
  sourceImagePath: storagePathSchema.nullable(),
});
export type HealthRecord = z.infer<typeof healthRecordSchema>;

/**
 * What an owner enters for a record. The pet, source and card photo are
 * set by the server, never taken from the form.
 */
export const recordFieldsSchema = healthRecordSchema
  .pick({ kind: true, name: true, givenOn: true, nextDueOn: true })
  .refine(
    (record) => record.nextDueOn === null || record.nextDueOn >= record.givenOn,
    { message: "Next due can't be before the date given", path: ["nextDueOn"] },
  );
export type RecordFields = z.infer<typeof recordFieldsSchema>;

export const reminderKindSchema = z.enum([
  "vaccine",
  "deworming",
  "wellness_visit",
  "check_in",
  "medication",
]);
export type ReminderKind = z.infer<typeof reminderKindSchema>;

/** Email is the dependable default; push only works where supported. */
export const reminderChannelSchema = z.enum(["email", "push"]);
export type ReminderChannel = z.infer<typeof reminderChannelSchema>;

export const reminderSchema = z.object({
  id: idSchema,
  petId: idSchema,
  /**
   * The record a vaccine, deworming or wellness reminder comes from; null
   * for reminders made for other reasons (check-ins, medicine).
   */
  healthRecordId: idSchema.nullable(),
  kind: reminderKindSchema,
  title: z.string().trim().min(1).max(120),
  dueAt: dateTimeSchema,
  channels: z.array(reminderChannelSchema).min(1),
  sentAt: dateTimeSchema.nullable(),
});
export type Reminder = z.infer<typeof reminderSchema>;
