import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
const mockRevalidatePath = vi.fn();
const mockRequireOwnerId = vi.fn();
const mockCreateClient = vi.fn();

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}));
vi.mock("next/cache", () => ({
  revalidatePath: (path: string) => mockRevalidatePath(path),
}));
vi.mock("@/lib/auth/viewer", () => ({
  requireOwnerId: () => mockRequireOwnerId(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: () => mockCreateClient(),
}));

import { deletePet } from "./actions";

const OWNER_ID = "11111111-1111-4111-8111-111111111111";
const PET_ID = "22222222-2222-4222-8222-222222222222";
const OTHER_PET_ID = "33333333-3333-4333-8333-333333333333";

function makeSupabase({
  owned = { id: PET_ID } as { id: string } | null,
  deleted = [{ id: PET_ID }] as { id: string }[],
  remaining = [{ id: OTHER_PET_ID }] as { id: string }[],
  files = [{ name: "photo.jpg" }],
} = {}) {
  const remove = vi.fn().mockResolvedValue({ data: [], error: null });
  const list = vi.fn().mockResolvedValue({ data: files, error: null });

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

  return {
    client: { from, storage: { from: vi.fn(() => ({ list, remove })) } },
    list,
    remove,
  };
}

describe("deletePet", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireOwnerId.mockResolvedValue(OWNER_ID);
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

  it("cleans pet storage, deletes the pet, and redirects to /home when other pets remain", async () => {
    const { client, remove } = makeSupabase({
      remaining: [{ id: OTHER_PET_ID }],
    });
    mockCreateClient.mockResolvedValue(client);

    await expect(deletePet(PET_ID)).rejects.toThrow("REDIRECT:/home");
    expect(remove).toHaveBeenCalledWith([`${OWNER_ID}/${PET_ID}/photo.jpg`]);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/home");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/settings");
  });

  it("redirects to /onboarding when the deleted pet was the owner's last pet", async () => {
    const { client } = makeSupabase({ remaining: [] });
    mockCreateClient.mockResolvedValue(client);

    await expect(deletePet(PET_ID)).rejects.toThrow("REDIRECT:/onboarding");
  });
});
