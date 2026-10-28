import { describe, expect, it } from "vitest";

import { describePet, SAFETY_RULES } from "./safety";
import { traitsPrompt } from "./traits.v1";

const TODAY = new Date("2026-10-29T00:00:00Z");

describe("describePet", () => {
  it("gives species, breed and a rough age", () => {
    expect(
      describePet(
        {
          species: "dog",
          breed: "Aspin",
          isMixedBreed: true,
          birthDate: "2024-03-01",
        },
        TODAY,
      ),
    ).toBe("The pet is a dog, an Aspin (a mixed breed), about 2 years old.");
    expect(
      describePet(
        {
          species: "cat",
          breed: "Mixed breed",
          isMixedBreed: true,
          birthDate: "2026-07-15",
        },
        TODAY,
      ),
    ).toBe("The pet is a cat, a mixed breed, about 3 months old.");
    expect(
      describePet(
        {
          species: "dog",
          breed: "Shih Tzu",
          isMixedBreed: false,
          birthDate: "2026-10-01",
        },
        TODAY,
      ),
    ).toBe("The pet is a dog, a Shih Tzu, under a month old.");
  });
});

describe("traitsPrompt", () => {
  it("starts with the safety rules and sends the pet and the photo", () => {
    const photo = new Uint8Array([1, 2, 3]);
    const { system, messages } = traitsPrompt(
      {
        species: "dog",
        breed: "Aspin",
        isMixedBreed: true,
        birthDate: "2024-03-01",
      },
      photo,
      TODAY,
    );
    expect(system.startsWith(SAFETY_RULES)).toBe(true);
    expect(system).toMatch(/Never mention or suggest any medicine, dose/);
    expect(messages[0].content).toEqual([
      {
        type: "text",
        text: expect.stringContaining("an Aspin (a mixed breed)"),
      },
      { type: "image", image: photo, mediaType: "image/jpeg" },
    ]);
  });
});
