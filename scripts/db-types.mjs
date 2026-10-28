/**
 * Regenerates the database types from the linked Supabase project and
 * formats them like the rest of the code. The file is only replaced once
 * generation succeeds, so a failed run never leaves it empty.
 *
 * Usage: pnpm db:types (after `supabase link`; see docs/database.md)
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const OUTPUT = "src/lib/supabase/database.types.ts";
const require = createRequire(import.meta.url);

const cli = join(
  dirname(require.resolve("supabase/package.json")),
  "dist/supabase.js",
);
const types = execFileSync(
  process.execPath,
  [cli, "gen", "types", "typescript", "--linked", "--schema", "public"],
  { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
);
writeFileSync(OUTPUT, types);

execFileSync(
  process.execPath,
  [require.resolve("prettier/bin/prettier.cjs"), "--write", OUTPUT],
  { stdio: "inherit" },
);
