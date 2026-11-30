import type { Species } from "@/lib/types/common";
import type { Pet } from "@/lib/types/pet";

import { avatarPresetNames } from "./avatar-presets";

/** Filipino mixed breeds: asong Pinoy and pusang Pinoy. */
export const LOCAL_BREED: Record<Species, string> = {
  dog: "Aspin",
  cat: "Puspin",
};

export const MIXED_BREED = "Mixed breed";

/**
 * Suggestions for the breed field, common in the Philippines. Owners can
 * type any other breed.
 */
export const COMMON_BREEDS: Record<Species, readonly string[]> = {
  dog: avatarPresetNames("dog").filter((breed) => breed !== LOCAL_BREED.dog),
  cat: avatarPresetNames("cat").filter((breed) => breed !== LOCAL_BREED.cat),
};

/** Aspin or Puspin, another mix, or a named breed. */
export type BreedKind = "local" | "mixed" | "purebred";

/** What the details step collects, as typed. */
export interface PetDetailsForm {
  breedKind: BreedKind | null;
  /** The breed's name when `breedKind` is "purebred". */
  breedName: string;
  /** Whether the owner gives a birthday or a rough age. */
  birthdayKnown: boolean | null;
  /** YYYY-MM-DD from the date field. */
  birthday: string;
  ageYears: string;
  ageMonths: string;
  sex: Pet["sex"] | null;
  /** Kilograms, optional. */
  weight: string;
}

export const EMPTY_PET_DETAILS: PetDetailsForm = {
  breedKind: null,
  breedName: "",
  birthdayKnown: null,
  birthday: "",
  ageYears: "",
  ageMonths: "",
  sex: null,
  weight: "",
};

export type PetDetails = Pick<
  Pet,
  "breed" | "isMixedBreed" | "birthDate" | "sex" | "weightKg"
>;

/**
 * Turns a rough age into a birth date, for owners who don't know the
 * birthday (common with rescued Aspins and Puspins). Triage only needs
 * the pet's rough age, so this is close enough.
 *
 * @param years - Whole years.
 * @param months - Extra months, 0–11.
 * @param today - Today's date in Manila, YYYY-MM-DD.
 * @returns The estimated birth date, YYYY-MM-DD.
 */
export function birthDateFromAge(
  years: number,
  months: number,
  today: string,
): string {
  const [year, month, day] = today.split("-").map(Number);
  const total = year * 12 + (month - 1) - (years * 12 + months);
  const birthYear = Math.floor(total / 12);
  const birthMonth = total - birthYear * 12;
  // The 31st of a shorter month becomes that month's last day.
  const lastDay = new Date(Date.UTC(birthYear, birthMonth + 1, 0)).getUTCDate();
  const pad = (value: number, width = 2) => String(value).padStart(width, "0");
  return `${pad(birthYear, 4)}-${pad(birthMonth + 1)}-${pad(Math.min(day, lastDay))}`;
}

function wholeNumber(value: string, max: number): number | null {
  if (value.trim() === "") return 0;
  if (!/^\d+$/.test(value.trim())) return null;
  const number = Number(value);
  return number <= max ? number : null;
}

/**
 * Reads a rough age typed as years and months; either may be left empty.
 *
 * @returns Whole years (up to 40) and months (0–11), or null when both
 *   are empty or either isn't a whole number in range.
 */
export function parseAge(
  years: string,
  months: string,
): { years: number; months: number } | null {
  if (years.trim() === "" && months.trim() === "") return null;
  const wholeYears = wholeNumber(years, 40);
  const wholeMonths = wholeNumber(months, 11);
  return wholeYears === null || wholeMonths === null
    ? null
    : { years: wholeYears, months: wholeMonths };
}

/**
 * Reads the optional weight, accepting a comma as the decimal mark.
 *
 * @returns Kilograms rounded to the database's two decimals, null when
 *   left empty, or undefined when it isn't a weight above 0 and up to 150.
 */
export function parseWeight(text: string): number | null | undefined {
  const value = text.trim().replace(",", ".");
  if (value === "") return null;
  const weight = Number(value);
  return Number.isFinite(weight) && weight > 0 && weight <= 150
    ? Math.round(weight * 100) / 100
    : undefined;
}

/**
 * Checks the details step and turns it into the pet's saved fields.
 *
 * @param form - What the owner entered.
 * @param species - The pet's species, which names the local breed.
 * @param today - Today's date in Manila, YYYY-MM-DD.
 * @returns The details, or null while something required is missing or
 *   out of range.
 */
export function petDetailsFromForm(
  form: PetDetailsForm,
  species: Species,
  today: string,
): PetDetails | null {
  const breedName = form.breedName.trim();
  const breed =
    form.breedKind === "local"
      ? LOCAL_BREED[species]
      : form.breedKind === "mixed"
        ? MIXED_BREED
        : form.breedKind === "purebred" && breedName !== ""
          ? breedName.slice(0, 60)
          : null;

  let birthDate: string | null = null;
  if (form.birthdayKnown === true) {
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(form.birthday);
    birthDate = valid && form.birthday <= today ? form.birthday : null;
  } else if (form.birthdayKnown === false) {
    const age = parseAge(form.ageYears, form.ageMonths);
    birthDate = age && birthDateFromAge(age.years, age.months, today);
  }

  const weightKg = parseWeight(form.weight);
  if (!breed || !birthDate || !form.sex || weightKg === undefined) return null;
  return {
    breed,
    isMixedBreed: form.breedKind !== "purebred",
    birthDate,
    sex: form.sex,
    weightKg,
  };
}

/**
 * Fills the details form from a saved pet, for Settings' "Edit details".
 * The saved birth date is shown as a birthday (an estimate from onboarding
 * is a date too). A mix with any other name is offered as "Another mix".
 *
 * @param pet - The saved pet.
 * @returns The form, ready to edit.
 */
export function detailsFormFromPet(
  pet: Pick<
    Pet,
    "species" | "breed" | "isMixedBreed" | "birthDate" | "sex" | "weightKg"
  >,
): PetDetailsForm {
  const breedKind: BreedKind = !pet.isMixedBreed
    ? "purebred"
    : pet.breed === LOCAL_BREED[pet.species]
      ? "local"
      : "mixed";
  return {
    breedKind,
    breedName: breedKind === "purebred" ? pet.breed : "",
    birthdayKnown: true,
    birthday: pet.birthDate,
    ageYears: "",
    ageMonths: "",
    sex: pet.sex,
    weight: pet.weightKg === null ? "" : String(pet.weightKg),
  };
}
