import { expect, test } from "@playwright/test";

test("landing page leads to the sample pet without console errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");

  await expect(page).toHaveTitle("Pawgaling");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "For the days between vet visits.",
    }),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Or try it with a sample pet" })
    .click();
  await expect(page).toHaveURL("/home");
  await expect(page.getByRole("img", { name: /^Bantay, / })).toBeVisible();
  expect(errors).toEqual([]);
});

test("the Android button explains it's coming and points to the web app", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Get the Android app" }).click();

  const note = page.getByRole("dialog", {
    name: "The Android app is coming soon",
  });
  await expect(note).toBeVisible();
  await expect(
    note.getByRole("link", { name: "Use it on the web" }),
  ).toHaveAttribute("href", "/home");
  await note.getByRole("button", { name: "Close" }).click();
  await expect(note).toBeHidden();
});
