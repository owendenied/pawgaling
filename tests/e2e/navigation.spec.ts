import { expect, test, type Locator } from "@playwright/test";

// The places in the app shell (not guided flows), with the same name on
// phones and on desktop. Settings is in the sidebar on desktop and the
// top bar's gear on phones, so it's found on the whole page.
const SECTIONS = [
  { tab: "Journal", heading: "Health Journal", title: "Health Journal" },
  { tab: "Records", heading: /^Records/, title: "Records" },
  { tab: "Recovery", heading: "Pagaling ka, Bantay!", title: "Recovery plan" },
  { tab: "Settings", heading: "Settings", title: "Settings" },
  { tab: "Home", heading: "Bantay", title: "Home" },
];

const UBE_TINT = "rgb(239, 233, 255)";

/**
 * Whether the link marks the current place with the ube-tint pill: on
 * the link itself (sidebar, the top bar's gear) or on the pill behind the
 * icon inside it (the bottom bar).
 */
async function markedCurrent(link: Locator): Promise<boolean> {
  return link.evaluate(
    (element, tint) =>
      [element, ...element.querySelectorAll("*")].some(
        (part) => getComputedStyle(part).backgroundColor === tint,
      ),
    UBE_TINT,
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
    const link = (tab === "Settings" ? page : nav)
      .getByRole("link", { name: tab, exact: true })
      .filter({ visible: true });
    // By keyboard: in development, Next.js's indicator sits over the
    // phone's Home tab and would swallow a tap there.
    await link.press("Enter");
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    await expect(page).toHaveTitle(`${title} · Pawgaling`);
    await expect(link).toHaveAttribute("aria-current", "page");
    // The current place sits on a tinted pill, not filled solid.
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
    page.getByRole("heading", { level: 1, name: "Mingming" }),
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

test("main navigation keeps the selected pet across sections", async ({
  page,
  isMobile,
}) => {
  await page.goto("/home");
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

  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.getByRole("link", { name: "Records", exact: true }).click();
  await expect(page).toHaveURL(/\/records\?pet=/);
  await expect(page.getByText(/Mingming's anti-rabies/i).first()).toBeVisible();

  await nav.getByRole("link", { name: "Journal", exact: true }).click();
  await expect(page).toHaveURL(/\/journal\?pet=/);
  await expect(page.getByText(/Mingming's checks/)).toBeVisible();
});
