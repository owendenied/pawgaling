import { expect, test, type Page } from "@playwright/test";

import { MOCK_IDS } from "../../src/lib/mock/ids";

// A 1 × 1 PNG, for the check's photo step.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test("the avatar draws in SVG and reports taps", async ({ page }) => {
  await page.goto("/design", { waitUntil: "networkidle" });
  const avatar = page.getByRole("img", { name: /Avatar playground/ });

  await expect(avatar).toHaveAttribute("data-renderer", "svg");
  await expect(avatar.locator("svg")).toBeVisible();
  await expect(avatar.locator("canvas")).toHaveCount(0);

  await avatar.locator('[data-region="tail"]').click();
  await expect(page.getByText("You tapped: Tail")).toBeVisible();
});

// The page's main pet, Bantay, by its label: the round photos in the
// header and sidebar draw small avatars too, without one.
function mainPet(page: Page) {
  return page.locator('[data-renderer][aria-label^="Bantay"]').first();
}

// The same check the app makes before drawing the 3D pet. Headless
// browsers without a GPU may fail it, and then the SVG pet is right.
function canDraw3d(page: Page) {
  return page.evaluate(
    () =>
      document
        .createElement("canvas")
        .getContext("webgl2", { failIfMajorPerformanceCaveat: true }) !== null,
  );
}

test.describe("the 3D pet", () => {
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`draws the landing page's pet in 3D where the browser can (${reducedMotion} motion)`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto("/", { waitUntil: "networkidle" });
      const pet = mainPet(page);
      const threeD = await canDraw3d(page);
      testInfo.annotations.push({
        type: "renderer",
        description: threeD ? "3D" : "SVG (no WebGL 2 here)",
      });

      if (threeD) {
        await expect(pet).toHaveAttribute("data-renderer", "three", {
          timeout: 20_000,
        });
        await expect(pet.locator("canvas")).toHaveCount(1);
        // The SVG pet steps aside once the 3D pet is on screen.
        await expect(pet.locator("svg")).toHaveCount(0);
      } else {
        await expect(pet).toHaveAttribute("data-renderer", "svg");
        await expect(pet.locator("canvas")).toHaveCount(0);
      }
      await expect(pet).toHaveAttribute("aria-label", /Bantay/);
    });
  }

  test("shows small pets as still pictures of the 3D pet", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    // The landing page's lower Bantay isn't its main pet.
    const pet = page.getByRole("img", {
      name: /Bantay, a sample Aspin, standing/,
    });
    await pet.scrollIntoViewIfNeeded();
    if (await canDraw3d(page)) {
      await expect(pet).toHaveAttribute("data-renderer", "portrait", {
        timeout: 20_000,
      });
      await expect(pet.locator("img")).toHaveAttribute("src", /^blob:/);
      await expect(pet.locator("canvas")).toHaveCount(0);
    } else {
      await expect(pet).toHaveAttribute("data-renderer", "svg");
    }
  });

  test("lets the owner tap a region on the 3D pet and turn it", async ({
    page,
  }) => {
    await page.goto("/check");
    await page.getByLabel("None of these").check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator("#still").setInputFiles({
      name: "pet.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel(/Describe it in your own words/).fill("Limping.");
    await page.getByLabel("No", { exact: true }).check();
    await page.getByRole("button", { name: "Continue" }).click();

    const pet = page.getByRole("img", { name: /^Bantay, / });
    if (!(await canDraw3d(page))) {
      await expect(pet).toHaveAttribute("data-renderer", "svg");
      return;
    }
    await expect(pet).toHaveAttribute("data-renderer", "three", {
      timeout: 20_000,
    });
    await page.getByRole("button", { name: "Turn left" }).click();
    await page.getByRole("button", { name: "Turn right" }).click();

    // The middle of the picture is the pet's chest or belly: a tap picks
    // a region, the same as its pill.
    const box = (await pet.locator("canvas").boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.45, box.y + box.height * 0.6);
    await expect(
      page.getByRole("radio", { name: "Not sure" }),
    ).not.toBeChecked();
    await expect(
      page
        .getByRole("radio", { name: /^(Chest|Belly)$/ })
        .and(page.locator(":checked")),
    ).toHaveCount(1);

    // Zoom in to reach a small part, and back out to the whole pet.
    const zoomIn = page.getByRole("button", { name: "Zoom in" });
    const zoomOut = page.getByRole("button", { name: "Zoom out" });
    await expect(zoomOut).toBeDisabled();
    await zoomIn.click();
    await zoomIn.click();
    await expect(zoomOut).toBeEnabled();
    await zoomOut.click();
    await zoomOut.click();
    await expect(zoomOut).toBeDisabled();
  });

  test("draws Home's living room in 3D, with the pet in it", async ({
    page,
  }) => {
    await page.goto("/home", { waitUntil: "networkidle" });
    if (!(await canDraw3d(page))) {
      // The drawn room stays, with its pet.
      await expect(page.locator("[data-room]")).toHaveCount(0);
      await expect(mainPet(page)).toBeVisible();
      return;
    }
    const room = page.locator("[data-room]");
    await expect(room).toHaveAttribute("data-room", "three", {
      timeout: 30_000,
    });
    await expect(room.locator("canvas")).toHaveCount(1);
    // The room carries the pet's label; the drawn room steps aside, and
    // its pet never starts a 3D canvas of its own.
    await expect(room).toHaveAttribute("aria-label", /Bantay/);
    await expect(mainPet(page)).toBeHidden();
    await expect(page.locator("[data-renderer] canvas")).toHaveCount(0);
  });

  test("draws the clinic corner while the check runs", async ({ page }) => {
    // The demo's steps tick off in a few seconds: have the room ready.
    await page.request.get("/rooms/clinic-corner.glb");
    await page.goto("/check");
    await page.getByLabel("None of these").check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator("#still").setInputFiles({
      name: "pet.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByLabel(/Describe it in your own words/).fill("Limping.");
    await page.getByLabel("No", { exact: true }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    const threeD = await canDraw3d(page);
    await page.getByRole("button", { name: /^Check Bantay/ }).click();

    if (!threeD) {
      await expect(page.locator("[data-room]")).toHaveCount(0);
      return;
    }
    const room = page.locator("[data-room]");
    await expect(room).toHaveAttribute("data-room", "three", {
      timeout: 15_000,
    });
    await expect(room).toHaveAttribute("aria-label", /Bantay/);
    await expect(page.locator("[data-renderer] canvas")).toHaveCount(0);
  });

  test("rests the pet in the scrapbook nook on Journal", async ({ page }) => {
    await page.goto("/journal", { waitUntil: "networkidle" });
    if (!(await canDraw3d(page))) {
      // Just the pet shows in the banner.
      await expect(page.locator("[data-room]")).toHaveCount(0);
      await expect(mainPet(page)).toBeVisible();
      return;
    }
    const room = page.locator("[data-room]");
    await expect(room).toHaveAttribute("data-room", "three", {
      timeout: 30_000,
    });
    await expect(room).toHaveAttribute("aria-label", /Bantay/);
    await expect(page.locator("[data-renderer] canvas")).toHaveCount(0);
  });

  test("sits the pet by the door on Records", async ({ page }) => {
    await page.goto("/records", { waitUntil: "networkidle" });
    if (!(await canDraw3d(page))) {
      await expect(page.locator("[data-room]")).toHaveCount(0);
      await expect(mainPet(page)).toBeVisible();
      return;
    }
    const room = page.locator("[data-room]");
    await expect(room).toHaveAttribute("data-room", "three", {
      timeout: 30_000,
    });
    await expect(room).toHaveAttribute("aria-label", /Bantay/);
  });

  test("celebrates in the backyard on Galing!", async ({ page }) => {
    await page.goto(
      `/recovery/galing?pet=${MOCK_IDS.pets.bantay}&plan=${MOCK_IDS.plans.bantayLimp}`,
      { waitUntil: "networkidle" },
    );
    if (!(await canDraw3d(page))) {
      await expect(page.locator("[data-room]")).toHaveCount(0);
      await expect(mainPet(page)).toBeVisible();
      return;
    }
    const room = page.locator("[data-room]");
    await expect(room).toHaveAttribute("data-room", "three", {
      timeout: 30_000,
    });
    await expect(room).toHaveAttribute("aria-label", /Bantay/);
  });

  test("opens Records from the drawer in Home's room", async ({
    page,
  }, testInfo) => {
    // The framing is the desktop one; a mouse shows the pointer.
    test.skip(testInfo.project.name !== "desktop", "desktop framing only");
    await page.goto("/home", { waitUntil: "networkidle" });
    if (!(await canDraw3d(page))) return;
    const room = page.locator('[data-room="three"]');
    await expect(room).toBeVisible({ timeout: 30_000 });
    const box = (await room.boundingBox())!;
    // The aparador stands at the left of the room.
    const x = box.x + box.width * 0.1;
    const y = box.y + box.height * 0.6;
    await page.mouse.move(x, y);
    await expect(room.locator("canvas")).toHaveCSS("cursor", "pointer");
    // The room may still be busy loading (the frame's picture) when the
    // first tap lands, and the next page may compile on a dev server.
    await expect(async () => {
      await page.mouse.click(x, y);
      await expect(page).toHaveURL(/\/records\?pet=/, { timeout: 8_000 });
    }).toPass({ timeout: 30_000 });
  });

  test("opens the resting pet's Home from the bed", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "desktop framing only");
    await page.goto("/home", { waitUntil: "networkidle" });
    if (!(await canDraw3d(page))) return;
    const room = page.locator('[data-room="three"]');
    await expect(room).toBeVisible({ timeout: 30_000 });
    const box = (await room.boundingBox())!;
    // Mingming rests on the bed, at the right of Bantay's room.
    const x = box.x + box.width * 0.81;
    const y = box.y + box.height * 0.58;
    await page.mouse.move(x, y);
    await expect(room.locator("canvas")).toHaveCSS("cursor", "pointer");
    await expect(async () => {
      await page.mouse.click(x, y);
      await expect(page).toHaveURL(
        new RegExp(`pet=${MOCK_IDS.pets.mingming}`),
        { timeout: 8_000 },
      );
    }).toPass({ timeout: 30_000 });
  });

  test("draws a simple pet and room with the Simple pet setting", async ({
    page,
  }) => {
    await page.goto("/settings");
    await page.getByText("Simple pet", { exact: true }).click();
    await expect(
      page.getByRole("switch", { name: /Simple pet/ }),
    ).toBeChecked();

    await page.goto("/home", { waitUntil: "networkidle" });
    // The drawn room and pet, never the 3D ones.
    await expect(page.locator("[data-room]")).toHaveCount(0);
    await expect(mainPet(page)).toHaveAttribute("data-renderer", "svg");
    await expect(page.locator("canvas")).toHaveCount(0);
  });

  test("eats at home once a dose is marked as given", async ({ page }) => {
    await page.goto("/recovery", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Mark as given" }).first().click();
    const queued = await page.evaluate(
      (id) => sessionStorage.getItem(`pawgaling-moment:${id}`),
      MOCK_IDS.pets.bantay,
    );
    expect(queued).toBe("eat");

    await page.goto("/home", { waitUntil: "networkidle" });
    if (!(await canDraw3d(page))) return;
    await expect(page.locator("[data-room]")).toHaveAttribute(
      "data-room",
      "three",
      { timeout: 30_000 },
    );
    // The room took the moment to play it, once.
    await expect
      .poll(() =>
        page.evaluate(
          (id) => sessionStorage.getItem(`pawgaling-moment:${id}`),
          MOCK_IDS.pets.bantay,
        ),
      )
      .toBeNull();
  });

  test.describe("when a model can't load", () => {
    // The service worker fetches the models itself, where page.route
    // can't see it; without it, a blocked file stays blocked.
    test.use({ serviceWorkers: "block" });

    test("keeps the drawn room when the room can't load", async ({ page }) => {
      await page.route("**/rooms/living-room.glb", (route) =>
        route.fulfill({ status: 404 }),
      );
      await page.goto("/home", { waitUntil: "networkidle" });
      await expect(page.locator("[data-room]")).toHaveCount(0, {
        timeout: 20_000,
      });
      const pet = mainPet(page);
      await expect(pet).toBeVisible();
      await expect(pet).toHaveAttribute("aria-label", /Bantay/);
    });

    test("keeps the SVG pet when the model can't load", async ({ page }) => {
      await page.route("**/avatar/dog.glb", (route) =>
        route.fulfill({ status: 404 }),
      );
      await page.goto("/home", { waitUntil: "networkidle" });
      const pet = mainPet(page);

      await expect(pet.locator("canvas")).toHaveCount(0, { timeout: 20_000 });
      await expect(pet).toHaveAttribute("data-renderer", "svg");
      await expect(pet.locator("svg")).toBeVisible();
    });
  });
});
