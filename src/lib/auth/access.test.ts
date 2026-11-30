import { describe, expect, it } from "vitest";

import {
  firstNameFrom,
  isAuthPath,
  isProtectedPath,
  resolveViewer,
  safeNext,
} from "./access";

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
    ).toEqual({
      kind: "owner",
      userId: "owner-1",
      email: "owner@example.com",
      firstName: null,
    });
  });

  it("takes the owner's first name from the sign-in profile", () => {
    expect(
      resolveViewer({
        configured: true,
        claims: {
          ...claims,
          user_metadata: { full_name: "Kierzene Dela Cruz" },
        },
        demoCookie: false,
      }),
    ).toMatchObject({ kind: "owner", firstName: "Kierzene" });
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

describe("firstNameFrom", () => {
  it("prefers the given name, then the full name", () => {
    expect(
      firstNameFrom({ given_name: "Kier", full_name: "Kierzene D." }),
    ).toBe("Kier");
    expect(firstNameFrom({ name: "  Ana  Reyes " })).toBe("Ana");
  });

  it("is null without a usable name", () => {
    expect(firstNameFrom(undefined)).toBeNull();
    expect(firstNameFrom({ full_name: "   " })).toBeNull();
    expect(firstNameFrom({ full_name: 42 })).toBeNull();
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
  it("matches the signed-out screens only", () => {
    expect(isAuthPath("/sign-in")).toBe(true);
    expect(isAuthPath("/sign-up")).toBe(true);
    expect(isAuthPath("/forgot-password")).toBe(true);
    expect(isAuthPath("/auth/callback")).toBe(false);
    // A reset link signs the owner in to choose a new password.
    expect(isAuthPath("/reset-password")).toBe(false);
  });
});

describe("safeNext", () => {
  it("keeps paths on this site", () => {
    expect(safeNext("/records?pet=1", "/home")).toBe("/records?pet=1");
    expect(safeNext("/journal#entry-2", "/home")).toBe("/journal#entry-2");
    expect(safeNext("/check/1?step=2#top", "/home")).toBe(
      "/check/1?step=2#top",
    );
  });

  it("refuses other sites and missing values", () => {
    expect(safeNext(null, "/home")).toBe("/home");
    expect(safeNext("", "/home")).toBe("/home");
    expect(safeNext("https://evil.example", "/home")).toBe("/home");
    expect(safeNext("https:", "/home")).toBe("/home");
    expect(safeNext("javascript:alert(1)", "/home")).toBe("/home");
    expect(safeNext("javascript:", "/home")).toBe("/home");
    expect(safeNext("//", "/home")).toBe("/home");
    expect(safeNext("//evil.example", "/home")).toBe("/home");
    expect(safeNext("/\\", "/home")).toBe("/home");
    expect(safeNext("/\\evil.example", "/home")).toBe("/home");
  });

  it("refuses whitespace and control characters, which browsers drop", () => {
    // new URL() strips these, so each one would leave this site.
    expect(new URL("/\t/evil.example", "https://a.example").host).toBe(
      "evil.example",
    );
    for (const next of [
      "/\t/evil.example",
      "/\n/evil.example",
      "/\r/evil.example",
      "/\r\n/evil.example",
      "/ /evil.example",
      "/\u0000/evil.example",
      "/\u007f/evil.example",
      "/ /evil.example",
      "/home\n",
    ]) {
      expect(safeNext(next, "/home"), JSON.stringify(next)).toBe("/home");
    }
  });

  it("keeps an encoded tab as part of the path", () => {
    // Only a raw tab is dropped; "%09" stays in the path, on this site.
    expect(safeNext("/%09/evil.example", "/home")).toBe("/%09/evil.example");
  });
});
