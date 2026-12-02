import { expect, test } from "@playwright/test";

// Recording goes through getUserMedia, which the Permissions-Policy header
// allows for our own pages (microphone=(self)); with microphone=() it fails
// and the screen asks the owner to type. Only Chromium can stand in a fake
// microphone, so the flags are only passed to it.
test.skip(({ browserName }) => browserName !== "chromium");
test.use({
  permissions: ["microphone"],
  launchOptions: [
    async ({ browserName }, use) =>
      use(
        browserName === "chromium"
          ? {
              args: [
                "--use-fake-device-for-media-stream",
                "--use-fake-ui-for-media-stream",
              ],
            }
          : {},
      ),
    { scope: "worker" },
  ],
});

// A 1 × 1 PNG, as in check.spec.ts.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test("a voice note records on the check screen", async ({ page }) => {
  await page.goto("/check");
  await page.getByLabel("None of these").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.locator("#still").setInputFiles({
    name: "bantay.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByRole("button", { name: "Record a voice note" }).click();
  // The live meter: a timer counting toward the one-minute limit, and bars
  // that rise with the fake microphone's beeping tone.
  await expect(page.getByText(/0:0[1-9]\s*\/\s*1:00/)).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        Math.max(
          ...[
            ...document.querySelectorAll<HTMLElement>('[style*="scaleY"]'),
          ].map((bar) =>
            Number(/scaleY\(([\d.]+)\)/.exec(bar.style.transform)?.[1] ?? 0),
          ),
        ),
      ),
    )
    .toBeGreaterThan(0.08);
  await page.getByRole("button", { name: "Stop recording" }).click();
  await expect(page.getByLabel("Your voice note")).toBeVisible();
  await expect(page.getByText(/Recording isn.t available here/)).toHaveCount(0);
});
