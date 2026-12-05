import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PhotoError } from "@/lib/media/prepare-photo";
import { getAvatarPreset } from "@/lib/pets/avatar-presets";
import { AVATAR_PATTERNS } from "@/lib/types/pet";

import { ProfileAvatarEditor } from "./profile-avatar-editor";

const actions = vi.hoisted(() => ({
  saveAvatar: vi.fn(),
  readSavedAvatarPhoto: vi.fn(),
  removePetPhoto: vi.fn(),
  savePetPhoto: vi.fn(),
}));
vi.mock("./actions", () => actions);

const media = vi.hoisted(() => ({
  preparePhoto: vi.fn(),
  uploadPhoto: vi.fn(),
}));
vi.mock("@/lib/media/prepare-photo", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/media/prepare-photo")>()),
  preparePhoto: media.preparePhoto,
}));
vi.mock("@/lib/media/upload-media", () => ({
  uploadPhoto: media.uploadPhoto,
}));

it("previews a saved photo suggestion and keeps the owner's accessories until they save", async () => {
  const traits = getAvatarPreset("dog", "Aspin")!;
  actions.readSavedAvatarPhoto.mockResolvedValue({
    status: "found",
    confidence: 0.9,
    traits: { ...traits, pattern: AVATAR_PATTERNS.merle },
  });
  actions.saveAvatar.mockResolvedValue({ saved: true });
  render(
    <ProfileAvatarEditor
      petId="kape"
      name="Kape"
      species="dog"
      initialTraits={{
        ...traits,
        customSkin: { bandana: true, charm: "star" },
      }}
      canReadPhoto
      saving
    />,
  );

  fireEvent.click(
    screen.getByRole("button", { name: "Suggest from saved photo" }),
  );
  expect((await screen.findByRole("status")).textContent).toContain(
    "Check the suggested look",
  );
  expect(actions.readSavedAvatarPhoto).toHaveBeenCalledWith("kape");
  expect(actions.saveAvatar).not.toHaveBeenCalled();
  // The look is in tabs: the pattern is under Coat, accessories and the
  // charm under Extras.
  fireEvent.click(screen.getByRole("tab", { name: "Coat" }));
  expect(screen.getByRole("radio", { name: "Merle / dapple" })).toHaveProperty(
    "checked",
    true,
  );
  fireEvent.click(screen.getByRole("tab", { name: "Extras" }));
  expect(screen.getByRole("checkbox", { name: "Bandana" })).toHaveProperty(
    "checked",
    true,
  );
  expect(screen.getByRole("radio", { name: "Star" })).toHaveProperty(
    "checked",
    true,
  );

  fireEvent.click(screen.getByRole("button", { name: "Save avatar" }));
  expect((await screen.findByRole("status")).textContent).toContain(
    "Kape’s avatar was saved.",
  );
  expect(actions.saveAvatar).toHaveBeenCalledWith({
    petId: "kape",
    traits: expect.objectContaining({
      pattern: AVATAR_PATTERNS.merle,
      customSkin: { bandana: true, charm: "star", recoveryCone: false },
    }),
  });
});

it("toggles side-by-side photo comparison when a saved photo URL is present", () => {
  const traits = getAvatarPreset("dog", "Aspin")!;
  const { container } = render(
    <ProfileAvatarEditor
      petId="kape"
      name="Kape"
      species="dog"
      initialTraits={traits}
      photoUrl="https://example.test/kape.jpg"
      initialGroup="coat"
      canReadPhoto
      saving
    />,
  );

  // Respects initialGroup when opened from a targeted link.
  expect(
    screen.getByRole("tab", { name: "Coat" }).getAttribute("aria-selected"),
  ).toBe("true");

  const toggle = screen.getByRole("button", { name: "Compare with photo" });
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
  expect(screen.queryByAltText("Photo of Kape")).toBeNull();

  fireEvent.click(toggle);
  expect(toggle.getAttribute("aria-pressed")).toBe("true");
  expect(
    container
      .querySelector("[data-compare-photo]")
      ?.getAttribute("data-compare-photo"),
  ).toBe("on");
  expect(screen.getByAltText("Photo of Kape").getAttribute("src")).toBe(
    "https://example.test/kape.jpg",
  );

  fireEvent.click(toggle);
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
  expect(screen.queryByAltText("Photo of Kape")).toBeNull();
});

it("hides Compare with photo when the pet has no saved photo", () => {
  const traits = getAvatarPreset("cat", "Puspin")!;
  render(
    <ProfileAvatarEditor
      petId="mingming"
      name="Mingming"
      species="cat"
      initialTraits={traits}
      photoUrl={null}
      canReadPhoto={false}
      saving={false}
    />,
  );

  expect(
    screen.queryByRole("button", { name: "Compare with photo" }),
  ).toBeNull();
});

describe("adding a photo", () => {
  const traits = getAvatarPreset("dog", "Aspin")!;
  const picked = new File(["raw"], "kape.heic", { type: "image/heic" });
  const cleaned = new Blob(["clean"], { type: "image/jpeg" });
  const PATH = "owner/photos/new.jpg";

  function editor(props: Partial<Parameters<typeof ProfileAvatarEditor>[0]>) {
    return (
      <ProfileAvatarEditor
        petId="kape"
        name="Kape"
        species="dog"
        initialTraits={traits}
        canReadPhoto={false}
        saving
        {...props}
      />
    );
  }

  function choose(container: HTMLElement) {
    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error("No photo input");
    fireEvent.change(input, { target: { files: [picked] } });
  }

  // The hint a control points at with aria-describedby.
  function hintOf(control: HTMLElement) {
    const id = control.getAttribute("aria-describedby");
    return id ? document.getElementById(id)?.textContent : undefined;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    media.preparePhoto.mockResolvedValue(cleaned);
    media.uploadPhoto.mockResolvedValue(PATH);
    actions.savePetPhoto.mockResolvedValue({ saved: true });
  });

  it("cleans, uploads and saves the photo, then compares it", async () => {
    const { container, rerender } = render(editor({}));
    const button = screen.getByRole("button", { name: "Add a photo" });
    expect(hintOf(button)).toBe(
      "Just your pet, in good light, facing the camera. No people's faces.",
    );
    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]')!;
    expect(input.accept).toBe("image/*");
    const click = vi.spyOn(input, "click").mockImplementation(() => {});
    fireEvent.click(button);
    expect(click).toHaveBeenCalled();

    choose(container);
    expect((await screen.findByRole("status")).textContent).toBe(
      "Kape’s photo was saved.",
    );
    expect(media.preparePhoto).toHaveBeenCalledWith(picked);
    expect(media.uploadPhoto).toHaveBeenCalledWith(cleaned);
    expect(actions.savePetPhoto).toHaveBeenCalledWith({
      petId: "kape",
      photoPath: PATH,
    });

    // The saved page comes back with the photo's link, already compared.
    rerender(
      editor({
        photoUrl: "https://example.test/kape.jpg",
        hasPhoto: true,
        canReadPhoto: true,
      }),
    );
    expect(
      screen
        .getByRole("button", { name: "Compare with photo" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(screen.getByAltText("Photo of Kape")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Replace photo" })).toBeTruthy();
  });

  it("calls it Replace photo and says the old one goes", () => {
    render(
      editor({
        photoUrl: "https://example.test/kape.jpg",
        hasPhoto: true,
        canReadPhoto: true,
      }),
    );
    const button = screen.getByRole("button", { name: "Replace photo" });
    expect(hintOf(button)).toContain(
      "Replacing the photo deletes the old one.",
    );
    expect(screen.queryByRole("button", { name: "Add a photo" })).toBeNull();
  });

  it("explains a file it can't use and uploads nothing", async () => {
    media.preparePhoto.mockRejectedValue(new PhotoError("too-big"));
    const { container } = render(editor({}));

    choose(container);
    expect((await screen.findByRole("alert")).textContent).toBe(
      "That photo is over 15 MB. Choose a smaller one.",
    );
    expect(media.uploadPhoto).not.toHaveBeenCalled();
    expect(actions.savePetPhoto).not.toHaveBeenCalled();
  });

  it("says so when the upload fails, and saves nothing", async () => {
    media.uploadPhoto.mockRejectedValue(new Error("offline"));
    const { container } = render(editor({}));

    choose(container);
    expect((await screen.findByRole("alert")).textContent).toContain(
      "We couldn’t upload Kape’s photo.",
    );
    expect(actions.savePetPhoto).not.toHaveBeenCalled();
  });

  it("shows the server's answer when the photo can't be saved", async () => {
    actions.savePetPhoto.mockResolvedValue({
      error: "We couldn’t find this pet.",
    });
    const { container } = render(editor({}));

    choose(container);
    expect((await screen.findByRole("alert")).textContent).toBe(
      "We couldn’t find this pet.",
    );
    expect(
      screen.queryByRole("button", { name: "Compare with photo" }),
    ).toBeNull();
  });

  it("sends an owner to the consent screen before any upload", () => {
    const consent = "/consent?next=%2Fsettings%2Fpets%2Fkape%2Favatar";
    const { container } = render(editor({ consentFirst: consent }));
    expect(
      screen.getByRole("link", { name: "Add a photo" }).getAttribute("href"),
    ).toBe(consent);
    expect(container.querySelector('input[type="file"]')).toBeNull();
  });

  it("offers no photo upload in the demo", () => {
    const { container } = render(editor({ saving: false }));
    expect(screen.queryByRole("button", { name: "Add a photo" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Add a photo" })).toBeNull();
    expect(container.querySelector('input[type="file"]')).toBeNull();
    expect(screen.getByText(/photos can’t be added/)).toBeTruthy();
  });
});
