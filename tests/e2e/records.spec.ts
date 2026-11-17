import { expect, test } from "@playwright/test";

import {
  addTestPet,
  adminClient,
  ownersConfigured,
  ownerTest,
  signIn,
} from "./support";

test("the demo opens the record form but saves nothing", async ({ page }) => {
  await page.goto("/records");
  // Adding starts with a choice: scan the card or type it in.
  await page.getByRole("button", { name: "Add a record" }).click();
  await page.getByRole("link", { name: "Type it in" }).click();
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
  // The whole history row opens the editor.
  await page.goto("/records?view=history");
  await page
    .getByRole("link", { name: /^Anti-rabies/ })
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

  ownerTest("are added, edited and deleted", async ({ page, owner }) => {
    // A long flow against the real database, and Records now draws the 3D
    // entryway: on a laptop, WebKit draws WebGL in software, which slows
    // it past the default timeout.
    ownerTest.slow();
    const petId = await addTestPet(owner);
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
    await expect(page.getByText("Saved!")).toBeVisible();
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

    // Two reminders: a week before and on the day, at 9:00 AM Manila.
    await expect(
      page.getByText("Kape's Anti-rabies vaccine is due in a week"),
    ).toBeVisible();
    await expect(
      page.getByText("Kape's Anti-rabies vaccine is due today"),
    ).toBeVisible();
    const { data: reminders } = await admin
      .from("reminders")
      .select("health_record_id, kind, due_at, channels")
      .eq("owner_id", owner.id)
      .order("due_at");
    expect(reminders).toEqual([
      {
        health_record_id: saved![0].id,
        kind: "vaccine",
        due_at: "2027-03-07T01:00:00+00:00",
        channels: ["email"],
      },
      {
        health_record_id: saved![0].id,
        kind: "vaccine",
        due_at: "2027-03-14T01:00:00+00:00",
        channels: ["email"],
      },
    ]);

    await page.getByRole("link", { name: "History", exact: true }).click();
    await expect(
      page.getByText("Given Mar 14, 2026 · Next due Mar 14, 2027"),
    ).toBeVisible();
    await page.getByRole("link", { name: /^Anti-rabies/ }).click();
    await page.getByText("Deworming", { exact: true }).click();
    await page.getByLabel("Name on the card").fill("Deworming");
    await page.getByLabel(/^Next due/).fill("");
    await page.getByRole("button", { name: "Save" }).click();

    await expect(page).toHaveURL(`/records?pet=${petId}`);
    // No next due date any more, so no reminders.
    await expect(page.getByText("Nothing is due for Kape yet.")).toBeVisible();
    await page.getByRole("link", { name: "History", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Deworming" }),
    ).toBeVisible();
    await expect(
      page.getByText("Given Mar 14, 2026", { exact: true }),
    ).toBeVisible();

    await page.getByRole("link", { name: /^Deworming/ }).click();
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
