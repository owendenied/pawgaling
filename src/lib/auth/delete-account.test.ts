import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  ownerMediaPaths: vi.fn(),
  removeMedia: vi.fn(),
  deleteUser: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock("next/headers", () => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    auth: { admin: { deleteUser: mocks.deleteUser } },
  }),
}));
vi.mock("@/lib/media/delete", () => ({
  ownerMediaPaths: mocks.ownerMediaPaths,
  removeMedia: mocks.removeMedia,
}));

import { deleteAccount } from "./actions";

const OWNER = "11111111-1111-4111-8111-111111111111";
const FILES = [`${OWNER}/photos/a.jpg`, `${OWNER}/checks/b.mp4`];

function client(sub: string | null = OWNER) {
  const signOut = vi.fn().mockResolvedValue({ error: null });
  return {
    auth: {
      getClaims: vi
        .fn()
        .mockResolvedValue({ data: sub ? { claims: { sub } } : null }),
      signOut,
    },
  };
}

describe("deleteAccount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.ownerMediaPaths.mockResolvedValue(FILES);
    mocks.removeMedia.mockResolvedValue(0);
    mocks.deleteUser.mockResolvedValue({ error: null });
  });

  it("refuses without a signed-in owner", async () => {
    mocks.createClient.mockResolvedValue(client(null));
    await expect(deleteAccount()).resolves.toHaveProperty("error");
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("deletes every file, then the user, then signs out", async () => {
    const supabase = client();
    mocks.createClient.mockResolvedValue(supabase);

    await expect(deleteAccount()).rejects.toThrow("REDIRECT:/");
    expect(mocks.removeMedia).toHaveBeenCalledWith(supabase, FILES);
    expect(mocks.deleteUser).toHaveBeenCalledWith(OWNER);
    expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("keeps the account when a file can't be deleted", async () => {
    mocks.createClient.mockResolvedValue(client());
    mocks.removeMedia.mockResolvedValue(1);

    await expect(deleteAccount()).resolves.toHaveProperty("error");
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("keeps the account when the files can't be listed", async () => {
    mocks.createClient.mockResolvedValue(client());
    mocks.ownerMediaPaths.mockRejectedValue(new Error("offline"));

    await expect(deleteAccount()).resolves.toHaveProperty("error");
    expect(mocks.removeMedia).not.toHaveBeenCalled();
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("stays signed in when the user can't be deleted", async () => {
    const supabase = client();
    mocks.createClient.mockResolvedValue(supabase);
    mocks.deleteUser.mockResolvedValue({ error: { message: "nope" } });

    await expect(deleteAccount()).resolves.toHaveProperty("error");
    expect(supabase.auth.signOut).not.toHaveBeenCalled();
  });
});
