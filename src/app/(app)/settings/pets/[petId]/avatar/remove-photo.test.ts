import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getViewer: vi.fn(),
  createClient: vi.fn(),
  removeMedia: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/viewer", () => ({ getViewer: mocks.getViewer }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/app/(onboarding)/onboarding/actions", () => ({
  readPetTraits: vi.fn(),
}));
vi.mock("@/lib/media/delete", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/media/delete")>()),
  removeMedia: mocks.removeMedia,
}));

import { removePetPhoto } from "./actions";

const OWNER = "11111111-1111-4111-8111-111111111111";
const PET = "22222222-2222-4222-8222-222222222222";

function client({
  photoPath = `${OWNER}/photos/pet.jpg` as string | null,
  updateError = null as unknown,
} = {}) {
  const update = vi.fn();
  const chain = {
    select: () => chain,
    update: (values: unknown) => {
      update(values);
      return chain;
    },
    eq: () => chain,
    maybeSingle: () =>
      Promise.resolve({ data: { photo_path: photoPath }, error: null }),
    then: (resolve: (value: unknown) => unknown) =>
      resolve({ error: updateError }),
  };
  return { supabase: { from: () => chain }, update };
}

describe("removePetPhoto", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getViewer.mockResolvedValue({ kind: "owner", userId: OWNER });
    mocks.removeMedia.mockResolvedValue(0);
  });

  it("does nothing in the demo", async () => {
    mocks.getViewer.mockResolvedValue({ kind: "demo" });
    await expect(removePetPhoto(PET)).resolves.toHaveProperty("error");
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("clears the photo, then deletes the file", async () => {
    const { supabase, update } = client();
    mocks.createClient.mockResolvedValue(supabase);

    await expect(removePetPhoto(PET)).resolves.toBeUndefined();
    expect(update).toHaveBeenCalledWith({ photo_path: null });
    expect(mocks.removeMedia).toHaveBeenCalledWith(supabase, [
      `${OWNER}/photos/pet.jpg`,
    ]);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.revalidatePath).toHaveBeenCalledWith(
      `/settings/pets/${PET}/avatar`,
    );
  });

  it("keeps the file when the pet can't be updated", async () => {
    const { supabase } = client({ updateError: { message: "offline" } });
    mocks.createClient.mockResolvedValue(supabase);

    await expect(removePetPhoto(PET)).resolves.toHaveProperty("error");
    expect(mocks.removeMedia).not.toHaveBeenCalled();
  });
});
