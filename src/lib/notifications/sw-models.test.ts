import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

import { describe, expect, it, vi } from "vitest";

// public/sw.js runs in the browser as is, so it's loaded here the same
// way: as a script with its own `self` and `caches`.
const source = readFileSync(join(process.cwd(), "public", "sw.js"), "utf8");
const ORIGIN = "https://pawgaling.example";

describe("the service worker activation", () => {
  it("clears legacy model caches and claims open tabs", async () => {
    const listeners = new Map<string, (event: unknown) => void>();
    const deleted: string[] = [];
    const claim = vi.fn(async () => undefined);

    runInNewContext(source, {
      self: {
        location: { origin: ORIGIN },
        clients: { claim },
        addEventListener: (type: string, listener: (event: unknown) => void) =>
          listeners.set(type, listener),
      },
      caches: {
        keys: async () => ["pawgaling-models-v1", "other-cache"],
        delete: async (key: string) => {
          deleted.push(key);
          return true;
        },
      },
      URL,
    });

    const waits: Promise<unknown>[] = [];
    listeners.get("activate")?.({
      waitUntil: (work: Promise<unknown>) => waits.push(work),
    });
    await Promise.all(waits);

    expect(deleted).toEqual(["pawgaling-models-v1"]);
    expect(claim).toHaveBeenCalledTimes(1);
    expect(listeners.has("fetch")).toBe(false);
  });
});
