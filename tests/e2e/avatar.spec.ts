import { expect, test, type Page } from "@playwright/test";

test("the avatar draws in SVG and reports taps", async ({ page }) => {
  await page.goto("/design", { waitUntil: "networkidle" });
  const avatar = page.getByRole("img", { name: /Avatar playground/ });

  await expect(avatar).toHaveAttribute("data-renderer", "svg");
  await expect(avatar.locator("svg")).toBeVisible();
  await expect(avatar.locator("canvas")).toHaveCount(0);

  await avatar.locator('[data-region="tail"]').click();
  await expect(page.getByText("You tapped: Tail")).toBeVisible();
});

// The same check the app makes before drawing the 3D pet. Headless
// browsers without a GPU may fail it, and then the SVG pet is right.
function canDraw3d(page: Page) {
  return page.evaluate(
    () =>
      document
        .createElement("canvas")
        .getContext("webgl2", { failIfMajorPerformanceCaveat: true }) !== null,
  );
}

test.describe("the 3D pet", () => {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`draws Home's pet in 3D where the browser can (${reducedMotion} motion)`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto("/home", { waitUntil: "networkidle" });
      const pet = page.locator("[data-renderer]").first();
      const threeD = await canDraw3d(page);
      testInfo.annotations.push({
        type: "renderer",
        description: threeD ? "3D" : "SVG (no WebGL 2 here)",
      });

      if (threeD) {
        await expect(pet).toHaveAttribute("data-renderer", "three", {
          timeout: 20_000,
        });
        await expect(pet.locator("canvas")).toHaveCount(1);
        // The SVG pet steps aside once the 3D pet is on screen.
        await expect(pet.locator("svg")).toHaveCount(0);
      } else {
        await expect(pet).toHaveAttribute("data-renderer", "svg");
        await expect(pet.locator("canvas")).toHaveCount(0);
      }
      await expect(pet).toHaveAttribute("aria-label", /Bantay/);
    });
  }

  test("shows small pets as still pictures of the 3D pet", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    // The landing page's lower Bantay isn't its main pet.
    const pet = page.getByRole("img", {
      name: /Bantay, a sample Aspin, standing/,
    });
    await pet.scrollIntoViewIfNeeded();
    if (await canDraw3d(page)) {
      await expect(pet).toHaveAttribute("data-renderer", "portrait", {
        timeout: 20_000,
      });
      await expect(pet.locator("img")).toHaveAttribute("src", /^blob:/);
      await expect(pet.locator("canvas")).toHaveCount(0);
    } else {
      await expect(pet).toHaveAttribute("data-renderer", "svg");
    }
  });

  test("keeps the SVG pet when the model can't load", async ({ page }) => {
    await page.route("**/avatar/dog.glb", (route) =>
      route.fulfill({ status: 404 }),
    );
    await page.goto("/home", { waitUntil: "networkidle" });
    const pet = page.locator("[data-renderer]").first();

    await expect(pet.locator("canvas")).toHaveCount(0, { timeout: 20_000 });
    await expect(pet).toHaveAttribute("data-renderer", "svg");
    await expect(pet.locator("svg")).toBeVisible();
  });
});
