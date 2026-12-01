import { expect, test, type Page } from "@playwright/test";

import { MOCK_IDS } from "../../src/lib/mock/ids";
import { createMockData } from "../../src/lib/mock";
import { MEDICINE_REPLY } from "../../src/lib/safety/answer-filter";
import { DISCLAIMER_EN } from "../../src/lib/safety/disclaimers";
import {
  addTestPet,
  adminClient,
  ownersConfigured,
  ownerTest,
  signIn,
  waitForHydration,
} from "./support";

const panel = (page: Page, name: string) =>
  page.locator("section", {
    has: page.getByRole("heading", { level: 2, name: `Ask about ${name}` }),
  });

async function type(page: Page, name: string, question: string) {
  const ask = panel(page, name);
  const button = ask.getByRole("button", { name: "Ask", exact: true });
  const field = ask.getByLabel("Your question");
  // Typed key by key: WebKit's iPhone emulation sets a filled textarea's
  // text without React's change event. On a slow dev server the panel may
  // also hydrate after the first keys, so it types again until React has it.
  await expect(async () => {
    await field.clear();
    await field.pressSequentially(question);
    await expect(button).toBeEnabled({ timeout: 1_000 });
  }).toPass({ timeout: 30_000 });
  await button.click();
}

test.describe("asking about a sample pet", () => {
  test("a suggested question gets a recorded answer with the disclaimer", async ({
    page,
  }) => {
    await page.goto("/recovery");
    await waitForHydration(page);
    const ask = panel(page, "Bantay");
    // No AI answer yet, so no disclaimer: the page's own carries it.
    await expect(ask.getByText(DISCLAIMER_EN)).toHaveCount(0);

    await ask
      .getByRole("button", { name: "Is Bantay getting better?" })
      .click();
    await expect(ask.getByText(/first check-in went better/)).toBeVisible({
      timeout: 15_000,
    });
    await expect(ask.getByText("See a vet if:")).toBeVisible();
    await expect(ask.getByText(DISCLAIMER_EN)).toBeVisible();
    // A suggestion goes once it's asked.
    await expect(
      ask.getByRole("button", { name: "Is Bantay getting better?" }),
    ).toHaveCount(0);

    // The demo keeps "Add to vet questions" on the page.
    const vet = ask.getByRole("button", { name: "Add to vet questions" });
    await vet.click();
    await expect(vet).toHaveAttribute("aria-pressed", "true");
    await expect(
      ask.getByText("In the demo, questions aren't saved."),
    ).toBeVisible();
  });

  test("a medicine question gets the app's own reply", async ({ page }) => {
    await page.goto(`/check/${MOCK_IDS.checks.mingmingSneeze}`);
    await waitForHydration(page);
    await type(page, "Mingming", "Anong gamot ang pwede kay Mingming?");
    await expect(panel(page, "Mingming").getByText(MEDICINE_REPLY)).toBeVisible(
      { timeout: 15_000 },
    );
  });

  test("an urgent sign goes straight to emergency mode", async ({ page }) => {
    // Typing key by key on WebKit, then the dev server's first compile of
    // emergency mode, can take longer than a test's usual 30 s.
    test.slow();
    await page.goto("/recovery");
    await waitForHydration(page);
    await type(page, "Bantay", "Hirap huminga si Bantay ngayon");
    // The rules answer it, with the still emergency card in the panel…
    await expect(
      panel(page, "Bantay").getByText(
        "This conversation stopped because of a sign that needs a vet now.",
      ),
    ).toBeVisible({ timeout: 15_000 });
    // …and the page moves to emergency mode on its own.
    await expect(page).toHaveURL(/\/check\/urgent\?.*flags=breathing/, {
      timeout: 45_000,
    });
    await expect(
      page.getByRole("heading", { level: 1, name: "Bantay needs a vet now" }),
    ).toBeVisible();
  });

  test("other typed questions point to the suggestions", async ({ page }) => {
    await page.goto("/recovery");
    await waitForHydration(page);
    await type(page, "Bantay", "Can he go swimming this weekend?");
    await expect(
      panel(page, "Bantay").getByText(
        /In the demo, Pawgaling answers the suggested questions/,
      ),
    ).toBeVisible({ timeout: 15_000 });
  });
});

test.describe("an owner's questions", () => {
  // Starts signed out, outside the demo, with a fresh owner.
  test.use({ storageState: { cookies: [], origins: [] } });
  test.skip(!ownersConfigured, "Needs the Supabase secret key in .env.local");

  ownerTest(
    "are saved with their answers and go on the vet summary",
    async ({ page, owner }) => {
      const admin = adminClient();
      const table = await admin.from("pet_questions").select("id").limit(1);
      test.skip(
        table.error !== null,
        "Needs the pet_questions migration pushed",
      );

      const petId = await addTestPet(owner);
      const sample = createMockData().checks.find(
        (check) => check.result?.urgency === "see_vet_soon",
      )!;
      const { data: check, error } = await admin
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
      await waitForHydration(page);
      // Mock mode answers with the recorded general answer.
      await panel(page, "Kape")
        .getByRole("button", { name: "What should I tell the vet?" })
        .click();
      const ask = panel(page, "Kape");
      await expect(
        ask.getByText(/This is a recorded sample answer/),
      ).toBeVisible({ timeout: 15_000 });
      const vet = ask.getByRole("button", { name: "Add to vet questions" });
      await vet.click();
      await expect(vet).toHaveAttribute("aria-pressed", "true");

      // Saved: it's still there after a reload, with the raw output kept.
      await page.reload();
      await expect(
        panel(page, "Kape").getByText("“What should I tell the vet?”"),
      ).toBeVisible();
      const { data: saved } = await admin
        .from("pet_questions")
        .select("kind, for_vet, raw_output")
        .eq("pet_id", petId)
        .single();
      expect(saved).toMatchObject({ kind: "answer", for_vet: true });
      expect(saved!.raw_output).toBeTruthy();

      // The vet summary lists it in the owner's words.
      await page.goto(`/summary/${petId}`);
      await expect(
        page.getByRole("heading", { name: "The owner's questions" }),
      ).toBeVisible();
      await expect(page.getByText("What should I tell the vet?")).toBeVisible();
    },
  );
});
