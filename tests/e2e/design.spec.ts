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

  await playground.locator('[data-region="tail"]').click();
  await expect(page.getByText("You tapped: Tail")).toBeVisible();

  // The playground's own list, for keyboards and screen readers.
  await page.getByRole("radio", { name: "Front left leg" }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("You tapped: Front left leg")).toBeVisible();
});

test("keyboard focus shows the ube ring", async ({ page }) => {
  await page.goto("/design");

  for (const control of [
    page.getByRole("button", { name: "default", exact: true }),
    page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Journal" }),
  ]) {
    await control.focus();
    await expect(control).toHaveCSS("outline-style", "solid");
    await expect(control).toHaveCSS("outline-color", "rgb(122, 79, 240)");
  }
});

test("buttons styled as links keep their variant's look", async ({ page }) => {
  await page.goto("/design");
  const links = page.locator("#buttons");

  // The secondary border, not the transparent base one.
  await expect(
    links.getByRole("link", { name: "secondary", exact: true }),
  ).toHaveCSS("border-top-color", "rgb(229, 225, 238)");
  // White on gumamela only passes as large text, so the label stays 24px.
  await expect(links.getByRole("link", { name: "Go to a vet now" })).toHaveCSS(
    "font-size",
    "24px",
  );
});
