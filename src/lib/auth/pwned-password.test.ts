import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

import { isLeakedPassword } from "./pwned-password";

function sha1Parts(password: string) {
  const hash = createHash("sha1")
    .update(password, "utf8")
    .digest("hex")
    .toUpperCase();
  return { prefix: hash.slice(0, 5), suffix: hash.slice(5) };
}

describe("isLeakedPassword", () => {
  it("sends only the 5-char SHA-1 prefix with padding and flags breached passwords", async () => {
    const { prefix, suffix } = sha1Parts("password123");
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(
          `00000000000000000000000000000000000:0\r\n${suffix}:126927\r\n`,
          { status: 200 },
        ),
      );

    await expect(isLeakedPassword("password123", fetchMock)).resolves.toBe(
      true,
    );
    expect(fetchMock).toHaveBeenCalledWith(
      `https://api.pwnedpasswords.com/range/${prefix}`,
      expect.objectContaining({
        headers: expect.objectContaining({ "Add-Padding": "true" }),
      }),
    );
  });

  it("ignores padded zero-count entries and unbreached passwords", async () => {
    const { suffix } = sha1Parts("unique-pawgaling-passphrase-2026!");
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(`${suffix}:0\r\n`, { status: 200 }));

    await expect(
      isLeakedPassword("unique-pawgaling-passphrase-2026!", fetchMock),
    ).resolves.toBe(false);
  });

  it("fails open when the service errors or times out", async () => {
    const serverError = vi
      .fn()
      .mockResolvedValue(new Response("down", { status: 503 }));
    const networkError = vi.fn().mockRejectedValue(new Error("timeout"));

    await expect(isLeakedPassword("password123", serverError)).resolves.toBe(
      false,
    );
    await expect(isLeakedPassword("password123", networkError)).resolves.toBe(
      false,
    );
  });
});
