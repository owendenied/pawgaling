import "server-only";

import type { z } from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

import type { AiTask } from "./models";

export interface CacheKey {
  ownerId: string;
  task: AiTask;
  /** From `hashInput`. */
  inputHash: string;
  promptVersion: string;
}

/**
 * SHA-256 of an AI call's input, as hex. Hash the bytes the server read
 * from storage, never a hash the browser sends.
 *
 * @param bytes - The input, e.g. a photo's bytes.
 * @returns 64 hex characters.
 */
export async function hashInput(
  bytes: ArrayBuffer | Uint8Array<ArrayBuffer>,
): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Buffer.from(digest).toString("hex");
}

/**
 * An earlier answer for the same owner, task, input and prompt version,
 * so the same photo or clip is never analyzed twice.
 *
 * @param key - What the answer was for.
 * @param schema - The output schema; an answer that no longer fits it is
 *   treated as missing.
 * @returns The answer and the model that gave it, or null.
 */
export async function readCache<T>(
  key: CacheKey,
  schema: z.ZodType<T>,
): Promise<{ output: T; model: string } | null> {
  const { data, error } = await createAdminClient()
    .from("ai_cache")
    .select("output, model")
    .eq("owner_id", key.ownerId)
    .eq("task", key.task)
    .eq("input_hash", key.inputHash)
    .eq("prompt_version", key.promptVersion)
    .maybeSingle();
  if (error) throw new Error(`Couldn't read the AI cache: ${error.message}`);
  if (!data) return null;
  const parsed = schema.safeParse(data.output);
  return parsed.success ? { output: parsed.data, model: data.model } : null;
}

/**
 * Saves an answer with the model's raw text, for debugging and evals.
 *
 * @param key - What the answer is for.
 * @param entry - The model, its raw text and the validated output.
 */
export async function writeCache(
  key: CacheKey,
  entry: { model: string; rawOutput: string; output: NonNullable<Json> },
): Promise<void> {
  const { error } = await createAdminClient().from("ai_cache").upsert(
    {
      owner_id: key.ownerId,
      task: key.task,
      input_hash: key.inputHash,
      prompt_version: key.promptVersion,
      model: entry.model,
      raw_output: entry.rawOutput,
      output: entry.output,
    },
    { onConflict: "owner_id,task,input_hash,prompt_version" },
  );
  if (error) throw new Error(`Couldn't save to the AI cache: ${error.message}`);
}
