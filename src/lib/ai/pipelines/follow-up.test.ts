import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { fixtures } from "../fixtures";
import { mockFollowUp } from "./follow-up";

const fine = {
  trend: "better",
  eating: "normal",
  energy: "normal",
  watchSeen: false,
} as const;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

async function answer(answers: Parameters<typeof mockFollowUp>[0]) {
  const pending = mockFollowUp(answers);
  await vi.runAllTimersAsync();
  return pending;
}

it("answers better when the owner's answers are reassuring", async () => {
  expect(await answer(fine)).toEqual({
    output: fixtures.followUp.better,
    model: "mock",
    promptVersion: "mock",
  });
});

it("answers worse when the owner says worse, not eating or a watched sign", async () => {
  for (const changes of [
    { trend: "worse" },
    { eating: "not_eating" },
    { watchSeen: true },
  ] as const) {
    const { output } = await answer({ ...fine, ...changes });
    expect(output.trend).toBe("worse");
  }
});
