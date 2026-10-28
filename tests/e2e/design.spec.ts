import { expect, test } from "@playwright/test";

test("the design preview renders without console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/design");

  await expect(
    page.getByRole("heading", { level: 1, name: "Design system" }),
  ).toBeVisible();
  // The avatar steps aside in the emergency mood only.
  await expect(
    page.getByRole("img", { name: /Pet's world mood/ }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: /Emergency mood/ })).toHaveCount(
    0,
  );
  expect(errors).toEqual([]);
});

test("tap-to-point reports the tapped body part", async ({ page }) => {
  await page.goto("/design");
  const playground = page.getByRole("img", { name: /Avatar playground/ });
  const bodyAreas = page.getByRole("group", { name: "Body areas" });

  await playground.locator('[data-region="tail"]').click();
  await expect(page.getByText("You tapped: Tail")).toBeVisible();

  await bodyAreas.getByRole("button", { name: "Front left leg" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("You tapped: Front left leg")).toBeVisible();
});
