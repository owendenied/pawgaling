import { expect, it } from "vitest";

import { breedRisksFor, type BreedRisk } from "./breed-risks";

function risk(changes: Partial<BreedRisk>): BreedRisk {
  return {
    id: crypto.randomUUID(),
    species: "dog",
    breed: "Shih Tzu",
    aliases: ["shitzu", "shih-tzu"],
    risk: "Flat face",
    note: "Noisy or hard breathing matters more.",
    vetReviewed: false,
    ...changes,
  };
}

const RISKS = [
  risk({}),
  risk({ risk: "Prominent eyes" }),
  risk({ species: "cat", breed: "Persian", aliases: [], risk: "Kidneys" }),
];
const names = (risks: BreedRisk[]) => risks.map((item) => item.risk);

it("matches the breed however the owner spelled it", () => {
  for (const breed of ["Shih Tzu", "shih-tzu", "SHITZU", " Shih  Tzu "]) {
    expect(
      names(
        breedRisksFor(RISKS, { species: "dog", breed, isMixedBreed: false }),
      ),
    ).toEqual(["Flat face", "Prominent eyes"]);
  }
});

it("keeps to the pet's species", () => {
  expect(
    names(
      breedRisksFor(RISKS, {
        species: "cat",
        breed: "Persian",
        isMixedBreed: false,
      }),
    ),
  ).toEqual(["Kidneys"]);
  expect(
    breedRisksFor(RISKS, {
      species: "dog",
      breed: "Persian",
      isMixedBreed: false,
    }),
  ).toEqual([]);
});

it("assumes no breed risks for Aspin, Puspin or other mixes", () => {
  expect(
    breedRisksFor(RISKS, {
      species: "dog",
      breed: "Aspin",
      isMixedBreed: true,
    }),
  ).toEqual([]);
  expect(
    breedRisksFor(RISKS, {
      species: "dog",
      breed: "Shih Tzu",
      isMixedBreed: true,
    }),
  ).toEqual([]);
});
