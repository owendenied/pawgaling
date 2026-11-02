import { expect, test } from "@playwright/test";

// The last tab is "Me" on phones and "Settings" on desktop.
const sections = (isMobile: boolean) => [
  { tab: "Journal", heading: "Health Journal", title: "Health Journal" },
  { tab: "Check", heading: "Symptom check", title: "Symptom check" },
  { tab: "Records", heading: "Records and reminders", title: "Records" },
  {
    tab: isMobile ? "Me" : "Settings",
    heading: "Settings",
    title: "Settings",
  },
  { tab: "Home", heading: "Bantay", title: "Home" },
];

test("the main navigation reaches every section", async ({
  page,
  isMobile,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/home");
  const nav = page.getByRole("navigation", { name: "Main" });

  for (const { tab, heading, title } of sections(isMobile)) {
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

test("the desktop sidebar names each place and lists the pets", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "The sidebar is the desktop layout");
  await page.goto("/home");

  const nav = page.getByRole("navigation", { name: "Main" });
  // The place is a caption, not part of the link's name.
  await expect(nav.getByText("the living room")).toBeVisible();
  await expect(
    nav.getByRole("link", { name: "Home", exact: true }),
  ).toHaveAttribute("aria-current", "page");

  const pets = page.getByRole("navigation", { name: "Your pets" });
  await pets.getByRole("link", { name: /^Mingming/ }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Mingming" }),
  ).toBeVisible();
  await expect(pets.getByRole("link", { name: /^Mingming/ })).toHaveAttribute(
    "aria-current",
    "true",
  );
});

test("home links to the recovery plan", async ({ page }) => {
  await page.goto("/home");
  await page.getByRole("link", { name: "Open the recovery plan" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Pagaling ka, Bantay!" }),
  ).toBeVisible();
});
