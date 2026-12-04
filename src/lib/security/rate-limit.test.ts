import { beforeEach, describe, expect, it } from "vitest";

import {
  acquireLock,
  checkRateLimit,
  resetRateLimitsForTest,
} from "./rate-limit";

describe("rate-limit", () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it("enforces sliding window limits and resets once the window passes", () => {
    expect(checkRateLimit("k", 2, 1000, 100)).toBe(true);
    expect(checkRateLimit("k", 2, 1000, 200)).toBe(true);
    expect(checkRateLimit("k", 2, 1000, 300)).toBe(false);
    expect(checkRateLimit("k", 2, 1000, 1200)).toBe(true);
  });

  it("blocks concurrent lock acquisition until released or expired", () => {
    const release = acquireLock("check-1", 5000, 1000);
    expect(release).not.toBeNull();
    expect(acquireLock("check-1", 5000, 2000)).toBeNull();

    release?.();
    const second = acquireLock("check-1", 5000, 2000);
    expect(second).not.toBeNull();
    expect(acquireLock("check-1", 5000, 8000)).not.toBeNull();
  });
});
