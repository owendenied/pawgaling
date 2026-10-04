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

export const reminderSchema = z.object({
  id: idSchema,
  petId: idSchema,
  kind: reminderKindSchema,
  title: z.string().trim().min(1).max(120),
  dueAt: dateTimeSchema,
  channels: z.array(reminderChannelSchema).min(1),
  sentAt: dateTimeSchema.nullable(),
});
export type Reminder = z.infer<typeof reminderSchema>;
