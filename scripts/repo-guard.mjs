/**
 * The repo guard: checks what a pull request changes before anyone reads
 * or runs it.
 *
 * Fails when the pull request adds or changes agent and editor config
 * that can run commands or carry instructions, adds a key or .env file,
 * gives .env.example a value, or adds a line that looks like a secret.
 * Secrets are reported by file, line and kind, never by value.
 *
 * Lists, without failing, every change to files that run on a
 * developer's computer, in CI or in the build, so review starts there.
 *
 * It only reads git objects and never runs the pull request's code. No
 * dependencies: CI runs it before `pnpm install`.
 *
 * Usage: node scripts/repo-guard.mjs <base> <head>
 * (or BASE_SHA and HEAD_SHA in the environment). Compares <head> with
 * where it branched from <base>, like a pull request's "Files changed".
 * Writes a Markdown report to $GITHUB_STEP_SUMMARY when it's set.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/*
 * Agent and editor config that can run commands or carry instructions.
 * Each is matched against the path's segments, at any depth, so a copy
 * in a subfolder is caught too.
 */
const AGENT_CONFIG_DIRS = new Set([".claude", ".cursor", ".devcontainer"]);
const AGENT_CONFIG_FILES = new Set([
  "claude.md",
  "claude.local.md",
  "agents.md",
  ".mcp.json",
  ".devcontainer.json",
]);
const AGENT_CONFIG_PATHS = [
  ".github/copilot-instructions.md",
  ".vscode/settings.json",
  ".vscode/tasks.json",
  ".vscode/launch.json",
];

/** Files that run on a computer, in CI or in the build: read these first. */
const WATCHED = [
  /^\.github\//,
  /^\.husky\//,
  /^scripts\//,
  /^package\.json$/,
  /^pnpm-lock\.yaml$/,
  /^pnpm-workspace\.yaml$/,
  /^next\.config\.[cm]?[jt]s$/,
  /^(vitest|playwright)\.(config|setup)\.[cm]?[jt]s$/,
  /^supabase\/migrations\//,
];

const KEY_FILE = /\.(pem|key|p12|pfx)$/i;
// Big files bloat every clone for good. The largest expected ones are the
// Blender sources in art/blender/, which stay compressed and under this.
const MAX_FILE_BYTES = 20 * 1024 * 1024;

/*
 * What a secret looks like. A match reports the kind, never the text.
 * Each pattern is specific enough that ordinary code doesn't match it.
 */
const SECRETS = [
  { kind: "a Google API key", pattern: /AIza[0-9A-Za-z_-]{35}/ },
  { kind: "a Supabase secret key", pattern: /sb_secret_[0-9A-Za-z_-]{16,}/ },
  // A personal access token manages every project in the account, e.g.
  // in an MCP or CLI config.
  { kind: "a Supabase access token", pattern: /\bsbp_[0-9a-f]{40}\b/ },
  {
    // Supabase's legacy keys (and any other signed token) are JWTs.
    kind: "a JWT",
    pattern: /eyJ[0-9A-Za-z_-]{8,}\.eyJ[0-9A-Za-z_-]{8,}\.[0-9A-Za-z_-]{8,}/,
  },
  {
    kind: "a Resend API key",
    pattern: /\bre_[0-9A-Za-z]{6,}_[0-9A-Za-z]{16,}/,
  },
  {
    kind: "an Inngest signing key",
    pattern: /signkey-(?:prod|test|branch)-[0-9a-f]{32,}/i,
  },
  {
    kind: "a GitHub token",
    pattern: /\b(?:gh[pousr]_[0-9A-Za-z]{36,}|github_pat_[0-9A-Za-z_]{40,})/,
  },
  {
    kind: "a private key",
    pattern: /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/,
  },
];

// user:password@ in a Postgres URL. The password is checked separately,
// so a placeholder such as [YOUR-PASSWORD] passes.
const POSTGRES_URL = /postgres(?:ql)?:\/\/[^\s:/@]+:([^\s@/]+)@/gi;
const PLACEHOLDER =
  /^(?:\[[^\]]*\]|<[^>]*>|\$\{[^}]*\}|\$[A-Z_][A-Z0-9_]*|\*+)$/;

/**
 * Why a changed path is blocked, if it is.
 *
 * @param {string} path - The path, relative to the repo root.
 * @returns {string | null} The reason, or null when the path is allowed.
 */
export function blockedPath(path) {
  const segments = path.toLowerCase().split("/");
  const name = segments.at(-1);
  if (
    segments.slice(0, -1).some((segment) => AGENT_CONFIG_DIRS.has(segment)) ||
    AGENT_CONFIG_FILES.has(name) ||
    AGENT_CONFIG_PATHS.some(
      (end) =>
        path.toLowerCase() === end || path.toLowerCase().endsWith(`/${end}`),
    )
  ) {
    return "agent and editor config that can run commands";
  }
  if (/^\.env(\..+)?$/.test(name) && name !== ".env.example") {
    return "an environment file; only .env.example belongs in the repo";
  }
  if (KEY_FILE.test(name)) return "a key or certificate file";
  return null;
}

/**
 * Whether a changed path runs on a computer, in CI or in the build.
 *
 * @param {string} path - The path, relative to the repo root.
 * @returns {boolean}
 */
export function isWatched(path) {
  return WATCHED.some((pattern) => pattern.test(path));
}

/**
 * The kinds of secret a line looks like it contains.
 *
 * @param {string} line - One added line.
 * @returns {string[]} The kinds, empty when it looks clean.
 */
export function secretsIn(line) {
  const kinds = SECRETS.filter(({ pattern }) => pattern.test(line)).map(
    ({ kind }) => kind,
  );
  for (const [, password] of line.matchAll(POSTGRES_URL)) {
    if (!PLACEHOLDER.test(password)) {
      kinds.push("a Postgres URL with a password");
      break;
    }
  }
  return kinds;
}

/**
 * Whether an added .env.example line gives a variable a value.
 *
 * @param {string} line - One added line of .env.example.
 * @returns {boolean} True for `NAME=value`; false for `NAME=`, `NAME=""`
 *   and comments.
 */
export function setsValue(line) {
  const match = line.match(
    /^\s*(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=\s*(.*?)\s*$/,
  );
  if (!match) return false;
  const value = match[1].replace(/^(["'])(.*)\1$/, "$2");
  return value !== "" && !value.startsWith("#");
}

/**
 * The added lines in a unified diff, with their file and line number.
 *
 * @param {string} diff - Output of `git diff --unified=0`.
 * @returns {{ path: string, line: number, text: string }[]}
 */
export function addedLines(diff) {
  const added = [];
  let path = null;
  let line = 0;
  // "+++ " names the file only in its header; in a hunk it's an added
  // line that starts with "++".
  let header = false;
  for (const raw of diff.split("\n")) {
    if (raw.startsWith("diff --git ")) {
      header = true;
      path = null;
    } else if (header && raw.startsWith("+++ ")) {
      // "+++ /dev/null" is a deleted file: nothing added.
      path = raw === "+++ /dev/null" ? null : raw.slice(6);
    } else if (raw.startsWith("@@")) {
      header = false;
      line = Number(raw.match(/\+(\d+)/)?.[1] ?? 0);
    } else if (!header && path && raw.startsWith("+")) {
      added.push({ path, line, text: raw.slice(1) });
      line += 1;
    }
  }
  return added;
}

/**
 * Checks a pull request's changes.
 *
 * @param {{ path: string, status: string, size?: number }[]} files - Changed
 *   files; status is git's letter (A added, M modified, D deleted, T type
 *   changed), size is the new file's size in bytes.
 * @param {{ path: string, line: number, text: string }[]} lines - Added lines.
 * @returns {{ problems: { path: string, line?: number, reason: string }[],
 *   watched: { path: string, status: string }[] }}
 */
export function check(files, lines) {
  const problems = [];
  for (const { path, status, size } of files) {
    if (status === "D") continue;
    const reason = blockedPath(path);
    if (reason) problems.push({ path, reason });
    if (size !== undefined && size > MAX_FILE_BYTES) {
      problems.push({
        path,
        reason: `is ${(size / 1024 / 1024).toFixed(1)} MB; files over ${MAX_FILE_BYTES / 1024 / 1024} MB are blocked`,
      });
    }
  }
  for (const { path, line, text } of lines) {
    for (const kind of secretsIn(text)) {
      problems.push({ path, line, reason: `looks like ${kind}` });
    }
    if (path === ".env.example" && setsValue(text)) {
      problems.push({
        path,
        line,
        reason: ".env.example must list names only, with no values",
      });
    }
  }
  const watched = files.filter(({ path }) => isWatched(path));
  return { problems, watched };
}

/**
 * Reads a pull request's changes from git: every changed file, and every
 * added line. Renames count as a deletion plus an addition, so moving a
 * file into a blocked folder is caught.
 *
 * @param {string} base - The branch the pull request goes into.
 * @param {string} head - The pull request's last commit.
 * @param {string} [cwd] - The repo; defaults to the current folder.
 */
export function readChanges(base, head, cwd = process.cwd()) {
  const git = (...args) =>
    execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
    });
  const range = `${base}...${head}`;
  const fields = git("diff", "--name-status", "--no-renames", "-z", range)
    .split("\0")
    .filter(Boolean);
  const files = [];
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const status = fields[i][0];
    const path = fields[i + 1];
    const size =
      status === "D"
        ? undefined
        : Number(git("cat-file", "-s", `${head}:${path}`).trim());
    files.push({ status, path, size });
  }
  const diff = git(
    "-c",
    "core.quotePath=false",
    "diff",
    "--unified=0",
    "--no-renames",
    "--no-color",
    "--no-ext-diff",
    "--src-prefix=a/",
    "--dst-prefix=b/",
    range,
  );
  return { files, lines: addedLines(diff) };
}

function summary({ problems, watched }) {
  const out = ["## Repo guard", ""];
  if (problems.length === 0) {
    out.push("No blocked files or secrets.", "");
  } else {
    out.push("**Blocked:**", "");
    for (const { path, line, reason } of problems) {
      out.push(`- \`${path}${line ? `:${line}` : ""}\`: ${reason}`);
    }
    out.push("");
  }
  if (watched.length === 0) {
    out.push("Nothing that runs on a computer, in CI or in the build changed.");
  } else {
    out.push(
      "**Read these first** (they run on a computer, in CI or in the build):",
      "",
    );
    const words = { A: "added", D: "deleted", M: "changed", T: "changed" };
    for (const { path, status } of watched) {
      out.push(`- \`${path}\` (${words[status] ?? "changed"})`);
    }
  }
  return `${out.join("\n")}\n`;
}

function main() {
  const [base = process.env.BASE_SHA, head = process.env.HEAD_SHA] =
    process.argv.slice(2);
  if (!base || !head) {
    console.error("Usage: node scripts/repo-guard.mjs <base> <head>");
    process.exit(2);
  }
  const { files, lines } = readChanges(base, head);
  const result = check(files, lines);
  const report = summary(result);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
  }
  console.log(report);
  if (process.env.GITHUB_ACTIONS) {
    // Annotations show on the pull request's files.
    for (const { path, line, reason } of result.problems) {
      console.log(
        `::error file=${path}${line ? `,line=${line}` : ""}::${reason}`,
      );
    }
  }
  if (result.problems.length > 0) process.exit(1);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
