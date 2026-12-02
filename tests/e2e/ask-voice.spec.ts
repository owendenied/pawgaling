import { expect, test } from "@playwright/test";

import { createMockData } from "../../src/lib/mock";
import {
  addTestPet,
  adminClient,
  ownersConfigured,
  ownerTest,
  signIn,
  waitForHydration,
} from "./support";

// A voice question needs a microphone, and only Chromium can stand in a
// fake one (see voice-note.spec.ts).
test.skip(({ browserName }) => browserName !== "chromium");
test.use({
  storageState: { cookies: [], origins: [] },
  permissions: ["microphone"],
  launchOptions: [
    async ({ browserName }, use) =>
      use(
        browserName === "chromium"
          ? {
              args: [
                "--use-fake-device-for-media-stream",
                "--use-fake-ui-for-media-stream",
              ],
            }
          : {},
      ),
    { scope: "worker" },
  ],
});
test.skip(!ownersConfigured, "Needs the Supabase secret key in .env.local");

ownerTest(
  "a voice question is answered, saved as words, and its recording deleted",
  async ({ page, owner }) => {
    // Signing in, recording, uploading and answering take about 20 s on a
    // warm dev server; the first test of a cold run also compiles the
    // check page, the upload and the action, past the usual 30 s.
    test.slow();
    const admin = adminClient();
    const table = await admin.from("pet_questions").select("id").limit(1);
    test.skip(table.error !== null, "Needs the pet_questions migration pushed");

    const petId = await addTestPet(owner);
    const sample = createMockData().checks.find(
      (check) => check.result?.urgency === "see_vet_soon",
    )!;
    const { data: check } = await admin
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

    await page.goto(`/check/${check!.id}`);
    await signIn(page, owner);
    await waitForHydration(page);
    const ask = page.locator("section", {
      has: page.getByRole("heading", { level: 2, name: "Ask about Kape" }),
    });
    await ask.getByRole("button", { name: "Say it instead" }).click();
    await expect(
      ask.getByText("Listening… up to half a minute."),
    ).toBeVisible();
    await page.waitForTimeout(1_500);
    await ask.getByRole("button", { name: "Stop and send" }).click();

    // Mock mode answers with the recorded voice answer and its transcript.
    await expect(
      ask.getByText(/recorded sample answer to a voice question/),
    ).toBeVisible({ timeout: 20_000 });
    await expect(ask.getByText("“Okay lang ba siya ngayon?”")).toBeVisible();

    // Only the words are kept: the recording is gone from storage.
    const { data: files } = await admin.storage
      .from("pet-media")
      .list(`${owner.id}/checks`);
    expect(files ?? []).toEqual([]);
    const { data: saved } = await admin
      .from("pet_questions")
      .select("question, kind")
      .eq("pet_id", petId)
      .single();
    expect(saved).toEqual({
      question: "Okay lang ba siya ngayon?",
      kind: "answer",
    });
  },
);
