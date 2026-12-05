# Pawgaling

**For the days between vet visits.**

[![Live App](https://img.shields.io/badge/Live_App-pawgaling.app-7A4FF0?style=for-the-badge)](https://pawgaling.app)
[![Demo Mode](https://img.shields.io/badge/Try_Demo-No_Sign--Up_Needed-58C322?style=for-the-badge)](https://pawgaling.app)
[![Cost](https://img.shields.io/badge/Operating_Cost-%E2%82%B10_Free--Tier_Stack-FFC21A?style=for-the-badge)](#architecture-and-tech-stack)
[![License: MIT](https://img.shields.io/badge/Code_License-MIT-2B2840?style=for-the-badge)](LICENSE)

**Live deployment:** [https://pawgaling.app](https://pawgaling.app) — open on phone or desktop and choose **"Try with a sample pet"** to explore Demo Mode immediately, or install it as a Progressive Web App (PWA).

**Pawgaling** (_"paw"_ + _pagaling_, Filipino for "get well") is a safety-first, multimodal web companion that helps Filipino pet owners care for their dogs and cats between veterinary clinic visits. Each pet gets an animated, living avatar built from a real photo that mirrors its care journey. When something seems wrong, owners run a structured symptom check with a short video clip (≤ 15 s, metadata-stripped on the device), a body-region tap, and a typed or spoken description in English, Filipino, or Taglish—then follow recovery with scheduled check-ins, keep vaccine records with reminders, and hand their vet a clean QR/PDF summary.

> **Positioning (non-negotiable):** **Pawgaling is a companion to veterinary care, not a replacement for it.** It helps owners notice problems early, keep health records organized, and arrive at the vet better prepared. It does **not** diagnose illness, prescribe treatment, suggest medication doses, or replace regular checkups, vaccinations, or care from a licensed veterinarian. All red-flag, breed-risk, and measurement rules are team-authored safety data based on published references (`vet_reviewed = false`; no licensed veterinarian has reviewed the app or its rules).

## Core loop and features

Every feature serves one continuous care loop: **Avatar mirrors health → Something's wrong → Check it → Follow up → Watch them recover → Arrive at the vet prepared.**

- **Living pet avatar (Rive + SVG fallback):** Upload one photo (EXIF/GPS stripped in the browser), now or later from the avatar editor, and watch your dog or cat's animated twin build itself part by part beside the photo. Lives in a Manila-time-lit room with earned recovery keepsakes, a food bowl linked to daily care, and a profile-photo wall frame—and **never delivers medical copy**. Automatically falls back to lightweight SVG on slow connections, reduced motion, or "Simple pet" mode, and hides completely in Emergency Mode.
- **Multimodal symptom check (English, Filipino & Taglish):** Starts with 9 deterministic urgent-sign checks before any AI runs. Captures a compressed ≤ 15 s video (metadata-stripped with optional on-phone face blur) or photo, a typed or voice description (transcribed inside the same single Gemini call—zero extra quota), and a body-region tap. Returns one of three bounded urgency levels with plain-language reasoning and clickable timestamped moments.
- **Guarded Q&A, daily care & recovery follow-ups:** Track scheduled check-ins with Day-1-vs-today comparisons, log vet-prescribed medications word-for-word with gentle care streaks (never guilt-tripping), log daily energy/appetite checks and sleeping breath counts, ask grounded follow-up questions (_"Ask about {name}"_) checked by deterministic rules on every message, celebrate finished recoveries with **Galing!**, and browse a scrapbook-style Health Journal.
- **Health records & automated reminders:** Add records manually or scan a vaccine/deworming card photo (with suggested on-phone blackout boxes for personal details and mandatory owner confirmation). Inngest schedules idempotent reminders 7 days before and on the due date at 9:00 AM Manila time via email (default, through `send.pawgaling.app`) and optional web push.
- **Clinic-ready vet summary (QR, expiring link & PDF):** Generates a neutral handoff covering the last 90 days of checks, a neutral side-view body diagram, recovery check-ins, vaccines, and owner questions. Shareable via a revocable, expiring `/s/{token}` QR code (no login, no owner email/name/media) or downloadable as a printable PDF (`@react-pdf/renderer`).

## Safety pipeline

No raw AI response can ever reach the browser. PostgreSQL permissions restrict finalized check, check-in, answer, and recovery urgency writes exclusively to the server-side `finalize*` functions in `src/lib/safety/`:

```mermaid
flowchart LR
    In["Owner Input<br/>(Urgent Signs, Clip,<br/>Taglish Voice/Text)"] --> Pre{"1. Pre-AI Red Flags<br/>(9 DB Rules,<br/>Negation-Aware)"}
    Pre -- "Match" --> Em1["Still Emergency Mode<br/>(go_now, NO AI Call,<br/>Avatar Hidden)"]
    Pre -- "Clear" --> LLM["2. Single Gemini Call<br/>(Strict Zod Schema,<br/>NO Medication Field)"]
    LLM --> Val["3. Zod Re-Validate"]
    Val --> Post{"4. Post-AI Red Flags<br/>(AI Text + Voice<br/>Transcript)"}
    Post --> Filt["5. EN/FIL Medication &<br/>'No Vet Needed' Filter"]
    Filt --> Disc["6. Attach EN/FIL Disclaimer<br/>& Server-Only DB Save"]
    Disc --> Out{"Final Urgency"}
    Out -- "go_now" --> Em2["Still Emergency Mode<br/>(+ ABTC Link if Bite)"]
    Out -- "see_vet_soon / monitor" --> Res["Calm Result Card<br/>(Non-Dismissible Disclaimer)"]
```

### Bounded urgency levels

There is no "no vet needed" state. Urgency is always shown with icon + label + color together, never color alone:

| Urgency code   | Label shown                                         | Next step                                                                     |
| -------------- | --------------------------------------------------- | ----------------------------------------------------------------------------- |
| `go_now`       | **Go to a vet now** (`gumamela`)                    | Still, zero-motion Emergency Mode (avatar hidden) + clinic & ABTC bite notice |
| `see_vet_soon` | **See a vet within 24–48 hours** (`papaya`)         | Calm Result Card leading with **Make a vet summary**                          |
| `monitor`      | **Monitor at home and check in tomorrow** (`mango`) | Calm Result Card always paired with _"See a vet if…"_ signs + recovery plan   |

Every AI-generated result permanently embeds the bilingual disclaimer:

- **EN:** _"This result was generated by AI and is not a diagnosis. Pawgaling supports, but does not replace, care from a licensed veterinarian."_
- **FIL:** _"Ang resultang ito ay gawa ng AI at hindi diagnosis. Katuwang ang Pawgaling, pero hindi nito mapapalitan ang pangangalaga ng lisensyadong beterinaryo."_

## Proof and verification

Checked December 2026. Verified runs and remaining pre-release evaluations are separated explicitly:

| Category               | Metric / suite                                                 | Status / result                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Unit & safety**      | Vitest (`pnpm test`)                                           | **862 unit tests** (red-flag negation, EN/FIL medication & diagnosis filters, Zod schemas, fixtures, reminder diffing, 3D exam helpers, room & avatar helpers)                                                                                                                                                                                                      |
| **Browser privacy**    | Vitest Browser Mode (`pnpm test:browser`, Chromium)            | **5/5 passing** — proves WebCodecs video re-encoding strips GPS/EXIF metadata and blurs human faces on-device before upload                                                                                                                                                                                                                                         |
| **Row-level security** | Database RLS suite (`pnpm test:db`)                            | **43/43 RLS tests** — proves zero cross-owner reads/writes across tables and private storage                                                                                                                                                                                                                                                                        |
| **Cross-device E2E**   | Playwright (`Pixel 7`, `iPhone 15 WebKit`, `Desktop Chrome`)   | **3-device suite** covering onboarding, checks, recovery, records, breaths, ask, summary, push, security headers, and `/safety`                                                                                                                                                                                                                                     |
| **AI pipelines**       | 7 Gemini pipelines (`promptfoo`, first model per pool)         | **Traits (`traits.v4`):** 5/5 (0.97) · **Card scan (`record-scan.v1`):** 5/5 (1.00, mock cards) · **Vet summary (`vet-summary.v1`):** 4/4 (1.00) · **Triage (`triage.v3`):** 20/20 (1.00, synthetic test clips) · **Follow-up (`follow-up.v1`):** 5/5 (1.00, synthetic test clips) · **Recap (`recovery-recap.v1`):** 5/5 (1.00) · **Ask (`ask.v2`):** 12/14 (0.98) |
| **Mobile performance** | PageSpeed Insights (`https://www.pawgaling.app/`, Dec 1, 2026) | Landing `/`: **100** Performance (**0.9 s** LCP, **60 ms** TBT, **0** CLS) · `/sign-in`: 61 (see [docs/testing.md](docs/testing.md#load-performance-checked-dec-2026))                                                                                                                                                                                              |
| **Accessibility**      | `@axe-core/playwright` (WCAG 2.2 AA, 390×844 & 1440×900)       | **42/42 passed, 0 WCAG 2.2 AA violations**, 0 console errors across 13 screens on 3 devices (see [docs/testing.md](docs/testing.md#accessibility-audit-wcag-22-aa-checked-dec-2026))                                                                                                                                                                                |
| **Operating cost**     | Production deployment                                          | **₱0 / month** across Vercel Hobby, Supabase Free, Gemini Free Tier, Inngest Free, and Resend Free                                                                                                                                                                                                                                                                  |

_Note on video evaluations:_ Video triage and follow-up test suites use **synthetic test clips** (no real animals, people, or locations). Their evaluation scores measure pipeline behavior and safety adherence on synthetic test clips, never real-world clinical accuracy.

## Architecture and tech stack

- **Frontend & PWA:** Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 · shadcn/ui (`base-nova`) · Motion · Rive (`@rive-app/react-webgl2` + SVG fallback) · Three.js & React Three Fiber (lazy-loaded low-poly 3D exam body on the check's where step only, self-hosted Draco) · Mediabunny (WebCodecs) · `@mediapipe/tasks-vision` & `tesseract.js` (lazy-loaded on-phone privacy tools) · `@react-pdf/renderer`
- **Backend & data:** Supabase (PostgreSQL + Row-Level Security, Auth with Email/Google PKCE, Private `pet-media` Storage with signed URLs) · `src/proxy.ts` session guard
- **AI & orchestration:** Google Gemini API via Vercel AI SDK 6 (`ai`, `@ai-sdk/google`) · Zod 4 structured outputs · multi-model fallback router + SHA-256 `ai_cache` + per-owner daily caps (7 pipelines)
- **Jobs & delivery:** Inngest (rolling 36-hour reminder scheduling + daily Supabase keep-alive) · Resend (`send.pawgaling.app`) · Web Push (VAPID)
- **Testing & hosting:** Vitest (unit, browser, DB RLS) · Playwright · promptfoo · Vercel Hobby

## Getting started

Requires [Node.js 24](https://nodejs.org/) and [pnpm](https://pnpm.io/installation) (`packageManager` is pinned to `pnpm@10.34.6`).

```bash
pnpm install                                 # installs dependencies and git hooks
cp .env.example .env.local                   # Windows: copy .env.example .env.local
pnpm exec playwright install chromium webkit # once, for browser and e2e tests
pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000).

Without the Supabase variables in `.env.local`, Pawgaling runs in **Demo Mode** using sample pets (Bantay & Mingming) and recorded AI fixtures (`AI_MODE=mock`). To work against your own Supabase project, fill in `.env.local` and link the Supabase CLI once (see [docs/database.md](docs/database.md#working-with-migrations)).

### Scripts

| Command                             | What it does                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------ |
| `pnpm dev`                          | Start the Next.js dev server                                                         |
| `pnpm inngest:dev`                  | Start the Inngest dev server (`http://localhost:8288`) for reminders and daily jobs  |
| `pnpm build` / `pnpm start`         | Build and serve the production bundle                                                |
| `pnpm lint`                         | Lint with ESLint                                                                     |
| `pnpm typecheck`                    | Generate route types and run `tsc --noEmit`                                          |
| `pnpm format` / `pnpm format:check` | Format or check tracked files with Prettier                                          |
| `pnpm test` / `pnpm test:watch`     | Run Vitest unit and safety tests once or in watch mode                               |
| `pnpm test:browser`                 | Run real-browser Vitest tests in headless Chromium (WebCodecs metadata stripping)    |
| `pnpm test:e2e`                     | Run Playwright end-to-end tests across Pixel 7, iPhone 15 WebKit, and Desktop Chrome |
| `pnpm test:db`                      | Run row-level security tests against the linked Supabase project                     |
| `pnpm db:push` / `pnpm db:types`    | Push SQL migrations and regenerate Supabase TypeScript types                         |
| `pnpm eval`                         | Run live `promptfoo` AI evaluations (uses Gemini quota; media stays outside repo)    |

Run `pnpm typecheck`, `pnpm lint`, and `pnpm test` before every commit. More in [docs/testing.md](docs/testing.md).

### Environment variables

[`.env.example`](.env.example) lists every variable with a comment explaining what it is for. Copy it to `.env.local` and fill in your values; `.env.local` is never committed.

| Variables                                                            | Used for                                                               |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                               | Canonical origin for reminder links, auth callbacks, and vet summaries |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`   | Database, sign-in, and storage (browser and server)                    |
| `SUPABASE_SECRET_KEY`                                                | Server-only finalized writes, account deletion, and RLS test setup     |
| `GOOGLE_GENERATIVE_AI_API_KEY`, `AI_MODE`, `AI_MODELS_*`             | Gemini calls, `mock` or `live` mode, and ordered fallback model pools  |
| `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`, `INNGEST_DEV`            | Scheduled check-ins, reminders, and daily database keep-alive          |
| `RESEND_API_KEY`, `EMAIL_FROM`                                       | Reminder emails and verified sender (`reminders@send.pawgaling.app`)   |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Optional PWA web push notifications                                    |

## Privacy and known limits

- **RA 10173 & Gemini free tier:** Because Pawgaling runs on the Gemini API free tier, Google may use submitted inputs to improve its products. Before any upload, owners complete a versioned consent notice explaining these terms. Photos and videos are re-encoded in the browser to strip GPS/EXIF metadata, capture includes optional on-phone face blur and vaccine-card blackout suggestions, typing is always offered instead of voice notes, and cascading deletion removes any file, pet, or the whole account from Postgres and Storage.
- **Email delivery (checked December 2026):** Emails send through Resend from the verified domain `send.pawgaling.app` (auth emails via `account@send.pawgaling.app`, reminders via `reminders@send.pawgaling.app`). Resend's free plan sends up to 100 emails per day; local environments without `EMAIL_FROM` fall back to Resend's test address.
- **iOS web push:** On iPhone and iPad, web push notifications require adding Pawgaling to the Home Screen first; Settings guides iOS users through those steps while keeping email reminders active by default.

## Docs

- [Architecture](docs/architecture.md): code layout, shared data shapes, demo mode, privacy capture, reminders, Inngest jobs, vet summary, security headers
- [Database](docs/database.md): ERD, data dictionary, row-level security, private storage, migrations
- [AI pipelines](docs/pipelines.md): output schemas, models and quota, prompt versions, mock-mode fixtures
- [Safety](docs/safety.md): non-negotiable safety rules, cited red-flag, breed-risk, and measurement data, the finalize step
- [Design system](docs/design-system.md): tokens, buttons and cards, motion, moods, room decor, and the avatar contract
- [Testing](docs/testing.md): unit, real-browser, RLS, Playwright 3-device E2E, `promptfoo` evals, and load performance
- [Changelog](CHANGELOG.md): every release, newest first

While building screens, open [`/design`](http://localhost:3000/design) for a live preview of the design system.

## Team

| Role                     | Member   |
| ------------------------ | -------- |
| Project Lead + Artist    | Kierzene |
| Frontend Developer       | _TBD_    |
| Backend and AI Developer | _TBD_    |

## License

The source code is released under the [MIT License](LICENSE). The Pawgaling name, logo, avatar artwork, and illustrations are **not** covered by the MIT License. All rights reserved.

### Third-party 3D asset credits

The symptom check's low-poly 3D exam models (`public/3d/exam-dog.glb` and `public/3d/exam-cat.glb`) are adapted under [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) from:

- **"Dog from Lamps"** by `Flightyfelon` via Sketchfab (CC-BY 4.0)
- **"Toon Cat FREE"** by `Omabuarts Studio` via Sketchfab (CC-BY 4.0)
