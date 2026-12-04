import { z } from "zod";

/** Database ids are UUIDs (Supabase default). */
export const idSchema = z.uuid();

/** A calendar date with no time, e.g. "2026-10-04". */
export const dateSchema = z.iso.date();

/**
 * A moment in time with its UTC offset, e.g. "2026-10-04T09:00:00+08:00".
 * The offset is required so Manila times never get read as UTC.
 */
export const dateTimeSchema = z.iso.datetime({ offset: true });

export const speciesSchema = z.enum(["dog", "cat"]);
export type Species = z.infer<typeof speciesSchema>;

/**
 * A path inside a private Supabase Storage bucket. The UI never gets a
 * public URL: it asks the server for a short-lived signed URL instead.
 * Rejects path traversal (`..`), backslashes, whitespace/control characters,
 * and query/fragment delimiters.
 */
export const storagePathSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9._-]+)+$/, "Invalid storage path")
  .refine(
    (path) =>
      !path.split("/").some((segment) => segment === "." || segment === ".."),
    "Invalid storage path",
  );
