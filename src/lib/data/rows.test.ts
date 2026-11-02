import { describe, expect, it } from "vitest";
import { ZodError } from "zod";

import type { Tables } from "@/lib/supabase/database.types";

import { healthRecordFromRow, petFromRow, reminderFromRow } from "./rows";

const OWNER = "9a3b0a6e-6a8b-4b8e-9d0c-6f1f2b9f5c11";
const PET = "2f6c3c1d-8e5a-4c6b-a1f2-0d9e8b7c6a54";

// Timestamps as PostgREST returns them: microseconds and a +00:00 offset.
const petRow: Tables<"pets"> = {
  id: PET,
  owner_id: OWNER,
  name: "Kape",
  species: "dog",
  breed: "Aspin",
  is_mixed_breed: true,
  birth_date: "2024-03-01",
  sex: "female",
  weight_kg: 12.5,
  photo_path: `${OWNER}/photos/1f0e.jpg`,
  traits: {
    coatPrimary: "#C68642",
    coatSecondary: "#F3E3C7",
    pattern: 1,
    ears: 1,
    tail: 0,
    build: 1,
  },
  created_at: "2026-10-29T01:52:13.481227+00:00",
  updated_at: "2026-10-29T01:52:13.481227+00:00",
};

describe("petFromRow", () => {
  it("maps a row to the shared pet shape", () => {
    expect(petFromRow(petRow)).toEqual({
      id: PET,
      name: "Kape",
      species: "dog",
      breed: "Aspin",
      isMixedBreed: true,
      birthDate: "2024-03-01",
      sex: "female",
      weightKg: 12.5,
      photoPath: `${OWNER}/photos/1f0e.jpg`,
      traits: petRow.traits,
      createdAt: "2026-10-29T01:52:13.481227+00:00",
    });
  });

  it("fails loudly on traits the avatar can't use", () => {
    expect(() =>
      petFromRow({ ...petRow, traits: { coatPrimary: "brown" } }),
    ).toThrow(ZodError);
  });
});

describe("records", () => {
  it("maps health records and reminders", () => {
    expect(
      healthRecordFromRow({
        id: "c2b1d3f4-5a6b-4c7d-8e9f-0a1b2c3d4e5f",
        owner_id: OWNER,
        pet_id: PET,
        kind: "vaccine",
        name: "Anti-rabies",
        given_on: "2026-03-01",
        next_due_on: "2027-03-01",
        source: "manual",
        source_image_path: null,
        created_at: "2026-10-29T01:52:13.481227+00:00",
        updated_at: "2026-10-29T01:52:13.481227+00:00",
      }),
    ).toMatchObject({ petId: PET, givenOn: "2026-03-01", source: "manual" });

    expect(
      reminderFromRow({
        id: "d3c2e4f5-6b7c-4d8e-9f0a-1b2c3d4e5f60",
        owner_id: OWNER,
        pet_id: PET,
        health_record_id: "c2b1d3f4-5a6b-4c7d-8e9f-0a1b2c3d4e5f",
        check_in_id: null,
        medication_id: null,
        kind: "vaccine",
        title: "Anti-rabies booster",
        due_at: "2027-03-01T01:00:00+00:00",
        channels: ["email", "push"],
        sent_at: null,
        created_at: "2026-10-29T01:52:13.481227+00:00",
        updated_at: "2026-10-29T01:52:13.481227+00:00",
      }),
    ).toMatchObject({
      healthRecordId: "c2b1d3f4-5a6b-4c7d-8e9f-0a1b2c3d4e5f",
      dueAt: "2027-03-01T01:00:00+00:00",
      sentAt: null,
    });
  });
});
