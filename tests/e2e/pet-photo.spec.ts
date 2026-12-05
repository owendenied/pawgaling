import { expect, test as base, type Page } from "@playwright/test";

import { MOCK_IDS } from "../../src/lib/mock/ids";

import {
  addTestPet,
  adminClient,
  ownersConfigured,
  ownerTest,
  signIn,
  waitForHydration,
} from "./support";

// A 1 × 1 PNG: the browser re-encodes it to JPEG before it's uploaded.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

/** Picks a photo in the avatar editor, as the owner's file picker would. */
async function choosePhoto(page: Page) {
  await page.locator('input[type="file"]').setInputFiles({
    name: "kape.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  // Cleaning, uploading and saving is a few round trips to Supabase.
  await expect(page.getByText("Kape’s photo was saved.")).toBeVisible({
    timeout: 20_000,
  });
}

/** The pet's saved photo path. */
async function photoPath(petId: string): Promise<string | null> {
  const { data, error } = await adminClient()
    .from("pets")
    .select("photo_path")
    .eq("id", petId)
    .single();
  if (error) throw error;
  return data.photo_path;
}

/** Whether a file is still in the pet-media bucket. */
async function stored(path: string): Promise<boolean> {
  const folder = path.slice(0, path.lastIndexOf("/"));
  const name = path.slice(path.lastIndexOf("/") + 1);
  const { data } = await adminClient()
    .storage.from("pet-media")
    .list(folder, { search: name });
  return Boolean(data?.some((file) => file.name === name));
}

base("the demo's sample pets can't get a new photo", async ({ page }) => {
  await page.goto(`/settings/pets/${MOCK_IDS.pets.bantay}/avatar`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Bantay’s avatar" }),
  ).toBeVisible();
  await expect(page.getByText(/photos can’t be added/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Add a photo" })).toHaveCount(
    0,
  );
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
});

ownerTest.describe("an owner's pet photo", () => {
  // Starts signed out, outside the demo, with a fresh owner.
  ownerTest.use({ storageState: { cookies: [], origins: [] } });
  ownerTest.skip(
    !ownersConfigured,
    "Needs the Supabase secret key in .env.local",
  );

  ownerTest(
    "a pet saved without a photo gets one, and a new one replaces it",
    async ({ page, owner }) => {
      ownerTest.setTimeout(120_000);
      const petId = await addTestPet(owner);
      expect(await photoPath(petId)).toBeNull();

      await page.goto(`/settings/pets/${petId}/avatar`);
      await signIn(page, owner);
      await waitForHydration(page);
      await expect(
        page.getByRole("button", { name: "Compare with photo" }),
      ).toHaveCount(0);

      await page.getByRole("button", { name: "Add a photo" }).waitFor();
      await choosePhoto(page);
      // The saved photo shows beside the avatar straight away.
      await expect(
        page.getByRole("button", { name: "Compare with photo" }),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByAltText("Photo of Kape")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Suggest from saved photo" }),
      ).toBeVisible();

      const first = await photoPath(petId);
      expect(first).toMatch(
        new RegExp(`^${owner.id}/photos/[0-9a-f-]+\\.jpg$`),
      );
      expect(await stored(first!)).toBe(true);

      // Home's room puts the photo on the wall.
      await page.goto(`/home?pet=${petId}`);
      await expect(
        page.locator(`[data-pet-room] img[src*="${first}"]`),
      ).toBeAttached({ timeout: 20_000 });

      // Replacing it saves a new file and deletes the old one.
      await page.goto(`/settings/pets/${petId}/avatar`);
      await waitForHydration(page);
      await page.getByRole("button", { name: "Replace photo" }).waitFor();
      await choosePhoto(page);
      const second = await photoPath(petId);
      expect(second).not.toBe(first);
      expect(second).toMatch(
        new RegExp(`^${owner.id}/photos/[0-9a-f-]+\\.jpg$`),
      );
      expect(await stored(second!)).toBe(true);
      expect(await stored(first!)).toBe(false);
    },
  );
});
