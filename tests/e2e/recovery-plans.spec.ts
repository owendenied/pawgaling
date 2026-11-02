import { expect } from "@playwright/test";

import limp from "../../src/lib/ai/fixtures/triage/see-vet-soon-limp.json";
import { DISCLAIMERS } from "../../src/lib/safety/disclaimers";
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

// A check finalized the way the server does it, with the sample limp.
async function addFinishedCheck(ownerId: string, petId: string) {
  const { data, error } = await adminClient()
    .from("symptom_checks")
    .insert({
      owner_id: ownerId,
      pet_id: petId,
      description: "Paika-ika siya since kahapon.",
      body_region: "back_left_leg",
      person_bitten: false,
      status: "done",
      urgency: "see_vet_soon",
      finalized_at: new Date().toISOString(),
      result: {
        urgency: "see_vet_soon",
        redFlagMatches: [],
        ai: limp,
        model: "mock",
        promptVersion: "mock",
        disclaimer: DISCLAIMERS,
      },
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

test("an owner starts a recovery plan from a check's result", async ({
  page,
  owner,
}) => {
  const petId = await addTestPet(owner);
  const checkId = await addFinishedCheck(owner.id, petId);
  await page.goto(`/check/${checkId}`);
  await signIn(page, owner);
  await page.getByRole("link", { name: "Start a recovery plan" }).click();

  const title = page.getByLabel(/What's Kape recovering from/);
  await expect(title).toHaveValue("Back left leg");
  await title.fill("Limping, back left leg");
  await page.getByText("Twice a day", { exact: true }).click();
  await page.getByText("3 days", { exact: true }).click();
  // Twice a day for 3 days: 5 or 6 check-ins, depending on whether the
  // first morning is far enough away from now.
  const preview = page.getByText(/^\d+ check-ins\. The first is/);
  await expect(preview).toBeVisible();
  const scheduled = Number((await preview.textContent())!.split(" ")[0]);
  expect(scheduled).toBeGreaterThanOrEqual(5);
  expect(scheduled).toBeLessThanOrEqual(6);
  await page.getByRole("button", { name: "Start the plan" }).click();

  await expect(page).toHaveURL(`/recovery?pet=${petId}`, { timeout: 20_000 });
  await expect(
    page.getByRole("heading", { level: 1, name: "Pagaling ka, Kape!" }),
  ).toBeVisible();
  await expect(
    page.getByText("Not putting any weight on the leg at all"),
  ).toBeVisible();
  await expect(page.getByText(/^Next check-in:/)).toBeVisible();

  const admin = adminClient();
  const { data: plan } = await admin
    .from("recovery_plans")
    .select("id, title, urgency, status, source_check_id, watch_for")
    .eq("pet_id", petId)
    .single();
  expect(plan).toMatchObject({
    title: "Limping, back left leg",
    urgency: "see_vet_soon",
    status: "active",
    source_check_id: checkId,
    watch_for: limp.watchFor,
  });
  const { data: checkIns } = await admin
    .from("check_ins")
    .select("id")
    .eq("plan_id", plan!.id)
    .order("due_at");
  expect(checkIns).toHaveLength(scheduled);
  // Each check-in gets its own reminder.
  const { data: reminders } = await admin
    .from("reminders")
    .select("kind, check_in_id")
    .eq("pet_id", petId);
  expect(reminders).toHaveLength(scheduled);
  expect(new Set(reminders!.map((reminder) => reminder.kind))).toEqual(
    new Set(["check_in"]),
  );

  // One active plan per pet.
  await page.goto(`/recovery/new?check=${checkId}`);
  await expect(
    page.getByText(/Kape already has a recovery plan/),
  ).toBeVisible();

  // The first check-in, answered early: its reminder is no longer needed.
  await page.goto(`/recovery/check-in?pet=${petId}`);
  await page.getByLabel("None of these").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByText("Better", { exact: true }).click();
  await page.getByText("Normal", { exact: true }).first().click();
  await page.getByText("Normal", { exact: true }).last().click();
  await page.getByText("No", { exact: true }).click();
  await page.getByLabel(/Anything else/).fill("Mas magaan na ang lakad niya.");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Skip the clip" }).click();
  await expect(page.getByText(/^Check-in saved\./)).toBeVisible({
    timeout: 20_000,
  });

  const { data: answered } = await admin
    .from("check_ins")
    .select("id, answers, notes")
    .eq("plan_id", plan!.id)
    .not("completed_at", "is", null);
  expect(answered).toEqual([
    {
      id: checkIns![0].id,
      answers: {
        trend: "better",
        eating: "normal",
        energy: "normal",
        watchSeen: false,
      },
      notes: "Mas magaan na ang lakad niya.",
    },
  ]);
  const { data: left } = await admin
    .from("reminders")
    .select("check_in_id")
    .eq("pet_id", petId);
  expect(left).toHaveLength(scheduled - 1);
  expect(left!.map((reminder) => reminder.check_in_id)).not.toContain(
    checkIns![0].id,
  );
});

test("an urgent sign at a check-in opens emergency mode", async ({
  page,
  owner,
}) => {
  const petId = await addTestPet(owner);
  const admin = adminClient();
  const { data: plan } = await admin
    .from("recovery_plans")
    .insert({
      owner_id: owner.id,
      pet_id: petId,
      title: "Limping, back left leg",
      urgency: "see_vet_soon",
      watch_for: limp.watchFor,
    })
    .select("id")
    .single();
  const { data: checkIn } = await admin
    .from("check_ins")
    .insert({
      owner_id: owner.id,
      plan_id: plan!.id,
      due_at: new Date(Date.now() + 3_600_000).toISOString(),
    })
    .select("id")
    .single();

  await page.goto(`/recovery/check-in?pet=${petId}`);
  await signIn(page, owner);
  await page.getByLabel(/Collapsed, fainted/).check();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/check\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  await expect(
    page.getByRole("heading", { level: 1, name: "Kape needs a vet now" }),
  ).toBeVisible();
  const { data: check } = await admin
    .from("symptom_checks")
    .select("urgency, answers")
    .eq("id", page.url().split("/").at(-1)!)
    .single();
  expect(check).toMatchObject({
    urgency: "go_now",
    answers: { collapse: true },
  });
  // The scheduled check-in is still there to do later.
  const { data: still } = await admin
    .from("check_ins")
    .select("completed_at")
    .eq("id", checkIn!.id)
    .single();
  expect(still).toEqual({ completed_at: null });
});
