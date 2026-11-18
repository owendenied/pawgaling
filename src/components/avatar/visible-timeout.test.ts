import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { visibleTimeout } from "./visible-timeout";

let hidden = false;

function setHidden(value: boolean) {
  hidden = value;
  document.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  vi.useFakeTimers();
  hidden = false;
  vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("visibleTimeout", () => {
  it("fires after the wait on a visible page", () => {
    const done = vi.fn();
    visibleTimeout(done, 1000);
    vi.advanceTimersByTime(999);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledOnce();
  });

  it("doesn't count time while the page is hidden", () => {
    const done = vi.fn();
    visibleTimeout(done, 1000);
    vi.advanceTimersByTime(400);
    setHidden(true);
    vi.advanceTimersByTime(60_000);
    expect(done).not.toHaveBeenCalled();
    setHidden(false);
    vi.advanceTimersByTime(599);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledOnce();
  });

  it("waits for the page to show when it starts hidden", () => {
    hidden = true;
    const done = vi.fn();
    visibleTimeout(done, 1000);
    vi.advanceTimersByTime(5000);
    expect(done).not.toHaveBeenCalled();
    setHidden(false);
    vi.advanceTimersByTime(1000);
    expect(done).toHaveBeenCalledOnce();
  });

  it("never fires once cancelled, even after the page shows again", () => {
    const done = vi.fn();
    const cancel = visibleTimeout(done, 1000);
    setHidden(true);
    cancel();
    setHidden(false);
    vi.advanceTimersByTime(5000);
    expect(done).not.toHaveBeenCalled();
  });
});
