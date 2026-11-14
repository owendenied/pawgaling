import { expect, test, type Page } from "@playwright/test";

// A 1 × 1 PNG, so no real pet photo is needed in the repo.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

// The agreements are option cards over visually hidden checkboxes, so
// they're ticked by tapping their text, as an owner would.
async function agreeToConsent(page: Page) {
  await page.goto("/onboarding");
  await expect(
    page.getByRole("heading", { level: 1, name: "A companion, not a vet" }),
  ).toBeVisible();
  const next = page.getByRole("button", { name: "Continue" });
  await expect(next).toBeDisabled();
  await page.getByText(/supports, but does not replace/).click();
  await expect(page.getByLabel(/supports, but does not replace/)).toBeChecked();
  await next.click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Your photos and your data" }),
  ).toBeVisible();
  await expect(next).toBeDisabled();
  await page.getByText(/^I'm 18 or older/).click();
  await next.click();
}

async function nameAndSpecies(page: Page) {
  await page.getByLabel("Your pet's name").fill("Kape");
  await page.getByText("Dog", { exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Add a photo of Kape" }),
  ).toBeVisible();
}

test("a new owner goes from consent to their pet's avatar", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await agreeToConsent(page);
  await nameAndSpecies(page);

  await page.locator("#photo").setInputFiles({
    name: "kape.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  await expect(page.getByRole("img", { name: "Photo of Kape" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "About Kape" }),
  ).toBeVisible();
  await page.getByText("Aspin", { exact: true }).click();
  await page.getByText("Not sure", { exact: true }).first().click();
  await page.getByLabel("Years").fill("2");
  await page.getByText("Male", { exact: true }).click();
  await page.getByLabel("Weight in kg").fill("12.5");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Meet Kape!" }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: "Kape's avatar" })).toBeVisible();
  // A sure reading keeps the editor behind one button.
  await page.getByRole("button", { name: "Adjust the look" }).click();
  await page.getByText("Floppy", { exact: true }).click();
  await expect(page.getByLabel("Floppy")).toBeChecked();

  // The demo saves nothing and goes on to the sample pets.
  await expect(
    page.getByText("This is the demo, so Kape isn't saved."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Looks like Kape!" }).click();
  await expect(page).toHaveURL("/home");
  expect(errors).toEqual([]);
});

test("a file that isn't a photo gets a clear message", async ({ page }) => {
  await agreeToConsent(page);
  await nameAndSpecies(page);
  await page.locator("#photo").setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not a photo"),
  });
  // Filter by text: Next.js keeps its own (empty) alert for route changes.
  await expect(
    page.getByRole("alert").filter({ hasText: "isn't a photo" }),
  ).toBeVisible();
});
