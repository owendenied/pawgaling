/**
 * Runs Prettier on every file git tracks or would track.
 *
 * Asking git for the file list means files ignored only on one computer
 * (through .git/info/exclude) are never formatted. Prettier can't promise
 * that on its own: it reads ignore patterns relative to the ignore file,
 * so path patterns in .git/info/exclude don't match.
 *
 * Usage: node scripts/format.mjs --write | --check
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";

const mode = process.argv[2];
if (mode !== "--write" && mode !== "--check") {
  console.error("Usage: node scripts/format.mjs --write | --check");
  process.exit(2);
}

const files = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
  { encoding: "utf8" },
)
  .split("\0")
  // Tracked files deleted but not yet committed are still listed.
  .filter((file) => file && existsSync(file));

const prettier = createRequire(import.meta.url).resolve(
  "prettier/bin/prettier.cjs",
);

// Batches keep the command under the Windows command-line length limit.
const BATCH_SIZE = 200;
let failed = false;
for (let i = 0; i < files.length; i += BATCH_SIZE) {
  try {
    execFileSync(
      process.execPath,
      [prettier, mode, "--ignore-unknown", ...files.slice(i, i + BATCH_SIZE)],
      { stdio: "inherit" },
    );
  } catch {
    failed = true;
  }
}

process.exit(failed ? 1 : 0);
