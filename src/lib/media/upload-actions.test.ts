import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  hasCurrentConsent: vi.fn(),
  createSignedUploadUrl: vi.fn(),
}));

vi.mock("@/lib/auth/viewer", () => ({
  requireOwnerId: async () => "11111111-1111-4111-8111-111111111111",
}));
vi.mock("@/lib/consent-status", () => ({
  hasCurrentConsent: mocks.hasCurrentConsent,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    storage: {
      from: () => ({ createSignedUploadUrl: mocks.createSignedUploadUrl }),
    },
  }),
}));

import { createCheckUpload, createPhotoUpload } from "./upload-actions";

describe("upload tickets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createSignedUploadUrl.mockImplementation(async (path: string) => ({
      data: { path, token: "token" },
      error: null,
    }));
  });

  it("are refused until the owner agreed to the current consent", async () => {
    mocks.hasCurrentConsent.mockResolvedValue(false);
    expect(await createPhotoUpload()).toBeNull();
    expect(await createCheckUpload("video/mp4")).toBeNull();
    expect(mocks.createSignedUploadUrl).not.toHaveBeenCalled();
  });

  it("go into the owner's own folder once they agreed", async () => {
    mocks.hasCurrentConsent.mockResolvedValue(true);
    const ticket = await createPhotoUpload();
    expect(ticket?.path).toMatch(
      /^11111111-1111-4111-8111-111111111111\/photos\/.+\.jpg$/,
    );
  });
});
