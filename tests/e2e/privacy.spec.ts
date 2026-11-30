import { expect, test } from "@playwright/test";

import { waitForHydration } from "./support";

// The landing page's hero videos hold back the load event until they can
// play, and the WebKit build Playwright uses on Windows can't decode
// them, so it would wait forever. The page is ready once its HTML is in.
const LANDING = { waitUntil: "domcontentloaded" } as const;

test("the privacy notice is reachable from the landing page", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/", LANDING);

  await waitForHydration(page);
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
