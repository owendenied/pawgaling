import { expect, test, type Locator } from "@playwright/test";

// The places in the app shell (not guided flows), with the same name on
// phones and on desktop.
const SECTIONS = [
  { tab: "Journal", heading: "Health Journal", title: "Health Journal" },
  { tab: "Records", heading: /^Records/, title: "Records" },
  { tab: "Settings", heading: "Settings", title: "Settings" },
  { tab: "Home", heading: "Bantay's room", title: "Home" },
];

const UBE = "rgb(122, 79, 240)";
const UBE_TINT = "rgb(239, 233, 255)";

/**
 * Whether the link marks the current place with the ube tint and an ube
 * border: on the link itself (sidebar, top bar) or on the icon's square
 * inside it (the phone's bottom bar).
 */
async function markedCurrent(link: Locator): Promise<boolean> {
  return link.evaluate(
    (element, colors) =>
      [element, ...element.querySelectorAll("*")].some((part) => {
        const style = getComputedStyle(part);
        return (
          style.backgroundColor === colors.tint &&
          style.borderTopColor === colors.ube &&
          style.borderTopWidth === "2px"
        );
      }),
    { ube: UBE, tint: UBE_TINT },
  );
}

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
    // By keyboard: in development, Next.js's indicator sits over the
    // phone's Home tab and would swallow a tap there.
    await link.press("Enter");
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    await expect(page).toHaveTitle(`${title} · Pawgaling`);
    await expect(link).toHaveAttribute("aria-current", "page");
    // The current place is tinted with a border, not filled solid.
    expect(await markedCurrent(link)).toBe(true);
  }
  expect(errors).toEqual([]);
});

test("Check opens the guided flow, which hides the navigation", async ({
  page,
}) => {
  await page.goto("/home");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Check", exact: true })
    .click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Any urgent signs?" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("Symptom check · Pawgaling");
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
});

// Every guided flow takes the whole screen, the way a lesson does.
for (const path of ["/check", "/recovery/check-in", "/records/new"]) {
  test(`the navigation hides during the flow at ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("[data-flow-shell]")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
  });
}

test("the navigation comes back, stepped back, on an emergency screen", async ({
  page,
}) => {
  await page.goto("/check/urgent?flags=poisoning");
  await expect(
    page.getByRole("heading", { level: 1, name: "Bantay needs a vet now" }),
  ).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav).toBeVisible();
  // The way out stays, but nothing in it is lit in ube.
  expect(
    await markedCurrent(nav.getByRole("link", { name: "Check", exact: true })),
  ).toBe(false);
});

test("the desktop sidebar has labels only and lists the pets", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "The sidebar is the desktop layout");
  await page.goto("/home");

  const nav = page.getByRole("navigation", { name: "Main" });
  // No place captions: the room story lives in the screens themselves.
  await expect(nav.getByText("the living room")).toHaveCount(0);
  await expect(
    nav.getByRole("link", { name: "Home", exact: true }),
  ).toHaveAttribute("aria-current", "page");

  const pets = page.getByRole("navigation", { name: "Your pets" });
  await pets.getByRole("link", { name: /^Mingming/ }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Mingming's room" }),
  ).toBeVisible();
  await expect(pets.getByRole("link", { name: /^Mingming/ })).toHaveAttribute(
    "aria-current",
    "true",
  );
});

test("home links to the recovery plan", async ({ page }) => {
  await page.goto("/home");
  await page.getByRole("link", { name: "See the plan" }).first().click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Pagaling ka, Bantay!" }),
  ).toBeVisible();
});
