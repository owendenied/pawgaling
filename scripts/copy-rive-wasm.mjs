/**
 * Copies the Rive runtime's WASM files from the installed package into
 * public/rive/, so the app serves them itself instead of a CDN, always at
 * the installed version. Runs before `pnpm dev` and `pnpm build`; the
 * copies are gitignored.
 *
 * rive.wasm is the normal build; rive_fallback.wasm is for browsers that
 * can't run it. src/components/avatar/rive-pet-avatar.tsx points the
 * runtime at both.
 *
 * Usage: node scripts/copy-rive-wasm.mjs
 */
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const FILES = ["rive.wasm", "rive_fallback.wasm"];
const target = join("public", "rive");

// @rive-app/canvas is installed as a dependency of @rive-app/react-canvas,
// so resolve it from there (pnpm doesn't hoist it to the top level).
const require = createRequire(import.meta.url);
const fromReactCanvas = createRequire(
  require.resolve("@rive-app/react-canvas"),
);
const source = dirname(
  fromReactCanvas.resolve("@rive-app/canvas/package.json"),
);

mkdirSync(target, { recursive: true });
for (const file of FILES) {
  copyFileSync(join(source, file), join(target, file));
}
