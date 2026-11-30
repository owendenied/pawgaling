import { expect, test } from "@playwright/test";

import {
  addTestPet,
  adminClient,
  ownersConfigured,
  ownerTest,
  pushConfigured,
  signIn,
} from "./support";

// Headless Chromium always reports notifications as denied, even when
// granted, so the tests that need them ask first through a stand-in.
function allowNotifications() {
  Object.defineProperty(Notification, "permission", { get: () => "default" });
  Notification.requestPermission = async () => "granted";
}

test.describe("with push set up", () => {
  test.skip(
    !pushConfigured,
    "Needs NEXT_PUBLIC_VAPID_PUBLIC_KEY in .env.local",
  );

  test("settings explain push for each kind of phone", async ({ page }) => {
    await page.addInitScript(allowNotifications);
    await page.goto("/settings");
    if (test.info().project.name === "iphone") {
      // Apple only allows push from the Home Screen app.
      await expect(
        page.getByText(/add Pawgaling to your Home Screen first/),
      ).toBeVisible();
      return;
    }
    const push = page.getByRole("switch", { name: /Push notifications/ });
    await expect(push).toBeDisabled();
    await expect(
      page.getByText("Create an account to get reminders."),
    ).toBeVisible();
  });
});

test.describe("without push set up", () => {
  test.skip(pushConfigured, "Runs when there's no VAPID key, as in CI");

  test("settings say push isn't set up, and promise email only when it works", async ({
    page,
  }) => {
    await page.addInitScript(allowNotifications);
    await page.goto("/settings");
    // Email is only promised once EMAIL_FROM is set (it isn't in CI).
    await expect(
      page.getByText(
        /^Push notifications aren't set up in this copy of Pawgaling yet. (Email still works|Check Records for what's due).$/,
      ),
    ).toBeVisible();
    await expect(
      page.getByRole("switch", { name: /Push notifications/ }),
    ).toHaveCount(0);
    // The email row says reminders come as notifications for now until
    // EMAIL_FROM is set (as in CI), and how they reach the owner after that.
    await expect(
      page.getByText(
        /is how reminders always reach you|reminders come as notifications on this device/,
      ),
    ).toBeVisible();
  });
});

test.describe("an owner's push setting", () => {
  // Starts signed out, outside the demo, with a fresh owner.
  test.use({ storageState: { cookies: [], origins: [] } });
  test.skip(!ownersConfigured, "Needs the Supabase secret key in .env.local");
  test.skip(
    !pushConfigured,
    "Needs NEXT_PUBLIC_VAPID_PUBLIC_KEY in .env.local",
  );
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "The iPhone shows the Home Screen hint instead",
  );

  ownerTest(
    "is saved, adds push to unsent reminders and can be turned off",
    async ({ page, owner }) => {
      // Headless browsers can't reach a real push service, so the browser's
      // side is stubbed; the server, database and screen are real.
      await page.addInitScript(allowNotifications);
      await page.addInitScript(() => {
        let current: PushSubscription | null = null;
        PushManager.prototype.getSubscription = async () => current;
        PushManager.prototype.subscribe = async () => {
          const endpoint = `https://push.example/e2e-${crypto.randomUUID()}`;
          current = {
            endpoint,
            toJSON: () => ({
              endpoint,
              expirationTime: null,
              keys: { p256dh: "e2e-key", auth: "e2e-auth" },
            }),
            unsubscribe: async () => {
              current = null;
              return true;
            },
          } as unknown as PushSubscription;
          return current;
        };
      });

      const admin = adminClient();
      const petId = await addTestPet(owner);
      const { error } = await admin.from("reminders").insert({
        owner_id: owner.id,
        pet_id: petId,
        kind: "vaccine",
        title: "Kape's 5-in-1 vaccine is due today",
        due_at: "2027-03-14T09:00:00+08:00",
      });
      expect(error).toBeNull();
      const channels = async () =>
        (
          await admin
            .from("reminders")
            .select("channels")
            .eq("owner_id", owner.id)
            .single()
        ).data?.channels;

      await page.goto("/settings");
      await signIn(page, owner);
      await expect(page).toHaveURL("/settings");

      const push = page.getByRole("switch", { name: /Push notifications/ });
      await expect(push).toBeEnabled();
      await page.getByText("Push notifications", { exact: true }).click();
      await expect(
        page.getByText("Push is on for this browser."),
      ).toBeVisible();
      await expect(push).toBeChecked();
      await expect(
        page.getByRole("button", { name: "Send a test notification" }),
      ).toBeVisible();

      const { data: saved } = await admin
        .from("push_subscriptions")
        .select("endpoint, p256dh, auth")
        .eq("owner_id", owner.id);
      expect(saved).toEqual([
        {
          endpoint: expect.stringMatching(/^https:\/\/push\.example\/e2e-/),
          p256dh: "e2e-key",
          auth: "e2e-auth",
        },
      ]);
      expect(await channels()).toEqual(["email", "push"]);

      await page.getByText("Push notifications", { exact: true }).click();
      await expect(
        page.getByText(/^Push is off for this browser/),
      ).toBeVisible();
      const { data: left } = await admin
        .from("push_subscriptions")
        .select("id")
        .eq("owner_id", owner.id);
      expect(left).toEqual([]);
      expect(await channels()).toEqual(["email"]);
    },
  );
});
