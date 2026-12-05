# Security Policy

## Supported versions

| Version | Supported |
| ------- | --------- |
| `1.1.x` | Yes       |
| `< 1.1` | No        |

## Reporting a vulnerability

If you find a security issue, privacy leak, or a way to bypass the safety pipeline (red-flag overrides, medication filters, or Row-Level Security), please **do not open a public issue**.

Report it privately using GitHub's [Security Advisories](https://github.com/owendenied/pawgaling/security/advisories/new) for this repository, including:

- What you found and how to reproduce it
- The affected route, table, or file path
- Any suggested fix or mitigation

We will acknowledge reports and work on a fix before public disclosure.

## Security and safety boundaries

- **Row-Level Security:** Every user table in Supabase enforces owner-scoped RLS policies, verified by `tests/db/rls.test.ts` (43/43 tests).
- **Private media storage:** Pet photos, clips, and vaccine cards live in a private Supabase Storage bucket served through short-lived signed URLs, with browser-side GPS/EXIF stripping before upload.
- **Server-only AI finalization:** Finalized check results, check-ins, answers, and recovery urgencies can only be written through server-side `finalize*` functions in `src/lib/safety/` after schema validation, pre/post red-flag checks, and EN/FIL medication filtering.
- **Secrets and repo hygiene:** No secrets are committed. Every pull request runs `.github/workflows/guard.yml` (`scripts/repo-guard.mjs`) to block `.env` files, private keys, and secret patterns.
