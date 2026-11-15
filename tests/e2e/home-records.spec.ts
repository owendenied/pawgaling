import { expect, test } from "@playwright/test";

test("home shows each pet's world", async ({ page, isMobile }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/home");
  await expect(
    page.getByRole("heading", { level: 1, name: "Bantay's room" }),
  ).toBeVisible();
  await expect(
    page.getByText("Recovering: Limping, back left leg"),
  ).toBeVisible();
  // Urgency always comes as a label, never color alone.
  await expect(
    page.getByText("Monitor at home and check in tomorrow"),
  ).toBeVisible();
  await expect(page.getByText(/^Next check-in: Tomorrow, 9:00/)).toBeVisible();

  // Phones and tablets switch pets from the button at the top of the
  // room; desktop from the sidebar.
  if (isMobile) {
    await page.getByRole("button", { name: "Switch pet" }).click();
    await page.getByRole("menuitem", { name: /^Mingming/ }).click();
  } else {
    await page
      .getByRole("navigation", { name: "Pets" })
      .getByRole("link", { name: /^Mingming/ })
      .click();
  }
  await expect(
    page.getByRole("heading", { level: 1, name: "Mingming's room" }),
  ).toBeVisible();
  await expect(page.getByText("Feeling good")).toBeVisible();
  await expect(
    page.getByText("Mingming's anti-rabies shot is due"),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("records show what's due, a calendar and the history", async ({
  page,
  isMobile,
}) => {
  await page.goto("/records");
  await page
    .getByRole("navigation", { name: "Pets" })
    .getByRole("link", { name: "Mingming" })
    .click();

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
