import { existsSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

const RIVE_FILE = join(process.cwd(), "public", "rive", "pawgaling-pet.riv");

test("the avatar draws in SVG without the Rive file", async ({ page }) => {
  await page.route("**/rive/pawgaling-pet.riv", (route) =>
    route.fulfill({ status: 404 }),
  );
  await page.goto("/design", { waitUntil: "networkidle" });
  const avatar = page.getByRole("img", { name: /Avatar playground/ });

  await expect(avatar).toHaveAttribute("data-renderer", "svg");
  await expect(avatar.locator("svg")).toBeVisible();
  await expect(avatar.locator("canvas")).toHaveCount(0);

  await page
    .getByRole("group", { name: "Body areas" })
    .getByRole("button", { name: "Tail" })
    .click();
  await expect(page.getByText("You tapped: Tail")).toBeVisible();
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`the avatar draws with Rive when the file is there (${reducedMotion} motion)`, async ({
    page,
  }) => {
    test.skip(
      !existsSync(RIVE_FILE),
      "public/rive/pawgaling-pet.riv not added yet",
    );
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    await page.emulateMedia({ reducedMotion });
    await page.goto("/design");
    const avatar = page.getByRole("img", { name: /Avatar playground/ });

    // Still "svg" with the file in place: add "dog" to RIVE_SPECIES in
    // src/components/avatar/rive-file.ts.
    await expect(avatar).toHaveAttribute("data-renderer", "rive", {
      timeout: 15_000,
    });
    await expect(avatar.locator("canvas")).toBeVisible();
    await expect(avatar.locator("svg")).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
