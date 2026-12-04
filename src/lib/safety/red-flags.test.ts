import { describe, expect, it } from "vitest";

import {
  matchRedFlags,
  mentions,
  normalizeText,
  questionsFor,
  type RedFlagRule,
} from "./red-flags";

function rule(changes: Partial<RedFlagRule> & { code: string }): RedFlagRule {
  return {
    id: crypto.randomUUID(),
    species: null,
    question: null,
    keywords: [],
    message: `${changes.code} message`,
    vetReviewed: false,
    ...changes,
  };
}

const RULES = [
  rule({
    code: "breathing",
    question: "Struggling to breathe?",
    keywords: ["hirap huminga", "can't breathe"],
  }),
  rule({ code: "poisoning", keywords: ["chocolate", "lason"] }),
  rule({
    code: "bloat",
    species: "dog",
    question: "Swollen belly?",
    keywords: ["retching"],
  }),
  rule({ code: "urine_blocked", species: "cat", question: "Can't pee?" }),
];

const codes = (matches: { ruleId: string }[]) =>
  matches.map((m) => RULES.find((r) => r.id === m.ruleId)?.code);

describe("normalizeText", () => {
  it("ignores case, accents, curly quotes and punctuation", () => {
    expect(normalizeText("He CAN’T breathe!! Ñapos…")).toBe(
      "he can't breathe napos",
    );
  });
});

describe("mentions", () => {
  it("matches whole words and phrases only", () => {
    expect(mentions("kumain siya ng chocolate", "chocolate")).toBe(true);
    expect(mentions("chocolates", "chocolate")).toBe(false);
    expect(mentions("hirap na hirap huminga", "hirap huminga")).toBe(true);
    expect(mentions("hirap kumain", "hirap huminga")).toBe(false);
    expect(mentions("medyo hirap huminga kanina", "hirap huminga")).toBe(true);
  });

  it("skips a sign the owner says is absent", () => {
    expect(mentions("hindi siya hirap huminga", "hirap huminga")).toBe(false);
    expect(mentions("no chocolate in the house", "chocolate")).toBe(false);
    // Too far back to count as negating it.
    expect(mentions("not eating and now ate some chocolate", "chocolate")).toBe(
      true,
    );
  });
});

describe("matchRedFlags", () => {
  it("matches a yes answer", () => {
    expect(
      codes(
        matchRedFlags(RULES, {
          species: "dog",
          answers: { breathing: true, bloat: false },
          texts: [],
        }),
      ),
    ).toEqual(["breathing"]);
  });

  it("matches Taglish in the description", () => {
    expect(
      codes(
        matchRedFlags(RULES, {
          species: "cat",
          answers: {},
          texts: ["Nakakain siya ng Chocolate kanina, tapos hirap huminga."],
        }),
      ),
    ).toEqual(["breathing", "poisoning"]);
  });

  it("only runs a species' own rules", () => {
    const input = {
      answers: { bloat: true, urine_blocked: true },
      texts: ["retching"],
    };
    expect(codes(matchRedFlags(RULES, { ...input, species: "cat" }))).toEqual([
      "urine_blocked",
    ]);
    expect(codes(matchRedFlags(RULES, { ...input, species: "dog" }))).toEqual([
      "bloat",
    ]);
  });

  it("finds nothing in a calm description", () => {
    expect(
      matchRedFlags(RULES, {
        species: "dog",
        answers: { breathing: false },
        texts: ["Paika-ika siya since kahapon, pero kumakain naman."],
      }),
    ).toEqual([]);
  });

  it("does not let a negation cross a comma or sentence boundary", () => {
    expect(
      codes(
        matchRedFlags(RULES, {
          species: "dog",
          answers: {},
          texts: ["Hindi kumakain, hirap huminga."],
        }),
      ),
    ).toEqual(["breathing"]);
    expect(
      codes(
        matchRedFlags(RULES, {
          species: "dog",
          answers: {},
          texts: ["He is not eating. Retching now."],
        }),
      ),
    ).toEqual(["bloat"]);
  });

  it("still matches keywords split by invisible Unicode format characters", () => {
    expect(
      codes(
        matchRedFlags(RULES, {
          species: "dog",
          answers: {},
          texts: ["Kumain ng choc\u200Bolate kanina."],
        }),
      ),
    ).toEqual(["poisoning"]);
  });
});

describe("questionsFor", () => {
  it("lists the questions for one species, in order", () => {
    expect(questionsFor(RULES, "dog").map((r) => r.code)).toEqual([
      "breathing",
      "bloat",
    ]);
    expect(questionsFor(RULES, "cat").map((r) => r.code)).toEqual([
      "breathing",
      "urine_blocked",
    ]);
  });
});
