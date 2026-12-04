import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { needsHomeScreen, vapidKeyBytes } from "./browser-push";
import { isAllowedPushEndpoint, sendPush } from "./push";

// vi.mock runs before the file's own code, so the mock is made with it.
const { sendNotification } = vi.hoisted(() => ({ sendNotification: vi.fn() }));
vi.mock("web-push", async () => {
  class WebPushError extends Error {
    constructor(
      message: string,
      readonly statusCode: number,
    ) {
      super(message);
    }
  }
  return { default: { sendNotification }, WebPushError };
});

const { WebPushError } = (await import("web-push")) as unknown as {
  WebPushError: new (message: string, statusCode: number) => Error;
};

const MESSAGE = {
  title: "Bantay's deworming is due today",
  body: "If you haven't booked it yet, now is a good time to call your vet.",
  url: "/records?pet=1",
  tag: "reminder-1",
};
const PHONE = {
  endpoint: "https://fcm.googleapis.com/fcm/send/phone",
  p256dh: "p",
  auth: "a",
};
const LAPTOP = {
  endpoint: "https://updates.push.services.mozilla.com/wpush/v2/laptop",
  p256dh: "p",
  auth: "a",
};

describe("sendPush", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", "public");
    vi.stubEnv("VAPID_PRIVATE_KEY", "private");
    vi.stubEnv("VAPID_SUBJECT", "mailto:team@example.com");
    sendNotification.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sends the message to each browser, signed with the VAPID keys", async () => {
    sendNotification.mockResolvedValue({ statusCode: 201 });
    await expect(sendPush([PHONE, LAPTOP], MESSAGE)).resolves.toEqual({
      sent: 2,
      gone: [],
    });
    expect(sendNotification).toHaveBeenCalledWith(
      { endpoint: PHONE.endpoint, keys: { p256dh: "p", auth: "a" } },
      JSON.stringify(MESSAGE),
      expect.objectContaining({
        vapidDetails: {
          publicKey: "public",
          privateKey: "private",
          subject: "mailto:team@example.com",
        },
      }),
    );
  });

  it("reports browsers that are gone, to be forgotten", async () => {
    sendNotification
      .mockResolvedValueOnce({ statusCode: 201 })
      .mockRejectedValueOnce(new WebPushError("Gone", 410));
    await expect(sendPush([PHONE, LAPTOP], MESSAGE)).resolves.toEqual({
      sent: 1,
      gone: [LAPTOP.endpoint],
    });
  });

  it("throws when nothing went out for a reason that may pass", async () => {
    sendNotification.mockRejectedValue(new WebPushError("Unavailable", 503));
    await expect(sendPush([PHONE], MESSAGE)).rejects.toThrow("Unavailable");
  });

  it("does nothing without the VAPID keys", async () => {
    vi.stubEnv("VAPID_PRIVATE_KEY", "");
    await expect(sendPush([PHONE], MESSAGE)).resolves.toEqual({
      sent: 0,
      gone: [],
    });
    expect(sendNotification).not.toHaveBeenCalled();
  });

  it("drops non-allowlisted endpoints without sending network requests", async () => {
    const internal = {
      endpoint: "https://127.0.0.1/secret",
      p256dh: "p",
      auth: "a",
    };
    await expect(sendPush([internal], MESSAGE)).resolves.toEqual({
      sent: 0,
      gone: [internal.endpoint],
    });
    expect(sendNotification).not.toHaveBeenCalled();
  });
});

describe("isAllowedPushEndpoint", () => {
  it("allows standard browser push service hosts over default HTTPS", () => {
    expect(
      isAllowedPushEndpoint("https://fcm.googleapis.com/fcm/send/abc"),
    ).toBe(true);
    expect(
      isAllowedPushEndpoint(
        "https://updates.push.services.mozilla.com/wpush/v2/abc",
      ),
    ).toBe(true);
    expect(isAllowedPushEndpoint("https://web.push.apple.com/abc")).toBe(true);
    expect(
      isAllowedPushEndpoint("https://wns2-bl2p.notify.windows.com/w/?token=1"),
    ).toBe(true);
  });

  it("rejects localhost, private IPs, arbitrary hosts, custom ports, and credentials", () => {
    for (const bad of [
      "http://fcm.googleapis.com/fcm/send/abc",
      "https://127.0.0.1/admin",
      "https://169.254.169.254/latest/meta-data",
      "https://[::1]/internal",
      "https://evil.example/hook",
      "https://fcm.googleapis.com.evil.example/path",
      "https://fcm.googleapis.com:8443/fcm/send/abc",
      "https://user:pass@fcm.googleapis.com/fcm/send/abc",
    ]) {
      expect(isAllowedPushEndpoint(bad), bad).toBe(false);
    }
  });
});

describe("vapidKeyBytes", () => {
  it("decodes a base64url key", () => {
    // "-_8" is base64url for the bytes FB FF FC.
    expect([...vapidKeyBytes("-_8")]).toEqual([0xfb, 0xff]);
    expect([...vapidKeyBytes("BA")]).toEqual([0x04]);
  });
});

describe("needsHomeScreen", () => {
  const IPHONE =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15";
  const IPAD =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15";
  const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 7) Chrome/130.0";

  it("asks iPhone and iPad tabs to use the Home Screen app", () => {
    expect(needsHomeScreen(IPHONE, 5, false)).toBe(true);
    expect(needsHomeScreen(IPAD, 5, false)).toBe(true);
  });

  it("lets the Home Screen app, Macs and Android go ahead", () => {
    expect(needsHomeScreen(IPHONE, 5, true)).toBe(false);
    expect(needsHomeScreen(IPAD, 0, false)).toBe(false);
    expect(needsHomeScreen(ANDROID, 5, false)).toBe(false);
  });
});
