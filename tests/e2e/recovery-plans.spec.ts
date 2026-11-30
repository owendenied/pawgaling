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
  // A whole plan, every check-in answer and the comparison: more than
  // the default budget on a dev server that compiles pages on demand.
  test.slow();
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
  await expect(
    page.getByRole("heading", { level: 2, name: /check-in$/ }),
  ).toBeVisible();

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

  // The first check-in, once it's open (scheduled check-ins stay locked
  // until their time, so the test makes it due now): once answered, its
  // reminder is no longer needed.
  await admin
    .from("check_ins")
    .update({ due_at: new Date(Date.now() - 60_000).toISOString() })
    .eq("id", checkIns![0].id);
  await page.goto(`/recovery/check-in?pet=${petId}`);
  // One question a screen, each answered with an option card.
  // Each answer waits for its own question: the step before slides out
  // first, and eating and energy both have a "Normal" answer.
  const next = async (question: RegExp) => {
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: question }),
    ).toBeVisible();
  };
  await page.getByLabel("None of these", { exact: true }).check();
  await next(/Compared with the last check-in/);
  await page.getByLabel("Better", { exact: true }).check();
  await next(/How is Kape eating/);
  await page.getByLabel("Normal", { exact: true }).check();
  await next(/energy/);
  await page.getByLabel("Normal", { exact: true }).check();
  await next(/noticed any of these/);
  await page.getByLabel("No", { exact: true }).check();
  await page.getByLabel(/Anything else/).fill("Mas magaan na ang lakad niya.");
  await next(/clip or photo/);
  await page.getByRole("button", { name: "Skip", exact: true }).click();

  // The comparison runs (mock mode: the sample limp getting better), is
  // finalized and shown on the check-in's page.
  await expect(page).toHaveURL(/\/recovery\/check-in\/[0-9a-f-]{36}$/, {
    timeout: 30_000,
  });
  await expect(
    page.getByText(/putting more weight on his back left leg/),
  ).toBeVisible();
  await expect(
    page.getByText(/This result was generated by AI and is not a diagnosis/),
  ).toBeVisible();

  const { data: answered } = await admin
    .from("check_ins")
    .select("id, answers, notes, urgency, result")
    .eq("plan_id", plan!.id)
    .not("completed_at", "is", null);
  expect(answered).toMatchObject([
    {
      id: checkIns![0].id,
      answers: {
        trend: "better",
        eating: "normal",
        energy: "normal",
        watchSeen: false,
      },
      notes: "Mas magaan na ang lakad niya.",
      urgency: "monitor",
      result: { model: "mock", redFlagMatches: [], ai: { trend: "better" } },
    },
  ]);
  // Better brings the plan down from "See a vet within 24-48 hours".
  const { data: after } = await admin
    .from("recovery_plans")
    .select("urgency")
    .eq("id", plan!.id)
    .single();
  expect(after).toEqual({ urgency: "monitor" });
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
      // Open already: scheduled check-ins stay locked until their time.
      due_at: new Date(Date.now() - 3_600_000).toISOString(),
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

test("an owner adds a medicine and marks its doses", async ({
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

  await page.goto(`/recovery?pet=${petId}`);
  await signIn(page, owner);
  await page.getByRole("link", { name: "Add a medicine" }).click();
  await page.getByLabel("Medicine name").fill("Prescribed medicine");
  await page
    .getByLabel(/Instructions, as written/)
    .fill("As written on the vet's label");
  await page.getByRole("button", { name: "Add another time" }).click();
  await page.getByRole("button", { name: "Add the medicine" }).click();

  await expect(page).toHaveURL(`/recovery?pet=${petId}`, { timeout: 20_000 });
  // Its name heads the week grid's rows and the medicine itself.
  await expect(page.getByText("Prescribed medicine").first()).toBeVisible();
  const { data: medicine } = await admin
    .from("medications")
    .select("id, dose_times, end_on")
    .eq("plan_id", plan!.id)
    .single();
  expect(medicine).toMatchObject({
    dose_times: ["08:00", "20:00"],
    end_on: null,
  });
  // Each upcoming dose gets a reminder, for up to two weeks.
  const { data: reminders } = await admin
    .from("reminders")
    .select("kind")
    .eq("medication_id", medicine!.id);
  expect(reminders!.length).toBeGreaterThanOrEqual(26);
  expect(reminders!.length).toBeLessThanOrEqual(28);

  // Today's first circle in the week grid marks the dose, and undoes it.
  await page
    .getByRole("button", { name: /^Mark as given: / })
    .first()
    .click();
  const given = page.getByRole("button", { name: /^Given: .* Undo$/ });
  await expect(given).toBeVisible();
  const logs = () =>
    admin.from("dose_logs").select("id").eq("medication_id", medicine!.id);
  expect((await logs()).data).toHaveLength(1);
  await given.click();
  await expect(given).toBeHidden();
  expect((await logs()).data).toHaveLength(0);
});

test("an owner finishes a plan and celebrates", async ({ page, owner }) => {
  const petId = await addTestPet(owner);
  const admin = adminClient();
  const { data: plan } = await admin
    .from("recovery_plans")
    .insert({
      owner_id: owner.id,
      pet_id: petId,
      title: "Limping, back left leg",
      urgency: "monitor",
      watch_for: limp.watchFor,
    })
    .select("id")
    .single();
  await admin.from("check_ins").insert({
    owner_id: owner.id,
    plan_id: plan!.id,
    due_at: new Date(Date.now() + 86_400_000).toISOString(),
  });

  await page.goto(`/recovery?pet=${petId}`);
  await signIn(page, owner);
  await page
    .getByRole("button", { name: "All better: mark the recovery as done" })
    .click();
  await page.getByRole("button", { name: "Yes, all better" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Galing!" }),
  ).toBeVisible({ timeout: 20_000 });

  // Mock mode: the recorded recap, saved through finalizeRecap.
  await expect(
    page.getByText("Bantay is back on all four paws!"),
  ).toBeVisible();
  const { data: ended } = await admin
    .from("recovery_plans")
    .select("status, ended_on, recap")
    .eq("id", plan!.id)
    .single();
  expect(ended?.status).toBe("recovered");
  expect(ended?.ended_on).not.toBeNull();
  expect(ended?.recap).toMatchObject({ model: "mock" });
  // The check-in still to come went with the plan.
  const { data: left } = await admin
    .from("check_ins")
    .select("id")
    .eq("plan_id", plan!.id);
  expect(left).toEqual([]);

  await page.getByRole("link", { name: "See Kape's journal" }).click();
  await expect(page.getByText("Galing! All better")).toBeVisible();
});
