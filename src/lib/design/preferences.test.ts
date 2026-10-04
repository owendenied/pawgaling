import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The store keeps the settings in module state, so each test loads a
// fresh copy of the module.
async function loadStore() {
  vi.resetModules();
  return import("./preferences");
}

describe("preferences", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("starts with sound on and full motion", async () => {
    const { usePreferences } = await loadStore();
    const { result } = renderHook(() => usePreferences());
    expect(result.current).toEqual({ soundOn: true, reduceMotion: false });
  });

  it("saves changes and updates components", async () => {
    const { updatePreferences, usePreferences } = await loadStore();
    const { result } = renderHook(() => usePreferences());

    act(() => updatePreferences({ reduceMotion: true }));

    expect(result.current.reduceMotion).toBe(true);
    expect(result.current.soundOn).toBe(true);
    expect(
      JSON.parse(window.localStorage.getItem("pawgaling.preferences") ?? "{}"),
    ).toEqual({ soundOn: true, reduceMotion: true });
  });

  it("falls back to the defaults when storage holds bad data", async () => {
    window.localStorage.setItem("pawgaling.preferences", "{not json");
    const { usePreferences } = await loadStore();
    const { result } = renderHook(() => usePreferences());
    expect(result.current).toEqual({ soundOn: true, reduceMotion: false });
  });
});
