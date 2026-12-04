import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  deleteCookie: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ delete: mocks.deleteCookie }),
  headers: async () => new Headers({ origin: "https://pawgaling.test" }),
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
vi.mock("@/lib/media/delete", () => ({
  ownerMediaPaths: vi.fn(),
  removeMedia: vi.fn(),
}));

import { requestPasswordReset, updatePassword } from "./actions";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const EMPTY = { error: null };

describe("requestPasswordReset", () => {
  const resetPasswordForEmail = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.createClient.mockResolvedValue({ auth: { resetPasswordForEmail } });
    resetPasswordForEmail.mockResolvedValue({ error: null });
  });

  it("refuses an address that isn't an email", async () => {
    const state = await requestPasswordReset(EMPTY, form({ email: "bantay" }));
    expect(state.error).toMatch(/email address/);
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("sends a link back to this site's reset screen", async () => {
    const state = await requestPasswordReset(
      EMPTY,
      form({ email: " owner@example.com " }),
    );
    expect(resetPasswordForEmail).toHaveBeenCalledWith("owner@example.com", {
      redirectTo: "https://pawgaling.test/auth/callback?next=/reset-password",
    });
    expect(state).toEqual({ error: null, checkEmailAt: "owner@example.com" });
  });

  it("answers the same when the email can't be sent", async () => {
    resetPasswordForEmail.mockResolvedValue({
      error: { code: "unexpected_failure" },
    });
    const state = await requestPasswordReset(
      EMPTY,
      form({ email: "nobody@example.com" }),
    );
    expect(state).toEqual({ error: null, checkEmailAt: "nobody@example.com" });
  });

  it("says when to try again after too many requests", async () => {
    resetPasswordForEmail.mockResolvedValue({
      error: { code: "over_email_send_rate_limit" },
    });
    const state = await requestPasswordReset(
      EMPTY,
      form({ email: "owner@example.com" }),
    );
    expect(state.error).toMatch(/Wait a while/);
  });
});

describe("updatePassword", () => {
  const updateUser = vi.fn();
  const getUser = vi.fn();
  const signOut = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createClient.mockResolvedValue({
      auth: { updateUser, getUser, signOut },
    });
    getUser.mockResolvedValue({ data: { user: { id: "owner-1" } } });
    updateUser.mockResolvedValue({ error: null });
    signOut.mockResolvedValue({ error: null });
  });

  it("needs the two passwords to match", async () => {
    const state = await updatePassword(
      EMPTY,
      form({ password: "longenough1", confirm: "longenough2" }),
    );
    expect(state.error).toMatch(/don't match/);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("needs at least 8 characters", async () => {
    const state = await updatePassword(
      EMPTY,
      form({ password: "short", confirm: "short" }),
    );
    expect(state.error).toMatch(/at least 8/);
  });

  it("needs the session a reset link starts", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    const state = await updatePassword(
      EMPTY,
      form({ password: "longenough1", confirm: "longenough1" }),
    );
    expect(state.error).toMatch(/expired/);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("saves the new password, signs out other sessions, and goes Home", async () => {
    await expect(
      updatePassword(
        EMPTY,
        form({ password: "longenough1", confirm: "longenough1" }),
      ),
    ).rejects.toThrow("REDIRECT:/home");
    expect(updateUser).toHaveBeenCalledWith({ password: "longenough1" });
    expect(signOut).toHaveBeenCalledWith({ scope: "others" });
  });

  it("explains a password that's the same as the old one", async () => {
    updateUser.mockResolvedValue({ error: { code: "same_password" } });
    const state = await updatePassword(
      EMPTY,
      form({ password: "longenough1", confirm: "longenough1" }),
    );
    expect(state.error).toMatch(/different from your old one/);
  });
});
