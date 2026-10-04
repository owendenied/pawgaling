import { expect, test } from "@playwright/test";

test("the privacy notice is reachable from the landing page", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");
  await page.getByRole("link", { name: "Privacy notice" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Privacy notice" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Google's free-tier terms" }),
  ).toHaveAttribute("href", "https://ai.google.dev/gemini-api/terms");
  await expect(page.getByRole("link", { name: /@/ })).toBeVisible();
  expect(errors).toEqual([]);
});
