import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireOwnerId: vi.fn(),
  createClient: vi.fn(),
  removeMedia: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/viewer", () => ({
  requireOwnerId: mocks.requireOwnerId,
  requireViewer: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("@/lib/media/delete", () => ({ removeMedia: mocks.removeMedia }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { deleteCheckInMedia } from "./actions";

const OWNER = "11111111-1111-4111-8111-111111111111";
const CHECK_IN = "22222222-2222-4222-8222-222222222222";

/** A delete chain that records its filters and resolves to `result`. */
function client(result: { data: { path: string }[] | null; error: unknown }) {
  const filters: [string, string][] = [];
  const chain = {
    delete: () => chain,
    eq: (column: string, value: string) => {
      filters.push([column, value]);
      return chain;
    },
    select: () => Promise.resolve(result),
  };
  return { supabase: { from: vi.fn(() => chain) }, filters };
}

describe("deleteCheckInMedia", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireOwnerId.mockResolvedValue(OWNER);
    mocks.removeMedia.mockResolvedValue(0);
  });

  it("rejects a bad id or kind before touching Supabase", async () => {
    await expect(deleteCheckInMedia("nope", "video")).resolves.toHaveProperty(
      "error",
    );
    await expect(
      deleteCheckInMedia(CHECK_IN, "card" as "video"),
    ).resolves.toHaveProperty("error");
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("deletes the owner's row, then its file, and refreshes the check-in", async () => {
    const { supabase, filters } = client({
      data: [{ path: `${OWNER}/checks/clip.mp4` }],
      error: null,
    });
    mocks.createClient.mockResolvedValue(supabase);

    await expect(
      deleteCheckInMedia(CHECK_IN, "video"),
    ).resolves.toBeUndefined();
    expect(supabase.from).toHaveBeenCalledWith("check_in_media");
    expect(filters).toEqual([
      ["owner_id", OWNER],
      ["check_in_id", CHECK_IN],
      ["kind", "video"],
    ]);
    expect(mocks.removeMedia).toHaveBeenCalledWith(supabase, [
      `${OWNER}/checks/clip.mp4`,
    ]);
    expect(mocks.revalidatePath).toHaveBeenCalledWith(
      `/recovery/check-in/${CHECK_IN}`,
    );
  });

  it("keeps the file when the row can't be deleted", async () => {
    const { supabase } = client({ data: null, error: { message: "offline" } });
    mocks.createClient.mockResolvedValue(supabase);

    await expect(
      deleteCheckInMedia(CHECK_IN, "voice_note"),
    ).resolves.toHaveProperty("error");
    expect(mocks.removeMedia).not.toHaveBeenCalled();
  });
});
