import { afterEach, describe, expect, it } from "vitest";

import { queueMoment, takeMoment } from "./pet-moments";

afterEach(() => sessionStorage.clear());

describe("pet moments", () => {
  it("plays a queued moment once", () => {
    queueMoment("pet-1", "eat");
    expect(takeMoment("pet-1")).toBe("eat");
    expect(takeMoment("pet-1")).toBeNull();
  });

  it("keeps each pet's moment apart, the newest winning", () => {
    queueMoment("pet-1", "eat");
    queueMoment("pet-1", "wave");
    queueMoment("pet-2", "eat");
    expect(takeMoment("pet-1")).toBe("wave");
    expect(takeMoment("pet-2")).toBe("eat");
  });

  it("ignores anything that isn't a moment", () => {
    sessionStorage.setItem("pawgaling-moment:pet-1", "dance");
    expect(takeMoment("pet-1")).toBeNull();
  });
});
