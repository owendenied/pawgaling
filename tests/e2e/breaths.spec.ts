import { expect, test, type Page } from "@playwright/test";

import { MOCK_IDS } from "../../src/lib/mock/ids";

// The count runs for 30 seconds; Playwright's clock skips them.
async function count(
  page: Page,
  context: "Asleep" | "Resting" | "Awake",
  taps: number,
) {
  await page.clock.install();
  await page.goto(`/records/breaths?pet=${MOCK_IDS.pets.bantay}`);
  await page.getByRole("button", { name: "No, count breaths" }).click();
  await page.getByText(context, { exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  const tap = page.getByRole("button", { name: /^Breath/ });
  for (let i = 0; i < taps; i += 1) await tap.click();
  await page.clock.fastForward("00:31");
}

test("a sleeping count over a cited rule's line says to see a vet soon", async ({
  page,
}) => {
  await count(page, "Asleep", 17);
  await expect(
    page.getByRole("heading", {
      name: "Recorded: 34 breaths a minute while asleep.",
    }),
  ).toBeVisible();
  await expect(page.getByText("See a vet within 24–48 hours")).toBeVisible();
  await expect(
    page.getByText(/faster breathing while asleep than healthy adult dogs/),
  ).toBeVisible();
  // The danger signs stay in view whatever the count.
  await expect(page.getByText("Go to a vet now if:")).toBeVisible();
  await expect(
    page.getByText("In the demo, counts aren't saved."),
  ).toBeVisible();
});

test("a count under the line is recorded, never called normal", async ({
  page,
}) => {
  await count(page, "Asleep", 10);
  const result = page.locator("section", {
    has: page.getByRole("heading", {
      name: "Recorded: 20 breaths a minute while asleep.",
    }),
  });
  await expect(result).toBeVisible();
  await expect(page.getByText("See a vet within 24–48 hours")).toHaveCount(0);
  await expect(
    result.getByText(/\b(normal|fine|healthy range)\b/i),
  ).toHaveCount(0);
  await expect(result.getByText("Go to a vet now if:")).toBeVisible();
});

test("a count while resting is kept but not compared", async ({ page }) => {
  await count(page, "Resting", 20);
  await expect(
    page.getByRole("heading", {
      name: "Recorded: 40 breaths a minute while resting.",
    }),
  ).toBeVisible();
  await expect(page.getByText("See a vet within 24–48 hours")).toHaveCount(0);
  await expect(
    page.getByText(/Only counts taken while Bantay sleeps are compared/),
  ).toBeVisible();
});

test("the danger signs come first and go straight to emergency mode", async ({
  page,
}) => {
  await page.goto(`/records/breaths?pet=${MOCK_IDS.pets.bantay}`);
  // The first screen can sit behind the loading skeleton for a while on a
  // slow dev server, as the clicks in the other tests allow for.
  await expect(
    page.getByRole("heading", {
      name: "First: is Bantay breathing like this?",
    }),
  ).toBeVisible({ timeout: 20_000 });
  await page.getByRole("link", { name: "Yes" }).click();
  await expect(page).toHaveURL(/\/check\/urgent\?.*flags=breathing/, {
    timeout: 20_000,
  });
  await expect(
    page.getByRole("link", { name: /Go to a vet now/ }),
  ).toBeVisible();
});
