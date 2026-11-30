# Pawgaling

_For the days between vet visits._

Pawgaling is a web app that helps Filipino pet owners look after their dogs and cats between vet visits. Each pet gets a living, animated avatar, built from a photo of the real pet, that mirrors its health. When something seems wrong, owners can run a symptom check with a short video and a description in English, Filipino or Taglish. They can follow the recovery with scheduled check-ins and keep vaccine records with reminders.

> **Pawgaling is a companion to veterinary care, not a replacement for it.** It helps owners notice problems early, keep health records organized, and arrive at the vet better prepared. It does not diagnose illness, prescribe treatment, or replace regular checkups, vaccinations or medication prescribed by a veterinarian.

## Status

🚧 In development: a final project started October 5, 2026, with no fixed end date.

## Features

- **Living pet avatar:** an animated pet made from a photo of the real pet, at home in its own rooms; it reacts to its health and recovery (with a lightweight SVG fallback and "Simple pet" setting).
- **Symptom check:**
  - Inputs: video plus a description (typed or spoken), and a tap on the avatar to show where it hurts.
  - Result: one of three urgency levels, with plain-language reasoning and highlighted moments in the video.
  - Safety: hard-coded red-flag rules can override the result at any time.
- **Recovery follow-ups:** scheduled check-ins, a medication streak, and a scrapbook-style health journal.
- **Health records and reminders:** scan a vaccine card to build a schedule, with reminders for vaccines and annual wellness visits.
- **Vet summary:** a shareable link and PDF to bring to the clinic.

## Tech stack

Next.js 16 · TypeScript · Tailwind CSS · shadcn/ui · Motion · Supabase · Gemini API (Vercel AI SDK) · Inngest · Resend · Vitest · Playwright · promptfoo · Vercel

## Getting started

You need [Node.js 24](https://nodejs.org/) and [pnpm](https://pnpm.io/installation). Any recent pnpm works: it switches itself to the version pinned in `package.json`.

```bash
pnpm install                                 # also installs the git hooks
cp .env.example .env.local                   # Windows: copy .env.example .env.local
pnpm exec playwright install chromium webkit # once, for e2e tests
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000).

Without the Supabase variables, the app runs on sample data only. To work against the database, fill them in and link the Supabase CLI once (see [docs/database.md](docs/database.md#working-with-migrations)).

## Scripts

| Command              | What it does                                                                                        |
| -------------------- | --------------------------------------------------------------------------------------------------- |
| `pnpm dev`           | Start the dev server                                                                                |
| `pnpm build`         | Build for production                                                                                |
| `pnpm inngest:dev`   | Start the Inngest dev server for reminders and daily jobs                                           |
| `pnpm start`         | Serve the production build                                                                          |
| `pnpm lint`          | Lint with ESLint                                                                                    |
| `pnpm typecheck`     | Generate route types and check types                                                                |
| `pnpm format`        | Format all files with Prettier                                                                      |
| `pnpm format:check`  | Check formatting without changing files                                                             |
| `pnpm test`          | Run the unit tests once (Vitest)                                                                    |
| `pnpm test:watch`    | Re-run the unit tests on every save                                                                 |
| `pnpm test:e2e`      | Run the end-to-end tests on phone and desktop size                                                  |
| `pnpm test:db`       | Test row-level security on the linked database                                                      |
| `pnpm db:push`       | Apply new migrations to the linked database                                                         |
| `pnpm db:types`      | Regenerate the database types                                                                       |
| `pnpm eval`          | Evaluate the AI prompts with live Gemini calls (promptfoo)                                          |
| `pnpm avatar:build`  | Build a 3D pet or room in Blender (`dog`, `cat`, `living-room`…; won't overwrite without `--force`) |
| `pnpm avatar:export` | Export, compress and check a 3D pet or room (needs Blender 5.3)                                     |
| `pnpm avatar:sheet`  | Render a 3D pet's or room's review sheets into `art/renders/`                                       |

Run `pnpm typecheck`, `pnpm lint` and `pnpm test` before every commit. More in [docs/testing.md](docs/testing.md).

## Environment variables

[`.env.example`](.env.example) lists every variable, with a comment on what each one is for. Copy it to `.env.local` and fill in the values; `.env.local` is never committed. As of October 2026, `pnpm dev` runs without any of them; each one is needed once its feature is built.

| Variables                                                            | Used for                                |
| -------------------------------------------------------------------- | --------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                               | Links in emails and vet summaries       |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`   | Database, sign-in and storage (browser) |
| `SUPABASE_SECRET_KEY`                                                | Server-only database access             |
| `GOOGLE_GENERATIVE_AI_API_KEY`, `AI_MODE`, `AI_MODELS_*`             | Gemini calls, mock or live mode, models |
| `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`, `INNGEST_DEV`            | Scheduled check-ins and reminders       |
| `RESEND_API_KEY`, `EMAIL_FROM`                                       | Reminder emails and their sender        |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web push notifications                  |

## Known limits

- **Email delivery** (checked December 2026): emails are sent through Resend from the verified domain `send.pawgaling.app`. Supabase Auth (sign-up confirmations and password resets) uses Resend as its SMTP server. Reminder emails come from `EMAIL_FROM`; until it's set in an environment, they only reach the Resend account's own inbox, and Settings says so. Resend's free plan sends up to 100 emails a day.

## Docs

- [Architecture](docs/architecture.md): code layout, shared data shapes, mock data, reminders and background jobs
- [Database](docs/database.md): ERD, data dictionary, row-level security, storage, migrations
- [AI pipelines](docs/pipelines.md): output schemas, models and quota, prompts, mock-mode fixtures
- [Safety](docs/safety.md): the safety rules, red-flag rules and their vet review, the finalize step
- [Design system](docs/design-system.md): tokens, buttons and cards, motion, moods, the avatar contract
- [Testing](docs/testing.md): unit and end-to-end tests

While building screens, open [`/design`](http://localhost:3000/design) for a live preview of the design system.

## Team

| Role                     | Member   |
| ------------------------ | -------- |
| Project Lead + Artist    | Kierzene |
| Frontend Developer       | _TBD_    |
| Backend and AI Developer | _TBD_    |

## License

The source code is released under the [MIT License](LICENSE). The Pawgaling name, logo, avatar artwork and illustrations are **not** covered by the MIT License. All rights reserved.
