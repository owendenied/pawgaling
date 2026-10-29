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

async function addPet(ownerId: string) {
  const { data } = await adminClient()
    .from("pets")
    .insert({
      owner_id: ownerId,
      name: "Kape",
      species: "dog",
      breed: "Aspin",
      is_mixed_breed: true,
      birth_date: "2024-03-01",
      traits: {
        coatPrimary: "#C68642",
        coatSecondary: "#F3E3C7",
        pattern: 1,
        ears: 1,
        tail: 1,
        build: 1,
      },
    })
    .select("id")
    .single();
  return data!.id;
}

test("an urgent sign is saved as go_now without the AI", async ({
  page,
  owner,
}) => {
  await addPet(owner.id);
  await page.goto("/check");
  await signIn(page, owner);
  await page.getByLabel(/Collapsed, fainted/).check();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/check\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  await expect(
    page.getByRole("heading", { level: 1, name: "Kape needs a vet now" }),
  ).toBeVisible();
  await expect(page.getByText(/Collapse or can't stand/)).toBeVisible();

  const { data: check } = await adminClient()
    .from("symptom_checks")
    .select("status, urgency, answers, result")
    .eq("id", page.url().split("/").at(-1)!)
    .single();
  expect(check).toMatchObject({
    status: "done",
    urgency: "go_now",
    answers: { collapse: true, breathing: false },
    result: { ai: null, model: null },
  });
});

test("an owner's check is saved with its photo", async ({ page, owner }) => {
  const admin = adminClient();
  const petId = await addPet(owner.id);
  await page.goto("/check");
  await signIn(page, owner);
  await expect(page).toHaveURL("/check");
  await page.getByLabel("None of these").check();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.locator("#still").setInputFiles({
    name: "kape.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  await expect(page.getByRole("img", { name: "Your photo" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await page
    .getByLabel(/Describe it in your own words/)
    .fill("Paika-ika siya since kahapon.");
  await page.getByText("No", { exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByText("Back left leg", { exact: true }).click();
  await page.getByRole("button", { name: "Check Kape" }).click();

  await expect(page).toHaveURL(/\/check\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  const checkId = page.url().split("/").at(-1);
  const { data: check } = await admin
    .from("symptom_checks")
    .select("*, check_media(*)")
    .eq("id", checkId!)
    .single();
  expect(check).toMatchObject({
    owner_id: owner.id,
    pet_id: petId,
    description: "Paika-ika siya since kahapon.",
    body_region: "back_left_leg",
    person_bitten: false,
  });
  expect(check!.check_media).toHaveLength(1);
  expect(check!.check_media[0]).toMatchObject({ kind: "photo" });
  expect(check!.check_media[0].path).toMatch(
    new RegExp(`^${owner.id}/checks/.+\\.jpg$`),
  );
  const { data: photo } = await admin.storage
    .from("pet-media")
    .download(check!.check_media[0].path);
  expect(photo?.type).toBe("image/jpeg");
});
