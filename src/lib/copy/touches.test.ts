import { describe, expect, it } from "vitest";

import { DISCLAIMERS } from "@/lib/safety/disclaimers";

import {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE,
  LANGUAGES,
  parseLanguage,
  touches,
} from "./touches";

describe("parseLanguage", () => {
  it("keeps a language it knows", () => {
    expect(parseLanguage("english")).toBe("english");
    expect(parseLanguage("taglish")).toBe("taglish");
  });

  it("falls back to Filipino touches for anything else", () => {
    expect(DEFAULT_LANGUAGE).toBe("taglish");
    for (const value of [undefined, null, "", "filipino", "ENGLISH", 1]) {
      expect(parseLanguage(value)).toBe("taglish");
    }
  });

  it("names its cookie after the app", () => {
    expect(LANGUAGE_COOKIE).toBe("pawgaling-language");
  });
});

describe("touches, with Filipino touches on", () => {
  it("greets by the time of day", () => {
    expect(touches.greeting("taglish", "morning")).toBe("Magandang umaga");
    expect(touches.greeting("taglish", "afternoon")).toBe("Magandang hapon");
    expect(touches.greeting("taglish", "evening")).toBe("Magandang gabi");
  });

  it("counts a streak in araw", () => {
    expect(touches.streak("taglish", 1)).toBe("1 araw");
    expect(touches.streak("taglish", 3)).toBe("3 araw");
    expect(touches.streakTip("taglish")).toContain("araw");
  });

  it("wishes the pet well and cheers a recovery", () => {
    expect(touches.getWell("taglish", "Bantay")).toBe("Pagaling ka, Bantay!");
    expect(touches.allBetter("taglish")).toBe("Galing!");
    expect(touches.allBetterLine("taglish", "Bantay")).toBe(
      "Bantay is all better.",
    );
    expect(touches.wellDone("taglish", "Bantay")).toBe("Galing, Bantay!");
    expect(touches.recovered("taglish")).toBe("Galing! All better");
    expect(touches.confirm("taglish")).toBe("Sige!");
  });
});

describe("touches, in plain English", () => {
  it("greets by the time of day", () => {
    expect(touches.greeting("english", "morning")).toBe("Good morning");
    expect(touches.greeting("english", "afternoon")).toBe("Good afternoon");
    expect(touches.greeting("english", "evening")).toBe("Good evening");
  });

  it("counts a streak in days", () => {
    expect(touches.streak("english", 1)).toBe("1-day streak");
    expect(touches.streak("english", 3)).toBe("3-day streak");
  });

  it("wishes the pet well and cheers a recovery", () => {
    expect(touches.getWell("english", "Bantay")).toBe("Get well soon, Bantay!");
    expect(touches.allBetter("english")).toBe("All better!");
    expect(touches.allBetterLine("english", "Bantay")).toBe(
      "Bantay is well again.",
    );
    expect(touches.wellDone("english", "Bantay")).toBe("Well done, Bantay!");
    expect(touches.recovered("english")).toBe("All better!");
    expect(touches.confirm("english")).toBe("Done!");
  });

  it("leaves no Filipino word in any string", () => {
    const all = [
      touches.greeting("english", "morning"),
      touches.greeting("english", "afternoon"),
      touches.greeting("english", "evening"),
      touches.streak("english", 2),
      touches.streakTip("english"),
      touches.getWell("english", "Mingming"),
      touches.allBetter("english"),
      touches.allBetterLine("english", "Mingming"),
      touches.wellDone("english", "Mingming"),
      touches.recovered("english"),
      touches.confirm("english"),
    ].join(" ");
    expect(all).not.toMatch(/araw|magandang|pagaling|galing|sige/i);
  });
});

describe("what the setting never touches", () => {
  it("has a string for every touch in both languages", () => {
    for (const language of LANGUAGES) {
      expect(touches.streak(language, 2)).not.toBe("");
      expect(touches.getWell(language, "Bantay")).toContain("Bantay");
      expect(touches.wellDone(language, "Bantay")).toContain("Bantay");
      expect(touches.allBetterLine(language, "Bantay")).toContain("Bantay");
    }
  });

  it("keeps both disclaimers, which aren't touches", () => {
    // The disclaimers live with the safety code and are always shown in
    // both languages; nothing here stands in for them.
    expect(DISCLAIMERS.en).toMatch(/not a diagnosis/);
    expect(DISCLAIMERS.fil).toMatch(/hindi diagnosis/);
    expect(Object.keys(touches)).not.toContain("disclaimer");
  });
});
