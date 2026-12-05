import { expect, test } from "@playwright/test";

test("home shows each pet's world", async ({ page, isMobile }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/home");
  await expect(
    page.getByRole("heading", { level: 1, name: "Bantay" }),
  ).toBeAttached();
  // While a plan runs, Home's card is the plan itself.
  await expect(
    page.getByRole("heading", { level: 2, name: "Limping, back left leg" }),
  ).toBeVisible();
  // Urgency always comes as a label, never color alone.
  await expect(
    page.getByText("Monitor at home and check in tomorrow"),
  ).toBeVisible();
  await expect(page.getByText(/^Day 4 check-in: Tomorrow, 9:00/)).toBeVisible();

  // Phones and tablets switch pets from the button at the top of the
  // room; desktop from the sidebar.
  if (isMobile) {
    await page.getByRole("button", { name: "Switch pet" }).click();
    await page.getByRole("menuitem", { name: /^Mingming/ }).click();
  } else {
    await page
      .getByRole("navigation", { name: "Your pets" })
      .getByRole("link", { name: /^Mingming/ })
      .click();
  }
  await expect(
    page.getByRole("heading", { level: 1, name: "Mingming" }),
  ).toBeAttached();
  await expect(page.getByText("All quiet for Mingming")).toBeVisible();
  await expect(
    page.getByText("Mingming's anti-rabies shot is due"),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("home's room shows through the phone's top bar until the page scrolls", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Desktop has the sidebar, not a top bar.");

  await page.goto("/home");
  const bar = page.getByRole("banner");
  await expect(bar).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  // Once the room scrolls under it, the bar fills in so its controls
  // stay readable over the cards.
  await page.evaluate(() => window.scrollTo(0, 300));
  await expect(bar).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

test("records show what's due, a calendar and the history", async ({
  page,
  isMobile,
}) => {
  await page.goto("/records");
  // The same pet chip as Home's on phones; the sidebar on desktop.
  if (isMobile) {
    await page.getByRole("button", { name: "Switch pet" }).click();
    await page.getByRole("menuitem", { name: /^Mingming/ }).click();
  } else {
    await page
      .getByRole("navigation", { name: "Your pets" })
      .getByRole("link", { name: /^Mingming/ })
      .click();
  }

  await expect(page.getByText(/Due in 7 days/).first()).toBeVisible();

  // Phones show one view at a time; desktop has the calendar beside the
  // list already.
  if (isMobile) {
    await page.getByRole("link", { name: "Calendar", exact: true }).click();
  }
  const month = page.getByText(/^[A-Z][a-z]+ \d{4}$/);
  const shown = await month.textContent();
  await page.getByRole("button", { name: "Next month" }).click();
  await expect(month).not.toHaveText(shown ?? "");

  await page.getByRole("link", { name: "History", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Vaccines" })).toBeVisible();
});

test("settings remember reduced motion after a reload", async ({ page }) => {
  await page.goto("/settings");
  const toggle = page.getByRole("switch", { name: /Reduce motion/ });
  await expect(toggle).not.toBeChecked();

  await page.getByText("Reduce motion", { exact: true }).click();
  await expect(toggle).toBeChecked();

  await page.reload();
  await expect(
    page.getByRole("switch", { name: /Reduce motion/ }),
  ).toBeChecked();
});
