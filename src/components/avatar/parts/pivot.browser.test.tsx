import { motion } from "motion/react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import { pivot } from "./pivot";

let root: Root | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

/** Screen centre of the element with `id`. */
function centre(id: string) {
  const box = document.getElementById(id)!.getBoundingClientRect();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

describe("pivot", () => {
  it("turns a part around its drawn point, not its bounding box", () => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() =>
      root!.render(
        <svg viewBox="0 0 240 200" width="480" height="400">
          {/* Nested inside a moved group, as the pets' parts are. */}
          <g transform="translate(10 20)">
            <circle id="fixed" cx="176" cy="122" r="2" />
            <motion.g style={{ ...pivot(176, 122), rotate: 90 }}>
              <path d="M176 122 Q200 108 206 82" stroke="black" fill="none" />
              <circle id="root" cx="176" cy="122" r="2" />
              <circle id="tip" cx="206" cy="122" r="2" />
            </motion.g>
          </g>
        </svg>,
      ),
    );

    const fixed = centre("fixed");
    const tail = centre("root");
    expect(tail.x).toBeCloseTo(fixed.x, 0);
    expect(tail.y).toBeCloseTo(fixed.y, 0);
    // 30 units right of the pivot turns to 30 units below it (x2 scale).
    const tip = centre("tip");
    expect(tip.x).toBeCloseTo(fixed.x, 0);
    expect(tip.y - fixed.y).toBeCloseTo(60, 0);
  });
});
