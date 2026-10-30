import { expect, it } from "vitest";

import { recoveryRecapPrompt } from "./recovery-recap.v1";
import { SAFETY_RULES } from "./safety";

const TODAY = new Date("2026-10-30T00:00:00Z");

const input = {
  pet: {
    name: "Kape",
    species: "dog" as const,
    breed: "Aspin",
    isMixedBreed: true,
    birthDate: "2024-03-01",
  },
  plan: {
    title: "Limping, back left leg",
    startedOn: "2026-10-25",
    endedOn: "2026-10-30",
  },
  start: "Kape is favoring his back left leg.",
  checkIns: [
    { on: "2026-10-26", trend: "better", summary: "More weight on the leg." },
  ],
};

it("starts with the safety rules and keeps medicine out", () => {
  const { system } = recoveryRecapPrompt(input, TODAY);
  expect(system.startsWith(SAFETY_RULES)).toBe(true);
  expect(system).toMatch(/don't mention any medicine or dose/);
  expect(system).toMatch(/not the pet's/);
});

it("tells the plan's story in one message", () => {
  const { messages } = recoveryRecapPrompt(input, TODAY);
  const [part] = messages[0].content as { text: string }[];
  expect(part.text).toContain(
    "Recovered from: Limping, back left leg, from 2026-10-25 to 2026-10-30.",
  );
  expect(part.text).toContain("- 2026-10-26 (better): More weight on the leg.");
});
