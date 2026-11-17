// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterAll, describe, expect, it } from "vitest";

import {
  addedLines,
  blockedPath,
  check,
  isWatched,
  readChanges,
  secretsIn,
  setsValue,
} from "./repo-guard.mjs";

// Fake secrets are built from parts at runtime, so no full secret pattern
// sits in the repo for the guard (or anyone else's scanner) to find.
const FAKE = {
  google: ["AI", "za"].join("") + "x".repeat(35),
  supabase: ["sb", "secret"].join("_") + "_" + "a1".repeat(12),
  supabaseAccess: ["sb", "p"].join("") + "_" + "0f".repeat(20),
  jwt: [
    "ey",
    "J",
    "a".repeat(12),
    ".",
    "ey",
    "J",
    "b".repeat(12),
    ".",
    "c".repeat(12),
  ].join(""),
  resend: ["re", "abc123XY", "z9".repeat(10)].join("_"),
  inngest: ["sign", "key-prod-"].join("") + "ab".repeat(16),
  github: ["gh", "p_"].join("") + "A1".repeat(18),
  githubPat: ["github", "pat"].join("_") + "_" + "B2".repeat(25),
  privateKey: ["-----BEGIN", "RSA", "PRIVATE", "KEY-----"].join(" "),
  postgres: ["postgres", "ql://admin:hunter2", "@db.example.com:5432/app"].join(
    "",
  ),
};

describe("blockedPath", () => {
  it("blocks agent and editor config that can run commands, at any depth", () => {
    for (const path of [
      ".claude/settings.json",
      "src/.claude/commands/x.md",
      "CLAUDE.md",
      "docs/claude.md",
      "CLAUDE.local.md",
      "AGENTS.md",
      "src/lib/AGENTS.md",
      ".mcp.json",
      ".cursor/rules/x.mdc",
      ".github/copilot-instructions.md",
      ".vscode/settings.json",
      ".vscode/tasks.json",
      ".vscode/launch.json",
      ".devcontainer/devcontainer.json",
      ".devcontainer.json",
    ]) {
      expect(blockedPath(path), path).toBe(
        "agent and editor config that can run commands",
      );
    }
  });

  it("blocks .env files and key files, but not .env.example", () => {
    for (const path of [".env", ".env.local", "apps/x/.env.production"]) {
      expect(blockedPath(path), path).toMatch(/environment file/);
    }
    for (const path of ["server.pem", "deploy.key", "cert.P12", "a/b.pfx"]) {
      expect(blockedPath(path), path).toMatch(/key or certificate/);
    }
    expect(blockedPath(".env.example")).toBeNull();
  });

  it("allows ordinary files", () => {
    for (const path of [
      "src/app/page.tsx",
      ".vscode/extensions.json",
      "docs/agents-and-tools.md",
      "src/lib/env.ts",
      "public/keys.svg",
    ]) {
      expect(blockedPath(path), path).toBeNull();
    }
  });
});

describe("isWatched", () => {
  it("lists files that run on a computer, in CI or in the build", () => {
    for (const path of [
      ".github/workflows/ci.yml",
      ".husky/pre-commit",
      "scripts/format.mjs",
      "package.json",
      "pnpm-lock.yaml",
      "pnpm-workspace.yaml",
      "next.config.ts",
      "vitest.config.mts",
      "vitest.setup.ts",
      "playwright.config.ts",
      "supabase/migrations/20261104000000_x.sql",
    ]) {
      expect(isWatched(path), path).toBe(true);
    }
    for (const path of [
      "src/app/page.tsx",
      "docs/testing.md",
      "apps/package.json",
    ]) {
      expect(isWatched(path), path).toBe(false);
    }
  });
});

describe("secretsIn", () => {
  it("names each kind of secret", () => {
    expect(secretsIn(`key: "${FAKE.google}"`)).toEqual(["a Google API key"]);
    expect(secretsIn(`SUPABASE_SECRET_KEY=${FAKE.supabase}`)).toEqual([
      "a Supabase secret key",
    ]);
    expect(
      secretsIn(`"Authorization": "Bearer ${FAKE.supabaseAccess}"`),
    ).toEqual(["a Supabase access token"]);
    expect(secretsIn(`token = '${FAKE.jwt}'`)).toEqual(["a JWT"]);
    expect(secretsIn(`RESEND_API_KEY=${FAKE.resend}`)).toEqual([
      "a Resend API key",
    ]);
    expect(secretsIn(FAKE.inngest)).toEqual(["an Inngest signing key"]);
    expect(secretsIn(FAKE.github)).toEqual(["a GitHub token"]);
    expect(secretsIn(FAKE.githubPat)).toEqual(["a GitHub token"]);
    expect(secretsIn(FAKE.privateKey)).toEqual(["a private key"]);
    expect(secretsIn(`DATABASE_URL=${FAKE.postgres}`)).toEqual([
      "a Postgres URL with a password",
    ]);
  });

  it("passes ordinary code and placeholders", () => {
    for (const line of [
      "const re_render_count = 0;",
      'import { generateText } from "ai";',
      ["sb", "publishable"].join("_") + "_" + "x".repeat(20),
      "postgresql://postgres:[YOUR-PASSWORD]@db.example.com:5432/postgres",
      "postgres://user:${DB_PASSWORD}@localhost/app",
      "postgres://localhost:5432/app",
      "Keys start with AIza; never commit one.",
    ]) {
      expect(secretsIn(line), line).toEqual([]);
    }
  });
});

describe("setsValue", () => {
  it("flags a value, not a bare name or a comment", () => {
    expect(setsValue("GOOGLE_GENERATIVE_AI_API_KEY=abc")).toBe(true);
    expect(setsValue('AI_MODE="live"')).toBe(true);
    expect(setsValue("export NAME = value")).toBe(true);
    expect(setsValue("AI_MODE=")).toBe(false);
    expect(setsValue('AI_MODE=""')).toBe(false);
    expect(setsValue("NAME")).toBe(false);
    expect(setsValue("# Server only. NAME=value")).toBe(false);
  });
});

describe("addedLines", () => {
  it("reads each added line's file and line number", () => {
    const diff = [
      "diff --git a/a.ts b/a.ts",
      "--- a/a.ts",
      "+++ b/a.ts",
      "@@ -1,0 +2,2 @@",
      "+one",
      "+++ two",
      "@@ -9 +11 @@",
      "-old",
      "+eleven",
      "diff --git a/gone.ts b/gone.ts",
      "--- a/gone.ts",
      "+++ /dev/null",
      "@@ -1 +0,0 @@",
      "-bye",
    ].join("\n");
    expect(addedLines(diff)).toEqual([
      { path: "a.ts", line: 2, text: "one" },
      { path: "a.ts", line: 3, text: "++ two" },
      { path: "a.ts", line: 11, text: "eleven" },
    ]);
  });
});

describe("check", () => {
  it("blocks added and changed files, but not deleted ones", () => {
    const { problems } = check(
      [
        { path: "AGENTS.md", status: "A" },
        { path: ".mcp.json", status: "M" },
        { path: "CLAUDE.md", status: "D" },
      ],
      [],
    );
    expect(problems.map((p) => p.path)).toEqual(["AGENTS.md", ".mcp.json"]);
  });

  it("blocks files over 20 MB, and only those", () => {
    const { problems } = check(
      [
        { path: "art/blender/dog.blend", status: "A", size: 2 * 1024 * 1024 },
        { path: "art/blender/room.blend", status: "M", size: 25 * 1024 * 1024 },
        { path: "old.blend", status: "D" },
      ],
      [],
    );
    expect(problems).toEqual([
      {
        path: "art/blender/room.blend",
        reason: "is 25.0 MB; files over 20 MB are blocked",
      },
    ]);
  });

  it("reports secrets and .env.example values by file and line only", () => {
    const { problems } = check(
      [],
      [
        { path: "src/a.ts", line: 4, text: `const k = "${FAKE.google}";` },
        { path: ".env.example", line: 7, text: "RESEND_API_KEY=abc" },
      ],
    );
    expect(problems).toEqual([
      { path: "src/a.ts", line: 4, reason: "looks like a Google API key" },
      {
        path: ".env.example",
        line: 7,
        reason: ".env.example must list names only, with no values",
      },
    ]);
    expect(JSON.stringify(problems)).not.toContain(FAKE.google);
  });
});

describe("the guard on a real repo", () => {
  const repo = mkdtempSync(join(tmpdir(), "repo-guard-"));
  const git = (...args) =>
    execFileSync(
      "git",
      ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args],
      { cwd: repo, encoding: "utf8" },
    ).trim();
  const write = (path, text) => {
    mkdirSync(dirname(join(repo, path)), { recursive: true });
    writeFileSync(join(repo, path), text);
  };

  git("init", "-q", "-b", "main");
  git("config", "core.autocrlf", "false");
  write("README.md", "hello\n");
  write("CLAUDE.md", "local notes\n");
  git("add", ".");
  git("commit", "-q", "-m", "base");
  const base = git("rev-parse", "HEAD");
  git("switch", "-q", "-c", "feature");
  git("rm", "-q", "CLAUDE.md");
  write("README.md", `hello\nkey ${FAKE.google}\n`);
  write("docs/AGENTS.md", "do this\n");
  write("package.json", "{}\n");
  write(".env.example", "AI_MODE=\nRESEND_API_KEY=abc\n");
  git("add", ".");
  git("commit", "-q", "-m", "change");
  const head = git("rev-parse", "HEAD");

  afterAll(() => rmSync(repo, { recursive: true, force: true }));

  it("finds what the pull request added", () => {
    const { files, lines } = readChanges(base, head, repo);
    const { problems, watched } = check(files, lines);
    expect(problems).toEqual([
      {
        path: "docs/AGENTS.md",
        reason: "agent and editor config that can run commands",
      },
      {
        path: ".env.example",
        line: 2,
        reason: ".env.example must list names only, with no values",
      },
      { path: "README.md", line: 2, reason: "looks like a Google API key" },
    ]);
    expect(watched).toEqual([
      { path: "package.json", status: "A", size: expect.any(Number) },
    ]);
  });

  it("exits 1 and never prints the secret", () => {
    const script = fileURLToPath(new URL("./repo-guard.mjs", import.meta.url));
    const run = spawnSync(process.execPath, [script, base, head], {
      cwd: repo,
      encoding: "utf8",
      env: { ...process.env, GITHUB_STEP_SUMMARY: "", GITHUB_ACTIONS: "" },
    });
    expect(run.status).toBe(1);
    expect(run.stdout).toContain("`README.md:2`: looks like a Google API key");
    expect(run.stdout).toContain("`package.json` (added)");
    expect(run.stdout + run.stderr).not.toContain(FAKE.google);
  });

  it("passes a clean change", () => {
    git("switch", "-q", "-c", "clean", base);
    write("src/page.tsx", "export default function Page() {}\n");
    git("add", ".");
    git("commit", "-q", "-m", "clean");
    const clean = git("rev-parse", "HEAD");
    const { files, lines } = readChanges(base, clean, repo);
    expect(check(files, lines)).toEqual({
      problems: [],
      watched: [],
    });
  });
});
