import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
const mockRevalidatePath = vi.fn();
const mockRequireOwnerId = vi.fn();
const mockCreateClient = vi.fn();
const mockPetMediaPaths = vi.fn();
const mockRemoveMedia = vi.fn();

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}));
vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));
vi.mock("@/lib/auth/viewer", () => ({
  requireOwnerId: () => mockRequireOwnerId(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: () => mockCreateClient(),
}));
vi.mock("@/lib/media/delete", () => ({
  petMediaPaths: (...args: unknown[]) => mockPetMediaPaths(...args),
  removeMedia: (...args: unknown[]) => mockRemoveMedia(...args),
}));

import { deletePet } from "./actions";

const OWNER_ID = "11111111-1111-4111-8111-111111111111";
const PET_ID = "22222222-2222-4222-8222-222222222222";
const OTHER_PET_ID = "33333333-3333-4333-8333-333333333333";

function makeSupabase({
  owned = { id: PET_ID } as { id: string } | null,
  deleted = [{ id: PET_ID }] as { id: string }[],
  remaining = [{ id: OTHER_PET_ID }] as { id: string }[],
} = {}) {
  let selectCall = 0;
  const from = vi.fn(() => ({
    select: vi.fn(() => {
      selectCall += 1;
      if (selectCall === 1) {
        return {
          eq: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi
                .fn()
                .mockResolvedValue({ data: owned, error: null }),
            })),
          })),
        };
      }
      return {
        eq: vi.fn(() => ({
          limit: vi.fn().mockResolvedValue({ data: remaining, error: null }),
        })),
      };
    }),
    delete: vi.fn(() => ({
      eq: vi.fn(() => ({
        eq: vi.fn(() => ({
          select: vi.fn().mockResolvedValue({ data: deleted, error: null }),
        })),
      })),
    })),
  }));

  return { client: { from }, from };
}

describe("deletePet", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireOwnerId.mockResolvedValue(OWNER_ID);
    mockPetMediaPaths.mockResolvedValue([
      `${OWNER_ID}/photos/pet.jpg`,
      `${OWNER_ID}/checks/clip.mp4`,
    ]);
    mockRemoveMedia.mockResolvedValue(0);
  });

  it("rejects an invalid pet id before touching Supabase", async () => {
    const result = await deletePet("not-a-uuid");
    expect(result).toEqual({
      error: "We couldn't find that pet. Try refreshing the page.",
    });
    expect(mockCreateClient).not.toHaveBeenCalled();
  });

  it("returns an error when the pet is not owned by the caller", async () => {
    const { client } = makeSupabase({ owned: null });
    mockCreateClient.mockResolvedValue(client);

    const result = await deletePet(PET_ID);
    expect(result).toEqual({
      error: "That pet is already gone or belongs to another account.",
    });
  });

  it("removes the pet's files, deletes the pet, and redirects to /home when other pets remain", async () => {
    const { client } = makeSupabase({
      remaining: [{ id: OTHER_PET_ID }],
    });
    mockCreateClient.mockResolvedValue(client);

    await expect(deletePet(PET_ID)).rejects.toThrow("REDIRECT:/home");
    expect(mockPetMediaPaths).toHaveBeenCalledWith(client, OWNER_ID, PET_ID);
    expect(mockRemoveMedia).toHaveBeenCalledWith(client, [
      `${OWNER_ID}/photos/pet.jpg`,
      `${OWNER_ID}/checks/clip.mp4`,
    ]);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/home");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/settings");
  });

  it("redirects to /onboarding when the deleted pet was the owner's last pet", async () => {
    const { client } = makeSupabase({ remaining: [] });
    mockCreateClient.mockResolvedValue(client);

    await expect(deletePet(PET_ID)).rejects.toThrow("REDIRECT:/onboarding");
  });

  it("stops before deleting when the pet's files can't be listed", async () => {
    const { client, from } = makeSupabase();
    mockCreateClient.mockResolvedValue(client);
    mockPetMediaPaths.mockRejectedValue(new Error("offline"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await deletePet(PET_ID);
    expect(result).toEqual({
      error:
        "We couldn't delete that pet right now. Check your connection and try again.",
    });
    // Only the ownership read ran; the pet row was never touched.
    expect(from).toHaveBeenCalledTimes(1);
    expect(mockRemoveMedia).not.toHaveBeenCalled();
  });

  it("keeps files when the pet row can't be deleted", async () => {
    const { client } = makeSupabase({ deleted: [] });
    mockCreateClient.mockResolvedValue(client);

    const result = await deletePet(PET_ID);
    expect(result).toHaveProperty("error");
    expect(mockRemoveMedia).not.toHaveBeenCalled();
  });
});
