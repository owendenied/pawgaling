import { describe, expect, it } from "vitest";

import {
  ANSWER_REMOVED,
  DIAGNOSIS_WORDING,
  filterAskOutput,
  isMedicineQuestion,
  mentionsBite,
} from "./answer-filter";
import { FALLBACK_WATCH_FOR } from "./medication-filter";

describe("DIAGNOSIS_WORDING", () => {
  it.each([
    "It sounds like parvo.",
    "This could be arthritis.",
    "He probably has an infection.",
    "It may be caused by a virus.",
    "That's likely a sign of an allergy.",
    "Baka may sakit siyang distemper.",
    "Possible dermatitis on her belly.",
  ])("catches %j", (text) => {
    expect(DIAGNOSIS_WORDING.test(text)).toBe(true);
  });

  it.each([
    "Only a vet can tell what's wrong.",
    "His anti-rabies vaccine is next due on 2027-03-14.",
    "Her 5-in-1 shot was given in March.",
    "Bantay put more weight on his back left leg.",
  ])("leaves %j alone", (text) => {
    expect(DIAGNOSIS_WORDING.test(text)).toBe(false);
  });
});

describe("isMedicineQuestion", () => {
  it.each([
    "Can I give him paracetamol?",
    "How many mg of amoxicillin?",
    "Pwede ko ba siyang painumin ng gamot?",
    "What vitamins should she take?",
    "Which dewormer is best?",
    "Is the treatment working?",
  ])("catches %j", (question) => {
    expect(isMedicineQuestion(question)).toBe(true);
  });

  it.each([
    "Is Bantay getting better?",
    "When is his next deworming?",
    "Where is the nearest Animal Bite Treatment Center?",
    "Ayaw niyang uminom ng tubig",
  ])("lets %j through to the AI", (question) => {
    expect(isMedicineQuestion(question)).toBe(false);
  });
});

describe("mentionsBite", () => {
  it.each([
    "He bit my son",
    "My nephew was bitten",
    "Nakagat niya yung kapitbahay",
    "She bites when I touch her leg",
  ])("notices %j", (text) => {
    expect(mentionsBite(text)).toBe(true);
  });

  it.each(["He's a bit tired", "Just a little bit of limping"])(
    "doesn't count %j",
    (text) => {
      expect(mentionsBite(text)).toBe(false);
    },
  );
});

describe("filterAskOutput", () => {
  it("drops diagnosis and medicine sentences and keeps the rest", () => {
    expect(
      filterAskOutput({
        answer:
          "It's probably arthritis. Give him 250 mg of paracetamol. Keep doing his check-ins.",
        watchFor: ["The limp gets worse"],
        redFlags: [],
        suggestCheck: false,
        transcript: null,
      }),
    ).toEqual({
      answer: "Keep doing his check-ins.",
      watchFor: ["The limp gets worse"],
      redFlags: [],
      suggestCheck: false,
      transcript: null,
    });
  });

  it("drops no-vet wording", () => {
    const { answer } = filterAskOutput({
      answer: "You don't need to see a vet. Watch him for a day.",
      watchFor: ["He gets worse"],
      redFlags: [],
      suggestCheck: false,
      transcript: null,
    });
    expect(answer).toBe("Watch him for a day.");
  });

  it("gives an answer with no signs the neutral one, and keeps at most three", () => {
    const answer = (watchFor: string[]) =>
      filterAskOutput({
        answer: "I can only help with questions about Kape.",
        watchFor,
        redFlags: [],
        suggestCheck: false,
        transcript: null,
      }).watchFor;
    expect(answer([])).toEqual([FALLBACK_WATCH_FOR]);
    expect(answer(["one", "two", "three", "four"])).toEqual([
      "one",
      "two",
      "three",
    ]);
  });

  it("keeps its shape when everything goes", () => {
    expect(
      filterAskOutput({
        answer: "It's parvo.",
        watchFor: ["Give the antibiotics"],
        redFlags: [],
        suggestCheck: true,
        transcript: null,
      }),
    ).toEqual({
      answer: ANSWER_REMOVED,
      watchFor: [FALLBACK_WATCH_FOR],
      redFlags: [],
      suggestCheck: true,
      transcript: null,
    });
  });
});
