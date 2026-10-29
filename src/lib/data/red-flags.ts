import "server-only";

import { createMockRedFlagRules } from "@/lib/mock/red-flags";
import { redFlagRuleSchema, type RedFlagRule } from "@/lib/safety/red-flags";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/**
 * The active red-flag rules, in order. Everyone reads the same rules, the
 * demo included; only a copy without Supabase (CI) uses the sample rules.
 *
 * @returns The rules.
 * @throws Error when the database can't be read: checks must never run
 *   without their red-flag rules.
 */
export async function getRedFlagRules(): Promise<RedFlagRule[]> {
  if (!isSupabaseConfigured()) return createMockRedFlagRules();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("red_flag_rules")
    .select("id, code, species, question, keywords, message, vet_reviewed")
    .eq("active", true)
    .order("sort_order");
  if (error) throw new Error(`Couldn't load red-flag rules: ${error.message}`);
  return data.map((row) =>
    redFlagRuleSchema.parse({
      id: row.id,
      code: row.code,
      species: row.species,
      question: row.question,
      keywords: row.keywords,
      message: row.message,
      vetReviewed: row.vet_reviewed,
    }),
  );
}
