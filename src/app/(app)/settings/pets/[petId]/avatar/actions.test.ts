import { beforeEach, describe, expect, it, vi } from "vitest";

import { AVATAR_FIGURES } from "@/lib/types/pet";

import { readSavedAvatarPhoto, saveAvatar } from "./actions";

const mocks = vi.hoisted(() => ({
  getViewer: vi.fn(),
  createClient: vi.fn(),
  revalidatePath: vi.fn(),
  readPetTraits: vi.fn(),
  query: {
    from: vi.fn(),
    update: vi.fn(),
    eq: vi.fn(),
    select: vi.fn(),
    maybeSingle: vi.fn(),
  },
}));

vi.mock("@/lib/auth/viewer", () => ({ getViewer: mocks.getViewer }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/app/(onboarding)/onboarding/actions", () => ({
  readPetTraits: mocks.readPetTraits,
}));

const PET = "2f6c3c1d-8e5a-4c6b-a1f2-0d9e8b7c6a54";
const OWNER = "9a3b0a6e-6a8b-4b8e-9d0c-6f1f2b9f5c11";
const traits = {
  coatPrimary: "#C68642",
  coatSecondary: "#F3E3C7",
  pattern: 1,
  ears: 1,
  tail: 1,
  build: 1,
  figure: AVATAR_FIGURES.seated,
  customSkin: { bandana: true, charm: "heart" as const },
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getViewer.mockResolvedValue({ kind: "owner", userId: OWNER });
  const query = mocks.query;
  mocks.createClient.mockResolvedValue(query);
  for (const method of [query.from, query.update, query.eq, query.select])
    method.mockReturnValue(query);
  query.maybeSingle.mockResolvedValue({ data: { id: PET }, error: null });
});

describe("saveAvatar", () => {
  it("writes only validated appearance to the owner's selected pet", async () => {
    expect(await saveAvatar({ petId: PET, traits })).toEqual({ saved: true });
    expect(mocks.query.update).toHaveBeenCalledWith({
      traits: expect.objectContaining({
        ...traits,
        customSkin: { bandana: true, charm: "heart", recoveryCone: false },
      }),
    });
    expect(mocks.query.eq).toHaveBeenCalledWith("id", PET);
    expect(mocks.query.eq).toHaveBeenCalledWith("owner_id", OWNER);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/home");
    expect(mocks.revalidatePath).toHaveBeenCalledWith(
      `/settings/pets/${PET}/avatar`,
    );
  });

  it("rejects demo writes and invalid input before reaching the database", async () => {
    expect(
      await saveAvatar({
        petId: PET,
        traits: { ...traits, coatPrimary: "bad" },
      }),
    ).toHaveProperty("error");
    mocks.getViewer.mockResolvedValue({ kind: "demo" });
    expect(await saveAvatar({ petId: PET, traits })).toHaveProperty("error");
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("does not report success when the pet belongs to someone else or was deleted", async () => {
    mocks.query.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await saveAvatar({ petId: PET, traits })).toHaveProperty("error");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

describe("readSavedAvatarPhoto", () => {
  it("reads the photo and metadata from the owner's row", async () => {
    const photoPath = `${OWNER}/photos/kape.jpg`;
    mocks.query.maybeSingle.mockResolvedValue({
      data: {
        photo_path: photoPath,
        species: "dog",
        breed: "Aspin",
        is_mixed_breed: true,
        birth_date: "2024-03-01",
      },
      error: null,
    });
    mocks.readPetTraits.mockResolvedValue({
      status: "found",
      confidence: 0.9,
      traits,
    });
    expect(await readSavedAvatarPhoto(PET)).toMatchObject({
      status: "found",
      traits,
    });
    expect(mocks.query.eq).toHaveBeenCalledWith("owner_id", OWNER);
    expect(mocks.readPetTraits).toHaveBeenCalledWith({
      photoPath,
      pet: {
        species: "dog",
        breed: "Aspin",
        isMixedBreed: true,
        birthDate: "2024-03-01",
      },
    });
  });

  it("skips extraction if the owner has no saved photo for that pet", async () => {
    mocks.query.maybeSingle.mockResolvedValue({
      data: { photo_path: null },
      error: null,
    });
    expect(await readSavedAvatarPhoto(PET)).toEqual({ status: "error" });
    expect(mocks.readPetTraits).not.toHaveBeenCalled();
  });
});
