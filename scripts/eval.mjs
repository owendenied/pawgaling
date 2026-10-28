/**
 * Runs the promptfoo AI evaluations with live Gemini calls (one per case,
 * on the first model in each task's AI_MODELS_* list). The API key and
 * models come from .env.local; promptfoo's telemetry and update checks
 * stay off. Extra arguments go to `promptfoo eval`.
 *
 * Usage: pnpm eval (see docs/testing.md)
 */
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const CONFIGS = ["evals/traits/promptfooconfig.yaml"];
const require = createRequire(import.meta.url);

// promptfoo doesn't export its package.json; its CLI sits next to its main file.
const cli = join(dirname(require.resolve("promptfoo")), "entrypoint.js");
const { status } = spawnSync(
  process.execPath,
  [
    cli,
    "eval",
    "--config",
    ...CONFIGS,
    "--env-file",
    ".env.local",
    "--max-concurrency",
    "1",
    ...process.argv.slice(2),
  ],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      PROMPTFOO_DISABLE_TELEMETRY: "1",
      PROMPTFOO_DISABLE_UPDATE: "1",
    },
  },
);
process.exit(status ?? 1);
