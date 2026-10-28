import { expect, test, type Page } from "@playwright/test";

import { accountsConfigured } from "./support";

// These tests start signed out and outside the demo.
test.use({ storageState: { cookies: [], origins: [] } });

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

test.describe("with accounts set up", () => {
  test.skip(!accountsConfigured, "Needs the Supabase variables in .env.local");

  test("signed-out visitors sign in first, then come back", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.goto("/records?pet=abc");

    await expect(page).toHaveURL("/sign-in?next=%2Frecords%3Fpet%3Dabc");
    await expect(
      page.getByRole("heading", { level: 1, name: "Sign in" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Continue with Google" }),
    ).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("sign-up checks the password before asking Supabase", async ({
    page,
  }) => {
    await page.goto("/sign-up");
    await page.getByLabel("Email").fill("owner@example.com");
    const password = page.getByLabel("Password");
    await password.fill("short");
    // The browser's own check stops the form; the Server Action checks again.
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL("/sign-up");
    expect(
      await password.evaluate(
        (input: HTMLInputElement) => input.validity.tooShort,
      ),
    ).toBe(true);
  });

  test("the demo works without an account", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Try with a sample pet" }).click();

    await expect(page).toHaveURL("/home");
    await expect(
      page.getByText("You're trying Pawgaling with sample pets."),
    ).toBeVisible();

    await page.goto("/settings");
    await page.getByRole("button", { name: "Leave the demo" }).click();
    await expect(page).toHaveURL("/");
    await page.goto("/home");
    await expect(page).toHaveURL("/sign-in?next=%2Fhome");
  });
});

test.describe("without accounts", () => {
  test.skip(accountsConfigured, "Runs when Supabase isn't set up, as in CI");

  test("the app runs on the sample pets and sign-in points to the demo", async ({
    page,
  }) => {
    await page.goto("/home");
    await expect(
      page.getByRole("heading", { level: 1, name: "Bantay" }),
    ).toBeVisible();

    await page.goto("/sign-in");
    await expect(
      page.getByText("Accounts aren't set up in this copy of Pawgaling yet."),
    ).toBeVisible();
  });
});
