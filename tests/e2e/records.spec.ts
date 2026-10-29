import { expect, test } from "@playwright/test";

import {
  adminClient,
  ownersConfigured,
  ownerTest,
  signIn,
  type TestOwner,
} from "./support";

test("the demo opens the record form but saves nothing", async ({ page }) => {
  await page.goto("/records");
  await page.getByRole("link", { name: "Add a record" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Add a record" }),
  ).toBeVisible();

  await page.getByText("Vaccine", { exact: true }).click();
  await page.getByLabel("Vaccine name").fill("Anti-rabies");
  await page.getByLabel("Date given").fill("2026-03-14");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/^This is the demo/)).toBeVisible();
});

test("a demo record opens for editing, without a delete", async ({ page }) => {
  await page.goto("/records");
  await page
    .getByRole("link", { name: /^Edit Anti-rabies, given/ })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Edit record" }),
  ).toBeVisible();
  await expect(page.getByLabel("Vaccine name")).toHaveValue("Anti-rabies");
  await expect(
    page.getByRole("button", { name: "Delete record" }),
  ).not.toBeAttached();
});

test.describe("an owner's records", () => {
  // Starts signed out, outside the demo, with a fresh owner.
  test.use({ storageState: { cookies: [], origins: [] } });
  test.skip(!ownersConfigured, "Needs the Supabase secret key in .env.local");

  async function addPet(owner: TestOwner): Promise<string> {
    const { data, error } = await adminClient()
      .from("pets")
      .insert({
        owner_id: owner.id,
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
    if (error) throw error;
    return data.id;
  }

  ownerTest("are added, edited and deleted", async ({ page, owner }) => {
    const petId = await addPet(owner);
    const admin = adminClient();
    await page.goto(`/records/new?pet=${petId}&kind=vaccine`);
    await signIn(page, owner);
    await expect(page).toHaveURL(`/records/new?pet=${petId}&kind=vaccine`);

    // The kind comes from the link; the rest is typed.
    await page.getByLabel("Vaccine name").fill("Anti-rabies");
    await page.getByLabel("Date given").fill("2026-03-14");
    await page.getByLabel(/^Next due/).fill("2027-03-14");
    await page.getByRole("button", { name: "Save" }).click();

    await expect(page).toHaveURL(`/records?pet=${petId}`);
    await expect(
      page.getByText("Given Mar 14, 2026 · Next due Mar 14, 2027"),
    ).toBeVisible();
    const { data: saved } = await admin
      .from("health_records")
      .select("*")
      .eq("owner_id", owner.id);
    expect(saved).toHaveLength(1);
    expect(saved![0]).toMatchObject({
      pet_id: petId,
      kind: "vaccine",
      name: "Anti-rabies",
      given_on: "2026-03-14",
      next_due_on: "2027-03-14",
      source: "manual",
    });

    await page.getByRole("link", { name: /^Edit Anti-rabies/ }).click();
    await page.getByText("Deworming", { exact: true }).click();
    await page.getByLabel("Name on the card").fill("Deworming");
    await page.getByLabel(/^Next due/).fill("");
    await page.getByRole("button", { name: "Save" }).click();

    await expect(page).toHaveURL(`/records?pet=${petId}`);
    await expect(
      page.getByRole("heading", { name: "Deworming" }),
    ).toBeVisible();
    await expect(
      page.getByText("Given Mar 14, 2026", { exact: true }),
    ).toBeVisible();

    await page.getByRole("link", { name: /^Edit Deworming/ }).click();
    await page.getByRole("button", { name: "Delete record" }).click();
    const dialog = page.getByRole("alertdialog", {
      name: "Delete this record?",
    });
    await dialog.getByRole("button", { name: "Keep it" }).click();
    await expect(dialog).not.toBeVisible();
    await page.getByRole("button", { name: "Delete record" }).click();
    await dialog.getByRole("button", { name: "Delete" }).click();

    await expect(page).toHaveURL(`/records?pet=${petId}`);
    await expect(page.getByText(/^No records yet/)).toBeVisible();
    const { data: left } = await admin
      .from("health_records")
      .select("id")
      .eq("owner_id", owner.id);
    expect(left).toEqual([]);
  });
});
