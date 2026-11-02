/**
 * Starts the Inngest dev server (http://localhost:8288) pointed at this
 * app's /api/inngest, so scheduled reminders and the daily jobs run
 * locally. Run it next to `pnpm dev`, with INNGEST_DEV=1 in .env.local.
 * Set PORT when the app isn't on 3000. The CLI is pinned and fetched by
 * npx, so it isn't a project dependency.
 *
 * Usage: pnpm inngest:dev
 */
import { spawnSync } from "node:child_process";

const port = process.env.PORT ?? "3000";
const { status } = spawnSync(
  "npx",
  [
    "--yes",
    // The CLI downloads its binary in an install script.
    "--ignore-scripts=false",
    "inngest-cli@1.49.0",
    "dev",
    "--no-discovery",
    "-u",
    `http://localhost:${port}/api/inngest`,
  ],
  // npx is a .cmd file on Windows, which needs a shell to run.
  { stdio: "inherit", shell: process.platform === "win32" },
);
process.exit(status ?? 1);
