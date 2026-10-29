import { fixtures } from "@/lib/ai/fixtures";
import { triageOutputSchema } from "@/lib/ai/schemas/triage";
import { DISCLAIMERS } from "@/lib/safety/disclaimers";
import type { SymptomCheck } from "@/lib/types/check";

import { manilaDateTime } from "./dates";
import { MOCK_IDS } from "./ids";

/**
 * Symptom checks after the safety finalize step, as the UI receives them:
 * - Bantay's limp (see a vet soon), which started his recovery plan
 * - Mingming's sneeze (monitor), from last week
 * - an older emergency where a red-flag rule matched before the AI call
 */
export function createMockChecks(now: Date): SymptomCheck[] {
  return [
    {
      id: MOCK_IDS.checks.bantayLimp,
      petId: MOCK_IDS.pets.bantay,
      createdAt: manilaDateTime(now, -2, "17:30"),
      status: "done",
      description: "",
      bodyRegion: "back_left_leg",
      personBitten: false,
      answers: {},
      media: [
        {
          id: MOCK_IDS.media.limpVideo,
          kind: "video",
          path: "mock/bantay/limp.mp4",
          durationSeconds: 12,
        },
        {
          id: MOCK_IDS.media.limpVoiceNote,
          kind: "voice_note",
          path: "mock/bantay/limp-voice.webm",
          durationSeconds: 8,
        },
      ],
      result: {
        urgency: "see_vet_soon",
        redFlagMatches: [],
        ai: triageOutputSchema.parse(fixtures.triage.seeVetSoonLimp),
        model: "mock",
        promptVersion: "mock",
        disclaimer: DISCLAIMERS,
      },
    },
    {
      id: MOCK_IDS.checks.mingmingSneeze,
      petId: MOCK_IDS.pets.mingming,
      createdAt: manilaDateTime(now, -6, "10:15"),
      status: "done",
      description:
        "Bumahing siya ng ilang beses kaninang umaga, pero kumakain naman siya.",
      bodyRegion: "head",
      personBitten: false,
      answers: {},
      media: [
        {
          id: MOCK_IDS.media.sneezeVideo,
          kind: "video",
          path: "mock/mingming/sneeze.mp4",
          durationSeconds: 6,
        },
      ],
      result: {
        urgency: "monitor",
        redFlagMatches: [],
        ai: triageOutputSchema.parse(fixtures.triage.monitorSneeze),
        model: "mock",
        promptVersion: "mock",
        disclaimer: DISCLAIMERS,
      },
    },
    {
      id: MOCK_IDS.checks.bantayChocolate,
      petId: MOCK_IDS.pets.bantay,
      createdAt: manilaDateTime(now, -21, "20:05"),
      status: "done",
      description: "Nakakain siya ng chocolate kanina, mga kalahating bar.",
      bodyRegion: null,
      personBitten: false,
      answers: {},
      media: [],
      // The rule matched before the AI was called, so there's no AI output.
      result: {
        urgency: "go_now",
        redFlagMatches: [
          {
            ruleId: MOCK_IDS.redFlagRules.poisoning,
            message:
              "Possible poisoning (chocolate). This needs a vet right away.",
          },
        ],
        ai: null,
        model: null,
        promptVersion: null,
        disclaimer: DISCLAIMERS,
      },
    },
  ];
}
