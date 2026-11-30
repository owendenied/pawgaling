import { beforeEach, describe, expect, it, vi } from "vitest";

import { savePetDetails, type PetDetailsEdit } from "./actions";

const mocks = vi.hoisted(() => ({
  getViewer: vi.fn(),
  createClient: vi.fn(),
  revalidatePath: vi.fn(),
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

const PET = "2f6c3c1d-8e5a-4c6b-a1f2-0d9e8b7c6a54";
const OWNER = "9a3b0a6e-6a8b-4b8e-9d0c-6f1f2b9f5c11";
const EDIT: PetDetailsEdit = {
  petId: PET,
  name: "Kape",
  breed: "Shih Tzu",
  isMixedBreed: false,
  birthDate: "2023-05-01",
  sex: "female",
  weightKg: 6.2,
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

describe("savePetDetails", () => {
  it("updates only the owner's pet, never its species", async () => {
    expect(await savePetDetails(EDIT)).toEqual({ saved: true });
    expect(mocks.query.update).toHaveBeenCalledWith({
      name: "Kape",
      breed: "Shih Tzu",
      is_mixed_breed: false,
      birth_date: "2023-05-01",
      sex: "female",
      weight_kg: 6.2,
    });
    expect(mocks.query.eq).toHaveBeenCalledWith("id", PET);
    expect(mocks.query.eq).toHaveBeenCalledWith("owner_id", OWNER);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("can't save in the demo", async () => {
    mocks.getViewer.mockResolvedValue({ kind: "demo", reason: "chosen" });
    expect(await savePetDetails(EDIT)).toHaveProperty("error");
    expect(mocks.query.update).not.toHaveBeenCalled();
  });

  it("refuses a birthday in the future and an empty name", async () => {
    expect(
      await savePetDetails({ ...EDIT, birthDate: "2999-01-01" }),
    ).toHaveProperty("error");
    expect(await savePetDetails({ ...EDIT, name: "  " })).toHaveProperty(
      "error",
    );
    expect(mocks.query.update).not.toHaveBeenCalled();
  });

  it("says when the pet isn't the owner's", async () => {
    mocks.query.maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await savePetDetails(EDIT)).toEqual({
      error: "We couldn't find this pet.",
    });
  });
});
