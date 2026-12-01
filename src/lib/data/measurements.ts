import "server-only";

import { requireViewer } from "@/lib/auth/viewer";
import { manilaDay } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";
import {
  DAILY_LEVELS,
  type BreathContext,
  type DailyCheck,
} from "@/lib/types/measurements";

// The measurements migration isn't pushed yet: Supabase's API says so
// with PGRST205 (no such table in its schema cache), Postgres with 42P01.
// The daily check is a nicety, so Home goes on without it.
const missingTable = (code: string | undefined) =>
  code === "PGRST205" || code === "42P01";

// Stored levels back to the answers the check-in options use.
function answerFor<T extends Record<string, number>>(
  levels: T,
  value: number,
): keyof T | undefined {
  return (Object.keys(levels) as (keyof T)[]).find(
    (answer) => levels[answer] === value,
  );
}

/**
 * The pet's daily check for today (Manila time), when both answers are in.
 *
 * @param petId - One of the owner's pets.
 * @param now - The current time, for which day is "today".
 * @returns Today's answers, or null when they aren't both in, or in the
 *   demo, which keeps its answers on the page and saves nothing.
 */
export async function getTodayDailyCheck(
  petId: string,
  now: Date,
): Promise<DailyCheck | null> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pet_measurements")
    .select("kind, value")
    .eq("owner_id", viewer.userId)
    .eq("pet_id", petId)
    .eq("method", "daily_check")
    .eq("measured_on", manilaDay(now));
  if (missingTable(error?.code)) return null;
  if (error) throw new Error(`Couldn't load the daily check: ${error.message}`);

  const level = (kind: string) => data.find((row) => row.kind === kind)?.value;
  const energy = level("energy_level");
  const eating = level("appetite_level");
  if (energy === undefined || eating === undefined) return null;
  const answers = {
    energy: answerFor(DAILY_LEVELS.energy, Number(energy)),
    eating: answerFor(DAILY_LEVELS.eating, Number(eating)),
  };
  return answers.energy && answers.eating
    ? { energy: answers.energy, eating: answers.eating }
    : null;
}

/**
 * The Manila days in the last year with a daily check answered, for the
 * care streak.
 *
 * @param petId - One of the owner's pets.
 * @param now - The current time.
 * @returns The days as YYYY-MM-DD; none in the demo.
 */
export async function getDailyCheckDays(
  petId: string,
  now: Date,
): Promise<Set<string>> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") return new Set();

  const since = manilaDay(new Date(now.getTime() - 366 * 24 * 60 * 60 * 1000));
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pet_measurements")
    .select("measured_on")
    .eq("owner_id", viewer.userId)
    .eq("pet_id", petId)
    .eq("method", "daily_check")
    .gte("measured_on", since);
  if (missingTable(error?.code)) return new Set();
  if (error) throw new Error(`Couldn't load daily checks: ${error.message}`);
  return new Set(data.map((row) => row.measured_on));
}

/** A breath count the owner saved. */
export interface BreathCount {
  id: string;
  perMinute: number;
  context: BreathContext;
  measuredAt: string;
}

/**
 * The pet's latest breath counts, newest first, for the counter's page.
 *
 * @param petId - One of the owner's pets.
 * @param limit - How many to return.
 * @returns The counts; none in the demo, which saves nothing.
 */
export async function getRecentBreathCounts(
  petId: string,
  limit = 5,
): Promise<BreathCount[]> {
  const viewer = await requireViewer();
  if (viewer.kind === "demo") return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pet_measurements")
    .select("id, value, context, measured_at")
    .eq("owner_id", viewer.userId)
    .eq("pet_id", petId)
    .eq("kind", "breaths_per_min")
    .order("measured_at", { ascending: false })
    .limit(limit);
  if (missingTable(error?.code)) return [];
  if (error) throw new Error(`Couldn't load breath counts: ${error.message}`);
  return data.flatMap((row) =>
    row.context
      ? [
          {
            id: row.id,
            perMinute: Number(row.value),
            context: row.context,
            measuredAt: row.measured_at,
          },
        ]
      : [],
  );
}
