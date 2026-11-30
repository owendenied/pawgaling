import { expect, test } from "@playwright/test";

import { waitForHydration } from "./support";

// The landing page's hero videos hold back the load event until they can
// play, and the WebKit build Playwright uses on Windows can't decode
// them, so it would wait forever. The page is ready once its HTML is in.
const LANDING = { waitUntil: "domcontentloaded" } as const;

test("landing page leads to the sample pet without console errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/", LANDING);

  await waitForHydration(page);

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
  await page.goto("/", LANDING);
  await waitForHydration(page);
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

test("the header offers the app once the hero has scrolled away", async ({
  page,
}) => {
  await page.goto("/", LANDING);
  await waitForHydration(page);
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Sign in" })).toBeVisible();
  // Hidden while the hero's own buttons are on screen.
  await expect(
    header.getByRole("link", { name: "Open Pawgaling" }),
  ).toHaveCount(0);

  await page
    .getByRole("heading", { name: "Every path leads to a vet" })
    .scrollIntoViewIfNeeded();
  await expect(
    header.getByRole("link", { name: "Open Pawgaling" }),
  ).toBeVisible();
});

test("an unknown address says so and leads home", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(
    page.getByRole("heading", { level: 1, name: "This page isn't here" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Go home" })).toHaveAttribute(
    "href",
    "/",
  );
});
