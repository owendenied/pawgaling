import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import type { Database } from "@/lib/supabase/database.types";

import {
  ownedPaths,
  ownerMediaPaths,
  petMediaPaths,
  removeMedia,
} from "./delete";

const OWNER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

type Client = SupabaseClient<Database>;

/** A query chain that answers every filter and resolves to `result`. */
function query(result: { data: unknown; error: unknown }) {
  const chain = {
    select: () => chain,
    eq: () => chain,
    maybeSingle: () => Promise.resolve(result),
    then: (resolve: (value: typeof result) => unknown) => resolve(result),
  };
  return chain;
}

describe("ownedPaths", () => {
  it("keeps the owner's paths once and drops the rest", () => {
    expect(
      ownedPaths(OWNER, [
        `${OWNER}/photos/a.jpg`,
        null,
        `${OWNER}/photos/a.jpg`,
        `${OTHER}/checks/b.mp4`,
        undefined,
        `${OWNER}/cards/c.jpg`,
      ]),
    ).toEqual([`${OWNER}/photos/a.jpg`, `${OWNER}/cards/c.jpg`]);
  });
});

describe("petMediaPaths", () => {
  it("collects the photo, check, check-in and card files", async () => {
    const tables: Record<string, { data: unknown; error: unknown }> = {
      pets: { data: { photo_path: `${OWNER}/photos/pet.jpg` }, error: null },
      symptom_checks: {
        data: [
          {
            check_media: [
              { path: `${OWNER}/checks/clip.mp4` },
              { path: `${OWNER}/checks/voice.webm` },
            ],
          },
        ],
        error: null,
      },
      recovery_plans: {
        data: [
          {
            check_ins: [
              { check_in_media: [{ path: `${OWNER}/checks/day2.mp4` }] },
            ],
          },
        ],
        error: null,
      },
      health_records: {
        data: [
          { source_image_path: `${OWNER}/cards/card.jpg` },
          { source_image_path: `${OWNER}/cards/card.jpg` },
          { source_image_path: null },
        ],
        error: null,
      },
    };
    const supabase = {
      from: (table: string) => query(tables[table]),
    } as unknown as Client;

    await expect(petMediaPaths(supabase, OWNER, "pet")).resolves.toEqual([
      `${OWNER}/photos/pet.jpg`,
      `${OWNER}/checks/clip.mp4`,
      `${OWNER}/checks/voice.webm`,
      `${OWNER}/checks/day2.mp4`,
      `${OWNER}/cards/card.jpg`,
    ]);
  });

  it("throws when a read fails, so nothing is deleted blind", async () => {
    const supabase = {
      from: (table: string) =>
        query(
          table === "health_records"
            ? { data: null, error: { message: "offline" } }
            : { data: [], error: null },
        ),
    } as unknown as Client;

    await expect(petMediaPaths(supabase, OWNER, "pet")).rejects.toThrow(
      "offline",
    );
  });
});

describe("ownerMediaPaths", () => {
  it("lists all folders recursively including nested sub-folders", async () => {
    const entries: Record<string, { id: string | null; name: string }[]> = {
      [OWNER]: [{ id: "0", name: "stray.jpg" }],
      [`${OWNER}/photos`]: [
        { id: "1", name: "photos.bin" },
        { id: null, name: "nested" },
      ],
      [`${OWNER}/photos/nested`]: [{ id: "2", name: "deep.jpg" }],
      [`${OWNER}/checks`]: [{ id: "3", name: "checks.bin" }],
      [`${OWNER}/cards`]: [{ id: "4", name: "cards.bin" }],
    };
    const list = vi.fn((folder: string) =>
      Promise.resolve({ data: entries[folder] ?? [], error: null }),
    );
    const supabase = {
      storage: { from: () => ({ list }) },
    } as unknown as Client;

    await expect(ownerMediaPaths(supabase, OWNER)).resolves.toEqual([
      `${OWNER}/stray.jpg`,
      `${OWNER}/photos/photos.bin`,
      `${OWNER}/photos/nested/deep.jpg`,
      `${OWNER}/checks/checks.bin`,
      `${OWNER}/cards/cards.bin`,
    ]);
    expect(list).toHaveBeenCalledWith(`${OWNER}/photos`, {
      limit: 1000,
      offset: 0,
    });
  });
});

describe("removeMedia", () => {
  it("removes in batches of 100 and counts what failed", async () => {
    const remove = vi
      .fn()
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: { message: "nope" } });
    const supabase = {
      storage: { from: () => ({ remove }) },
    } as unknown as Client;
    const paths = Array.from({ length: 150 }, (_, i) => `${OWNER}/x/${i}`);

    await expect(removeMedia(supabase, paths)).resolves.toBe(50);
    expect(remove).toHaveBeenCalledTimes(2);
    expect(remove.mock.calls[0][0]).toHaveLength(100);
  });

  it("does nothing for no paths", async () => {
    const remove = vi.fn();
    const supabase = {
      storage: { from: () => ({ remove }) },
    } as unknown as Client;

    await expect(removeMedia(supabase, [])).resolves.toBe(0);
    expect(remove).not.toHaveBeenCalled();
  });
});
