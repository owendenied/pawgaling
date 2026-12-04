import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { matchRedFlags, redFlagRuleSchema } from "@/lib/safety/red-flags";
import type { Database } from "@/lib/supabase/database.types";

/*
 * Proves that row-level security keeps each owner's data private, against
 * the linked Supabase project. Two throwaway owners are created with the
 * secret key and deleted again at the end, along with everything they
 * made. Run with `pnpm test:db`; CI has no secrets and never runs it.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;
if (!url || !publishableKey || !secretKey) {
  throw new Error(
    "pnpm test:db needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY in .env.local",
  );
}

type Client = SupabaseClient<Database>;
interface Owner {
  id: string;
  client: Client;
}

const BUCKET = "pet-media";
const TRAITS = {
  coatPrimary: "#C68642",
  coatSecondary: "#F3E3C7",
  pattern: 1,
  ears: 1,
  tail: 1,
  build: 1,
};

// Clients keep their session in memory only, so the owners never mix.
function newClient(key: string): Client {
  return createClient<Database>(url!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const admin = newClient(secretKey);
const anon = newClient(publishableKey);
const run = crypto.randomUUID().slice(0, 8);
const password = `${crypto.randomUUID()}-Aa1`;
const created: string[] = [];
const uploaded: string[] = [];

async function createOwner(label: string): Promise<Owner> {
  const email = `rls-${label}-${run}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  created.push(data.user.id);

  const client = newClient(publishableKey!);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, client };
}

async function addPet(owner: Owner, name: string): Promise<string> {
  const { data, error } = await owner.client
    .from("pets")
    .insert({
      name,
      species: "dog",
      breed: "Aspin",
      is_mixed_breed: true,
      birth_date: "2023-06-15",
      traits: TRAITS,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

let a: Owner;
let b: Owner;
let petOfA: string;

beforeAll(async () => {
  a = await createOwner("a");
  b = await createOwner("b");
  petOfA = await addPet(a, "Bantay");
});

afterAll(async () => {
  if (uploaded.length > 0) {
    await admin.storage.from(BUCKET).remove(uploaded);
  }
  for (const id of created) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) {
      console.error(`Delete test user ${id} by hand: ${error.message}`);
    }
  }
});

describe("pets", () => {
  it("are visible to their owner only", async () => {
    const own = await a.client.from("pets").select("id").eq("id", petOfA);
    expect(own.data).toEqual([{ id: petOfA }]);

    const other = await b.client.from("pets").select("id").eq("id", petOfA);
    expect(other.error).toBeNull();
    expect(other.data).toEqual([]);
  });

  it("can't be changed or deleted by another owner", async () => {
    const update = await b.client
      .from("pets")
      .update({ name: "Taken" })
      .eq("id", petOfA)
      .select();
    expect(update.data ?? []).toEqual([]);

    await b.client.from("pets").delete().eq("id", petOfA);

    const { data } = await admin
      .from("pets")
      .select("name")
      .eq("id", petOfA)
      .single();
    expect(data?.name).toBe("Bantay");
  });

  it("can't be added for another owner", async () => {
    const { error } = await b.client.from("pets").insert({
      owner_id: a.id,
      name: "Sneaky",
      species: "cat",
      breed: "Puspin",
      is_mixed_breed: true,
      birth_date: "2022-01-01",
      traits: TRAITS,
    });
    expect(error?.code).toBe("42501");
  });

  it("can't point at a photo in another owner's folder", async () => {
    const { error } = await b.client
      .from("pets")
      .update({ photo_path: `${a.id}/photos/x.jpg` })
      .eq("owner_id", b.id);
    // No rows for b yet, so add one and try again on it.
    expect(error).toBeNull();
    const petOfB = await addPet(b, "Choco");
    const second = await b.client
      .from("pets")
      .update({ photo_path: `${a.id}/photos/x.jpg` })
      .eq("id", petOfB);
    expect(second.error?.code).toBe("23514");

    const traversal = await b.client
      .from("pets")
      .update({ photo_path: `${b.id}/../${a.id}/photos/x.jpg` })
      .eq("id", petOfB);
    expect(traversal.error?.code).toBe("23514");
  });
});

describe("health records and reminders", () => {
  it("can't be attached to another owner's pet", async () => {
    const record = await b.client.from("health_records").insert({
      pet_id: petOfA,
      kind: "vaccine",
      name: "Anti-rabies",
      given_on: "2026-10-01",
    });
    // (owner b, pet of a) doesn't exist in pets.
    expect(record.error?.code).toBe("23503");

    const reminder = await b.client.from("reminders").insert({
      pet_id: petOfA,
      kind: "vaccine",
      title: "Anti-rabies due",
      due_at: "2027-10-01T09:00:00+08:00",
    });
    expect(reminder.error?.code).toBe("23503");
  });

  it("are visible to their owner only", async () => {
    const { error } = await a.client.from("health_records").insert({
      pet_id: petOfA,
      kind: "deworming",
      name: "Deworming",
      given_on: "2026-10-01",
    });
    expect(error).toBeNull();

    const own = await a.client.from("health_records").select("id");
    expect(own.data).toHaveLength(1);
    const other = await b.client.from("health_records").select("id");
    expect(other.data).toEqual([]);
  });

  it("always remind by email", async () => {
    const { error } = await a.client.from("reminders").insert({
      pet_id: petOfA,
      kind: "deworming",
      title: "Deworming due",
      due_at: "2027-01-01T09:00:00+08:00",
      channels: ["push"],
    });
    expect(error?.code).toBe("23514");
  });
});

describe("record reminders", () => {
  async function recordOfA(): Promise<string> {
    const { data, error } = await a.client
      .from("health_records")
      .insert({
        pet_id: petOfA,
        kind: "vaccine",
        name: "5-in-1",
        given_on: "2026-10-01",
        next_due_on: "2027-10-01",
      })
      .select("id")
      .single();
    if (error) throw error;
    return data.id;
  }

  it("can't point at another owner's record", async () => {
    const record = await recordOfA();
    const petOfB = await addPet(b, "Kulot");
    const { error } = await b.client.from("reminders").insert({
      pet_id: petOfB,
      health_record_id: record,
      kind: "vaccine",
      title: "Taken reminder",
      due_at: "2027-10-01T09:00:00+08:00",
    });
    // (owner b, record of a) doesn't exist in health_records.
    expect(error?.code).toBe("23503");
  });

  it("go with the record they come from, once per moment", async () => {
    const record = await recordOfA();
    const reminder = {
      pet_id: petOfA,
      health_record_id: record,
      kind: "vaccine" as const,
      title: "Bantay's 5-in-1 vaccine is due today",
      due_at: "2027-10-01T09:00:00+08:00",
    };
    expect(
      (await a.client.from("reminders").insert(reminder)).error,
    ).toBeNull();
    const twice = await a.client.from("reminders").insert(reminder);
    expect(twice.error?.code).toBe("23505");

    await a.client.from("health_records").delete().eq("id", record);
    const { data } = await a.client
      .from("reminders")
      .select("id")
      .eq("health_record_id", record);
    expect(data).toEqual([]);
  });
});

describe("push subscriptions", () => {
  it("are written by the server and visible to their owner only", async () => {
    const endpoint = `https://push.example/${run}`;
    // Owners can't add rows: the server saves them with the secret key.
    const own = await a.client
      .from("push_subscriptions")
      .insert({ endpoint, p256dh: "p", auth: "a" });
    expect(own.error?.code).toBe("42501");

    const saved = await admin
      .from("push_subscriptions")
      .insert({ owner_id: a.id, endpoint, p256dh: "p", auth: "a" });
    expect(saved.error).toBeNull();

    expect(
      (await a.client.from("push_subscriptions").select("endpoint")).data,
    ).toEqual([{ endpoint }]);
    expect(
      (await b.client.from("push_subscriptions").select("id")).data,
    ).toEqual([]);
    expect(
      (await anon.from("push_subscriptions").select("id")).data ?? [],
    ).toEqual([]);

    // Another owner can't delete it; its owner can.
    await b.client.from("push_subscriptions").delete().eq("endpoint", endpoint);
    expect(
      (await a.client.from("push_subscriptions").select("id")).data,
    ).toHaveLength(1);
    await a.client.from("push_subscriptions").delete().eq("endpoint", endpoint);
    expect(
      (await a.client.from("push_subscriptions").select("id")).data,
    ).toEqual([]);
  });
});

describe("vet summaries", () => {
  const written = {
    overview: "Bantay has been limping on his back left leg.",
    timeline: [],
    questionsForVet: [],
  };

  it("are their owner's only, one per pet", async () => {
    const forA = await b.client
      .from("vet_summaries")
      .insert({ pet_id: petOfA, written });
    // (owner b, pet of a) doesn't exist in pets.
    expect(forA.error?.code).toBe("23503");

    const own = await a.client
      .from("vet_summaries")
      .insert({ pet_id: petOfA, written });
    expect(own.error).toBeNull();
    const second = await a.client
      .from("vet_summaries")
      .insert({ pet_id: petOfA, written });
    expect(second.error?.code).toBe("23505");

    expect((await b.client.from("vet_summaries").select("id")).data).toEqual(
      [],
    );

    // Owners cannot forge AI attribution columns directly via PostgREST.
    const forged = await a.client
      .from("vet_summaries")
      .update({ model: "fake-model", prompt_version: "v99" })
      .eq("pet_id", petOfA);
    expect(forged.error?.code).toBe("42501");
  });
});

describe("summary links", () => {
  it("are made by the server and can only be revoked by their owner", async () => {
    const link = {
      pet_id: petOfA,
      token_hash: "a".repeat(64),
      content: { pet: { name: "Bantay" } },
      expires_at: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    };
    // Owners can't make links: a link could then carry made-up results.
    const own = await a.client
      .from("summary_links")
      .insert({ ...link, owner_id: a.id });
    expect(own.error?.code).toBe("42501");

    const made = await admin
      .from("summary_links")
      .insert({ ...link, owner_id: a.id })
      .select("id")
      .single();
    expect(made.error).toBeNull();
    const id = made.data!.id;

    expect((await a.client.from("summary_links").select("id")).data).toEqual([
      { id },
    ]);
    expect((await b.client.from("summary_links").select("id")).data).toEqual(
      [],
    );
    expect((await anon.from("summary_links").select("id")).data ?? []).toEqual(
      [],
    );

    const longer = await a.client
      .from("summary_links")
      .update({
        expires_at: new Date(Date.now() + 29 * 86_400_000).toISOString(),
      })
      .eq("id", id);
    expect(longer.error?.code).toBe("42501");
    const content = await a.client
      .from("summary_links")
      .update({ content: { pet: { name: "Taken" } } })
      .eq("id", id);
    expect(content.error?.code).toBe("42501");

    await b.client
      .from("summary_links")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id);
    const revoke = await a.client
      .from("summary_links")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id)
      .select("revoked_at")
      .single();
    expect(revoke.error).toBeNull();
    expect(revoke.data?.revoked_at).not.toBeNull();

    // A revoked link cannot be re-opened by clearing revoked_at.
    const unrevoke = await a.client
      .from("summary_links")
      .update({ revoked_at: null })
      .eq("id", id)
      .select("revoked_at");
    expect(unrevoke.data ?? []).toEqual([]);
  });

  it("can't outlive 30 days", async () => {
    const { error } = await admin.from("summary_links").insert({
      owner_id: a.id,
      pet_id: petOfA,
      token_hash: "b".repeat(64),
      content: {},
      expires_at: new Date(Date.now() + 31 * 86_400_000).toISOString(),
    });
    expect(error?.code).toBe("23514");
  });
});

describe("consents", () => {
  it("are recorded with the server's time and can't be edited", async () => {
    const insert = await a.client
      .from("consents")
      .insert({ version: "test" })
      .select("version, accepted_at")
      .single();
    expect(insert.error).toBeNull();
    expect(insert.data?.version).toBe("test");

    const backdated = await a.client
      .from("consents")
      .insert({ version: "test", accepted_at: "2020-01-01T00:00:00Z" });
    expect(backdated.error?.code).toBe("42501");

    const edit = await a.client
      .from("consents")
      .update({ version: "other" })
      .eq("owner_id", a.id);
    expect(edit.error?.code).toBe("42501");

    const remove = await a.client
      .from("consents")
      .delete()
      .eq("owner_id", a.id);
    expect(remove.error?.code).toBe("42501");
  });

  it("are visible to their owner only", async () => {
    const other = await b.client
      .from("consents")
      .select("id")
      .eq("owner_id", a.id);
    expect(other.data).toEqual([]);
  });
});

describe("visitors who aren't signed in", () => {
  it("can't read any table", async () => {
    for (const table of [
      "pets",
      "health_records",
      "reminders",
      "consents",
      "symptom_checks",
      "check_media",
      "recovery_plans",
      "check_ins",
      "check_in_media",
      "medications",
      "dose_logs",
      "pet_measurements",
      "pet_questions",
    ] as const) {
      const { data } = await anon.from(table).select("id");
      expect(data ?? []).toEqual([]);
    }
  });
});

describe("measurements", () => {
  it("are their owner's only, one daily answer per kind and day", async () => {
    const energy = await a.client
      .from("pet_measurements")
      .insert({
        pet_id: petOfA,
        kind: "energy_level",
        value: 1,
        method: "daily_check",
      })
      .select("id, measured_on")
      .single();
    expect(energy.error).toBeNull();

    // A second answer today is an update, not a new row.
    const again = await a.client.from("pet_measurements").insert({
      pet_id: petOfA,
      kind: "energy_level",
      value: 2,
      method: "daily_check",
    });
    expect(again.error?.code).toBe("23505");
    const changed = await a.client
      .from("pet_measurements")
      .update({ value: 2 })
      .eq("id", energy.data!.id)
      .select("value")
      .single();
    expect(changed.data?.value).toBe(2);

    const seenByB = await b.client.from("pet_measurements").select("id");
    expect(seenByB.data).toEqual([]);
    const changedByB = await b.client
      .from("pet_measurements")
      .update({ value: 0 })
      .eq("id", energy.data!.id)
      .select("id");
    expect(changedByB.data).toEqual([]);
    const deletedByB = await b.client
      .from("pet_measurements")
      .delete()
      .eq("id", energy.data!.id)
      .select("id");
    expect(deletedByB.data).toEqual([]);
  });

  it("can't be added for another owner's pet or with impossible values", async () => {
    const forA = await b.client.from("pet_measurements").insert({
      pet_id: petOfA,
      kind: "breaths_per_min",
      value: 24,
      method: "tap",
      context: "asleep",
    });
    expect(forA.error).not.toBeNull();

    for (const row of [
      // A breath count needs what the pet was doing.
      { kind: "breaths_per_min", value: 24, method: "tap" },
      // Outside what a pet can breathe.
      { kind: "breaths_per_min", value: 400, method: "tap", context: "asleep" },
      // A daily answer is a level, 0 to 2.
      { kind: "appetite_level", value: 5, method: "daily_check" },
    ] as const) {
      const { error } = await a.client
        .from("pet_measurements")
        .insert({ pet_id: petOfA, ...row });
      expect(error?.code).toBe("23514");
    }
  });

  it("take their day from the server, never the owner", async () => {
    const backdated = await a.client.from("pet_measurements").insert({
      pet_id: petOfA,
      kind: "breaths_per_min",
      value: 20,
      method: "tap",
      context: "asleep",
      measured_on: "2026-01-01",
    });
    expect(backdated.error?.code).toBe("42501");
  });
});

describe("measurement rules", () => {
  it("are read by everyone, with their source, and changed only by migrations", async () => {
    const { data } = await anon
      .from("measurement_rules")
      .select("code, above, source, vet_reviewed");
    expect(data?.map((rule) => rule.code)).toEqual(
      expect.arrayContaining(["sleeping_breaths_dog", "sleeping_breaths_cat"]),
    );
    for (const rule of data ?? []) {
      expect(rule.source.length).toBeGreaterThan(20);
      expect(rule.vet_reviewed).toBe(false);
    }

    const added = await a.client.from("measurement_rules").insert({
      code: "made_up",
      kind: "breaths_per_min",
      context: "asleep",
      above: 10,
      message: "Made up",
      source: "Made up",
    });
    expect(added.error?.code).toBe("42501");
    const loosened = await a.client
      .from("measurement_rules")
      .update({ above: 99 })
      .eq("code", "sleeping_breaths_dog");
    expect(loosened.error?.code).toBe("42501");
  });
});

describe("symptom checks", () => {
  async function addCheck(owner: Owner, petId: string) {
    return owner.client
      .from("symptom_checks")
      .insert({ pet_id: petId, description: "Limping", person_bitten: false })
      .select("id, status, result")
      .single();
  }

  it("are saved as analyzing and visible to their owner only", async () => {
    const { data, error } = await addCheck(a, petOfA);
    expect(error).toBeNull();
    expect(data).toMatchObject({ status: "analyzing", result: null });

    const { data: seen } = await b.client
      .from("symptom_checks")
      .select("id")
      .eq("id", data!.id);
    expect(seen).toEqual([]);
  });

  it("can't be added for another owner's pet", async () => {
    const { error } = await addCheck(b, petOfA);
    expect(error?.code).toBe("23503");
  });

  it("never take a status or result from the owner", async () => {
    const { data } = await addCheck(a, petOfA);
    const forged = await a.client
      .from("symptom_checks")
      .update({ status: "done", urgency: "monitor", result: {} })
      .eq("id", data!.id);
    expect(forged.error?.code).toBe("42501");

    const done = await a.client.from("symptom_checks").insert({
      pet_id: petOfA,
      person_bitten: false,
      status: "done",
    });
    expect(done.error?.code).toBe("42501");
  });

  it("only take media in their owner's folder while being analyzed", async () => {
    const { data } = await addCheck(a, petOfA);
    const media = (path: string, client = a.client) =>
      client.from("check_media").insert({
        check_id: data!.id,
        kind: "video",
        path,
        duration_seconds: 12,
      });

    expect((await media(`${b.id}/checks/clip.mp4`)).error?.code).toBe("23514");
    expect(
      (await media(`${b.id}/checks/clip.mp4`, b.client)).error,
    ).not.toBeNull();
    expect((await media(`${a.id}/checks/clip.mp4`)).error).toBeNull();

    // Once finalized (by the server), nothing more can be attached.
    await admin
      .from("symptom_checks")
      .update({
        status: "done",
        urgency: "monitor",
        result: { finalized: true },
        finalized_at: new Date().toISOString(),
      })
      .eq("id", data!.id);
    const late = await a.client.from("check_media").insert({
      check_id: data!.id,
      kind: "voice_note",
      path: `${a.id}/checks/late.webm`,
    });
    expect(late.error?.code).toBe("42501");
  });

  it("can be deleted by their owner", async () => {
    const { data } = await addCheck(a, petOfA);
    await a.client.from("symptom_checks").delete().eq("id", data!.id);
    const { data: left } = await admin
      .from("symptom_checks")
      .select("id")
      .eq("id", data!.id);
    expect(left).toEqual([]);
  });
});

describe("recovery", () => {
  const tomorrow = () => new Date(Date.now() + 86_400_000).toISOString();

  // A pet of its own for each plan, since a pet has one active plan.
  async function startPlan(owner: Owner, petId?: string) {
    const pet = petId ?? (await addPet(owner, "Kape"));
    const { data, error } = await owner.client
      .from("recovery_plans")
      .insert({
        pet_id: pet,
        title: "Limping, back left leg",
        urgency: "see_vet_soon",
        watch_for: ["Not putting any weight on the leg"],
      })
      .select("id, pet_id, status, ended_on")
      .single();
    if (error) throw error;
    return data;
  }

  async function scheduleCheckIn(owner: Owner, planId: string) {
    return owner.client
      .from("check_ins")
      .insert({ plan_id: planId, due_at: tomorrow() })
      .select("id")
      .single();
  }

  it("plans are their owner's only, one active per pet", async () => {
    const plan = await startPlan(a);
    expect(plan).toMatchObject({ status: "active", ended_on: null });

    const { data: seen } = await b.client
      .from("recovery_plans")
      .select("id")
      .eq("id", plan.id);
    expect(seen).toEqual([]);

    // A pet of A's with no plan yet, so only ownership can stop B.
    const forPetOfA = await b.client.from("recovery_plans").insert({
      pet_id: await addPet(a, "Mochi"),
      title: "Not mine",
      urgency: "monitor",
      watch_for: ["Anything"],
    });
    expect(forPetOfA.error?.code).toBe("23503");

    const second = await a.client.from("recovery_plans").insert({
      pet_id: plan.pet_id,
      title: "Another",
      urgency: "monitor",
      watch_for: ["Anything"],
    });
    expect(second.error?.code).toBe("23505");
  });

  it("can be finished by their owner, whose urgency only the server sets", async () => {
    const plan = await startPlan(a);
    const lowered = await a.client
      .from("recovery_plans")
      .update({ urgency: "monitor" })
      .eq("id", plan.id);
    expect(lowered.error?.code).toBe("42501");
    // Nor the recap, which only the server writes.
    const recap = await a.client
      .from("recovery_plans")
      .update({ recap: { story: "Made up" } })
      .eq("id", plan.id);
    expect(recap.error?.code).toBe("42501");

    // started_on is Manila's date, so ended_on must be too.
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Manila",
    }).format(new Date());
    const finished = await a.client
      .from("recovery_plans")
      .update({ status: "recovered", ended_on: today })
      .eq("id", plan.id)
      .select("status");
    expect(finished.data).toEqual([{ status: "recovered" }]);
    // Finishing frees the pet for a new plan.
    await expect(startPlan(a, plan.pet_id)).resolves.toBeTruthy();
  });

  it("check-ins are answered once by their owner, never with a result", async () => {
    const plan = await startPlan(a);
    expect((await scheduleCheckIn(b, plan.id)).error?.code).toBe("23503");
    const { data: checkIn } = await scheduleCheckIn(a, plan.id);

    const forged = await a.client
      .from("check_ins")
      .update({ urgency: "monitor", result: {} })
      .eq("id", checkIn!.id);
    expect(forged.error?.code).toBe("42501");

    const answer = () =>
      a.client
        .from("check_ins")
        .update({
          completed_at: new Date().toISOString(),
          answers: { eating: "normal", energy: "normal" },
        })
        .eq("id", checkIn!.id)
        .select("id");
    expect((await answer()).data).toHaveLength(1);
    // Answered once: a second answer changes nothing.
    expect((await answer()).data).toEqual([]);

    const late = await a.client.from("check_in_media").insert({
      check_in_id: checkIn!.id,
      kind: "video",
      path: `${a.id}/checks/late.mp4`,
    });
    expect(late.error?.code).toBe("42501");
  });

  it("check-in media stays in its owner's folder", async () => {
    const plan = await startPlan(a);
    const { data: checkIn } = await scheduleCheckIn(a, plan.id);
    const media = (path: string) =>
      a.client
        .from("check_in_media")
        .insert({ check_in_id: checkIn!.id, kind: "photo", path });
    expect((await media(`${b.id}/checks/photo.jpg`)).error?.code).toBe("23514");
    expect((await media(`${a.id}/checks/photo.jpg`)).error).toBeNull();
  });

  it("medicines and dose logs are their owner's only", async () => {
    const plan = await startPlan(a);
    const medicine = {
      plan_id: plan.id,
      name: "As on the prescription",
      instructions: "As written by the vet",
      dose_times: ["08:00", "20:00"],
      start_on: "2026-10-30",
    };
    const theirs = await b.client.from("medications").insert(medicine);
    expect(theirs.error?.code).toBe("23503");
    const badTime = await a.client
      .from("medications")
      .insert({ ...medicine, dose_times: ["8am"] });
    expect(badTime.error?.code).toBe("23514");
    const { data: med } = await a.client
      .from("medications")
      .insert(medicine)
      .select("id")
      .single();

    const dose = { medication_id: med!.id, scheduled_for: tomorrow() };
    expect((await a.client.from("dose_logs").insert(dose)).error).toBeNull();
    // Marking the same dose twice keeps one log.
    expect((await a.client.from("dose_logs").insert(dose)).error?.code).toBe(
      "23505",
    );
    // Another time, so only ownership can stop B.
    const theirDose = { ...dose, scheduled_for: new Date().toISOString() };
    expect(
      (await b.client.from("dose_logs").insert(theirDose)).error?.code,
    ).toBe("23503");
    const { data: seen } = await b.client
      .from("medications")
      .select("id")
      .eq("id", med!.id);
    expect(seen).toEqual([]);
  });

  it("reminders can only point at their owner's check-in", async () => {
    const plan = await startPlan(a);
    const { data: checkIn } = await scheduleCheckIn(a, plan.id);
    const petOfB = await addPet(b, "Mingming");
    const reminder = {
      kind: "check_in" as const,
      title: "Check-in",
      due_at: tomorrow(),
      check_in_id: checkIn!.id,
    };
    const theirs = await b.client
      .from("reminders")
      .insert({ ...reminder, pet_id: petOfB });
    expect(theirs.error?.code).toBe("23503");
    const ours = await a.client
      .from("reminders")
      .insert({ ...reminder, pet_id: plan.pet_id });
    expect(ours.error).toBeNull();
  });
});

describe("red-flag rules", () => {
  it("are read by everyone and changed only by migrations", async () => {
    const { data } = await anon
      .from("red_flag_rules")
      .select("code, question, vet_reviewed");
    expect(data?.map((rule) => rule.code)).toContain("breathing");

    const added = await a.client.from("red_flag_rules").insert({
      code: "made_up",
      message: "Made up",
      keywords: ["made up"],
    });
    expect(added.error?.code).toBe("42501");
    const switchedOff = await a.client
      .from("red_flag_rules")
      .update({ active: false })
      .eq("code", "breathing");
    expect(switchedOff.error?.code).toBe("42501");
  });

  // Keywords match whole words in order, so each common wording needs its
  // own keyword. These are the ones the Dec 3, 2026 eval batch found missing.
  it("catch the Filipino and Taglish wordings of trouble breathing", async () => {
    const { data, error } = await anon
      .from("red_flag_rules")
      .select("id, code, species, question, keywords, message, vet_reviewed")
      .eq("code", "breathing");
    expect(error).toBeNull();
    const rules = (data ?? []).map((row) =>
      redFlagRuleSchema.parse({ ...row, vetReviewed: row.vet_reviewed }),
    );
    const flagged = (text: string) =>
      matchRedFlags(rules, { species: "dog", answers: {}, texts: [text] })
        .length > 0;

    for (const text of [
      "Nahihirapang huminga si Bantay kanina.",
      "Hirap siyang huminga pag gabi.",
      "Parang hindi siya makahinga.",
      "Di sya makahinga, ano gagawin ko?",
      "Hirap sa paghinga, nakabuka ang bibig.",
      "Hirap mag-breathe si Mingming.",
      "She has difficulty in breathing.",
      "My dog cant breathe!",
    ]) {
      expect(flagged(text), text).toBe(true);
    }
    for (const text of [
      "Hindi siya nahihirapang huminga.",
      "Wala namang hirap sa paghinga.",
    ]) {
      expect(flagged(text), text).toBe(false);
    }
  });
});

describe("breed risks", () => {
  it("are read by everyone and changed only by migrations", async () => {
    const { data } = await anon
      .from("breed_risks")
      .select("breed, risk, vet_reviewed");
    expect(data).toContainEqual({
      breed: "Shih Tzu",
      risk: "Flat face",
      vet_reviewed: false,
    });

    const added = await a.client.from("breed_risks").insert({
      species: "dog",
      breed: "Made up",
      risk: "Made up",
      note: "Made up",
    });
    expect(added.error?.code).toBe("42501");
    const rewritten = await a.client
      .from("breed_risks")
      .update({ note: "Nothing to worry about" })
      .eq("breed", "Shih Tzu");
    expect(rewritten.error?.code).toBe("42501");
  });
});

describe("AI usage and cache", () => {
  it("are out of owners' reach, even their own rows", async () => {
    // The server logs calls with the secret key. An owner who could write
    // here could reset their own daily cap.
    const logged = await admin
      .from("ai_calls")
      .insert({
        owner_id: a.id,
        task: "traits",
        model: `rls-test-${run}`,
        outcome: "ok",
        duration_ms: 1,
      })
      .select("id")
      .single();
    expect(logged.error).toBeNull();

    for (const table of ["ai_calls", "ai_cache"] as const) {
      expect((await a.client.from(table).select("id")).error?.code).toBe(
        "42501",
      );
      expect((await anon.from(table).select("id")).error?.code).toBe("42501");
    }
    const insert = await a.client.from("ai_calls").insert({
      task: "traits",
      model: "made-up",
      outcome: "ok",
      duration_ms: 1,
    });
    expect(insert.error?.code).toBe("42501");
    const remove = await a.client
      .from("ai_calls")
      .delete()
      .eq("owner_id", a.id);
    expect(remove.error?.code).toBe("42501");

    await admin.from("ai_calls").delete().eq("id", logged.data!.id);
  });
});

describe("pet media", () => {
  const photo = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], {
    type: "image/jpeg",
  });

  it("stays in its owner's folder", async () => {
    const path = `${a.id}/photos/${run}.jpg`;
    const upload = await a.client.storage.from(BUCKET).upload(path, photo, {
      contentType: "image/jpeg",
    });
    expect(upload.error).toBeNull();
    uploaded.push(path);

    const own = await a.client.storage.from(BUCKET).createSignedUrl(path, 60);
    expect(own.error).toBeNull();

    const read = await b.client.storage.from(BUCKET).download(path);
    expect(read.error).not.toBeNull();
    const sign = await b.client.storage.from(BUCKET).createSignedUrl(path, 60);
    expect(sign.error).not.toBeNull();
    const anonRead = await anon.storage.from(BUCKET).download(path);
    expect(anonRead.error).not.toBeNull();
  });

  it("can't be uploaded into another owner's folder", async () => {
    const path = `${a.id}/photos/${run}-from-b.jpg`;
    const upload = await b.client.storage.from(BUCKET).upload(path, photo, {
      contentType: "image/jpeg",
    });
    expect(upload.error).not.toBeNull();

    const signed = await b.client.storage
      .from(BUCKET)
      .createSignedUploadUrl(path);
    expect(signed.error).not.toBeNull();
  });

  it("only accepts the file types the app makes", async () => {
    const path = `${a.id}/photos/${run}.png`;
    const upload = await a.client.storage
      .from(BUCKET)
      .upload(path, new Blob([new Uint8Array([0x89, 0x50])]), {
        contentType: "image/png",
      });
    expect(upload.error).not.toBeNull();
  });
});

describe("questions about a pet", () => {
  const answer = {
    kind: "answer",
    text: "Keep doing his check-ins.",
    watchFor: ["The limp comes back"],
    suggestCheck: false,
    bite: false,
    model: "rls-test",
    promptVersion: "ask.v1",
  };

  // Only the server writes questions, after the safety steps.
  async function serverAsks(owner: Owner, petId: string) {
    return admin
      .from("pet_questions")
      .insert({
        owner_id: owner.id,
        pet_id: petId,
        question: "Is he getting better?",
        kind: "answer",
        answer,
        raw_output: JSON.stringify(answer),
      })
      .select("id")
      .single();
  }

  it("are written by the server only and read by their owner only", async () => {
    const forged = await a.client.from("pet_questions").insert({
      owner_id: a.id,
      pet_id: petOfA,
      question: "Is he getting better?",
      kind: "answer",
      answer,
    });
    expect(forged.error?.code).toBe("42501");

    const { data, error } = await serverAsks(a, petOfA);
    expect(error).toBeNull();

    const own = await a.client
      .from("pet_questions")
      .select("id, question, answer, for_vet")
      .eq("id", data!.id);
    expect(own.data).toMatchObject([{ id: data!.id, for_vet: false }]);
    const other = await b.client
      .from("pet_questions")
      .select("id")
      .eq("id", data!.id);
    expect(other.data).toEqual([]);
  });

  it("keep the model's raw output from owners", async () => {
    const { data } = await serverAsks(a, petOfA);
    const raw = await a.client
      .from("pet_questions")
      .select("raw_output")
      .eq("id", data!.id);
    expect(raw.error?.code).toBe("42501");
  });

  it("can be marked for the vet and deleted by their owner, never rewritten", async () => {
    const { data } = await serverAsks(a, petOfA);
    const id = data!.id;

    const rewrite = await a.client
      .from("pet_questions")
      .update({ answer: { ...answer, text: "Made up." } })
      .eq("id", id);
    expect(rewrite.error?.code).toBe("42501");

    const byB = await b.client
      .from("pet_questions")
      .update({ for_vet: true })
      .eq("id", id)
      .select("id");
    expect(byB.data).toEqual([]);
    const deletedByB = await b.client
      .from("pet_questions")
      .delete()
      .eq("id", id)
      .select("id");
    expect(deletedByB.data).toEqual([]);

    const marked = await a.client
      .from("pet_questions")
      .update({ for_vet: true })
      .eq("id", id)
      .select("for_vet");
    expect(marked.data).toEqual([{ for_vet: true }]);
    const deleted = await a.client
      .from("pet_questions")
      .delete()
      .eq("id", id)
      .select("id");
    expect(deleted.data).toEqual([{ id }]);
  });

  it("can't be tied to another owner's pet, even by the server", async () => {
    const { error } = await serverAsks(b, petOfA);
    expect(error?.code).toBe("23503");
  });

  it("keep the model's output with every AI answer and never with the medicine reply", async () => {
    const noRaw = await admin.from("pet_questions").insert({
      owner_id: a.id,
      pet_id: petOfA,
      question: "Is he getting better?",
      kind: "answer",
      answer,
    });
    expect(noRaw.error?.code).toBe("23514");

    const medicineWithRaw = await admin.from("pet_questions").insert({
      owner_id: a.id,
      pet_id: petOfA,
      question: "Can I give him paracetamol?",
      kind: "medicine",
      answer: { kind: "medicine", bite: false },
      raw_output: "{}",
    });
    expect(medicineWithRaw.error?.code).toBe("23514");
  });
});
