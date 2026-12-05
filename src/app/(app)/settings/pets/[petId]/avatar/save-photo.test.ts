import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getViewer: vi.fn(),
  createClient: vi.fn(),
  hasCurrentConsent: vi.fn(),
  removeMedia: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth/viewer", () => ({ getViewer: mocks.getViewer }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("@/lib/consent-status", () => ({
  hasCurrentConsent: mocks.hasCurrentConsent,
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/app/(onboarding)/onboarding/actions", () => ({
  readPetTraits: vi.fn(),
}));
vi.mock("@/lib/media/delete", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/media/delete")>()),
  removeMedia: mocks.removeMedia,
}));

import { savePetPhoto } from "./actions";

const OWNER = "11111111-1111-4111-8111-111111111111";
const OTHER_OWNER = "33333333-3333-4333-8333-333333333333";
const PET = "22222222-2222-4222-8222-222222222222";
const SISTER = "44444444-4444-4444-8444-444444444444";
const OLD = `${OWNER}/photos/old-photo.jpg`;
const NEW = `${OWNER}/photos/new-photo.jpg`;

/**
 * A stand-in for the three queries `savePetPhoto` makes: the pet's row,
 * the pets already using the path, and the update.
 */
function client({
  photoPath = OLD as string | null,
  petFound = true,
  usedBy = [] as { id: string }[],
  readError = null as unknown,
  updateError = null as unknown,
  updated = true,
} = {}) {
  const update = vi.fn();
  function query() {
    let updating = false;
    const chain = {
      select: () => chain,
      eq: () => chain,
      update: (values: unknown) => {
        updating = true;
        update(values);
        return chain;
      },
      limit: () => Promise.resolve({ data: usedBy, error: readError }),
      maybeSingle: () =>
        Promise.resolve(
          updating
            ? { data: updated ? { id: PET } : null, error: updateError }
            : {
                data: petFound ? { photo_path: photoPath } : null,
                error: readError,
              },
        ),
    };
    return chain;
  }
  return { supabase: { from: () => query() }, update };
}

describe("savePetPhoto", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getViewer.mockResolvedValue({ kind: "owner", userId: OWNER });
    mocks.hasCurrentConsent.mockResolvedValue(true);
    mocks.removeMedia.mockResolvedValue(0);
  });

  it("does nothing in the demo", async () => {
    mocks.getViewer.mockResolvedValue({ kind: "demo" });
    await expect(
      savePetPhoto({ petId: PET, photoPath: NEW }),
    ).resolves.toHaveProperty("error");
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it.each([
    ["a bad pet id", { petId: "kape", photoPath: NEW }],
    [
      "another owner's folder",
      { petId: PET, photoPath: `${OTHER_OWNER}/photos/a.jpg` },
    ],
    ["the checks folder", { petId: PET, photoPath: `${OWNER}/checks/a.jpg` }],
    ["a nested path", { petId: PET, photoPath: `${OWNER}/photos/x/a.jpg` }],
    [
      "a path that climbs out",
      { petId: PET, photoPath: `${OWNER}/photos/../a.jpg` },
    ],
    ["another file type", { petId: PET, photoPath: `${OWNER}/photos/a.png` }],
  ])("refuses %s before reaching storage", async (_, input) => {
    await expect(savePetPhoto(input)).resolves.toHaveProperty("error");
    expect(mocks.createClient).not.toHaveBeenCalled();
    expect(mocks.removeMedia).not.toHaveBeenCalled();
  });

  it("refuses without the current consent", async () => {
    mocks.hasCurrentConsent.mockResolvedValue(false);
    await expect(
      savePetPhoto({ petId: PET, photoPath: NEW }),
    ).resolves.toHaveProperty("error");
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("saves a first photo and deletes nothing", async () => {
    const { supabase, update } = client({ photoPath: null });
    mocks.createClient.mockResolvedValue(supabase);

    await expect(savePetPhoto({ petId: PET, photoPath: NEW })).resolves.toEqual(
      { saved: true },
    );
    expect(update).toHaveBeenCalledWith({ photo_path: NEW });
    expect(mocks.removeMedia).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("deletes the replaced photo once the pet points at the new one", async () => {
    const { supabase, update } = client();
    mocks.createClient.mockResolvedValue(supabase);

    await expect(savePetPhoto({ petId: PET, photoPath: NEW })).resolves.toEqual(
      { saved: true },
    );
    expect(update).toHaveBeenCalledWith({ photo_path: NEW });
    expect(mocks.removeMedia).toHaveBeenCalledTimes(1);
    expect(mocks.removeMedia).toHaveBeenCalledWith(supabase, [OLD]);
    expect(update.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.removeMedia.mock.invocationCallOrder[0],
    );
  });

  it("still saves when the old file can't be deleted", async () => {
    const { supabase } = client();
    mocks.createClient.mockResolvedValue(supabase);
    mocks.removeMedia.mockResolvedValue(1);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(savePetPhoto({ petId: PET, photoPath: NEW })).resolves.toEqual(
      { saved: true },
    );
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it("deletes the new file and keeps the old one when the pet can't be updated", async () => {
    const { supabase } = client({ updateError: { message: "offline" } });
    mocks.createClient.mockResolvedValue(supabase);

    await expect(
      savePetPhoto({ petId: PET, photoPath: NEW }),
    ).resolves.toHaveProperty("error");
    expect(mocks.removeMedia).toHaveBeenCalledTimes(1);
    expect(mocks.removeMedia).toHaveBeenCalledWith(supabase, [NEW]);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("deletes the new file when the pet is gone", async () => {
    const { supabase, update } = client({ petFound: false });
    mocks.createClient.mockResolvedValue(supabase);

    await expect(
      savePetPhoto({ petId: PET, photoPath: NEW }),
    ).resolves.toHaveProperty("error");
    expect(update).not.toHaveBeenCalled();
    expect(mocks.removeMedia).toHaveBeenCalledWith(supabase, [NEW]);
  });

  it("treats a photo the pet already has as saved", async () => {
    const { supabase, update } = client({
      photoPath: NEW,
      usedBy: [{ id: PET }],
    });
    mocks.createClient.mockResolvedValue(supabase);

    await expect(savePetPhoto({ petId: PET, photoPath: NEW })).resolves.toEqual(
      { saved: true },
    );
    expect(update).not.toHaveBeenCalled();
    expect(mocks.removeMedia).not.toHaveBeenCalled();
  });

  it("refuses another pet's photo and deletes nothing", async () => {
    const { supabase, update } = client({ usedBy: [{ id: SISTER }] });
    mocks.createClient.mockResolvedValue(supabase);

    await expect(
      savePetPhoto({ petId: PET, photoPath: NEW }),
    ).resolves.toHaveProperty("error");
    expect(update).not.toHaveBeenCalled();
    expect(mocks.removeMedia).not.toHaveBeenCalled();
  });

  it("deletes nothing when the pet can't be read", async () => {
    const { supabase, update } = client({ readError: { message: "offline" } });
    mocks.createClient.mockResolvedValue(supabase);

    await expect(
      savePetPhoto({ petId: PET, photoPath: NEW }),
    ).resolves.toHaveProperty("error");
    expect(update).not.toHaveBeenCalled();
    expect(mocks.removeMedia).not.toHaveBeenCalled();
  });
});
