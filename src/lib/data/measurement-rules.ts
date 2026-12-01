import "server-only";

import { createMockMeasurementRules } from "@/lib/mock/measurement-rules";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  measurementRuleSchema,
  type MeasurementRule,
} from "@/lib/types/measurements";

/**
 * The active measurement rules, in order. Everyone reads the same rules,
 * the demo included; only a copy without Supabase (CI) uses the starter
 * rows from the migration.
 *
 * @returns The rules.
 * @throws Error when the database can't be read: a count is never
 *   compared without its rules.
 */
export async function getMeasurementRules(): Promise<MeasurementRule[]> {
  if (!isSupabaseConfigured()) return createMockMeasurementRules();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("measurement_rules")
    .select(
      "id, code, kind, species, min_age_months, context, above, urgency, message, source, vet_reviewed",
    )
    .eq("active", true)
    .order("sort_order");
  if (error) {
    throw new Error(`Couldn't load measurement rules: ${error.message}`);
  }
  return data.map((row) =>
    measurementRuleSchema.parse({
      id: row.id,
      code: row.code,
      kind: row.kind,
      species: row.species,
      minAgeMonths: row.min_age_months,
      context: row.context,
      above: Number(row.above),
      urgency: row.urgency,
      message: row.message,
      source: row.source,
      vetReviewed: row.vet_reviewed,
    }),
  );
}
