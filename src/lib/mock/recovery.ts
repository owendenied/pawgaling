import { fixtures } from "@/lib/ai/fixtures";
import { followUpOutputSchema } from "@/lib/ai/schemas/follow-up";
import { DISCLAIMERS } from "@/lib/safety/disclaimers";
import type {
  CheckIn,
  DoseLog,
  Medication,
  RecoveryPlan,
} from "@/lib/types/recovery";

import { manilaDate, manilaDateTime } from "./dates";
import { MOCK_IDS } from "./ids";

/**
 * Bantay's recovery from his limp: started two days ago, one check-in done
 * (improving), the next one due tomorrow morning.
 */
export function createMockRecovery(now: Date): {
  plans: RecoveryPlan[];
  checkIns: CheckIn[];
  medications: Medication[];
  doseLogs: DoseLog[];
} {
  return {
    plans: [
      {
        id: MOCK_IDS.plans.bantayLimp,
        petId: MOCK_IDS.pets.bantay,
        sourceCheckId: MOCK_IDS.checks.bantayLimp,
        title: "Limping, back left leg",
        bodyRegion: "back_left_leg",
        status: "active",
        // Lowered from see_vet_soon after the improving check-in.
        urgency: "monitor",
        watchFor: fixtures.triage.seeVetSoonLimp.watchFor,
        startedOn: manilaDate(now, -2),
        endedOn: null,
        recap: null,
      },
    ],
    checkIns: [
      {
        id: MOCK_IDS.checkIns.first,
        planId: MOCK_IDS.plans.bantayLimp,
        dueAt: manilaDateTime(now, -1, "18:00"),
        completedAt: manilaDateTime(now, -1, "18:20"),
        answers: {
          trend: "better",
          eating: "normal",
          energy: "normal",
          watchSeen: false,
        },
        notes: null,
        media: [
          {
            id: MOCK_IDS.media.checkInVideo,
            kind: "video",
            path: "mock/bantay/check-in-1.mp4",
            durationSeconds: 10,
          },
        ],
        result: {
          urgency: "monitor",
          redFlagMatches: [],
          ai: followUpOutputSchema.parse(fixtures.followUp.better),
          model: "mock",
          promptVersion: "mock",
          disclaimer: DISCLAIMERS,
        },
      },
      {
        id: MOCK_IDS.checkIns.second,
        planId: MOCK_IDS.plans.bantayLimp,
        dueAt: manilaDateTime(now, 1, "09:00"),
        completedAt: null,
        answers: null,
        notes: null,
        media: [],
        result: null,
      },
    ],
    medications: [
      {
        id: MOCK_IDS.medications.bantay,
        planId: MOCK_IDS.plans.bantayLimp,
        // Placeholder wording: real entries are typed exactly as prescribed.
        name: "Prescribed medicine",
        instructions: "As written on the vet's prescription label",
        doseTimes: ["08:00"],
        startOn: manilaDate(now, -1),
        endOn: manilaDate(now, 5),
      },
    ],
    doseLogs: [
      {
        id: MOCK_IDS.doseLogs.first,
        medicationId: MOCK_IDS.medications.bantay,
        scheduledFor: manilaDateTime(now, -1, "08:00"),
        givenAt: manilaDateTime(now, -1, "08:05"),
      },
    ],
  };
}
