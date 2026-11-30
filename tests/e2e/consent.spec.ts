import { expect } from "@playwright/test";

import { CONSENT_VERSION } from "../../src/lib/consent";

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

test("an owner who already agreed goes straight on", async ({
  page,
  owner,
}) => {
  const petId = await addTestPet(owner);
  await page.goto(`/consent?next=/records?pet=${petId}`);
  await signIn(page, owner);
  await expect(page).toHaveURL(`/records?pet=${petId}`);
});
