import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The store keeps the settings in module state, so each test loads a
// fresh copy of the module.
async function loadStore() {
  vi.resetModules();
  return import("./preferences");
}

describe("preferences", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.cookie = "pawgaling-language=; Path=/; Max-Age=0";
  });
  afterEach(() => vi.restoreAllMocks());

  it("starts with sound on, full motion, the 3D pet and Filipino touches", async () => {
    const { usePreferences } = await loadStore();
    const { result } = renderHook(() => usePreferences());
    expect(result.current).toEqual({
      soundOn: true,
      reduceMotion: false,
      simplePet: false,
      language: "taglish",
    });
  });

  it("saves changes and updates components", async () => {
    const { updatePreferences, usePreferences } = await loadStore();
    const { result } = renderHook(() => usePreferences());

    act(() => updatePreferences({ reduceMotion: true }));

    expect(result.current.reduceMotion).toBe(true);
    expect(result.current.soundOn).toBe(true);
    expect(
      JSON.parse(window.localStorage.getItem("pawgaling.preferences") ?? "{}"),
    ).toEqual({
      soundOn: true,
      reduceMotion: true,
      simplePet: false,
      language: "taglish",
    });
  });

  it("mirrors the language to a cookie the server can read", async () => {
    const { hasLanguageCookie, updatePreferences, usePreferences } =
      await loadStore();
    const { result } = renderHook(() => usePreferences());
    expect(hasLanguageCookie()).toBe(false);

    act(() => updatePreferences({ language: "english" }));

    expect(result.current.language).toBe("english");
    expect(document.cookie).toContain("pawgaling-language=english");
    expect(hasLanguageCookie()).toBe(true);

    act(() => updatePreferences({ language: "taglish" }));
    expect(document.cookie).toContain("pawgaling-language=taglish");
  });

  it("leaves the language cookie alone when other settings change", async () => {
    const { hasLanguageCookie, updatePreferences } = await loadStore();
    act(() => updatePreferences({ soundOn: false }));
    expect(hasLanguageCookie()).toBe(false);
  });

  it("reads the saved language back", async () => {
    window.localStorage.setItem(
      "pawgaling.preferences",
      JSON.stringify({ language: "english" }),
    );
    const { readPreferences } = await loadStore();
    expect(readPreferences()).toEqual({
      soundOn: true,
      reduceMotion: false,
      simplePet: false,
      language: "english",
    });
  });

  it("ignores a language it doesn't know", async () => {
    window.localStorage.setItem(
      "pawgaling.preferences",
      JSON.stringify({ language: "klingon" }),
    );
    const { readPreferences } = await loadStore();
    expect(readPreferences().language).toBe("taglish");
  });

  it("falls back to the defaults when storage holds bad data", async () => {
    window.localStorage.setItem("pawgaling.preferences", "{not json");
    const { usePreferences } = await loadStore();
    const { result } = renderHook(() => usePreferences());
    expect(result.current).toEqual({
      soundOn: true,
      reduceMotion: false,
      simplePet: false,
      language: "taglish",
    });
  });
});
