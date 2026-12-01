import { expect, test } from "@playwright/test";

import { MOCK_IDS } from "../../src/lib/mock/ids";

// The demo's Mingming has no plan and no recent check, so her Home is a
// calm day and asks the daily check.
test("the daily check shows on the pet and points to a check", async ({
  page,
}) => {
  await page.goto(`/home?pet=${MOCK_IDS.pets.mingming}`);
  const card = page.locator("section", {
    has: page.getByRole("heading", { name: "How's Mingming today?" }),
  });
  await expect(card).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Mingming, looking happy/ }).first(),
  ).toBeVisible();

  await card
    .getByRole("group", { name: "Energy" })
    .getByText("Lower", { exact: true })
    .click();
  await card
    .getByRole("group", { name: "Eating" })
    .getByText("Not eating", { exact: true })
    .click();

  // The pet answers at once, gently: never "not feeling well".
  await expect(
    page
      .getByRole("img", { name: /Mingming, looking a little worried/ })
      .first(),
  ).toBeVisible();
  await expect(card.getByText(/Keep an eye on Mingming today/)).toBeVisible();
  // Home keeps one main action: the card points to it, never repeats it.
  await expect(card.getByRole("link")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Start a check" })).toBeVisible();

  // Normal answers bring the pet back, and the demo says nothing is saved.
  await card
    .getByRole("group", { name: "Energy" })
    .getByText("Normal", { exact: true })
    .click();
  await card
    .getByRole("group", { name: "Eating" })
    .getByText("Normal", { exact: true })
    .click();
  await expect(
    page.getByRole("img", { name: /Mingming, looking happy/ }).first(),
  ).toBeVisible();
  await expect(
    card.getByText(/today's answers stay on this page/),
  ).toBeVisible();
});

test("Bantay's Home, with a plan, doesn't ask the daily check", async ({
  page,
}) => {
  await page.goto(`/home?pet=${MOCK_IDS.pets.bantay}`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Bantay's room" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "How's Bantay today?" }),
  ).toHaveCount(0);
});
