import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { getAvatarPreset } from "@/lib/pets/avatar-presets";
import { AVATAR_PATTERNS } from "@/lib/types/pet";

import { ProfileAvatarEditor } from "./profile-avatar-editor";

const actions = vi.hoisted(() => ({
  saveAvatar: vi.fn(),
  readSavedAvatarPhoto: vi.fn(),
  removePetPhoto: vi.fn(),
}));
vi.mock("./actions", () => actions);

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
