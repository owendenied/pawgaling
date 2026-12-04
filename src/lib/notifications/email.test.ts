import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { emailInTesting, reminderEmail, sendEmail } from "./email";

const send = vi.fn();
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

const EMAIL = reminderEmail({
  title: "Bantay's Anti-rabies vaccine is due in a week",
  kind: "vaccine",
  petName: "Bantay",
  url: "https://pawgaling.example/records?pet=1",
});

describe("reminderEmail", () => {
  it("uses the title as the subject and links to the pet's records", () => {
    expect(EMAIL.subject).toBe("Bantay's Anti-rabies vaccine is due in a week");
    expect(EMAIL.text).toContain(
      "Open Bantay's records: https://pawgaling.example/records?pet=1",
    );
    expect(EMAIL.html).toContain(
      'href="https://pawgaling.example/records?pet=1"',
    );
  });

  it("sends a check-in reminder to the check-in", () => {
    const { text } = reminderEmail({
      title: "Time for Bantay's check-in",
      kind: "check_in",
      petName: "Bantay",
      url: "https://pawgaling.example/recovery/check-in?pet=1",
    });
    expect(text).toContain(
      "Open Bantay's check-in: https://pawgaling.example/recovery/check-in?pet=1",
    );
    expect(text).toContain("Bantay has a recovery plan in Pawgaling");
  });

  it("points to the vet and says Pawgaling doesn't replace one", () => {
    expect(EMAIL.text).toContain("call your vet");
    expect(EMAIL.text).toContain(
      "Pawgaling supports, but does not replace, care from a licensed veterinarian.",
    );
  });

  it("never lets an owner's text become HTML", () => {
    const { html } = reminderEmail({
      title: "<script>alert(1)</script>'s deworming is due today",
      kind: "deworming",
      petName: '<img src=x onerror="x">',
      url: "https://pawgaling.example/records",
    });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;");
  });

  it("strips newlines from the subject and rejects non-http links", () => {
    const { subject } = reminderEmail({
      title: "Bantay\r\nBcc: attacker@example.com",
      kind: "vaccine",
      petName: "Bantay",
      url: "https://pawgaling.example/records",
    });
    expect(subject).not.toMatch(/[\r\n]/);
    expect(() =>
      reminderEmail({
        title: "Test",
        kind: "vaccine",
        petName: "Bantay",
        url: "javascript:alert(1)",
      }),
    ).toThrow(/http or https/i);
  });
});

describe("emailInTesting", () => {
  it("is on until EMAIL_FROM names a verified sender", () => {
    expect(emailInTesting({})).toBe(true);
    expect(emailInTesting({ EMAIL_FROM: "  " })).toBe(true);
    expect(
      emailInTesting({ EMAIL_FROM: "Pawgaling <reminders@pawgaling.app>" }),
    ).toBe(false);
  });
});

describe("sendEmail", () => {
  beforeEach(() => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("EMAIL_FROM", "");
    send.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sends from Resend's test address with the idempotency key", async () => {
    send.mockResolvedValue({ data: { id: "1" }, error: null });
    await expect(sendEmail("owner@example.com", EMAIL, "key-1")).resolves.toBe(
      "sent",
    );
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "Pawgaling <onboarding@resend.dev>",
        to: "owner@example.com",
        subject: EMAIL.subject,
      }),
      { idempotencyKey: "key-1" },
    );
  });

  it("treats test mode's refusal of other addresses as expected", async () => {
    send.mockResolvedValue({
      data: null,
      error: {
        name: "validation_error",
        statusCode: 403,
        message:
          "You can only send testing emails to your own email address (team@example.com).",
      },
    });
    await expect(sendEmail("owner@example.com", EMAIL, "key-2")).resolves.toBe(
      "restricted",
    );
  });

  it("throws on rate limits and outages, so the step retries", async () => {
    send.mockResolvedValue({
      data: null,
      error: {
        name: "rate_limit_exceeded",
        statusCode: 429,
        message: "Slow down",
      },
    });
    await expect(
      sendEmail("owner@example.com", EMAIL, "key-3"),
    ).rejects.toThrow(/rate_limit_exceeded/);
  });

  it("gives up on other refusals without retrying", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    send.mockResolvedValue({
      data: null,
      error: { name: "validation_error", statusCode: 422, message: "Bad to" },
    });
    await expect(sendEmail("not-an-address", EMAIL, "key-4")).resolves.toBe(
      "rejected",
    );
  });

  it("does nothing without an API key", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    await expect(sendEmail("owner@example.com", EMAIL, "key-5")).resolves.toBe(
      "not-configured",
    );
    expect(send).not.toHaveBeenCalled();
  });
});
