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

  // The playground's own list, for keyboards and screen readers. (The Rive
  // tester further down has its own bandage list with the same names.)
  await page
    .getByRole("group", { name: "Or pick a body part" })
    .getByRole("radio", { name: "Front left leg" })
    .focus();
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

test("every section of the living spec is there", async ({ page }) => {
  await page.goto("/design");
  for (const section of [
    "Icons",
    "Colors",
    "Type",
    "Shape",
    "Buttons",
    "Controls",
    "Surfaces",
    "Pets",
    "Recovery",
    "Rewards",
    "States",
    "Moods",
    "Motion",
    "Avatar",
  ]) {
    await expect(
      page.getByRole("heading", { level: 2, name: section, exact: true }),
    ).toBeVisible();
  }
  // Each animation in the catalogue can be replayed. ("drop" went with the
  // pet's speech bubbles: the pet never talks.)
  for (const name of ["fadeUp", "pop", "stepIn", "banner"]) {
    await expect(
      page.getByRole("button", { name: `Replay ${name}`, exact: true }),
    ).toBeVisible();
  }
  // The old tokens are gone from the palette.
  await expect(
    page.locator("#colors").getByText("paper", { exact: true }),
  ).toHaveCount(0);
});

test("an option card picks like a native checkbox", async ({ page }) => {
  await page.goto("/design");
  const option = page.getByLabel("Limping");
  await option.check();
  await expect(option).toBeChecked();
  await expect(page.getByLabel("Disabled option")).toBeDisabled();
});

test("buttons styled as links keep their variant's look", async ({ page }) => {
  await page.goto("/design");
  const links = page.locator("#buttons");

  // Secondary keeps its tonal face (ube-tint), not the base's none.
  await expect(
    links.getByRole("link", { name: "secondary", exact: true }),
  ).toHaveCSS("background-color", "rgb(239, 233, 255)");
  // Outline keeps the line border, not the transparent base one.
  await expect(
    links.getByRole("link", { name: "outline", exact: true }),
  ).toHaveCSS("border-top-color", "rgb(229, 225, 238)");
  // White on gumamela only passes as large text, so the label stays 24px.
  await expect(links.getByRole("link", { name: "Go to a vet now" })).toHaveCSS(
    "font-size",
    "24px",
  );
});
