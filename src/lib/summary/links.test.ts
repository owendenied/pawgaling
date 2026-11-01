// @vitest-environment node
import { describe, expect, it } from "vitest";

import { hashToken, linkState, newToken, openSummaryLink } from "./links";

const NOW = new Date("2026-10-30T10:00:00+08:00");

describe("newToken", () => {
  it("is 32 random bytes in base64url, different every time", () => {
    const token = newToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(newToken()).not.toBe(token);
  });
});

describe("hashToken", () => {
  it("is the SHA-256 of the token, as hex", async () => {
    expect(await hashToken("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});

describe("linkState", () => {
  it("opens until it expires, unless it was turned off", () => {
    const later = "2026-11-06T10:00:00+08:00";
    expect(linkState({ expiresAt: later, revokedAt: null }, NOW)).toBe("open");
    expect(
      linkState(
        { expiresAt: "2026-10-30T09:59:59+08:00", revokedAt: null },
        NOW,
      ),
    ).toBe("expired");
    expect(
      linkState(
        { expiresAt: later, revokedAt: "2026-10-30T09:00:00+08:00" },
        NOW,
      ),
    ).toBe("revoked");
  });
});

describe("openSummaryLink", () => {
  it("doesn't look up anything that isn't a token", async () => {
    await expect(openSummaryLink("not-a-token", NOW)).resolves.toBeNull();
    await expect(openSummaryLink("../../etc", NOW)).resolves.toBeNull();
  });
});
