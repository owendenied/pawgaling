import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { triageStepIndex, useTriage } from "./use-triage";

// The route's stream, cut into chunks that can end mid-line.
function respond(...chunks: string[]) {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(body)),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it("follows the steps and resolves true when the result is saved", async () => {
  respond(
    '{"type":"step","step":"urgent"}\n{"type":"st',
    'ep","step":"ai"}\n',
    '{"type":"step","step":"safety"}\n{"type":"done"}\n',
  );
  const { result } = renderHook(() => useTriage());
  let done = false;
  await act(async () => {
    done = await result.current.run("check-1");
  });
  expect(done).toBe(true);
  expect(fetch).toHaveBeenCalledWith("/api/checks/check-1/triage", {
    method: "POST",
  });
  expect(result.current.step).toBe("safety");
  expect(result.current.problem).toBeNull();
});

it("reports the route's problem so the owner can retry", async () => {
  respond('{"type":"step","step":"ai"}\n{"type":"problem","reason":"busy"}\n');
  const { result } = renderHook(() => useTriage());
  let done = true;
  await act(async () => {
    done = await result.current.run("check-1");
  });
  expect(done).toBe(false);
  expect(result.current.problem).toBe("busy");
});

it("treats a dropped connection as an error", async () => {
  respond('{"type":"step","step":"ai"}\n');
  const { result } = renderHook(() => useTriage());
  await act(async () => {
    await result.current.run("check-1");
  });
  expect(result.current.problem).toBe("error");

  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 401 })),
  );
  await act(async () => {
    await result.current.run("check-1");
  });
  expect(result.current.problem).toBe("error");
});

it("maps each streamed step to a line on the waiting screen", () => {
  expect(
    [null, "urgent", "media", "ai", "safety"].map((step) =>
      triageStepIndex(step as Parameters<typeof triageStepIndex>[0]),
    ),
  ).toEqual([0, 0, 1, 1, 2]);
});
