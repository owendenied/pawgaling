import { expect, test } from "@playwright/test";

const SECTIONS = [
  { tab: "Journal", heading: "Health Journal", title: "Health Journal" },
  { tab: "Check", heading: "Symptom check", title: "Symptom check" },
  { tab: "Records", heading: "Records and reminders", title: "Records" },
  { tab: "Settings", heading: "Settings", title: "Settings" },
  { tab: "Home", heading: "Bantay", title: "Home" },
];

test("the main navigation reaches every section", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/home");
  const nav = page.getByRole("navigation", { name: "Main" });

  for (const { tab, heading, title } of SECTIONS) {
    const link = nav.getByRole("link", { name: tab, exact: true });
    await link.click();
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    await expect(page).toHaveTitle(`${title} · Pawgaling`);
    await expect(link).toHaveAttribute("aria-current", "page");
  }
  expect(errors).toEqual([]);
});

test("home links to the recovery plan", async ({ page }) => {
  await page.goto("/home");
  await page.getByRole("link", { name: "Open the recovery plan" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Pagaling ka, Bantay!" }),
  ).toBeVisible();
});
