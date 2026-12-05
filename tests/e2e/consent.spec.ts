import { expect } from "@playwright/test";

import { CONSENT_VERSION } from "../../src/lib/consent";
import { createMockData } from "../../src/lib/mock";

import {
  addTestPet,
  adminClient,
  ownersConfigured,
  ownerTest as test,
  signIn,
} from "./support";

// Starts signed out, outside the demo, with a fresh owner.
test.use({ storageState: { cookies: [], origins: [] } });
test.skip(!ownersConfigured, "Needs the Supabase secret key in .env.local");

// An owner who agreed to an older version of the consent wording.
async function withOldConsent(owner: { id: string }) {
  const admin = adminClient();
  await admin.from("consents").delete().eq("owner_id", owner.id);
  const { error } = await admin
    .from("consents")
    .insert({ owner_id: owner.id, version: "2026-01-01" });
  if (error) throw error;
}

test("an owner with an older consent agrees again before filming", async ({
  page,
  owner,
}) => {
  test.setTimeout(90_000);
  const petId = await addTestPet(owner);
  await withOldConsent(owner);

  await page.goto(`/check?pet=${petId}`);
  await signIn(page, owner);
  // Urgent signs still come first: an emergency is never held up.
  await expect(
    page.getByRole("heading", { level: 1, name: "Any urgent signs?" }),
  ).toBeVisible();
  await page.getByLabel("None of these").check();
  await page.getByRole("button", { name: "Continue" }).click();

  // The first visit compiles /consent on a dev server.
  await expect(page).toHaveURL(/\/consent\?next=/, { timeout: 20_000 });
  await expect(
    page.getByRole("heading", { level: 1, name: "A companion, not a vet" }),
  ).toBeVisible();
  await page.getByLabel(/supports, but does not replace/).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel(/^I.m 18 or older/).check();
  await page.getByRole("button", { name: "Continue" }).click();

  // Back to the check, which now goes on to filming.
  await expect(page).toHaveURL(`/check?pet=${petId}`, { timeout: 20_000 });
  await page.getByLabel("None of these").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Show what's wrong" }),
  ).toBeVisible();

  const { data } = await adminClient()
    .from("consents")
    .select("version")
    .eq("owner_id", owner.id);
  expect(data?.map((row) => row.version).sort()).toEqual([
    "2026-01-01",
    CONSENT_VERSION,
  ]);
});

test("scanning a card asks for the current consent first", async ({
  page,
  owner,
}) => {
  const petId = await addTestPet(owner);
  await withOldConsent(owner);
  await page.goto(`/records/scan?pet=${petId}`);
  await signIn(page, owner);
  await expect(page).toHaveURL(/\/consent\?next=%2Frecords%2Fscan/);
});

test("adding a pet photo in Settings asks for the current consent first", async ({
  page,
  owner,
}) => {
  test.setTimeout(90_000);
  const petId = await addTestPet(owner);
  await withOldConsent(owner);
  await page.goto(`/settings/pets/${petId}/avatar`);
  await signIn(page, owner);

  // No file picker until the owner agrees again.
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  await page.getByRole("link", { name: "Add a photo" }).click();
  await expect(page).toHaveURL(/\/consent\?next=%2Fsettings%2Fpets%2F/, {
    timeout: 20_000,
  });
  await page.getByLabel(/supports, but does not replace/).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel(/^I.m 18 or older/).check();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(`/settings/pets/${petId}/avatar`, {
    timeout: 20_000,
  });
  await expect(page.getByRole("button", { name: "Add a photo" })).toBeVisible();
  await expect(page.locator('input[type="file"]')).toHaveCount(1);
});

test("asking about a pet asks for the consent that covers questions", async ({
  page,
  owner,
}) => {
  test.setTimeout(90_000);
  const petId = await addTestPet(owner);
  await withOldConsent(owner);
  const sample = createMockData().checks.find(
    (check) => check.result?.urgency === "see_vet_soon",
  )!;
  const { data: check, error } = await adminClient()
    .from("symptom_checks")
    .insert({
      owner_id: owner.id,
      pet_id: petId,
      description: "Paika-ika siya since kahapon.",
      body_region: sample.bodyRegion,
      person_bitten: false,
      status: "done",
      urgency: sample.result!.urgency,
      result: sample.result,
      finalized_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  expect(error).toBeNull();

  await page.goto(`/check/${check!.id}`);
  await signIn(page, owner);
  const ask = page.locator("section", {
    has: page.getByRole("heading", { level: 2, name: "Ask about Kape" }),
  });
  // The question form waits until the owner agrees again.
  await expect(ask.getByLabel("Your question")).toHaveCount(0);
  await ask.getByRole("link", { name: "Read and agree" }).click();
  await expect(page).toHaveURL(/\/consent\?next=%2Fcheck%2F/, {
    timeout: 20_000,
  });
  await page.getByLabel(/supports, but does not replace/).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel(/the questions I ask about my pet/).check();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(`/check/${check!.id}`, { timeout: 20_000 });
  await expect(ask.getByLabel("Your question")).toBeVisible();
});

test("an owner who already agreed goes straight on", async ({
  page,
  owner,
}) => {
  const petId = await addTestPet(owner);
  await page.goto(`/consent?next=/records?pet=${petId}`);
  await signIn(page, owner);
  await expect(page).toHaveURL(`/records?pet=${petId}`);
});
