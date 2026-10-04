import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library only cleans up on its own when Vitest globals are on.
// Without this, components from earlier tests stay in the DOM.
afterEach(() => {
  cleanup();
});
