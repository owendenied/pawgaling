import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

import { describe, expect, it, vi } from "vitest";

// public/sw.js runs in the browser as is, so it's loaded here the same
// way: as a script with its own `self`.
const source = readFileSync(join(process.cwd(), "public", "sw.js"), "utf8");
const ORIGIN = "https://pawgaling.example";

async function tap(url: unknown, openUrls: string[] = []) {
  const listeners = new Map<string, (event: unknown) => void>();
  const windows = openUrls.map((open) => ({
    url: open,
    navigate: vi.fn(async () => undefined),
    focus: vi.fn(async () => undefined),
  }));
  const openWindow = vi.fn(async () => null);
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, listener: (event: unknown) => void) =>
      listeners.set(type, listener),
    clients: { matchAll: async () => windows, openWindow },
  };
  runInNewContext(source, { self, URL });

  let done: Promise<unknown> = Promise.resolve();
  listeners.get("notificationclick")?.({
    notification: { close: vi.fn(), data: { url } },
    waitUntil: (work: Promise<unknown>) => {
      done = work;
    },
  });
  await done;
  return { openWindow, windows };
}

describe("tapping a notification", () => {
  it("opens the reminder's page on this site", async () => {
    const { openWindow } = await tap("/recovery/check-in/1");
    expect(openWindow).toHaveBeenCalledWith(`${ORIGIN}/recovery/check-in/1`);
  });

  it("moves an open Pawgaling window there instead of opening another", async () => {
    const { openWindow, windows } = await tap("/records", [`${ORIGIN}/home`]);
    expect(windows[0].navigate).toHaveBeenCalledWith(`${ORIGIN}/records`);
    expect(windows[0].focus).toHaveBeenCalled();
    expect(openWindow).not.toHaveBeenCalled();
  });

  it("opens Home for anything that isn't a page of this app", async () => {
    for (const url of [
      undefined,
      "",
      "https://evil.example/records",
      "//evil.example",
      "/\t/evil.example",
      "javascript:alert(1)",
      "http://[",
    ]) {
      const { openWindow } = await tap(url);
      expect(openWindow, String(url)).toHaveBeenCalledWith(`${ORIGIN}/home`);
    }
  });
});
