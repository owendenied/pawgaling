import {
  expect as baseExpect,
  test,
  type BrowserContext,
  type Page,
} from "@playwright/test";

import { LOOK_COOKIE } from "../../src/lib/design/look";
import { MOCK_IDS } from "../../src/lib/mock/ids";
import { DISCLAIMER_EN } from "../../src/lib/safety/disclaimers";
import { waitForHydration } from "./support";

// WebKit on the development server takes about 6 s to change pages, past
// the usual 5 s, so this spec gives each screen longer to arrive.
const expect = baseExpect.configure({ timeout: 15_000 });

const BANTAY = MOCK_IDS.pets.bantay;
const MINGMING = MOCK_IDS.pets.mingming;

/**
 * Puts the browser in the new look, as visiting `/look/lambing` does,
 * and hides Next.js's development indicator, which sits over the dock's
 * corner on phones and would take a tap meant for it.
 */
async function wearNewLook(context: BrowserContext) {
  await context.addInitScript(() => {
    addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = "nextjs-portal { display: none !important; }";
      document.head.append(style);
    });
  });
  await context.addCookies([
    {
      name: LOOK_COOKIE,
      value: "lambing",
      domain: "localhost",
      path: "/",
      sameSite: "Lax",
    },
  ]);
}

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    // A missing page answers with a 404, which the browser logs.
    if (message.type() === "error" && !/status of 404/.test(message.text()))
      errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

test("the look switch turns the new look on and off", async ({ page }) => {
  await page.goto("/look/lambing");
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.locator('[data-look="lambing"]')).toBeVisible();
  await expect(heading(page, "Bantay")).toBeVisible();

  await page.goto("/look/classic");
  await expect(heading(page, "Bantay's room")).toBeVisible();
  await expect(page.locator('[data-look="lambing"]')).toHaveCount(0);
});

test.describe("in the new look", () => {
  test.beforeEach(async ({ context }) => {
    await wearNewLook(context);
  });

  test("the dock reaches every place, with the pet on the stage", async ({
    page,
  }) => {
    // Five screens in a row: on the development server WebKit needs
    // longer than one test usually gets.
    test.slow();
    const errors = collectErrors(page);
    await page.goto("/home");
    await waitForHydration(page);
    await expect(heading(page, "Bantay")).toBeVisible();
    await expect(
      page.getByRole("img", { name: /^Bantay, / }).first(),
    ).toBeVisible();

    const dock = page.getByRole("navigation", { name: "Main" });
    for (const { tab, name, title } of [
      { tab: "Story", name: "Bantay's story", title: "Health Journal" },
      { tab: "Records", name: "Records", title: "Records" },
      { tab: "Today", name: "Bantay", title: "Home" },
    ]) {
      const link = dock.getByRole("link", { name: tab, exact: true });
      await link.click();
      await expect(heading(page, name)).toBeVisible();
      await expect(page).toHaveTitle(`${title} · Pawgaling`);
      await expect(link).toHaveAttribute("aria-current", "page");
    }

    await page.getByRole("link", { name: "Account and settings" }).click();
    await expect(heading(page, "Settings")).toBeVisible();

    // A recovery counts as Today: the plan is part of the pet's day.
    await page.goto("/recovery");
    await expect(heading(page, "Pagaling ka, Bantay!")).toBeVisible();
    await expect(
      dock.getByRole("link", { name: "Today", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    expect(errors).toEqual([]);
  });

  test("switching pets keeps the place and moves Check to that pet", async ({
    page,
  }) => {
    await page.goto(`/records?pet=${BANTAY}`);
    await waitForHydration(page);
    await expect(heading(page, "Records")).toBeVisible();

    await page
      .getByRole("navigation", { name: "Your pets" })
      .getByRole("link", { name: "Show Mingming" })
      .click();
    await expect(page).toHaveURL(new RegExp(`/records\\?pet=${MINGMING}`));
    await expect(heading(page, "Records")).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Main" })
        .getByRole("link", { name: /^Check/ }),
    ).toHaveAttribute("href", `/check?pet=${MINGMING}`);
  });

  test("a check result is calm, with its urgency and the disclaimer", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.goto(`/check/${MOCK_IDS.checks.bantayLimp}`);
    await expect(heading(page, "Bantay's check")).toBeVisible();
    await expect(page.locator('[data-mood="results"]').first()).toBeVisible();
    // Urgency is never colour alone: the exact label is there in words.
    await expect(
      page.getByText("See a vet within 24–48 hours").first(),
    ).toBeVisible();
    await expect(page.getByText(DISCLAIMER_EN)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a check-in result carries the disclaimer", async ({ page }) => {
    await page.goto(`/recovery/check-in/${MOCK_IDS.checkIns.first}`);
    await expect(heading(page, "Bantay's check-in")).toBeVisible();
    await expect(page.getByText(DISCLAIMER_EN)).toBeVisible();
  });

  test("an emergency hides the pet, every pet face and the dock", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.goto(`/check/urgent?pet=${BANTAY}&flags=poisoning`);
    await waitForHydration(page);
    await expect(page.locator('[data-mood="emergency"]')).toBeVisible();
    await expect(heading(page, "Bantay needs a vet now")).toBeVisible();

    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(
      page.locator("[data-renderer]").filter({ visible: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("navigation", { name: "Your pets" }),
    ).toBeHidden();
    await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
    await expect(
      page.getByRole("link", { name: /Go to a vet now/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /vet summary/i }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  // Every guided task takes the screen beside the pet, with its own
  // header in place of the dock.
  for (const { path, name } of [
    { path: `/check?pet=${BANTAY}`, name: "Any urgent signs?" },
    { path: "/recovery/check-in", name: "Any urgent signs?" },
    { path: `/records/new?pet=${BANTAY}`, name: "Add a record" },
    {
      path: `/records/${MOCK_IDS.records.bantayFiveInOne}/edit`,
      name: "Edit record",
    },
    { path: `/records/scan?pet=${BANTAY}`, name: "Scan a card" },
    { path: `/records/breaths?pet=${BANTAY}`, name: "Count Bantay's breaths" },
    { path: `/summary/${BANTAY}`, name: "Vet summary: Bantay" },
    { path: `/settings/pets/${BANTAY}/details`, name: "Edit details" },
    { path: `/settings/pets/${BANTAY}/avatar`, name: "Bantay’s look" },
  ]) {
    test(`${path} opens as a flow`, async ({ page }) => {
      const errors = collectErrors(page);
      await page.goto(path);
      await expect(heading(page, name)).toBeVisible();
      await expect(page.locator("[data-flow-shell]")).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
      expect(errors).toEqual([]);
    });
  }

  test("the breath count asks the danger signs first and never says normal", async ({
    page,
  }) => {
    // The count runs for 30 seconds; Playwright's clock skips them.
    await page.clock.install();
    await page.goto(`/records/breaths?pet=${BANTAY}`);
    await waitForHydration(page);
    await expect(
      page.getByRole("link", { name: "Yes, Bantay is" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "No, count breaths" }).click();

    // Nothing counts until the owner says what Bantay is doing.
    await expect(
      page.getByRole("button", { name: "First, say what Bantay is doing" }),
    ).toBeDisabled();
    await page.getByText("Asleep", { exact: true }).click();
    const tap = page.getByRole("button", { name: /^Breath/ });
    for (let i = 0; i < 10; i += 1) await tap.click();
    await page.clock.fastForward("00:31");

    await expect(heading(page, "20 breaths a minute")).toBeVisible();
    await expect(page.getByText("See a vet within 24–48 hours")).toHaveCount(0);
    await expect(
      page.getByText(/\b(normal|fine|healthy range)\b/i),
    ).toHaveCount(0);
    await expect(page.getByText("Go to a vet now if:")).toBeVisible();
  });

  test("a danger sign during the breath count goes straight to emergency mode", async ({
    page,
  }) => {
    await page.goto(`/records/breaths?pet=${BANTAY}`);
    await waitForHydration(page);
    await page.getByRole("link", { name: "Yes, Bantay is" }).click();
    await expect(heading(page, "Bantay needs a vet now")).toBeVisible();
    await expect(page.locator('[data-mood="emergency"]')).toBeVisible();
  });

  test("a missing page shows the pet and the way home", async ({ page }) => {
    const errors = collectErrors(page);
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(heading(page, "This page isn't here")).toBeVisible();
    await expect(
      page.getByRole("img", { name: "A pet looking up" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Go home" })).toHaveAttribute(
      "href",
      "/",
    );

    // Inside the app, home is Today.
    await page.goto(`/settings/pets/${crypto.randomUUID()}/details`);
    await expect(heading(page, "This page isn't here")).toBeVisible();
    await expect(page.getByRole("link", { name: "Go home" })).toHaveAttribute(
      "href",
      "/home",
    );
    expect(errors).toEqual([]);
  });
});
