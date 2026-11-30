import { expect } from "@playwright/test";

import {
  addTestPet,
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

test("a new owner is sent to add their first pet", async ({ page, owner }) => {
  await page.goto("/home");
  await signIn(page, owner);
  await expect(page).toHaveURL("/onboarding");
  await page.goto("/records");
  await expect(page).toHaveURL("/onboarding");
  // The landing page is for visitors: a signed-in owner goes to Home,
  // which sends a new owner on to add their pet.
  await page.goto("/");
  await expect(page).toHaveURL("/onboarding");
});

test("an owner's onboarding pet is saved and shown at home", async ({
  page,
  owner,
  isMobile,
}) => {
  await page.goto("/onboarding");
  await signIn(page, owner);
  await expect(page).toHaveURL("/onboarding");

  // The pet first, then one agreement per screen, each under the text
  // it refers to, before the photo.
  await page.getByLabel("Your pet's name").fill("Kape");
  await page.getByLabel("Dog", { exact: true }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel(/supports, but does not replace/).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel(/^I.m 18 or older/).check();
  await page.getByRole("button", { name: "Continue" }).click();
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

  // Home and Records show the saved pet, with nothing recorded yet. Its
  // breed and age are with the pet's name: in the sidebar on desktop, in
  // the pet menu on phones.
  await expect(
    page.getByRole("heading", { level: 1, name: "Kape" }),
  ).toBeAttached();
  if (isMobile) {
    await page.getByRole("button", { name: "Switch pet" }).click();
    await expect(
      page.getByRole("menuitem", { name: /^Kape Aspin · / }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
  } else {
    await expect(
      page
        .getByRole("navigation", { name: "Your pets" })
        .getByText(/^Aspin · /),
    ).toBeVisible();
  }
  await expect(page.getByRole("img", { name: /^Kape/ })).toBeVisible();
  await expect(page.getByText(/^No reminders for Kape yet./)).toBeVisible();
  await page.getByRole("link", { name: "See all records" }).click();
  await expect(page).toHaveURL(`/records?pet=${pet.id}`);
  await expect(page.getByText("No records yet.")).toBeVisible();

  const { data: consents } = await admin
    .from("consents")
    .select("version")
    .eq("owner_id", owner.id);
  expect(consents).toHaveLength(1);
});

test("an owner changes a pet's details after onboarding", async ({
  page,
  owner,
}) => {
  const petId = await addTestPet(owner);
  await page.goto("/settings");
  await signIn(page, owner);
  await page.getByRole("link", { name: "Edit Kape's details" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Kape’s details" }),
  ).toBeVisible();

  // Filled in from what onboarding saved.
  await expect(page.getByLabel("Aspin")).toBeChecked();
  await expect(page.getByLabel("Birthday", { exact: true })).toHaveValue(
    "2024-03-01",
  );

  await page.getByLabel("Name").fill("Kapeng Barako");
  await page.getByText("A specific breed", { exact: true }).click();
  await page.getByLabel("Which breed?").fill("Beagle");
  await page.getByLabel("Weight in kg").fill("11,5");
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page).toHaveURL("/settings", { timeout: 15_000 });
  await expect(
    page.getByRole("link", { name: "Edit Kapeng Barako's details" }),
  ).toBeVisible();

  const { data } = await adminClient()
    .from("pets")
    .select("name, breed, is_mixed_breed, weight_kg, species")
    .eq("id", petId)
    .single();
  expect(data).toEqual({
    name: "Kapeng Barako",
    breed: "Beagle",
    is_mixed_breed: false,
    weight_kg: 11.5,
    species: "dog",
  });
});
