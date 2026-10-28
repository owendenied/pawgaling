import { expect } from "@playwright/test";

import {
  adminClient,
  ownersConfigured,
  ownerTest as test,
  signIn,
} from "./support";

// A 1 × 1 PNG; the browser re-encodes it to JPEG before uploading.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

// Starts signed out, outside the demo, with a fresh owner.
test.use({ storageState: { cookies: [], origins: [] } });
test.skip(!ownersConfigured, "Needs the Supabase secret key in .env.local");

test("an owner's onboarding pet and photo are saved", async ({
  page,
  owner,
}) => {
  await page.goto("/onboarding");
  await signIn(page, owner);
  await expect(page).toHaveURL("/onboarding");

  await page.getByLabel(/supports, but does not replace/).check();
  await page.getByLabel(/processed by Google's Gemini API/).check();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByLabel("Your pet's name").fill("Kape");
  await page.getByText("Dog", { exact: true }).click();
  await page.locator("#photo").setInputFiles({
    name: "kape.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  await expect(page.getByRole("img", { name: "Photo of Kape" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByText("Aspin", { exact: true }).click();
  await page.getByText("I know it", { exact: true }).click();
  await page.getByLabel("Birthday").fill("2024-03-01");
  await page.getByText("Female", { exact: true }).click();
  await page.getByLabel("Weight in kg").fill("12,5");
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByRole("button", { name: "Looks like Kape!" }).click();
  await expect(page).toHaveURL(/\/home\?pet=[0-9a-f-]{36}$/);

  const admin = adminClient();
  const { data: pets } = await admin
    .from("pets")
    .select("*")
    .eq("owner_id", owner.id);
  expect(pets).toHaveLength(1);
  const [pet] = pets!;
  expect(new URL(page.url()).searchParams.get("pet")).toBe(pet.id);
  expect(pet).toMatchObject({
    name: "Kape",
    species: "dog",
    breed: "Aspin",
    is_mixed_breed: true,
    birth_date: "2024-03-01",
    sex: "female",
    weight_kg: 12.5,
  });
  expect(pet.photo_path).toMatch(new RegExp(`^${owner.id}/photos/.+\.jpg$`));

  const { data: photo } = await admin.storage
    .from("pet-media")
    .download(pet.photo_path);
  expect(photo?.type).toBe("image/jpeg");

  const { data: consents } = await admin
    .from("consents")
    .select("version")
    .eq("owner_id", owner.id);
  expect(consents).toHaveLength(1);
});
