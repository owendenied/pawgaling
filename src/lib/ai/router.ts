import "server-only";

import { google } from "@ai-sdk/google";
import {
  APICallError,
  NoObjectGeneratedError,
  RetryError,
  type LanguageModel,
} from "ai";

import {
  dailyLimit,
  modelsFor,
  nearlyUsedUp,
  OWNER_DAILY_CAP,
  quotaDayStart,
  type AiTask,
} from "./models";
import { providerOptionsFor } from "./settings";
import {
  supabaseUsageStore,
  usedPerModel,
  type AiCallOutcome,
  type UsageStore,
} from "./usage";

// Tracks active in-flight calls per owner+task so parallel requests cannot
// bypass OWNER_DAILY_CAP via TOCTOU before `ai_calls` is written.
const inFlightByOwnerTask = new Map<string, number>();

/**
 * How long a model that just said "busy" or didn't answer in time is
 * skipped, so the next calls go straight to a model that's answering
 * instead of waiting on the same one again. Free-tier demand spikes last
 * well past a minute: on Dec 2, 2026 the same Flash models were still
 * refusing minutes apart, while Flash-Lite answered in under 2 s.
 */
const SKIP_FOR_MS = 15 * 60_000;

/** Outcomes that send the call on to the next model. */
const MOVE_ON = new Set<AiCallOutcome>(["busy", "timeout"]);

/**
 * HTTP statuses that mean this model can't serve the call right now, so
 * the next one should: used up or rate-limited (429), or failing on its
 * side (500, 502, 503, 504). None of them gave an answer, so they're
 * logged as `busy` and don't count against the model's quota.
 */
const TRY_NEXT_MODEL = new Set([429, 500, 502, 503, 504]);

/**
 * Why no AI answer came back, as the UI explains it:
 * - `busy`: every model refused or is used up for today; try again later.
 * - `timeout`: no model answered in time; trying again may work.
 * - `limit`: this owner reached today's cap for the task.
 * - `invalid`: the model answered, but not in the expected shape.
 * - `error`: anything else.
 */
export type AiUnavailableReason =
  "busy" | "timeout" | "limit" | "invalid" | "error";

export class AiUnavailableError extends Error {
  constructor(readonly reason: AiUnavailableReason) {
    super(`No AI answer: ${reason}`);
    this.name = "AiUnavailableError";
  }
}

/** One try at a call, with what this model should get. */
export interface Attempt {
  /** The model ID from the AI_MODELS_* list. */
  model: string;
  /** How long this try may take: short unless it's the last model left. */
  timeoutMs: number;
  /** The model's generation settings (its thinking level), if any. */
  providerOptions: ReturnType<typeof providerOptionsFor>;
}

export interface RouteOptions<T> {
  task: AiTask;
  ownerId: string;
  /**
   * Makes the one call with the given model. It must pass `maxRetries: 0`,
   * `timeout: attempt.timeoutMs` and `providerOptions:
   * attempt.providerOptions` to `generateText`: the router decides what to
   * retry, how long each try gets, and how each model should think.
   */
  call: (model: LanguageModel, attempt: Attempt) => Promise<T>;
  /** The pipeline's timeout, which the last model left gets in full. */
  timeoutMs: number;
  /**
   * How long each earlier model gets. A model that's going to answer
   * usually has by then; past it, the next one starts, so a model stuck
   * under heavy demand costs seconds instead of the whole timeout.
   */
  failFastMs: number;
  /** For tests; defaults to the ai_calls table. */
  store?: UsageStore;
  /** For tests; defaults to the task's AI_MODELS_* list. */
  models?: readonly string[];
  /** For tests; defaults to the Gemini provider. */
  languageModel?: (id: string) => LanguageModel;
  now?: Date;
}

export interface RouteResult<T> {
  result: T;
  /** The model that answered, saved with the result. */
  model: string;
}

// With retries off the SDK throws the provider's error, but unwrap a
// RetryError anyway in case a wrapper retried.
function unwrap(error: unknown): unknown {
  return RetryError.isInstance(error) ? error.lastError : error;
}

function outcomeOf(cause: unknown): Exclude<AiCallOutcome, "ok"> {
  if (
    APICallError.isInstance(cause) &&
    cause.statusCode !== undefined &&
    TRY_NEXT_MODEL.has(cause.statusCode)
  ) {
    return "busy";
  }
  // A timeout aborts with a DOMException, which isn't an Error everywhere.
  const name =
    typeof cause === "object" && cause !== null && "name" in cause
      ? cause.name
      : null;
  if (name === "TimeoutError" || name === "AbortError") return "timeout";
  if (NoObjectGeneratedError.isInstance(cause)) return "invalid_output";
  return "error";
}

const REASONS: Record<
  Exclude<AiCallOutcome, "ok" | "busy" | "timeout">,
  AiUnavailableReason
> = {
  invalid_output: "invalid",
  error: "error",
};

/**
 * Makes one AI call for an owner's action, moving down the task's model
 * list when a model is used up for the day, refuses (429), fails on its
 * side (500, 502, 503, 504) or doesn't answer before the call's timeout.
 * Under heavy demand Gemini can hold a request for over a minute before
 * refusing it, so a timeout is treated like a refusal. It logs every
 * attempt in ai_calls. A bad answer isn't retried on another model: the
 * owner gets a friendly retry screen instead, so one action never costs
 * more than one answered call.
 *
 * Models still in the running get `failFastMs` each, except the last, which
 * gets the full `timeoutMs`; a route must allow for all of them in turn.
 * Each model is called with its own thinking level (`providerOptionsFor`).
 *
 * @param options - The task, the owner and the call to make.
 * @returns The call's result and the model that answered.
 * @throws AiUnavailableError when no answer came back.
 */
export async function routeCall<T>(
  options: RouteOptions<T>,
): Promise<RouteResult<T>> {
  const { task, ownerId, call } = options;
  const store = options.store ?? supabaseUsageStore();
  const models = options.models ?? modelsFor(task);
  const languageModel = options.languageModel ?? google;
  const now = options.now ?? new Date();
  if (models.length === 0) {
    throw new Error(`No models for ${task}: set its AI_MODELS_* variable`);
  }

  const since = quotaDayStart(now);
  const flightKey = `${ownerId}:${task}`;
  const active = inFlightByOwnerTask.get(flightKey) ?? 0;
  const recorded = await store.ownerCalls(ownerId, task, since);
  if (recorded + active >= OWNER_DAILY_CAP[task]) {
    throw new AiUnavailableError("limit");
  }
  inFlightByOwnerTask.set(flightKey, active + 1);
  try {
    const calls = await store.modelCalls(models, since);
    const used = usedPerModel(calls);

    // The models still in the running: not used up today, and not busy or
    // stuck in the last few minutes.
    const ready = models.filter((model) => {
      const recentlyStuck = calls.some(
        (logged) =>
          logged.model === model &&
          MOVE_ON.has(logged.outcome) &&
          now.getTime() - logged.createdAt.getTime() < SKIP_FOR_MS,
      );
      return (used.get(model) ?? 0) < dailyLimit(model) && !recentlyStuck;
    });

    let timedOut = false;
    for (const [index, model] of ready.entries()) {
      const last = index === ready.length - 1;
      const attempt: Attempt = {
        model,
        timeoutMs: last
          ? options.timeoutMs
          : Math.min(options.failFastMs, options.timeoutMs),
        providerOptions: providerOptionsFor(model),
      };
      const started = Date.now();
      let result: T;
      try {
        result = await call(languageModel(model), attempt);
      } catch (error) {
        const cause = unwrap(error);
        const outcome = outcomeOf(cause);
        await logQuietly(store, {
          ownerId,
          task,
          model,
          outcome,
          durationMs: Date.now() - started,
          rawOutput: NoObjectGeneratedError.isInstance(cause)
            ? (cause.text ?? null)
            : null,
        });
        if (outcome === "timeout") timedOut = true;
        if (outcome === "busy" || outcome === "timeout") continue;
        throw new AiUnavailableError(REASONS[outcome]);
      }

      await logQuietly(store, {
        ownerId,
        task,
        model,
        outcome: "ok",
        durationMs: Date.now() - started,
        rawOutput: null,
      });
      return { result, model };
    }
    throw new AiUnavailableError(timedOut ? "timeout" : "busy");
  } finally {
    const remaining = (inFlightByOwnerTask.get(flightKey) ?? 1) - 1;
    if (remaining <= 0) inFlightByOwnerTask.delete(flightKey);
    else inFlightByOwnerTask.set(flightKey, remaining);
  }
}

// A failed log mustn't throw away an answer the owner is waiting for.
async function logQuietly(
  store: UsageStore,
  call: Parameters<UsageStore["log"]>[0],
) {
  try {
    await store.log(call);
  } catch (error) {
    console.error(error);
  }
}

/**
 * Whether a task's models are nearly used up for today, so a screen can
 * warn before the owner starts.
 *
 * @param task - The AI task.
 * @param options - For tests: the store, models and time.
 * @returns True when under 10% of the task's daily calls are left.
 */
export async function taskNearlyUsedUp(
  task: AiTask,
  options: Pick<RouteOptions<unknown>, "store" | "models" | "now"> = {},
): Promise<boolean> {
  const models = options.models ?? modelsFor(task);
  if (models.length === 0) return false;
  const store = options.store ?? supabaseUsageStore();
  const calls = await store.modelCalls(
    models,
    quotaDayStart(options.now ?? new Date()),
  );
  return nearlyUsedUp(usedPerModel(calls), models);
}
