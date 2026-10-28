import { describe, expect, it } from "vitest";

import { isAuthPath, isProtectedPath, resolveViewer, safeNext } from "./access";

describe("resolveViewer", () => {
  const claims = { sub: "owner-1", email: "owner@example.com" };

  it("shows the sample pets when there is no backend", () => {
    expect(
      resolveViewer({ configured: false, claims: null, demoCookie: false }),
    ).toEqual({ kind: "demo", reason: "no-backend" });
  });

  it("prefers a signed-in owner over the demo cookie", () => {
    expect(
      resolveViewer({ configured: true, claims, demoCookie: true }),
    ).toEqual({ kind: "owner", userId: "owner-1", email: "owner@example.com" });
  });

  it("uses the demo when chosen and nobody is signed in", () => {
    expect(
      resolveViewer({ configured: true, claims: null, demoCookie: true }),
    ).toEqual({ kind: "demo", reason: "chosen" });
  });

  it("asks everyone else to sign in", () => {
    expect(
      resolveViewer({ configured: true, claims: null, demoCookie: false }),
    ).toBeNull();
  });
});

describe("isProtectedPath", () => {
  it("covers the app's screens and their sub-pages", () => {
    expect(isProtectedPath("/home")).toBe(true);
    expect(isProtectedPath("/check/123")).toBe(true);
    expect(isProtectedPath("/recovery/check-in")).toBe(true);
    expect(isProtectedPath("/onboarding")).toBe(true);
  });

  it("leaves public pages alone", () => {
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/privacy")).toBe(false);
    expect(isProtectedPath("/sign-in")).toBe(false);
    expect(isProtectedPath("/homeless")).toBe(false);
  });
});

describe("isAuthPath", () => {
  it("matches sign-in and sign-up only", () => {
    expect(isAuthPath("/sign-in")).toBe(true);
    expect(isAuthPath("/sign-up")).toBe(true);
    expect(isAuthPath("/auth/callback")).toBe(false);
  });
});

describe("safeNext", () => {
  it("keeps paths on this site", () => {
    expect(safeNext("/records?pet=1", "/home")).toBe("/records?pet=1");
  });

  it("refuses other sites and missing values", () => {
    expect(safeNext(null, "/home")).toBe("/home");
    expect(safeNext("", "/home")).toBe("/home");
    expect(safeNext("https://evil.example", "/home")).toBe("/home");
    expect(safeNext("//evil.example", "/home")).toBe("/home");
    expect(safeNext("/\\evil.example", "/home")).toBe("/home");
  });
});
