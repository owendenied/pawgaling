import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  // Vite 8 reads the @/* alias from tsconfig.json itself.
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    // Unit tests sit next to the code they test; tests/e2e is Playwright's.
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./vitest.setup.ts"],
  },
});
