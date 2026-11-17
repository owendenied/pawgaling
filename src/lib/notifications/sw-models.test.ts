import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

import { describe, expect, it, vi } from "vitest";

// public/sw.js runs in the browser as is, so it's loaded here the same
// way: as a script with its own `self`, `caches` and `fetch`.
const source = readFileSync(join(process.cwd(), "public", "sw.js"), "utf8");
const ORIGIN = "https://pawgaling.example";

function worker({
  cached,
  network,
}: {
  cached?: Response;
  network: () => Promise<Response>;
}) {
  const listeners = new Map<string, (event: unknown) => void>();
  const cache = {
    match: vi.fn(async () => cached),
    put: vi.fn(async () => undefined),
  };
  const fetch = vi.fn(network);
  runInNewContext(source, {
    self: {
      location: { origin: ORIGIN },
      addEventListener: (type: string, listener: (event: unknown) => void) =>
        listeners.set(type, listener),
    },
    caches: { open: async () => cache, keys: async () => [] },
    fetch,
    URL,
  });

  async function request(url: string, method = "GET") {
    let answer = null as Promise<Response> | null;
    const waits: Promise<unknown>[] = [];
    listeners.get("fetch")?.({
      request: { url, method },
      respondWith: (response: Promise<Response>) => {
        answer = response;
      },
      waitUntil: (work: Promise<unknown>) => waits.push(work),
    });
    const response = answer ? await answer : null;
    await Promise.all(waits);
    return response;
  }
  return { request, cache, fetch };
}

const model = `${ORIGIN}/rooms/living-room.glb`;

describe("the model cache", () => {
  it("serves a cached model at once and refreshes it", async () => {
    const old = new Response("old");
    const { request, cache, fetch } = worker({
      cached: old,
      network: async () => new Response("new"),
    });
    expect(await request(model)).toBe(old);
    expect(fetch).toHaveBeenCalled();
    expect(cache.put).toHaveBeenCalled();
  });

  it("fetches and keeps a model it doesn't have yet", async () => {
    const { request, cache } = worker({
      network: async () => new Response("model"),
    });
    expect(await (await request(model))!.text()).toBe("model");
    expect(cache.put).toHaveBeenCalled();
  });

  it("serves the cached model offline", async () => {
    const old = new Response("old");
    const { request } = worker({
      cached: old,
      network: async () => {
        throw new TypeError("offline");
      },
    });
    expect(await request(model)).toBe(old);
  });

  it("leaves pages, photos and other sites to the network", async () => {
    const { request, cache } = worker({
      network: async () => new Response("page"),
    });
    for (const url of [
      `${ORIGIN}/home`,
      `${ORIGIN}/rooms/../api/x.glb`,
      "https://storage.example/pet-media/photo.jpg?token=1",
      "https://evil.example/rooms/living-room.glb",
    ]) {
      expect(await request(url)).toBeNull();
    }
    expect(await request(model, "POST")).toBeNull();
    expect(cache.match).not.toHaveBeenCalled();
  });
});
