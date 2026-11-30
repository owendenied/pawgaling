import { describe, expect, it } from "vitest";

import {
  birthDateFromAge,
  detailsFormFromPet,
  EMPTY_PET_DETAILS,
  petDetailsFromForm,
  type PetDetailsForm,
} from "./details";

const TODAY = "2026-10-29";

function form(changes: Partial<PetDetailsForm>): PetDetailsForm {
  return {
    ...EMPTY_PET_DETAILS,
    breedKind: "local",
    birthdayKnown: true,
    birthday: "2023-06-15",
    sex: "male",
    ...changes,
  };
}

describe("birthDateFromAge", () => {
  it("counts back whole years and months", () => {
    expect(birthDateFromAge(2, 0, TODAY)).toBe("2024-10-29");
    expect(birthDateFromAge(0, 11, TODAY)).toBe("2025-11-29");
    expect(birthDateFromAge(3, 10, TODAY)).toBe("2022-12-29");
  });

  it("uses the last day when the month is shorter", () => {
    expect(birthDateFromAge(0, 1, "2026-03-31")).toBe("2026-02-28");
    expect(birthDateFromAge(2, 1, "2026-03-31")).toBe("2024-02-29");
  });
});

describe("petDetailsFromForm", () => {
  it("names the local breed by species and marks it mixed", () => {
    expect(petDetailsFromForm(form({}), "dog", TODAY)).toEqual({
      breed: "Aspin",
      isMixedBreed: true,
      birthDate: "2023-06-15",
      sex: "male",
      weightKg: null,
    });
    expect(petDetailsFromForm(form({}), "cat", TODAY)?.breed).toBe("Puspin");
  });

  it("keeps other mixes mixed and named breeds not", () => {
    expect(
      petDetailsFromForm(form({ breedKind: "mixed" }), "dog", TODAY),
    ).toMatchObject({ breed: "Mixed breed", isMixedBreed: true });
    expect(
      petDetailsFromForm(
        form({ breedKind: "purebred", breedName: "  Shih Tzu " }),
        "dog",
        TODAY,
      ),
    ).toMatchObject({ breed: "Shih Tzu", isMixedBreed: false });
  });

  it("needs a breed name for a named breed", () => {
    expect(
      petDetailsFromForm(form({ breedKind: "purebred" }), "dog", TODAY),
    ).toBeNull();
  });

  it("turns a rough age into a birth date", () => {
    const details = petDetailsFromForm(
      form({ birthdayKnown: false, ageYears: "2", ageMonths: "" }),
      "dog",
      TODAY,
    );
    expect(details?.birthDate).toBe("2024-10-29");
  });

  it("rejects a missing, odd or future age", () => {
    for (const changes of [
      { birthdayKnown: false, ageYears: "", ageMonths: "" },
      { birthdayKnown: false, ageYears: "1.5" },
      { birthdayKnown: false, ageMonths: "12" },
      { birthday: "2026-10-30" },
      { birthday: "" },
      { birthdayKnown: null },
    ]) {
      expect(petDetailsFromForm(form(changes), "dog", TODAY)).toBeNull();
    }
  });

  it("accepts an optional weight with a dot or comma", () => {
    expect(
      petDetailsFromForm(form({ weight: "4,256" }), "cat", TODAY)?.weightKg,
    ).toBe(4.26);
    for (const weight of ["0", "-2", "151", "heavy"]) {
      expect(petDetailsFromForm(form({ weight }), "cat", TODAY)).toBeNull();
    }
  });

  it("needs the sex, where not sure is an answer", () => {
    expect(petDetailsFromForm(form({ sex: null }), "dog", TODAY)).toBeNull();
    expect(
      petDetailsFromForm(form({ sex: "unknown" }), "dog", TODAY)?.sex,
    ).toBe("unknown");
  });
});

describe("detailsFormFromPet", () => {
  const saved = {
    species: "dog" as const,
    breed: "Aspin",
    isMixedBreed: true,
    birthDate: "2022-04-10",
    sex: "female" as const,
    weightKg: 12.5,
  };

  it("fills the form so saving it unchanged gives the same details", () => {
    const filled = detailsFormFromPet(saved);
    expect(filled.breedKind).toBe("local");
    expect(petDetailsFromForm(filled, "dog", TODAY)).toEqual({
      breed: "Aspin",
      isMixedBreed: true,
      birthDate: "2022-04-10",
      sex: "female",
      weightKg: 12.5,
    });
  });

  it("keeps a named breed and an empty weight", () => {
    const filled = detailsFormFromPet({
      ...saved,
      breed: "Shih Tzu",
      isMixedBreed: false,
      weightKg: null,
    });
    expect(filled).toMatchObject({
      breedKind: "purebred",
      breedName: "Shih Tzu",
      weight: "",
    });
  });

  it("offers any other mix as Another mix", () => {
    expect(
      detailsFormFromPet({ ...saved, breed: "Mixed breed" }).breedKind,
    ).toBe("mixed");
    expect(
      detailsFormFromPet({ ...saved, species: "cat", breed: "Puspin" })
        .breedKind,
    ).toBe("local");
  });
});
