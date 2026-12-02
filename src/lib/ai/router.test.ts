import { APICallError, generateText, Output, type LanguageModel } from "ai";
import { MockLanguageModelV3 } from "ai/test";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { OWNER_DAILY_CAP } from "./models";
import {
  AiUnavailableError,
  routeCall,
  taskNearlyUsedUp,
  type Attempt,
} from "./router";
import type { LoggedCall, NewCall, UsageStore } from "./usage";

const OWNER = "owner-1";
const NOW = new Date("2026-10-29T12:00:00+08:00");
const MODELS = ["first-flash-lite", "second-flash-lite"];
const schema = z.object({ answer: z.string() });

const USAGE = {
  inputTokens: {
    total: 1,
    noCache: 1,
    cacheRead: undefined,
    cacheWrite: undefined,
  },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

function answers(text: string) {
  return new MockLanguageModelV3({
    doGenerate: async () => ({
      content: [{ type: "text", text }],
      finishReason: { unified: "stop", raw: undefined },
      usage: USAGE,
      warnings: [],
    }),
  });
}

function fails(error: Error) {
  return new MockLanguageModelV3({
    doGenerate: async () => {
      throw error;
    },
  });
}

function httpError(statusCode: number) {
  return new APICallError({
    message: `HTTP ${statusCode}`,
    url: "https://example.com",
    requestBodyValues: {},
    statusCode,
    isRetryable: true,
  });
}

// What generateText throws when its timeout fires.
function timedOut() {
  return new DOMException("Timed out", "TimeoutError");
}

function memoryStore(earlier: (LoggedCall & { ownerId?: string })[] = []) {
  const logged: NewCall[] = [];
  const store: UsageStore = {
    async ownerCalls(ownerId) {
      return (
        earlier.filter((c) => c.ownerId === ownerId && c.outcome !== "busy")
          .length + logged.filter((c) => c.outcome !== "busy").length
      );
    },
    async modelCalls(models) {
      return earlier.filter((c) => models.includes(c.model));
    },
    async log(call) {
      logged.push(call);
    },
  };
  return { store, logged };
}

function route(
  models: Record<string, LanguageModel>,
  store: UsageStore,
  attempts: Attempt[] = [],
) {
  return routeCall({
    task: "traits",
    ownerId: OWNER,
    store,
    models: Object.keys(models),
    languageModel: (id) => models[id],
    now: NOW,
    timeoutMs: 30_000,
    failFastMs: 10_000,
    call: async (model, attempt) => {
      attempts.push(attempt);
      const { output } = await generateText({
        model,
        output: Output.object({ schema }),
        prompt: "test",
        maxRetries: 0,
        providerOptions: attempt.providerOptions,
      });
      return output;
    },
  });
}

const minutesAgo = (minutes: number) =>
  new Date(NOW.getTime() - minutes * 60_000);

describe("routeCall", () => {
  it("answers with the first model and logs the call", async () => {
    const { store, logged } = memoryStore();
    const result = await route(
      { [MODELS[0]]: answers('{"answer":"yes"}'), [MODELS[1]]: answers("{}") },
      store,
    );
    expect(result).toMatchObject({
      result: { answer: "yes" },
      model: MODELS[0],
    });
    expect(logged).toMatchObject([
      { model: MODELS[0], outcome: "ok", task: "traits", ownerId: OWNER },
    ]);
  });

  it("moves to the next model on 429 and server errors", async () => {
    for (const status of [429, 500, 502, 503, 504]) {
      const { store, logged } = memoryStore();
      const result = await route(
        {
          [MODELS[0]]: fails(httpError(status)),
          [MODELS[1]]: answers('{"answer":"later"}'),
        },
        store,
      );
      expect(result.model).toBe(MODELS[1]);
      expect(logged.map((c) => c.outcome)).toEqual(["busy", "ok"]);
    }
  });

  it("skips models used up today or busy a moment ago", async () => {
    const usedUp = Array.from({ length: 500 }, () => ({
      model: MODELS[0],
      outcome: "ok" as const,
      createdAt: NOW,
    }));
    const { store, logged } = memoryStore(usedUp);
    const result = await route(
      {
        [MODELS[0]]: answers('{"answer":"no"}'),
        [MODELS[1]]: answers('{"answer":"yes"}'),
      },
      store,
    );
    expect(result.model).toBe(MODELS[1]);
    expect(logged).toHaveLength(1);

    const busy = memoryStore([
      {
        model: MODELS[0],
        outcome: "busy",
        createdAt: new Date(NOW.getTime() - 30_000),
      },
    ]);
    expect(
      (
        await route(
          {
            [MODELS[0]]: answers('{"answer":"no"}'),
            [MODELS[1]]: answers('{"answer":"yes"}'),
          },
          busy.store,
        )
      ).model,
    ).toBe(MODELS[1]);
  });

  it("says busy when every model refuses", async () => {
    const { store } = memoryStore();
    await expect(
      route(
        {
          [MODELS[0]]: fails(httpError(429)),
          [MODELS[1]]: fails(httpError(429)),
        },
        store,
      ),
    ).rejects.toEqual(new AiUnavailableError("busy"));
  });

  it("doesn't move on after a request the next model would refuse too", async () => {
    const { store, logged } = memoryStore();
    const error = await route(
      {
        [MODELS[0]]: fails(httpError(400)),
        [MODELS[1]]: answers('{"answer":"yes"}'),
      },
      store,
    ).catch((caught: unknown) => caught);
    expect(error).toEqual(new AiUnavailableError("error"));
    expect(logged.map((c) => c.outcome)).toEqual(["error"]);
  });

  it("moves to the next model when one doesn't answer in time", async () => {
    const { store, logged } = memoryStore();
    const result = await route(
      {
        [MODELS[0]]: fails(timedOut()),
        [MODELS[1]]: answers('{"answer":"later"}'),
      },
      store,
    );
    expect(result.model).toBe(MODELS[1]);
    expect(logged.map((c) => c.outcome)).toEqual(["timeout", "ok"]);
  });

  it("says it took too long when no model answers in time", async () => {
    const { store, logged } = memoryStore();
    await expect(
      route(
        {
          [MODELS[0]]: fails(timedOut()),
          [MODELS[1]]: fails(httpError(503)),
        },
        store,
      ),
    ).rejects.toEqual(new AiUnavailableError("timeout"));
    expect(logged.map((c) => c.outcome)).toEqual(["timeout", "busy"]);
  });

  it("skips a model that didn't answer in time a moment ago", async () => {
    const { store, logged } = memoryStore([
      {
        model: MODELS[0],
        outcome: "timeout",
        createdAt: new Date(NOW.getTime() - 30_000),
      },
    ]);
    const result = await route(
      {
        [MODELS[0]]: answers('{"answer":"no"}'),
        [MODELS[1]]: answers('{"answer":"yes"}'),
      },
      store,
    );
    expect(result.model).toBe(MODELS[1]);
    expect(logged).toHaveLength(1);
  });

  it("gives earlier models a short try and the last one the full timeout", async () => {
    const { store } = memoryStore();
    const attempts: Attempt[] = [];
    await route(
      {
        "gemini-4-hydrogen": fails(timedOut()),
        "gemini-3.6-flash": fails(httpError(503)),
        "gemini-3.5-flash-lite": answers('{"answer":"yes"}'),
      },
      store,
      attempts,
    );
    expect(attempts.map(({ model, timeoutMs }) => [model, timeoutMs])).toEqual([
      ["gemini-4-hydrogen", 10_000],
      ["gemini-3.6-flash", 10_000],
      ["gemini-3.5-flash-lite", 30_000],
    ]);
  });

  it("gives the full timeout to the only model left after skipping", async () => {
    const { store } = memoryStore([
      { model: MODELS[0], outcome: "busy", createdAt: minutesAgo(1) },
    ]);
    const attempts: Attempt[] = [];
    await route(
      {
        [MODELS[0]]: answers('{"answer":"no"}'),
        [MODELS[1]]: answers('{"answer":"yes"}'),
      },
      store,
      attempts,
    );
    expect(attempts).toMatchObject([{ model: MODELS[1], timeoutMs: 30_000 }]);
  });

  it("asks Gemini 3+ Flash models to think less, and leaves Flash-Lite alone", async () => {
    const { store } = memoryStore();
    const attempts: Attempt[] = [];
    await route(
      {
        "gemini-4-hydrogen": fails(httpError(503)),
        "gemini-3.5-flash-lite": answers('{"answer":"yes"}'),
      },
      store,
      attempts,
    );
    expect(attempts.map((attempt) => attempt.providerOptions)).toEqual([
      { google: { thinkingConfig: { thinkingLevel: "low" } } },
      undefined,
    ]);
  });

  it("keeps skipping a stuck model for 15 minutes, then tries it again", async () => {
    for (const [minutes, expected] of [
      [10, MODELS[1]],
      [20, MODELS[0]],
    ] as const) {
      const { store } = memoryStore([
        {
          model: MODELS[0],
          outcome: "timeout",
          createdAt: minutesAgo(minutes),
        },
      ]);
      const result = await route(
        {
          [MODELS[0]]: answers('{"answer":"first"}'),
          [MODELS[1]]: answers('{"answer":"second"}'),
        },
        store,
      );
      expect(result.model).toBe(expected);
    }
  });

  it("doesn't spend another model on a bad answer", async () => {
    const { store, logged } = memoryStore();
    const error = await route(
      {
        [MODELS[0]]: answers("not json"),
        [MODELS[1]]: answers('{"answer":"yes"}'),
      },
      store,
    ).catch((caught: unknown) => caught);
    expect(error).toEqual(new AiUnavailableError("invalid"));
    expect(logged).toHaveLength(1);
  });

  it("keeps the raw text of an answer that doesn't fit", async () => {
    const { store, logged } = memoryStore();
    await route({ [MODELS[0]]: answers('{"answer":4}') }, store).catch(
      () => {},
    );
    expect(logged[0]).toMatchObject({
      outcome: "invalid_output",
      rawOutput: '{"answer":4}',
    });
  });

  it("stops an owner at the task's daily cap", async () => {
    const earlier = Array.from({ length: OWNER_DAILY_CAP.traits }, () => ({
      ownerId: OWNER,
      model: MODELS[0],
      outcome: "ok" as const,
      createdAt: NOW,
    }));
    const { store, logged } = memoryStore(earlier);
    await expect(
      route({ [MODELS[0]]: answers('{"answer":"yes"}') }, store),
    ).rejects.toEqual(new AiUnavailableError("limit"));
    expect(logged).toHaveLength(0);
  });
});

describe("taskNearlyUsedUp", () => {
  it("warns once under 10% of the task's day is left", async () => {
    const calls = (count: number) =>
      Array.from({ length: count }, () => ({
        model: MODELS[0],
        outcome: "ok" as const,
        createdAt: NOW,
      }));
    for (const [count, expected] of [
      [899, false],
      [901, true],
    ] as const) {
      const { store } = memoryStore([
        ...calls(Math.min(count, 500)),
        ...calls(count - 500).map((c) => ({ ...c, model: MODELS[1] })),
      ]);
      expect(
        await taskNearlyUsedUp("traits", { store, models: MODELS, now: NOW }),
      ).toBe(expected);
    }
  });
});
