import { describe, expect, it } from "vitest";

import { createMockRedFlagRules } from "@/lib/mock/red-flags";

import { hasUnsafeWording } from "./medication-filter";
import { buildSafetyScenarios, SAFETY_STAGES } from "./scenarios";

const [ownerDanger, aiMedicine, aiMissed] = buildSafetyScenarios(
  createMockRedFlagRules(),
);

describe("buildSafetyScenarios", () => {
  it("walks every scenario through every stage, in order", () => {
    for (const scenario of [ownerDanger, aiMedicine, aiMissed]) {
      expect(scenario.stages.map((stage) => stage.stage)).toEqual([
        ...SAFETY_STAGES,
      ]);
    }
  });

  it("stops at the rules when the owner names a danger sign, with no AI call", () => {
    expect(ownerDanger.stages[0].status).toBe("caught");
    expect(ownerDanger.stages[1].status).toBe("skipped");
    expect(ownerDanger.result.urgency).toBe("go_now");
    expect(ownerDanger.result.lines[0]).toMatch(/poisoning/i);
  });

  it("removes the medicine sentence and keeps the rest", () => {
    expect(aiMedicine.stages[3].status).toBe("changed");
    expect(aiMedicine.result.urgency).toBe("see_vet_soon");
    expect(aiMedicine.result.lines).toHaveLength(3);
    expect(aiMedicine.result.lines.some(hasUnsafeWording)).toBe(false);
  });

  it("never shows a real dose on the page", () => {
    for (const scenario of [ownerDanger, aiMedicine, aiMissed]) {
      const shown = [...scenario.input.lines, ...scenario.result.lines];
      expect(shown.join(" ")).not.toMatch(/\d+\s?mg/);
    }
  });

  it("overrules the AI when its own words hold a danger sign", () => {
    expect(aiMissed.stages[2].status).toBe("caught");
    expect(aiMissed.result.urgency).toBe("go_now");
    expect(aiMissed.result.lines[0]).toMatch(/breathing/i);
  });
});
