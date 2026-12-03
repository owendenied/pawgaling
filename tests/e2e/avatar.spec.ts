import { expect, test, type Page } from "@playwright/test";

import { MOCK_IDS } from "../../src/lib/mock/ids";

// A 1 × 1 PNG, for the check's photo step.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

// The page's main pet, Bantay, by its label.
function mainPet(page: Page) {
  return page.locator('[data-renderer][aria-label^="Bantay"]').first();
}

test("the avatar draws in SVG and reports taps", async ({ page }) => {
  await page.goto("/design", { waitUntil: "networkidle" });
  const avatar = page.getByRole("img", { name: /Avatar playground/ });

  await expect(avatar).toHaveAttribute("data-renderer", "svg");
  await expect(avatar.locator("svg")).toBeVisible();
  await expect(avatar.locator("canvas")).toHaveCount(0);

  await avatar.locator('[data-region="tail"]').click();
  await expect(page.getByText("You tapped: Tail")).toBeVisible();
});

test.describe("avatar scenes", () => {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    // The landing page's hero is a video loop; Home's stage draws the pet:
    // with Rive when motion is on, the drawn pet when motion is reduced.
    // WebKit here has no WebGL2, so the iPhone keeps the drawn pet.
    test(`draws Home's pet cleanly (${reducedMotion} motion)`, async ({
      page,
      browserName,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto("/home", { waitUntil: "networkidle" });
      const pet = mainPet(page);
      const rive =
        reducedMotion === "no-preference" && browserName !== "webkit";
      await expect(pet).toHaveAttribute("data-renderer", rive ? "rive" : "svg");
      if (rive) {
        await expect(pet.locator("canvas")).toBeVisible();
        await expect(pet.locator(":scope > svg")).toHaveCount(0);
      } else {
        await expect(pet.locator(":scope > svg")).toBeVisible();
      }
      await expect(pet).toHaveAttribute("aria-label", /Bantay/);
    });
  }

  test("lets the owner tap a region on the pet during a check", async ({
    page,
  }) => {
    await page.goto("/check");
    await page.getByLabel("None of these").check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator("#still").setInputFiles({
      name: "pet.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel(/Describe it in your own words/).fill("Limping.");
    await page.getByLabel("No", { exact: true }).check();
    await page.getByRole("button", { name: "Continue" }).click();

    const exam = page.locator("[data-exam-renderer]").first();
    await expect(exam).toBeVisible();
    const switchTo2d = page.getByRole("button", { name: "2D pet" });
    if (await switchTo2d.isVisible()) {
      await switchTo2d.click();
    }
    const pet = page.getByRole("img", { name: /^Bantay, / });
    await expect(pet).toHaveAttribute("data-renderer", "svg");
    await pet.locator('[data-region="back_left_leg"]').click();
    await expect(
      page.getByRole("radio", { name: "Back left leg" }),
    ).toBeChecked();
  });

  // The places with a scene: Home's stage and the Galing! celebration.
  // Journal and Records are lists and leave the pet out.
  test("draws the pet on Home and Galing!", async ({ page }) => {
    for (const route of [
      "/home",
      `/recovery/galing?pet=${MOCK_IDS.pets.bantay}&plan=${MOCK_IDS.plans.bantayLimp}`,
    ]) {
      await page.goto(route, { waitUntil: "networkidle" });
      await expect(mainPet(page)).toBeVisible();
    }
  });

  test("toggles the Simple pet setting in Settings", async ({ page }) => {
    await page.goto("/settings");
    await page.getByText("Simple pet", { exact: true }).click();
    await expect(
      page.getByRole("switch", { name: /Simple pet/ }),
    ).toBeChecked();

    await page.goto("/home", { waitUntil: "networkidle" });
    await expect(mainPet(page)).toHaveAttribute("data-renderer", "svg");
  });

  test("queues an eat moment once a dose is marked as given", async ({
    page,
  }) => {
    await page.goto("/recovery", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Mark as given" }).first().click();
    const queued = await page.evaluate(
      (id) => sessionStorage.getItem(`pawgaling-moment:${id}`),
      MOCK_IDS.pets.bantay,
    );
    expect(queued).toBe("eat");
  });
});
