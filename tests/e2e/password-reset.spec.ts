import { expect } from "@playwright/test";

import {
  accountsConfigured,
  addTestPet,
  adminClient,
  ownersConfigured,
  ownerTest as test,
  signIn,
} from "./support";

// Starts signed out, outside the demo.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("forgot password", () => {
  test.skip(!accountsConfigured, "Needs Supabase in .env.local");

  test("sign-in links to a reset form that never says who has an account", async ({
    page,
  }) => {
    await page.goto("/sign-in");
    await page.getByRole("link", { name: "Forgot password?" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Forgot your password?" }),
    ).toBeVisible();
    // The server checks the address too, not only the browser.
    await page.getByLabel("Email").fill("bantay");
    await page.getByLabel("Email").evaluate((input: HTMLInputElement) => {
      input.type = "text";
    });
    await page.getByRole("button", { name: "Send me a link" }).click();
    await expect(page.getByText(/Enter an email address/)).toBeVisible();
  });

  test("an expired link offers a new one", async ({ page }) => {
    await page.goto("/auth/confirm?token_hash=used&type=recovery");
    await expect(page).toHaveURL(/\/forgot-password\?error=link/);
    await expect(page.getByText(/has expired or was opened/)).toBeVisible();

    await page.goto("/reset-password");
    await expect(
      page.getByRole("heading", { level: 1, name: "This link has expired" }),
    ).toBeVisible();
  });
});

test.describe("resetting a password", () => {
  test.skip(!ownersConfigured, "Needs the Supabase secret key in .env.local");

  test("a reset link leads to a new password that signs in", async ({
    page,
    owner,
  }) => {
    test.setTimeout(120_000);
    // With a pet, saving lands on Home rather than onboarding.
    await addTestPet(owner);
    // The link Supabase would email, made with the secret key so no
    // email is sent.
    const { data, error } = await adminClient().auth.admin.generateLink({
      type: "recovery",
      email: owner.email,
    });
    if (error) throw error;
    await page.goto(
      `/auth/confirm?token_hash=${data.properties.hashed_token}&type=recovery`,
    );
    await expect(
      page.getByRole("heading", { level: 1, name: "Choose a new password" }),
    ).toBeVisible();

    const password = `pawgaling-new-${Date.now()}`;
    await page.getByLabel("New password").fill(password);
    await page.getByLabel("Type it again").fill(`${password}-typo`);
    await page.getByRole("button", { name: "Save new password" }).click();
    await expect(page.getByText(/don't match/)).toBeVisible();

    // After an error both fields start empty again.
    await page.getByLabel("New password").fill(password);
    await page.getByLabel("Type it again").fill(password);
    await page.getByRole("button", { name: "Save new password" }).click();
    await expect(page).toHaveURL(/\/home/, { timeout: 60_000 });

    // Signed out, the new password signs in.
    await page.context().clearCookies();
    await page.goto("/sign-in");
    await signIn(page, { ...owner, password });
    await expect(page).not.toHaveURL(/\/sign-in/);
  });
});
