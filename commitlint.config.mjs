// Conventional Commits, plus the team's scope list and subject length.
const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [
      2,
      "always",
      [
        "avatar",
        "check",
        "recovery",
        "records",
        "journal",
        "summary",
        "home",
        "landing",
        "ai",
        "safety",
        "db",
        "auth",
        "ui",
        "design",
        "notifications",
        "pwa",
        "infra",
        "docs",
        "deps",
        // dev → main release PRs, e.g. "chore(release): v0.1.0 (M1)".
        "release",
      ],
    ],
    "subject-max-length": [2, "always", 72],
  },
};

export default config;
