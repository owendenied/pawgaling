import type { HealthRecord, Reminder } from "@/lib/types/records";

import { manilaDate, manilaDateTime } from "./dates";
import { MOCK_IDS } from "./ids";

/**
 * Vaccine, deworming and visit records for both pets, plus reminders.
 * Mingming's anti-rabies shot and wellness visit are due in a week.
 */
export function createMockRecords(now: Date): {
  healthRecords: HealthRecord[];
  reminders: Reminder[];
} {
  const { bantay, mingming } = MOCK_IDS.pets;
  const ids = MOCK_IDS.records;
  const reminderIds = MOCK_IDS.reminders;

  return {
    healthRecords: [
      {
        id: ids.bantayFiveInOne,
        petId: bantay,
        kind: "vaccine",
        name: "5-in-1 (DHPPiL)",
        givenOn: manilaDate(now, -200),
        nextDueOn: manilaDate(now, 165),
        source: "manual",
        sourceImagePath: null,
      },
      {
        id: ids.bantayRabies,
        petId: bantay,
        kind: "vaccine",
        name: "Anti-rabies",
        givenOn: manilaDate(now, -200),
        nextDueOn: manilaDate(now, 165),
        source: "manual",
        sourceImagePath: null,
      },
      {
        id: ids.bantayDeworming,
        petId: bantay,
        kind: "deworming",
        name: "Deworming",
        givenOn: manilaDate(now, -60),
        nextDueOn: manilaDate(now, 30),
        source: "manual",
        sourceImagePath: null,
      },
      {
        id: ids.mingmingFvrcp,
        petId: mingming,
        kind: "vaccine",
        name: "FVRCP (3-in-1)",
        givenOn: manilaDate(now, -350),
        nextDueOn: manilaDate(now, 15),
        source: "manual",
        sourceImagePath: null,
      },
      {
        id: ids.mingmingRabies,
        petId: mingming,
        kind: "vaccine",
        name: "Anti-rabies",
        givenOn: manilaDate(now, -358),
        nextDueOn: manilaDate(now, 7),
        source: "manual",
        sourceImagePath: null,
      },
      {
        id: ids.mingmingWellness,
        petId: mingming,
        kind: "vet_visit",
        name: "Yearly wellness visit",
        givenOn: manilaDate(now, -358),
        nextDueOn: manilaDate(now, 7),
        source: "manual",
        sourceImagePath: null,
      },
    ],
    reminders: [
      {
        id: reminderIds.bantayMedicine,
        petId: bantay,
        healthRecordId: null,
        kind: "medication",
        title: "Bantay's 8:00 AM medicine",
        dueAt: manilaDateTime(now, 1, "08:00"),
        channels: ["email", "push"],
        sentAt: null,
      },
      {
        id: reminderIds.bantayCheckIn,
        petId: bantay,
        healthRecordId: null,
        kind: "check_in",
        title: "Pagaling ka, Bantay! Time for a quick check-in.",
        dueAt: manilaDateTime(now, 1, "09:00"),
        channels: ["email", "push"],
        sentAt: null,
      },
      {
        id: reminderIds.mingmingRabies,
        petId: mingming,
        healthRecordId: ids.mingmingRabies,
        kind: "vaccine",
        title: "Mingming's anti-rabies shot is due",
        dueAt: manilaDateTime(now, 7, "09:00"),
        channels: ["email"],
        sentAt: null,
      },
      {
        id: reminderIds.mingmingWellness,
        petId: mingming,
        healthRecordId: ids.mingmingWellness,
        kind: "wellness_visit",
        title: "Time for Mingming's yearly wellness visit",
        dueAt: manilaDateTime(now, 7, "09:00"),
        channels: ["email"],
        sentAt: null,
      },
      {
        id: reminderIds.bantayDeworming,
        petId: bantay,
        healthRecordId: ids.bantayDeworming,
        kind: "deworming",
        title: "Bantay's deworming is due",
        dueAt: manilaDateTime(now, 30, "09:00"),
        channels: ["email"],
        sentAt: null,
      },
    ],
  };
}
