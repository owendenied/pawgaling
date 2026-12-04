import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { LOOK_COOKIE } from "../../src/lib/design/look";
import { MOCK_IDS } from "../../src/lib/mock/ids";
import { waitForHydration } from "./support";

const WCAG_AA_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

interface AuditedRoute {
  name: string;
  path: string;
  heading: string | RegExp;
  /** Landing hero videos hold back `load` in Windows WebKit. */
  domContentLoadedOnly?: boolean;
  /** Settings probes browser push support asynchronously (`aria-busy`). */
  waitForNotBusy?: boolean;
}

const ROUTES: AuditedRoute[] = [
  {
    name: "Landing",
    path: "/",
    heading: "For the days between vet visits.",
    domContentLoadedOnly: true,
  },
  {
    name: "Sign in",
    path: "/sign-in",
    heading: "Sign in",
  },
  {
    name: "Home",
    path: "/home",
    heading: "Bantay",
  },
  {
    name: "Symptom check",
    path: "/check",
    heading: "Any urgent signs?",
  },
  {
    name: "Emergency check",
    path: "/check/urgent?flags=poisoning",
    heading: "Bantay needs a vet now",
  },
  {
    name: "Recovery",
    path: "/recovery",
    heading: "Pagaling ka, Bantay!",
  },
  {
    name: "Records",
    path: "/records",
    heading: /^Records/,
  },
  {
    name: "Sleeping breaths",
    path: "/records/breaths",
    heading: /breath/i,
  },
  {
    name: "Journal",
    path: "/journal",
    heading: "Health Journal",
  },
  {
    name: "Settings",
    path: "/settings",
    heading: "Settings",
    waitForNotBusy: true,
  },
  {
    name: "Safety",
    path: "/safety",
    heading: "How Pawgaling keeps its AI safe",
  },
  {
    name: "Privacy",
    path: "/privacy",
    heading: "Privacy notice",
  },
  {
    name: "Vet summary",
    path: `/summary/${MOCK_IDS.pets.bantay}`,
    heading: "Vet summary: Bantay",
  },
];

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

/**
 * Waits for finite entrance animations (fade-up, sheet slide) to settle
 * without waiting on infinite ambient loops like the pet's idle breath.
 */
async function waitForEntranceAnimations(page: Page) {
  await page.evaluate(async () => {
    const settle = (async () => {
      if (document.fonts) await document.fonts.ready;
      const finite = document.getAnimations().filter((animation) => {
        const timing = animation.effect?.getComputedTiming();
        return timing !== undefined && timing.iterations !== Infinity;
      });
      await Promise.all(
        finite.map((animation) => animation.finished.catch(() => undefined)),
      );
    })();
    const cap = new Promise<void>((resolve) => setTimeout(resolve, 1200));
    await Promise.race([settle, cap]);
  });
}

function summarizeViolations(
  violations: Awaited<ReturnType<AxeBuilder["analyze"]>>["violations"],
) {
  return violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.map((node) => ({
      target: node.target,
      failureSummary: node.failureSummary,
    })),
  }));
}

// The new look, while it sits behind its cookie: every place, a result,
// emergency mode, a flow and a tool.
const NEW_LOOK_ROUTES: AuditedRoute[] = [
  { name: "Today", path: "/home", heading: "Bantay" },
  { name: "Story", path: "/journal", heading: "Bantay's story" },
  { name: "Records", path: "/records", heading: "Records" },
  { name: "Recovery", path: "/recovery", heading: "Pagaling ka, Bantay!" },
  {
    name: "Settings",
    path: "/settings",
    heading: "Settings",
    waitForNotBusy: true,
  },
  {
    name: "Check result",
    path: `/check/${MOCK_IDS.checks.bantayLimp}`,
    heading: "Bantay's check",
  },
  {
    name: "Emergency check",
    path: "/check/urgent?flags=poisoning",
    heading: "Bantay needs a vet now",
  },
  { name: "Symptom check", path: "/check", heading: "Any urgent signs?" },
  {
    name: "Sleeping breaths",
    path: "/records/breaths",
    heading: "Count Bantay's breaths",
  },
  {
    name: "Vet summary",
    path: `/summary/${MOCK_IDS.pets.bantay}`,
    heading: "Vet summary: Bantay",
  },
];

for (const route of ROUTES) {
  test(`${route.name} (${route.path}) meets WCAG 2.2 AA with no console errors`, async ({
    page,
  }) => {
    await audit(page, route);
  });
}

test.describe("in the new look", () => {
  test.beforeEach(async ({ context }) => {
    await context.addCookies([
      {
        name: LOOK_COOKIE,
        value: "lambing",
        domain: "localhost",
        path: "/",
        sameSite: "Lax",
      },
    ]);
  });

  for (const route of NEW_LOOK_ROUTES) {
    test(`${route.name} (${route.path}) meets WCAG 2.2 AA with no console errors`, async ({
      page,
    }) => {
      await audit(page, route);
    });
  }
});

/**
 * Opens the route, waits for its heading and entrances, then checks it
 * against WCAG 2.2 AA and for console errors.
 */
async function audit(page: Page, route: AuditedRoute) {
  const errors = collectErrors(page);

  await page.goto(
    route.path,
    route.domContentLoadedOnly ? { waitUntil: "domcontentloaded" } : undefined,
  );
  await waitForHydration(page);
  await expect(
    page.getByRole("heading", { level: 1, name: route.heading }),
  ).toBeVisible({ timeout: 15_000 });

  if (route.waitForNotBusy) {
    await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
  }

  await waitForEntranceAnimations(page);

  const results = await new AxeBuilder({ page })
    .withTags(WCAG_AA_TAGS)
    .analyze();

  expect(
    summarizeViolations(results.violations),
    `WCAG 2.2 AA violations on ${route.path}`,
  ).toEqual([]);
  expect(errors, `Console or page errors on ${route.path}`).toEqual([]);
}

test("emergency mode stays still, hides the avatar, and keeps the primary vet action", async ({
  page,
}) => {
  const errors = collectErrors(page);

  await page.goto("/check/urgent?flags=poisoning");
  await waitForHydration(page);

  await expect(page.locator('[data-mood="emergency"]')).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1, name: "Bantay needs a vet now" }),
  ).toBeVisible();
  // Emergency mode hides the pet avatar (even shell pet badges stay hidden)
  // and mounts no Rive canvas.
  await expect(
    page.locator('[data-mood="emergency"] [data-renderer]'),
  ).toHaveCount(0);
  await expect(
    page.locator("[data-renderer]").filter({ visible: true }),
  ).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: /Go to a vet now/ }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /vet summary/i })).toBeVisible();
  expect(errors).toEqual([]);
});
