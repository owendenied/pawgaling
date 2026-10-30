import { z } from "zod";

import { idSchema, storagePathSchema } from "./common";

export const mediaKindSchema = z.enum(["video", "photo", "voice_note"]);
export type MediaKind = z.infer<typeof mediaKindSchema>;

/** A clip, photo or voice note attached to a symptom check or check-in. */
export const mediaSchema = z.object({
  id: idSchema,
  kind: mediaKindSchema,
  path: storagePathSchema,
  /** Null for photos. Videos are capped at 15 s before upload. */
  durationSeconds: z.number().positive().nullable(),
});
export type Media = z.infer<typeof mediaSchema>;
