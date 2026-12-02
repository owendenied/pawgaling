/**
 * Runs the promptfoo AI evaluations with live Gemini calls (one per case,
 * on the first model in each task's AI_MODELS_* list). The API key and
 * models come from .env.local; promptfoo's telemetry and update checks
 * stay off. Extra arguments go to `promptfoo eval`.
 *
 * Usage: pnpm eval, or pnpm eval <name> for one eval (traits, record-scan,
 * vet-summary, triage, follow-up, recovery-recap, or ask; see
 * docs/testing.md)
 */
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const EVALS = [
  "traits",
  "record-scan",
  "vet-summary",
  "triage",
  "follow-up",
  "recovery-recap",
  "ask",
];
const require = createRequire(import.meta.url);

// A first argument naming an eval runs only that one, which saves quota.
const args = process.argv.slice(2);
const chosen = EVALS.includes(args[0]) ? [args.shift()] : EVALS;
const configs = chosen.map((name) => `evals/${name}/promptfooconfig.yaml`);

// promptfoo doesn't export its package.json; its CLI sits next to its main file.
const cli = join(dirname(require.resolve("promptfoo")), "entrypoint.js");
const { status } = spawnSync(
  process.execPath,
  [
    cli,
    "eval",
    "--config",
    ...configs,
    "--env-file",
    ".env.local",
    "--max-concurrency",
    "1",
    ...args,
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
