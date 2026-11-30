import { expect, test, type Page } from "@playwright/test";

import {
  addTestPet,
  adminClient,
  ownersConfigured,
  ownerTest,
  signIn,
} from "./support";

// A 1 × 1 PNG; the browser re-encodes it to JPEG before uploading. Mock
// mode reads the recorded card whatever the photo shows.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

async function readCard(page: Page) {
  await page.locator("#card-photo").setInputFiles({
    name: "card.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  await expect(page.getByRole("img", { name: /'s card$/ })).toBeVisible();
  await page.getByRole("button", { name: "Read the card" }).click();
  // The upload and mock mode's pause come first, so allow longer.
  await expect(
    page.getByRole("heading", { name: "Check what we read" }),
  ).toBeVisible({ timeout: 15_000 });
}

test("the demo reads the sample card and saves nothing", async ({ page }) => {
  await page.goto("/records");
  await page.getByRole("button", { name: "Add a record" }).click();
  await page.getByRole("link", { name: "Scan a card" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Scan a card" }),
  ).toBeVisible();
  await expect(page.getByText(/cover or crop out names/)).toBeVisible();
  // The demo has a made-up card to try, so no real card is needed.
  await page.getByRole("button", { name: "Use the sample card" }).click();
  await expect(page.getByRole("img", { name: /'s card$/ })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Use the sample card" }),
  ).toBeHidden();
  await page.getByRole("button", { name: "Read the card" }).click();
  await expect(
    page.getByRole("heading", { name: "Check what we read" }),
  ).toBeVisible({ timeout: 15_000 });

  const lines = page.getByRole("group", { name: /^Line \d$/ });
  await expect(lines).toHaveCount(3);
  await expect(lines.nth(0).getByLabel("Vaccine name")).toHaveValue(
    "5-in-1 (DHPPiL)",
  );
  await expect(lines.nth(2).getByLabel("Name on the card")).toHaveValue(
    "Deworming",
  );
  await expect(
    page.getByText(/Some of the card couldn't be read/),
  ).toBeVisible();

  await page.getByRole("button", { name: "Remove line 3" }).click();
  await expect(lines).toHaveCount(2);
  await page.getByRole("button", { name: "Save 2 records" }).click();
  await expect(page.getByText(/^This is the demo/)).toBeVisible();
});

test.describe("an owner's card scan", () => {
  // Starts signed out, outside the demo, with a fresh owner.
  test.use({ storageState: { cookies: [], origins: [] } });
  test.skip(!ownersConfigured, "Needs the Supabase secret key in .env.local");

  // The app deletes card photos itself; this only tidies up after a
  // failed run, since an owner with files left can't be deleted.
  ownerTest.afterEach(async ({ owner }) => {
    const storage = adminClient().storage.from("pet-media");
    const folder = `${owner.id}/cards`;
    const { data: files } = await storage.list(folder);
    if (files?.length) {
      await storage.remove(files.map((file) => `${folder}/${file.name}`));
    }
  });

  ownerTest(
    "saves the checked lines with the card, which goes with its last record",
    async ({ page, owner }) => {
      const petId = await addTestPet(owner);
      const admin = adminClient();
      const cards = async () =>
        (await admin.storage.from("pet-media").list(`${owner.id}/cards`))
          .data ?? [];

      await page.goto(`/records/scan?pet=${petId}`);
      await signIn(page, owner);
      await expect(page).toHaveURL(`/records/scan?pet=${petId}`);

      // A photo the owner moves on from doesn't stay in storage.
      await readCard(page);
      expect(await cards()).toHaveLength(1);
      await page.getByRole("button", { name: "Use another photo" }).click();
      await expect.poll(async () => (await cards()).length).toBe(0);

      await readCard(page);
      const deworming = page.getByRole("group", { name: "Line 3" });
      await deworming.getByLabel(/^Next due/).fill("2026-11-02");
      await page.getByRole("button", { name: "Save 3 records" }).click();
      await expect(page).toHaveURL(`/records?pet=${petId}`);
      await page.getByRole("link", { name: "History", exact: true }).click();
      await expect(
        page.getByText("Given Aug 2, 2026 · Next due Nov 2, 2026"),
      ).toBeVisible();

      const [card] = await cards();
      const path = `${owner.id}/cards/${card.name}`;
      const { data: saved } = await admin
        .from("health_records")
        .select("id, kind, name, source, source_image_path")
        .eq("owner_id", owner.id)
        .order("name");
      expect(saved).toEqual([
        expect.objectContaining({ kind: "vaccine", name: "5-in-1 (DHPPiL)" }),
        expect.objectContaining({ kind: "vaccine", name: "Anti-rabies" }),
        expect.objectContaining({ kind: "deworming", name: "Deworming" }),
      ]);
      for (const record of saved!) {
        expect(record).toMatchObject({
          source: "scan",
          source_image_path: path,
        });
      }

      // The card stays while any record from it is left.
      await admin
        .from("health_records")
        .delete()
        .in("id", [saved![0].id, saved![1].id]);
      await page.reload();
      await page.getByRole("link", { name: /^Deworming/ }).click();
      await page.getByRole("button", { name: "Delete record" }).click();
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "Delete" })
        .click();
      await expect(page).toHaveURL(`/records?pet=${petId}`);
      expect(await cards()).toEqual([]);
    },
  );
});
