import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { fixtures } from "../fixtures";
import { mockTriage } from "./triage";

const PET = {
  name: "Kape",
  species: "dog" as const,
  breed: "Aspin",
  isMixedBreed: true,
  birthDate: "2024-03-01",
  sex: "female" as const,
};
const bytes = new Uint8Array([1]);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

async function answer(input: Parameters<typeof mockTriage>[0]) {
  const pending = mockTriage(input);
  await vi.runAllTimersAsync();
  return pending;
}

it("answers a dog's check with the recorded limp", async () => {
  expect(
    await answer({
      pet: PET,
      media: [
        { kind: "video", type: "video/mp4", bytes },
        { kind: "voice_note", type: "audio/webm", bytes },
      ],
    }),
  ).toEqual({
    output: fixtures.triage.seeVetSoonLimp,
    model: "mock",
    promptVersion: "mock",
  });
});

it("leaves out moments and the voice note when they weren't sent", async () => {
  const { output } = await answer({
    pet: PET,
    media: [{ kind: "photo", type: "image/jpeg", bytes }],
  });
  expect(output.moments).toEqual([]);
  expect(output.voiceNote).toBeNull();
});

it("answers a cat's check with the recorded sneeze", async () => {
  const { output } = await answer({
    pet: { ...PET, species: "cat" },
    media: [{ kind: "video", type: "video/mp4", bytes }],
  });
  expect(output.summary).toBe(fixtures.triage.monitorSneeze.summary);
});

it("accepts male, female, and unknown pet sex values", async () => {
  for (const sex of ["male", "female", "unknown"] as const) {
    const { output, model, promptVersion } = await answer({
      pet: { ...PET, sex },
      media: [{ kind: "video", type: "video/mp4", bytes }],
    });
    expect(output.urgency).toBe("see_vet_soon");
    expect(model).toBe("mock");
    expect(promptVersion).toBe("mock");
  }
});
