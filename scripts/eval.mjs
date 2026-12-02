/**
 * Runs the promptfoo AI evaluations with live Gemini calls (one per case,
 * on the first model in each task's AI_MODELS_* list). The API key and
 * models come from .env.local; a .env.eval.local next to it overrides any
 * of them, so it can hold just another project's key and run the
 * evaluations without spending the live app's daily quota. Both files are
 * read from PAWGALING_ENV_DIR when it's set (e.g. to run from a worktree),
 * and from the current folder otherwise. Variables already set in the
 * shell, such as PAWGALING_EVAL_MODEL, win over both. promptfoo's
 * telemetry and update checks stay off. Extra arguments go to
 * `promptfoo eval`.
 *
 * Usage: pnpm eval, or pnpm eval <name> for one eval (traits, record-scan,
 * vet-summary, triage, follow-up, recovery-recap, or ask; see
 * docs/testing.md)
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { parseEnv } from "node:util";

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

// The env files are read here rather than with promptfoo's --env-file,
// which would override the eval file's key with .env.local's.
const envDir = process.env.PAWGALING_ENV_DIR ?? process.cwd();
// Empty lines (a key not filled in yet) are left out, so they can't blank
// out a value from the other file.
const read = (name) => {
  const path = join(envDir, name);
  if (!existsSync(path)) return {};
  return Object.fromEntries(
    Object.entries(parseEnv(readFileSync(path, "utf8"))).filter(
      ([, value]) => value.trim() !== "",
    ),
  );
};
const fromEvalFile = read(".env.eval.local");
const keyFrom = fromEvalFile.GOOGLE_GENERATIVE_AI_API_KEY
  ? ".env.eval.local"
  : ".env.local";
console.log(`Evaluating with the API key from ${keyFrom}`);

// promptfoo doesn't export its package.json; its CLI sits next to its main file.
const cli = join(dirname(require.resolve("promptfoo")), "entrypoint.js");
const { status } = spawnSync(
  process.execPath,
  [cli, "eval", "--config", ...configs, "--max-concurrency", "1", ...args],
  {
    stdio: "inherit",
    env: {
      ...read(".env.local"),
      ...fromEvalFile,
      ...process.env,
      PROMPTFOO_DISABLE_TELEMETRY: "1",
      PROMPTFOO_DISABLE_UPDATE: "1",
    },
  },
);
process.exit(status ?? 1);
