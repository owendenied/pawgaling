import "server-only";

/*
 * Which Gemini models each AI task may use, and how far the free tier
 * goes. Model IDs come only from the AI_MODELS_* variables (copy them from
 * AI Studio); this file never names a model.
 */

/** Every pipeline step that calls a model. Mirrors the ai_task enum. */
export const AI_TASKS = [
  "traits",
  "record_scan",
  "triage",
  "followup",
  "vet_summary",
  "recovery_recap",
  "ask",
] as const;
export type AiTask = (typeof AI_TASKS)[number];

/** The variable holding each task's models, in the order to try them. */
const MODELS_VARIABLE: Record<AiTask, string> = {
  traits: "AI_MODELS_LIGHT",
  record_scan: "AI_MODELS_LIGHT",
  triage: "AI_MODELS_TRIAGE",
  followup: "AI_MODELS_FOLLOWUP",
  vet_summary: "AI_MODELS_WRITING",
  recovery_recap: "AI_MODELS_WRITING",
  // Text only, so it shares the writing models' larger Flash-Lite quota.
  ask: "AI_MODELS_WRITING",
};

/**
 * Live calls one owner may make per task per quota day. The whole team
 * shares each model's daily quota, so no single owner can use it up.
 */
export const OWNER_DAILY_CAP: Record<AiTask, number> = {
  traits: 10,
  record_scan: 10,
  triage: 5,
  followup: 5,
  vet_summary: 10,
  recovery_recap: 5,
  // One per question; a conversation takes several.
  ask: 20,
};

/** When fewer calls than this share of a task's day are left, warn. */
const NEARLY_USED_UP = 0.1;

type Env = Record<string, string | undefined>;

/**
 * `AI_MODE=live` calls Gemini; anything else, including unset, answers
 * from the recorded fixtures.
 *
 * @param env - The environment; defaults to `process.env`.
 * @returns "live" or "mock".
 */
export function aiMode(env: Env = process.env): "live" | "mock" {
  return env.AI_MODE?.trim() === "live" ? "live" : "mock";
}

/**
 * A task's models, in the order to try them.
 *
 * @param task - The AI task.
 * @param env - The environment; defaults to `process.env`.
 * @returns The model IDs, trimmed and without repeats; empty when unset.
 */
export function modelsFor(task: AiTask, env: Env = process.env): string[] {
  const list = (env[MODELS_VARIABLE[task]] ?? "")
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);
  return [...new Set(list)];
}

/**
 * Free-tier requests per day for a model, by family, as AI Studio showed
 * them on Oct 4, 2026. A model from an unknown family gets the smallest
 * limit, to be safe.
 *
 * @param model - The model ID.
 * @returns Requests per day.
 */
export function dailyLimit(model: string): number {
  if (/gemma/i.test(model)) return 14_400;
  if (/flash-lite/i.test(model)) return 500;
  return 20;
}

/**
 * Whether a task is close to running out for today, so the UI can warn.
 *
 * @param used - Calls made today, per model.
 * @param models - The task's models.
 * @returns True when under 10% of the task's daily calls are left.
 */
export function nearlyUsedUp(
  used: ReadonlyMap<string, number>,
  models: readonly string[],
): boolean {
  const total = models.reduce((sum, model) => sum + dailyLimit(model), 0);
  const left = models.reduce(
    (sum, model) =>
      sum + Math.max(0, dailyLimit(model) - (used.get(model) ?? 0)),
    0,
  );
  return left < total * NEARLY_USED_UP;
}

function pacificHour(time: number): number {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles",
      hour: "numeric",
      hourCycle: "h23",
    }).format(time),
  );
}

/**
 * When the current free-tier quota day began: midnight Pacific time,
 * which is 3 PM in Manila while the US is on daylight saving time and
 * 4 PM after it ends (Nov 1, 2026).
 *
 * @param now - The current time.
 * @returns The start of the quota day.
 */
export function quotaDayStart(now: Date): Date {
  const [month, day, year] = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(now)
    .split("/")
    .map(Number);
  // Midnight in standard time is 08:00 UTC. During daylight saving time
  // that instant reads 1 AM in Los Angeles, so midnight was an hour earlier.
  const standardMidnight = Date.UTC(year, month - 1, day, 8);
  return new Date(standardMidnight - pacificHour(standardMidnight) * 3_600_000);
}
