import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { Enums } from "@/lib/supabase/database.types";

import type { AiTask } from "./models";

export type AiCallOutcome = Enums<"ai_call_outcome">;

export interface LoggedCall {
  model: string;
  outcome: AiCallOutcome;
  createdAt: Date;
}

export interface NewCall {
  ownerId: string;
  task: AiTask;
  model: string;
  outcome: AiCallOutcome;
  durationMs: number;
  /** The model's text when it didn't pass the schema. */
  rawOutput: string | null;
}

/**
 * Where live AI calls are counted. The router only needs these three
 * questions answered, so tests can count in memory instead.
 */
export interface UsageStore {
  /** Calls an owner made for a task since `since`, refused ones excluded. */
  ownerCalls(ownerId: string, task: AiTask, since: Date): Promise<number>;
  /** Every call to these models since `since`. */
  modelCalls(models: readonly string[], since: Date): Promise<LoggedCall[]>;
  log(call: NewCall): Promise<void>;
}

/**
 * The real store: the ai_calls table, read and written with the secret
 * key, since owners have no access to it.
 *
 * @returns A store backed by Supabase.
 */
export function supabaseUsageStore(): UsageStore {
  const admin = createAdminClient();
  return {
    async ownerCalls(ownerId, task, since) {
      const { count, error } = await admin
        .from("ai_calls")
        .select("id", { count: "exact", head: true })
        .eq("owner_id", ownerId)
        .eq("task", task)
        .neq("outcome", "busy")
        .gte("created_at", since.toISOString());
      if (error) throw new Error(`Couldn't count AI calls: ${error.message}`);
      return count ?? 0;
    },
    async modelCalls(models, since) {
      const { data, error } = await admin
        .from("ai_calls")
        .select("model, outcome, created_at")
        .in("model", [...models])
        .gte("created_at", since.toISOString());
      if (error) throw new Error(`Couldn't read AI calls: ${error.message}`);
      return data.map((row) => ({
        model: row.model,
        outcome: row.outcome,
        createdAt: new Date(row.created_at),
      }));
    },
    async log(call) {
      const { error } = await admin.from("ai_calls").insert({
        owner_id: call.ownerId,
        task: call.task,
        model: call.model,
        outcome: call.outcome,
        duration_ms: call.durationMs,
        raw_output: call.rawOutput,
      });
      if (error) throw new Error(`Couldn't log an AI call: ${error.message}`);
    },
  };
}

/**
 * Today's calls per model, for the "nearly used up" warning.
 *
 * @param calls - Calls since the quota day began.
 * @returns How many counted against each model's quota.
 */
export function usedPerModel(
  calls: readonly LoggedCall[],
): Map<string, number> {
  const used = new Map<string, number>();
  for (const call of calls) {
    if (call.outcome === "busy") continue;
    used.set(call.model, (used.get(call.model) ?? 0) + 1);
  }
  return used;
}
