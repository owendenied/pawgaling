import { expect } from "@playwright/test";

import better from "../../src/lib/ai/fixtures/follow-up/better.json";
import { DISCLAIMERS } from "../../src/lib/safety/disclaimers";

import {
  addTestPet,
  adminClient,
  ownersConfigured,
  ownerTest as test,
  signIn,
  type TestOwner,
} from "./support";

// Starts signed out, outside the demo, with a fresh owner.
test.use({ storageState: { cookies: [], origins: [] } });
test.skip(!ownersConfigured, "Needs the Supabase secret key in .env.local");

// A 1 × 1 PNG; storage checks only the declared type.
const IMAGE = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

/** Saves a file straight into storage and returns its path. */
async function upload(path: string): Promise<string> {
  const { error } = await adminClient()
    .storage.from("pet-media")
    .upload(path, IMAGE, { contentType: "image/jpeg" });
  if (error) throw error;
  return path;
}

/** A pet with a saved photo and one check with a photo, like a real owner's. */
async function petWithFiles(owner: TestOwner) {
  const admin = adminClient();
  const petId = await addTestPet(owner);
  const photo = await upload(`${owner.id}/photos/${crypto.randomUUID()}.jpg`);
  const shot = await upload(`${owner.id}/checks/${crypto.randomUUID()}.jpg`);
  await admin.from("pets").update({ photo_path: photo }).eq("id", petId);
  const { data: check, error } = await admin
    .from("symptom_checks")
    .insert({
      owner_id: owner.id,
      pet_id: petId,
      description: "Limping",
      person_bitten: false,
    })
    .select("id")
    .single();
  if (error) throw error;
  const media = await admin.from("check_media").insert({
    owner_id: owner.id,
    check_id: check.id,
    kind: "photo",
    path: shot,
  });
  if (media.error) throw media.error;
  return { petId, files: [photo, shot] };
}

/** Which of these files are still in storage. */
async function stillStored(paths: readonly string[]): Promise<string[]> {
  const admin = adminClient();
  const left: string[] = [];
  for (const path of paths) {
    const folder = path.slice(0, path.lastIndexOf("/"));
    const name = path.slice(path.lastIndexOf("/") + 1);
    const { data } = await admin.storage
      .from("pet-media")
      .list(folder, { search: name });
    if (data?.some((file) => file.name === name)) left.push(path);
  }
  return left;
}

test("deleting a pet's photo removes the file and keeps the avatar", async ({
  page,
  owner,
}) => {
  const { petId, files } = await petWithFiles(owner);
  await page.goto(`/settings/pets/${petId}/avatar`);
  await signIn(page, owner);

  await page.getByRole("button", { name: "Delete photo" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("Delete Kape’s photo?");
  await dialog.getByRole("button", { name: "Delete photo" }).click();

  // The dialog closes once the delete is done. Wait for that first: while
  // it's open, the page behind it is hidden from role queries anyway.
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("heading", { name: /avatar/ })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Suggest from saved photo" }),
  ).toBeHidden();
  const { data: pet } = await adminClient()
    .from("pets")
    .select("photo_path, traits")
    .eq("id", petId)
    .single();
  expect(pet?.photo_path).toBeNull();
  expect(pet?.traits).toBeTruthy();
  expect(await stillStored(files)).toEqual([files[1]]);
});

test("deleting a pet removes its photo and check files", async ({
  page,
  owner,
}) => {
  const { files } = await petWithFiles(owner);
  await page.goto("/settings");
  await signIn(page, owner);

  await page.getByRole("button", { name: "Delete Kape" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete Kape" })
    .click();

  await expect(page).toHaveURL("/onboarding");
  expect(await stillStored(files)).toEqual([]);
});

test("deleting the account removes every file and the account", async ({
  page,
  owner,
}) => {
  const { files } = await petWithFiles(owner);
  await page.goto("/settings");
  await signIn(page, owner);

  await page.getByRole("button", { name: "Delete account" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("can't be undone");
  await dialog.getByRole("button", { name: "Delete my account" }).click();

  await expect(page).toHaveURL("/");
  expect(await stillStored(files)).toEqual([]);
  const { data } = await adminClient().auth.admin.getUserById(owner.id);
  expect(data.user).toBeNull();
  // Signed out: the app sends them to sign in.
  await page.goto("/home");
  await expect(page).toHaveURL(/\/sign-in/);
});

/** A finished check-in with a photo, compared the way the server does it. */
async function checkInWithPhoto(owner: TestOwner) {
  const admin = adminClient();
  const petId = await addTestPet(owner);
  const { data: plan, error: planError } = await admin
    .from("recovery_plans")
    .insert({
      owner_id: owner.id,
      pet_id: petId,
      title: "Limping, back left leg",
      urgency: "see_vet_soon",
      watch_for: better.watchFor,
      started_on: new Date().toISOString().slice(0, 10),
    })
    .select("id")
    .single();
  if (planError) throw planError;
  const { data: checkIn, error } = await admin
    .from("check_ins")
    .insert({
      owner_id: owner.id,
      plan_id: plan.id,
      due_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      completed_at: new Date().toISOString(),
      answers: {
        trend: "better",
        eating: "normal",
        energy: "normal",
        watchSeen: false,
      },
      urgency: "monitor",
      finalized_at: new Date().toISOString(),
      result: {
        urgency: "monitor",
        redFlagMatches: [],
        ai: better,
        model: "mock",
        promptVersion: "mock",
        disclaimer: DISCLAIMERS,
      },
    })
    .select("id")
    .single();
  if (error) throw error;
  const shot = await upload(`${owner.id}/checks/${crypto.randomUUID()}.jpg`);
  const media = await admin.from("check_in_media").insert({
    owner_id: owner.id,
    check_in_id: checkIn.id,
    kind: "photo",
    path: shot,
  });
  if (media.error) throw media.error;
  return { checkInId: checkIn.id, shot };
}

test("deleting a check-in's photo removes the file and keeps the result", async ({
  page,
  owner,
}) => {
  const { checkInId, shot } = await checkInWithPhoto(owner);
  await page.goto(`/recovery/check-in/${checkInId}`);
  await signIn(page, owner);

  await expect(
    page.getByRole("heading", { level: 2, name: "What you sent" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Delete photo" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("Delete this photo?");
  await dialog.getByRole("button", { name: "Delete photo" }).click();
  await expect(dialog).toBeHidden();

  // The result stays; only the file and its row are gone.
  await expect(
    page.getByRole("heading", { level: 2, name: "What you sent" }),
  ).toBeHidden();
  await expect(page.getByText(better.summary)).toBeVisible();
  const { data: rows } = await adminClient()
    .from("check_in_media")
    .select("id")
    .eq("check_in_id", checkInId);
  expect(rows).toEqual([]);
  expect(await stillStored([shot])).toEqual([]);
});
