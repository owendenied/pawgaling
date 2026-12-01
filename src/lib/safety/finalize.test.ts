import { describe, expect, it } from "vitest";
import { ZodError } from "zod";

import { fixtures } from "@/lib/ai/fixtures";

import { DISCLAIMER_EN, DISCLAIMER_FIL } from "./disclaimers";
import {
  askedQuestion,
  buildAnswer,
  buildCheckInResult,
  buildCheckResult,
  buildRecap,
  type CheckInResultInput,
  type ResultInput,
  screenQuestion,
} from "./finalize";
import { REMOVED_TEXT } from "./medication-filter";
import type { RedFlagRule } from "./red-flags";

const match = {
  ruleId: "5b0f2c1e-7d4a-4f3e-9c61-2a8e0d9b4c17",
  message: "Trouble breathing. This needs a vet right away.",
};

const RULES: RedFlagRule[] = [
  {
    id: match.ruleId,
    code: "breathing",
    species: null,
    question: "Struggling to breathe?",
    keywords: ["struggling to breathe", "hirap huminga"],
    message: match.message,
    vetReviewed: false,
  },
  {
    id: "0c7d3a52-61b4-4e8f-a2d9-5f1e8b3c7a40",
    code: "poisoning",
    species: null,
    question: null,
    keywords: ["chocolate", "lason"],
    message: "Possible poisoning. This needs a vet right away.",
    vetReviewed: false,
  },
];

const limp = fixtures.triage.seeVetSoonLimp;

function withAnswer(output: unknown): ResultInput {
  return {
    redFlagMatches: [],
    triage: {
      answer: { output, model: "gemini-test", promptVersion: "triage.v1" },
      rules: RULES,
      species: "dog",
    },
  };
}

describe("without an AI answer", () => {
  it("finalizes a red-flag match as go_now", () => {
    expect(buildCheckResult({ redFlagMatches: [match] })).toEqual({
      urgency: "go_now",
      redFlagMatches: [match],
      ai: null,
      model: null,
      promptVersion: null,
      disclaimer: { en: DISCLAIMER_EN, fil: DISCLAIMER_FIL },
    });
  });

  it("refuses a result with neither an AI answer nor a red flag", () => {
    expect(() => buildCheckResult({ redFlagMatches: [] })).toThrow(ZodError);
  });
});

describe("with an AI answer", () => {
  it("keeps a safe answer's urgency and attaches the disclaimer", () => {
    expect(buildCheckResult(withAnswer(limp))).toEqual({
      urgency: "see_vet_soon",
      redFlagMatches: [],
      ai: limp,
      model: "gemini-test",
      promptVersion: "triage.v1",
      disclaimer: { en: DISCLAIMER_EN, fil: DISCLAIMER_FIL },
    });
  });

  it("refuses an answer that doesn't fit the schema", () => {
    expect(() =>
      buildCheckResult(withAnswer({ ...limp, urgency: "no_vet_needed" })),
    ).toThrow(ZodError);
  });

  it("raises the urgency when the AI's words match a red flag", () => {
    const result = buildCheckResult(
      withAnswer({
        ...limp,
        reasoning: [...limp.reasoning, "You said he ate some chocolate."],
      }),
    );
    expect(result.urgency).toBe("go_now");
    expect(result.redFlagMatches.map((m) => m.message)).toEqual([
      "Possible poisoning. This needs a vet right away.",
    ]);
  });

  it("re-checks the voice note's transcript", () => {
    const result = buildCheckResult(
      withAnswer({
        ...limp,
        voiceNote: {
          transcript: "Parang hirap huminga siya kanina.",
          englishSummary: "He seemed to have trouble with his breath earlier.",
        },
      }),
    );
    expect(result.urgency).toBe("go_now");
    expect(result.redFlagMatches).toEqual([match]);
  });

  it("doesn't treat the signs to watch for as red flags", () => {
    const result = buildCheckResult(
      withAnswer({ ...limp, watchFor: ["Struggling to breathe"] }),
    );
    expect(result.urgency).toBe("see_vet_soon");
    expect(result.redFlagMatches).toEqual([]);
  });

  it("never lowers the urgency below a red flag the AI noticed", () => {
    const result = buildCheckResult(
      withAnswer({ ...limp, urgency: "monitor", redFlags: ["Pale gums"] }),
    );
    expect(result.urgency).toBe("go_now");
  });

  it("runs the red flags before the medication filter removes anything", () => {
    const result = buildCheckResult(
      withAnswer({
        ...limp,
        summary: "He may have eaten chocolate. Give him a tablet.",
      }),
    );
    expect(result.urgency).toBe("go_now");
    expect(result.ai?.summary).toBe("He may have eaten chocolate.");
  });

  it("filters medication wording out of the saved answer", () => {
    const result = buildCheckResult(
      withAnswer({ ...limp, summary: "Half a tablet with food will help." }),
    );
    expect(result.ai?.summary).toBe(REMOVED_TEXT);
  });
});

describe("check-in results", () => {
  const better = fixtures.followUp.better;
  const worse = fixtures.followUp.worse;
  const fine = {
    trend: "better",
    eating: "normal",
    energy: "normal",
    watchSeen: false,
  } as const;

  function checkIn(
    output: unknown,
    changes: Partial<CheckInResultInput> = {},
  ): CheckInResultInput {
    return {
      answer:
        output === null
          ? null
          : { output, model: "gemini-test", promptVersion: "follow-up.v1" },
      rules: RULES,
      species: "dog",
      answers: fine,
      notes: null,
      planUrgency: "see_vet_soon",
      ...changes,
    };
  }

  it("lets a better check-in bring the plan down, with the disclaimer", () => {
    const result = buildCheckInResult(checkIn(better));
    expect(result).toMatchObject({
      urgency: better.urgency,
      redFlagMatches: [],
      model: "gemini-test",
      disclaimer: { en: DISCLAIMER_EN, fil: DISCLAIMER_FIL },
    });
  });

  it("raises a worse check-in at least one level above the plan", () => {
    expect(buildCheckInResult(checkIn(worse)).urgency).toBe("go_now");
    expect(
      buildCheckInResult(checkIn(worse, { planUrgency: "monitor" })).urgency,
    ).toBe("see_vet_soon");
  });

  it("listens to the owner even when the AI calls it better", () => {
    expect(
      buildCheckInResult(
        checkIn(better, { answers: { ...fine, trend: "worse" } }),
      ).urgency,
    ).toBe("go_now");
    expect(
      buildCheckInResult(
        checkIn(better, {
          planUrgency: "monitor",
          answers: { ...fine, watchSeen: true },
        }),
      ).urgency,
    ).toBe("see_vet_soon");
  });

  it("goes to go_now on a red flag in the notes or the AI's answer", () => {
    const fromNotes = buildCheckInResult(
      checkIn(better, { notes: "Parang hirap huminga siya kagabi." }),
    );
    expect(fromNotes.urgency).toBe("go_now");
    expect(fromNotes.redFlagMatches).toEqual([match]);
    expect(
      buildCheckInResult(checkIn({ ...better, redFlags: ["Pale gums"] }))
        .urgency,
    ).toBe("go_now");
  });

  it("filters medicine wording after the red-flag check", () => {
    const result = buildCheckInResult(
      checkIn({
        ...better,
        summary: "He ate some chocolate. Give him a tablet.",
      }),
    );
    expect(result.urgency).toBe("go_now");
    expect(result.ai?.summary).toBe("He ate some chocolate.");
  });

  it("finalizes a red flag in the notes as go_now without the AI", () => {
    expect(
      buildCheckInResult(
        checkIn(null, { notes: "Hirap huminga siya ngayon." }),
      ),
    ).toMatchObject({ urgency: "go_now", redFlagMatches: [match], ai: null });
    expect(() => buildCheckInResult(checkIn(null))).toThrow(ZodError);
  });

  it("refuses a comparison that doesn't fit the schema", () => {
    expect(() =>
      buildCheckInResult(checkIn({ ...better, trend: "cured" })),
    ).toThrow(ZodError);
  });
});

describe("recovery recaps", () => {
  const recap = fixtures.writing.recoveryRecap;
  const answer = (output: unknown) => ({
    output,
    model: "gemma-test",
    promptVersion: "recovery-recap.v1",
  });

  it("keeps the story and drops medicine wording, with the disclaimer", () => {
    const result = buildRecap(answer(recap));
    expect(result).toMatchObject({
      ai: { title: recap.title, story: recap.story },
      model: "gemma-test",
      disclaimer: { en: DISCLAIMER_EN, fil: DISCLAIMER_FIL },
    });
    // "Every prescribed dose given" is the card's to count, not the AI's.
    expect(result.ai.highlights).not.toContain("Every prescribed dose given");
    expect(result.ai.highlights.length).toBeGreaterThan(0);
  });

  it("refuses a recap that doesn't fit", () => {
    expect(() => buildRecap(answer({ ...recap, highlights: [] }))).toThrow(
      ZodError,
    );
  });
});

describe("answers to questions", () => {
  const safe = {
    answer: "Bantay's first check-in went better. Keep doing his check-ins.",
    watchFor: ["The limp comes back"],
    redFlags: [],
    suggestCheck: false,
    transcript: null,
  };
  const ask = (
    output: unknown,
    question: string | null = "Is he getting better?",
  ) => ({
    question,
    rules: RULES,
    species: "dog" as const,
    answer: {
      output,
      raw: JSON.stringify(output),
      model: "gemini-test",
      promptVersion: "ask.v1",
    },
  });

  it("goes to emergency mode on a red flag in the question, without the AI", () => {
    expect(
      screenQuestion("Hirap huminga si Bantay, ano gagawin ko?", RULES, "dog"),
    ).toEqual({
      kind: "emergency",
      redFlagMatches: [match],
      signs: [],
      bite: false,
      model: null,
      promptVersion: null,
    });
  });

  it("answers a medicine question itself, without the AI", () => {
    expect(screenQuestion("Can I give him paracetamol?", RULES, "dog")).toEqual(
      { kind: "medicine", bite: false },
    );
  });

  it("sends other questions to the AI", () => {
    expect(screenQuestion("Is he getting better?", RULES, "dog")).toBeNull();
  });

  it("lets the rules win over an AI answer", () => {
    expect(buildAnswer(ask(safe, "He ate chocolate, is he okay?")).kind).toBe(
      "emergency",
    );
  });

  it("keeps a safe answer and attaches the disclaimer", () => {
    expect(buildAnswer(ask(safe))).toEqual({
      kind: "answer",
      text: safe.answer,
      watchFor: safe.watchFor,
      suggestCheck: false,
      bite: false,
      model: "gemini-test",
      promptVersion: "ask.v1",
      disclaimer: { en: DISCLAIMER_EN, fil: DISCLAIMER_FIL },
    });
  });

  it("goes to emergency mode on a red flag the AI states", () => {
    const answer = buildAnswer(
      ask({ ...safe, answer: "He is struggling to breathe right now." }),
    );
    expect(answer).toMatchObject({
      kind: "emergency",
      redFlagMatches: [match],
    });
  });

  it("doesn't treat an 'if…' sentence as an emergency", () => {
    const answer = buildAnswer(
      ask({
        ...safe,
        answer:
          "Keep watching him. Go to a vet now if he is struggling to breathe.",
      }),
    );
    expect(answer.kind).toBe("answer");
  });

  it("goes to emergency mode on a sign the AI listed, and shows none of its words", () => {
    const answer = buildAnswer(
      ask({ ...safe, redFlags: ["Pale gums"], answer: "Some advice." }),
    );
    expect(answer).toEqual({
      kind: "emergency",
      redFlagMatches: [],
      signs: ["Pale gums"],
      bite: false,
      model: "gemini-test",
      promptVersion: "ask.v1",
    });
  });

  it("filters diagnosis and medicine wording out of the answer", () => {
    const answer = buildAnswer(
      ask({
        ...safe,
        answer:
          "It sounds like arthritis. Give him a painkiller. Keep doing his check-ins.",
      }),
    );
    expect(answer).toMatchObject({
      kind: "answer",
      text: "Keep doing his check-ins.",
    });
  });

  it("notes a bite so the answer points to a bite center", () => {
    expect(buildAnswer(ask(safe, "He bit my son, is he okay?"))).toMatchObject({
      kind: "answer",
      bite: true,
    });
  });

  it("refuses a question the rules didn't answer without an AI answer", () => {
    expect(() => buildAnswer({ ...ask(safe), answer: null })).toThrow(
      /needs an AI answer/,
    );
  });

  it("refuses an answer that doesn't fit the schema", () => {
    expect(() => buildAnswer(ask({ answer: "" }))).toThrow(ZodError);
  });

  describe("as a voice message", () => {
    const heard = (transcript: string | null) =>
      ask({ ...safe, transcript }, null);

    it("is answered and saved as its transcript", () => {
      const input = heard("Okay lang ba siya ngayon?");
      expect(askedQuestion(input)).toBe("Okay lang ba siya ngayon?");
      expect(buildAnswer(input).kind).toBe("answer");
    });

    it("meets the red-flag rules once it's heard", () => {
      expect(buildAnswer(heard("Hirap huminga si Bantay"))).toEqual({
        kind: "emergency",
        redFlagMatches: [match],
        signs: [],
        bite: false,
        model: "gemini-test",
        promptVersion: "ask.v1",
      });
    });

    it("gets the medicine reply when it asks about medicine", () => {
      expect(buildAnswer(heard("Anong gamot ang pwede sa kanya?"))).toEqual({
        kind: "medicine",
        bite: false,
      });
    });

    it("refuses an answer that didn't write down what was said", () => {
      expect(() => buildAnswer(heard(null))).toThrow(/needs its transcript/);
    });
  });
});
