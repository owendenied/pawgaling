import { test as base, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "vite";

import { CONSENT_VERSION } from "../../src/lib/consent";

// Reads .env.local the way `next dev` does, so tests know whether this
// copy of the app has accounts (Supabase) or runs on sample data only.
const env = loadEnv("development", process.cwd(), "");

/** True when Supabase is set up and the app asks visitors to sign in. */
export const accountsConfigured = Boolean(
  env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

/**
 * True when the tests can also make throwaway owners, which needs the
 * secret key. CI has neither, so these tests run only on a set-up laptop.
 */
export const ownersConfigured =
  accountsConfigured && Boolean(env.SUPABASE_SECRET_KEY);

/**
 * True when the app was built with a VAPID public key, so browsers can
 * turn push on. CI has none, so push's own tests run only on a set-up
 * laptop, and CI checks the "not set up" message instead.
 */
export const pushConfigured = Boolean(env.NEXT_PUBLIC_VAPID_PUBLIC_KEY);

/** A Supabase client with the secret key, for setting up and checking. */
export function adminClient() {
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Adds a dog named Kape for the owner, straight into the database, with
 * the consent onboarding records before any pet is saved.
 *
 * @returns The pet's id.
 */
export async function addTestPet(owner: TestOwner): Promise<string> {
  const consent = await adminClient()
    .from("consents")
    .insert({ owner_id: owner.id, version: CONSENT_VERSION });
  if (consent.error) throw consent.error;
  const { data, error } = await adminClient()
    .from("pets")
    .insert({
      owner_id: owner.id,
      name: "Kape",
      species: "dog",
      breed: "Aspin",
      is_mixed_breed: true,
      birth_date: "2024-03-01",
      traits: {
        coatPrimary: "#C68642",
        coatSecondary: "#F3E3C7",
        pattern: 1,
        ears: 1,
        tail: 1,
        build: 1,
      },
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export interface TestOwner {
  id: string;
  email: string;
  password: string;
}

/**
 * Tests with a fresh owner account, deleted afterwards with their photos
 * and check media (their rows go with the account).
 */
export const ownerTest = base.extend<{ owner: TestOwner }>({
  // Playwright reads fixture dependencies from the first argument.
  owner: async ({}, provide, testInfo) => {
    const admin = adminClient();
    const email = `e2e-${testInfo.project.name}-${Date.now()}@example.com`;
    const password = `pawgaling-${crypto.randomUUID()}`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error) throw error;
    const id = data.user.id;

    await provide({ id, email, password });

    for (const folder of [`${id}/photos`, `${id}/checks`]) {
      const { data: files } = await admin.storage
        .from("pet-media")
        .list(folder);
      if (files?.length) {
        await admin.storage
          .from("pet-media")
          .remove(files.map((file) => `${folder}/${file.name}`));
      }
    }
    await admin.auth.admin.deleteUser(id);
  },
});

/**
 * Signs in through the form on the sign-in screen it was sent to, and
 * waits until the app has moved on.
 */
export async function signIn(page: Page, owner: TestOwner) {
  await page.getByLabel("Email").fill(owner.email);
  await page.getByLabel("Password").fill(owner.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  // Signing in is a round trip to Supabase, which can take longer than
  // the usual 5 s when every device in the run signs in at once.
  await page.waitForURL((url) => url.pathname !== "/sign-in", {
    timeout: 20_000,
  });
}

/**
 * Waits until the page has hydrated. Next mounts its route announcer only
 * then, and on a slow dev server WebKit can take a tap or a tick before
 * that, which hydration then drops.
 */
export async function waitForHydration(page: Page) {
  await page.locator("next-route-announcer").waitFor({ state: "attached" });
}
