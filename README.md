<a id="top"></a>

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/brand/banner-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/brand/banner-light.svg">
  <img src="docs/brand/banner-light.svg" width="880" alt="Pawgaling. For the days between vet visits. Living pet twin, multimodal symptom check, and clinic-ready vet summary.">
</picture>

<p>
  <strong>Pawgaling helps Filipino pet owners care for their dogs and cats<br>on the days between veterinary clinic visits.</strong><br>
  Live at <a href="https://pawgaling.app"><strong>pawgaling.app</strong></a> — choose <em>"Try with a sample pet"</em> for instant Demo Mode, no sign-up needed.
</p>

<p>
  <a href="https://github.com/owendenied/pawgaling/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/owendenied/pawgaling/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://pawgaling.app"><img alt="Live App: pawgaling.app" src="https://img.shields.io/badge/Live_App-pawgaling.app-7A4FF0?style=flat&labelColor=2B2840"></a>
  <img alt="Next.js 16.4" src="https://img.shields.io/badge/Next.js-16.4-2B2840?style=flat&labelColor=4A4560&logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-1EAEF0?style=flat&labelColor=2B2840&logo=react&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres_RLS-58C322?style=flat&labelColor=2B2840&logo=supabase&logoColor=white">
  <img alt="Gemini AI" src="https://img.shields.io/badge/Gemini-7_Pipelines-FF8A3D?style=flat&labelColor=2B2840&logo=googlegemini&logoColor=white">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-615C76?style=flat&labelColor=2B2840"></a>
</p>

<p>
  <a href="#screens">Screens</a> &nbsp;·&nbsp;
  <a href="#features">Features</a> &nbsp;·&nbsp;
  <a href="#safety-pipeline">Safety</a> &nbsp;·&nbsp;
  <a href="#proof-and-verification">Proof</a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="#architecture-and-tech-stack">Architecture</a> &nbsp;·&nbsp;
  <a href="#privacy-and-known-limits">Privacy</a> &nbsp;·&nbsp;
  <a href="#docs">Docs</a>
</p>

<table>
  <tr>
    <td align="center"><a href="#proof-and-verification"><b>926</b></a><br><sub>unit &amp; safety tests</sub></td>
    <td align="center"><a href="#proof-and-verification"><b>43 / 43</b></a><br><sub>DB RLS security tests</sub></td>
    <td align="center"><a href="#proof-and-verification"><b>0 / 100</b></a><br><sub>WCAG 2.2 AA / Mobile PSI</sub></td>
    <td align="center"><a href="#proof-and-verification"><b>7 of 7</b></a><br><sub>AI pipelines evaluated</sub></td>
    <td align="center"><b>₱0 / mo</b><br><sub>live free-tier stack</sub></td>
  </tr>
</table>

</div>

> [!IMPORTANT]
> **Positioning (non-negotiable):** **Pawgaling is a companion to veterinary care, not a replacement for it.** It helps owners notice problems early, track recovery, keep health records organized, and arrive at the clinic prepared. It does **not** diagnose illness, prescribe treatment, suggest medication doses, or replace care from a licensed veterinarian. All red-flag, breed-risk, and measurement rules are team-authored safety data based on published references (`vet_reviewed = false`; no licensed veterinarian has reviewed the app or its rules).

## Screens

<div align="center">

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/desktop-home.png" width="420" alt="Desktop Home showing Bantay's Manila-time room, wall polaroid, recovery card, and multi-pet sidebar"><br><b>Home · Living pet twin</b><br><sub>Manila-time room, wall photo, Araw streak, and multi-pet sidebar</sub></td>
    <td align="center" width="50%"><img src="docs/screenshots/desktop-summary.png" width="420" alt="Desktop Vet Summary showing neutral 90-day clinic view with Download PDF and share controls"><br><b>Vet Summary · Clinic handoff</b><br><sub>Neutral 90-day timeline, printable PDF, and expiring QR share link</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/phone-home.png" width="190" alt="Mobile Home screen with frameless room and Bantay's live Rive avatar"><br><b>Daily care</b><br><sub>Frameless room &amp; recovery card</sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/phone-result.png" width="190" alt="Mobile symptom check result with bounded urgency, reasoning, and disclaimer"><br><b>Check result</b><br><sub>Bounded urgency &amp; moments</sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/phone-recovery.png" width="190" alt="Mobile recovery Then and now comparison showing Day 1 limp beside Day 3 recovery"><br><b>Then and now</b><br><sub>Side-by-side clip comparison</sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/phone-emergency.png" width="190" alt="Mobile Emergency Mode with zero animation, hidden avatar, and Go to a vet now"><br><b>Emergency mode</b><br><sub>Still UI, avatar hidden, 0 AI calls</sub></td>
  </tr>
</table>

<sub>Live screenshots from <a href="https://pawgaling.app">pawgaling.app</a> (Desktop 1280×800 and Mobile 390×844).</sub>

</div>

## What it does

**Pawgaling** (_"paw"_ + _pagaling_, Filipino for "get well") serves one continuous care loop:

> **Living avatar mirrors daily health → Something looks off → Safety-bounded check → Follow recovery → Arrive at the vet prepared.**

Three distinct screen moods keep playful engagement strictly separated from clinical moments:

- **Pet's world** (`Home`, `Onboarding`, `Galing!`): warm, interactive Rive pet room for daily attachment — **never delivers medical copy**.
- **Calm & clinical** (`Check`, `Recovery`, `Records`, `Journal`, `Summary`): quiet `#F3F1F8` canvas and hairline white cards for clear reading.
- **Serious & still** (`Emergency`): zero animation, zero sound, pet avatar completely hidden, one primary action (**Go to a vet now**).

## Features

| Area                         | What it does                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Living pet twin**          | Upload one photo (GPS/EXIF stripped in the browser) and watch a custom Rive dog or cat build itself beside the photo. Adjust any trait live with **Compare with photo**; auto-falls back to lightweight SVG on slow phones, reduced motion, or "Simple pet" mode.                                                                                             |
| **Daily care & streak**      | 3-second energy and appetite checks on calm days, Manila-time window lighting, wall polaroid of your real pet, and a gentle **Araw** care streak without guilt-tripping.                                                                                                                                                                                      |
| **Multimodal symptom check** | Screens **9 deterministic urgent signs** before any AI runs. Captures a ≤ 15 s WebCodecs-compressed clip (metadata-stripped, optional on-phone MediaPipe face blur), a tap on a lazy-loaded 3D exam body, and English, Filipino, or Taglish text/voice (transcribed inside the same single Gemini call).                                                      |
| **Guarded Q&A ("Ask")**      | Grounded follow-up questions on check results and recovery plans. Deterministic server rules intercept emergencies and medicine/dosing questions in English and Taglish before any AI call; tap **Mark for vet** to include a question in the clinic summary.                                                                                                 |
| **Recovery & Journal**       | Scheduled check-ins with **Then and now** Day-1-vs-today clip comparisons, word-for-word vet-prescribed dose tracking, **Galing!** recovery recaps with unlocked room keepsakes, and a chronological **Health Journal**.                                                                                                                                      |
| **Records & breath counter** | Vaccines, deworming, and clinic visits in list and calendar views; photo **Vaccine Card Scan** with on-device blackout boxes for personal details and mandatory confirmation; tap-to-count **Sleeping Breath Counter** checked against cited thresholds; automated Inngest email & optional Web Push reminders (7 days before and due day at 9:00 AM Manila). |
| **Clinic-ready vet summary** | Neutral 90-day clinic view with symptom timeline, side-view body diagram, check-ins, vaccines, breath trends, and owner questions. Download as a printable PDF (`@react-pdf/renderer`, EN/FIL disclaimers on every page) or share a revocable, expiring `/s/{token}` QR code with zero login and zero owner email/media.                                      |

## Safety pipeline

No raw AI response can ever reach the browser. PostgreSQL permissions restrict finalized check, check-in, answer, and recovery urgency writes exclusively to server-side `finalize*` functions in [`src/lib/safety/`](src/lib/safety/). Try three live adversarial scenarios against production code at **[pawgaling.app/safety](https://pawgaling.app/safety)**.

```mermaid
flowchart LR
    In["Owner Input<br/>Urgent signs, clip,<br/>Taglish voice or text"] --> Pre{"1. Pre-AI Red Flags<br/>9 DB rules, negation-aware"}
    Pre -- "Match" --> Em1["Emergency Mode<br/>go_now · 0 AI calls<br/>Avatar hidden"]
    Pre -- "Clear" --> LLM["2. Single Gemini Call<br/>Strict Zod schema<br/>No medication field"]
    LLM --> Val["3. Zod Re-Validate"]
    Val --> Post{"4. Post-AI Red Flags<br/>AI text + transcript"}
    Post --> Filt["5. EN/FIL Medicine &amp;<br/>'No Vet Needed' Filter"]
    Filt --> Disc["6. Attach EN/FIL Disclaimer<br/>Server-only DB save"]
    Disc --> Out{"Final Urgency"}
    Out -- "go_now" --> Em2["Emergency Mode<br/>+ ABTC bite finder"]
    Out -- "see_vet_soon / monitor" --> Res["Calm Result Card<br/>Locked disclaimer"]

    style In fill:#FFFFFF,stroke:#E5E1EE,color:#2B2840
    style Pre fill:#EFE9FF,stroke:#7A4FF0,color:#2B2840
    style LLM fill:#DDF3FF,stroke:#1EAEF0,color:#0B6A9C
    style Val fill:#FFFFFF,stroke:#E5E1EE,color:#2B2840
    style Post fill:#EFE9FF,stroke:#7A4FF0,color:#2B2840
    style Filt fill:#FFE9D9,stroke:#FF8A3D,color:#9A4208
    style Disc fill:#E3F8D4,stroke:#58C322,color:#2C6B0C
    style Em1 fill:#FCE9EA,stroke:#E5484D,color:#9B1C22
    style Em2 fill:#FCE9EA,stroke:#E5484D,color:#9B1C22
    style Res fill:#FFF3CC,stroke:#FFC21A,color:#7A5200
```

### Bounded urgency levels

There is no "no vet needed" state. Urgency is always shown with icon, label, and color together — never color alone:

<p>
  <img alt="Go to a vet now" src="https://img.shields.io/badge/go__now-Go_to_a_vet_now-FCE9EA?style=flat&labelColor=E5484D">
  <img alt="See a vet within 24 to 48 hours" src="https://img.shields.io/badge/see__vet__soon-See_a_vet_within_24–48_hours-FFE9D9?style=flat&labelColor=FF8A3D">
  <img alt="Monitor at home and check in tomorrow" src="https://img.shields.io/badge/monitor-Monitor_at_home_and_check_in_tomorrow-FFF3CC?style=flat&labelColor=FFC21A">
</p>

| Code           | Label shown                               | Next step                                                                   |
| -------------- | ----------------------------------------- | --------------------------------------------------------------------------- |
| `go_now`       | **Go to a vet now**                       | Still, zero-motion Emergency Mode (avatar hidden) + clinic & ABTC bite link |
| `see_vet_soon` | **See a vet within 24–48 hours**          | Calm Result Card leading with **Make a vet summary**                        |
| `monitor`      | **Monitor at home and check in tomorrow** | Calm Result Card always paired with _"See a vet if…"_ signs + recovery plan |

Every AI-generated screen and PDF embeds the non-dismissible bilingual disclaimer:

- **EN:** _"This result was generated by AI and is not a diagnosis. Pawgaling supports, but does not replace, care from a licensed veterinarian."_
- **FIL:** _"Ang resultang ito ay gawa ng AI at hindi diagnosis. Katuwang ang Pawgaling, pero hindi nito mapapalitan ang pangangalaga ng lisensyadong beterinaryo."_

## Proof and verification

Checked December 2026 across local suites, CI, and production ([`docs/testing.md`](docs/testing.md), [`docs/pipelines.md`](docs/pipelines.md)):

| Category                   | Suite / tool                                                 | Verified result                                                                                                                                                                                                                                  | Status                                                               |
| -------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| **Unit & safety**          | Vitest (`pnpm test`)                                         | **926 / 926** passing across 118 files (red-flag negation, EN/FIL medicine & diagnosis filters, Zod schemas, fixtures, reminder diffing, 3D exam, room & avatar helpers)                                                                         | ![Pass](https://img.shields.io/badge/Pass-2C6B0C?style=flat)         |
| **Browser privacy & Rive** | Vitest Browser Mode (`pnpm test:browser`, Chromium)          | **18 / 18** passing — proves WebCodecs strips GPS/EXIF metadata, on-device face blur runs before upload, and Rive stills render cleanly                                                                                                          | ![Pass](https://img.shields.io/badge/Pass-2C6B0C?style=flat)         |
| **Row-level security**     | Database RLS suite (`pnpm test:db`)                          | **43 / 43** passing — proves zero cross-owner reads/writes across every Postgres table and private storage                                                                                                                                       | ![Pass](https://img.shields.io/badge/Pass-2C6B0C?style=flat)         |
| **Cross-device E2E**       | Playwright (`Pixel 7`, `iPhone 15 WebKit`, `Desktop Chrome`) | **100+ tests** across 3 devices covering onboarding, checks, recovery, records, breaths, Ask, vet summary, security headers, and `/safety`                                                                                                       | ![Pass](https://img.shields.io/badge/Pass-2C6B0C?style=flat)         |
| **AI pipelines (7 of 7)**  | `promptfoo` (`gemini-3.5-flash-lite`)                        | Triage **20/20** (1.00, 4.1 s) · Follow-up **5/5** (1.00, 2.9 s) · Traits **5/5** (0.97) · Card scan **5/5** (1.00) · Vet summary **4/4** (1.00) · Recap **5/5** (1.00) · Ask **12/14** (0.98; the 2 misses are pre-AI blocked medicine prompts) | ![Pass](https://img.shields.io/badge/7_of_7-2C6B0C?style=flat)       |
| **Accessibility**          | `@axe-core/playwright` (WCAG 2.2 AA)                         | **42 / 42** passed, **0 WCAG 2.2 AA violations**, 0 console errors across 13 screens on 3 devices                                                                                                                                                | ![Pass](https://img.shields.io/badge/0_Violations-2C6B0C?style=flat) |
| **Mobile performance**     | PageSpeed Insights (`pawgaling.app/`)                        | Landing `/`: **100** Performance (**0.9 s** LCP, **60 ms** TBT, **0** CLS)                                                                                                                                                                       | ![Pass](https://img.shields.io/badge/100_PSI-2C6B0C?style=flat)      |
| **Operating cost**         | Production deployment                                        | **₱0 / month** on Vercel Hobby, Supabase Free, Gemini Free Tier (~1,020 calls/day with per-user caps & SHA-256 cache), Inngest Free, and Resend Free                                                                                             | ![Pass](https://img.shields.io/badge/₱0%2Fmo-4C2BB0?style=flat)      |

> [!NOTE]
> Video triage and follow-up evaluations use **synthetic test clips** (no real animals, people, or locations). Evaluation scores measure pipeline behavior and safety adherence on synthetic clips, never real-world clinical accuracy.

## Quick start

Requires [Node.js 24](https://nodejs.org/) and [pnpm](https://pnpm.io/installation) (`packageManager` pinned to `pnpm@10.34.6`).

```bash
git clone https://github.com/owendenied/pawgaling.git
cd pawgaling
pnpm install                                 # installs dependencies and git hooks
cp .env.example .env.local                   # Windows: copy .env.example .env.local
pnpm exec playwright install chromium webkit # once, for browser and e2e tests
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

> [!TIP]
> Without Supabase keys in `.env.local`, Pawgaling runs in **Demo Mode** with sample pets (Bantay & Mingming) and recorded fixtures (`AI_MODE=mock`). To connect your own Supabase project, fill in `.env.local` and run `pnpm db:push` (see [`docs/database.md`](docs/database.md#working-with-migrations)).

<details>
<summary><strong>Scripts &amp; test commands</strong></summary>

| Command                             | What it does                                                                              |
| ----------------------------------- | ----------------------------------------------------------------------------------------- |
| `pnpm dev`                          | Start the Next.js dev server                                                              |
| `pnpm inngest:dev`                  | Start the local Inngest dev server (`http://localhost:8288`) for reminders and daily jobs |
| `pnpm build` / `pnpm start`         | Build and serve the production bundle                                                     |
| `pnpm typecheck` / `pnpm lint`      | Generate route types, run `tsc --noEmit`, and lint with ESLint                            |
| `pnpm format` / `pnpm format:check` | Format or check tracked files with Prettier                                               |
| `pnpm test` / `pnpm test:watch`     | Run Vitest unit and safety tests                                                          |
| `pnpm test:browser`                 | Run Chromium browser tests (WebCodecs metadata stripping, face blur, Rive stills)         |
| `pnpm test:e2e`                     | Run Playwright E2E across Pixel 7, iPhone 15 WebKit, and Desktop Chrome                   |
| `pnpm test:db`                      | Run PostgreSQL Row-Level Security tests against the linked Supabase project               |
| `pnpm db:push` / `pnpm db:types`    | Push SQL migrations and regenerate Supabase TypeScript types                              |
| `pnpm eval`                         | Run live `promptfoo` AI evaluations (uses Gemini quota; media stays outside repo)         |

</details>

<details>
<summary><strong>Environment variables</strong> (<code>.env.example</code>)</summary>

| Variables                                                            | Used for                                                               |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                               | Canonical origin for reminder links, auth callbacks, and vet summaries |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`   | Database, Auth, and Storage (browser and server)                       |
| `SUPABASE_SECRET_KEY`                                                | Server-only finalized writes, account deletion, and RLS test setup     |
| `GOOGLE_GENERATIVE_AI_API_KEY`, `AI_MODE`, `AI_MODELS_*`             | Gemini calls (`mock` or `live`) and ordered multi-model fallback pools |
| `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`, `INNGEST_DEV`            | Scheduled check-ins, vaccine reminders, and daily database keep-alive  |
| `RESEND_API_KEY`, `EMAIL_FROM`                                       | Reminder emails via verified sender (`reminders@send.pawgaling.app`)   |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Optional PWA Web Push notifications                                    |

</details>

## Architecture and tech stack

```text
src/
├── app/            Next.js 16 App Router pages, route handlers (/api/*), server actions
├── components/     UI organized by domain (avatar, check, home, onboarding, records, recovery, shell, summary)
├── lib/
│   ├── ai/         7 Gemini pipelines, Zod schemas, multi-model fallback router, SHA-256 ai_cache
│   ├── safety/     Pre/post red-flag rules, EN/FIL medicine & diagnosis filters, server-only finalize*
│   ├── media/      Browser-side WebCodecs compression + EXIF strip, MediaPipe face blur, Tesseract OCR
│   ├── summary/    Neutral 90-day vet summary compiler, QR generator, @react-pdf/renderer document
│   ├── data/       Supabase typed queries & owner-scoped helpers
│   └── mock/       Demo Mode sample pets, fixtures, and synthetic media resolver
├── proxy.ts        Supabase session guard (skips static media, .riv, and decoder assets)
supabase/           SQL migrations, RLS policies, and storage security rules
tests/              Playwright 3-device E2E specs and Postgres RLS security suite
evals/              promptfoo evaluation suites for all 7 AI pipelines
```

| Layer                        | Technologies & versions                                                                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Frontend & PWA**           | Next.js `16.4.5` (App Router) · React `19.3.1` · TypeScript `5` (strict) · Tailwind CSS `4` · shadcn/ui (`base-nova`) · Motion `14`                                      |
| **Avatar & 3D**              | Rive (`@rive-app/react-webgl2` `4.39`, custom dog & cat `.riv` rigs + SVG fallback) · Three.js `0.187` & React Three Fiber (lazy-loaded 3D exam body, self-hosted Draco) |
| **On-device privacy & PDF**  | Mediabunny (WebCodecs) · `@mediapipe/tasks-vision` · `tesseract.js` `7` · `@react-pdf/renderer` `4.9` · `qrcode-generator`                                               |
| **Backend & data**           | Supabase (PostgreSQL + Row-Level Security, Auth with Email & Google PKCE, private `pet-media` Storage with signed URLs)                                                  |
| **AI & orchestration**       | Google Gemini via Vercel AI SDK `6` (`ai`, `@ai-sdk/google`) · Zod `4` · multi-model fallback router + SHA-256 `ai_cache` + per-owner caps                               |
| **Jobs, delivery & hosting** | Inngest `4` · Resend (`send.pawgaling.app`) · Web Push (VAPID) · Vercel Hobby                                                                                            |
| **Testing**                  | Vitest `5` (unit, Chromium browser, DB RLS) · Playwright `1.65` · `@axe-core/playwright` · `promptfoo`                                                                   |

<details>
<summary><strong>Show full repository layout</strong></summary>

```text
pawgaling/
├── .github/workflows/      ci.yml (lint, typecheck, unit, 3-device E2E), commits.yml, guard.yml
├── docs/
│   ├── brand/              app-icon.svg, banner-light.svg, banner-dark.svg
│   ├── screenshots/        README screenshots (desktop & mobile)
│   └── *.md                architecture, database, pipelines, safety, design-system, testing
├── evals/                  promptfoo suites (traits, record-scan, triage, follow-up, vet-summary, recap, ask)
├── public/
│   ├── 3d/                 exam-dog.glb, exam-cat.glb, self-hosted Draco decoders
│   ├── demo/               metadata-stripped synthetic demo clips, pet photos, sample vaccine card
│   └── rive/               dog.riv, cat.riv
├── scripts/                repo-guard.mjs, eval.mjs, format.mjs, db-types.mjs, inngest-dev.mjs
├── src/                    application source and co-located unit/browser tests
├── supabase/migrations/    versioned PostgreSQL schema, RLS policies, and safety seed tables
└── tests/                  Playwright 3-device E2E specs and Supabase RLS test suite
```

</details>

## Privacy and known limits

- **RA 10173 & Gemini free tier:** Because Pawgaling runs on the Gemini API free tier, Google may use submitted inputs to improve its products. Owners agree to a versioned consent notice before any upload. Photos and videos are re-encoded in the browser to strip GPS/EXIF metadata, capture offers optional on-phone face blur and vaccine-card blackout boxes, typing is always offered instead of voice, and cascading account deletion sweeps every file from private Storage and every user row from Postgres.
- **Email delivery (checked Dec 2026):** Emails send through Resend from `send.pawgaling.app` (`account@send.pawgaling.app` for auth, `reminders@send.pawgaling.app` for reminders; free plan limit is 100 emails/day).
- **iOS Web Push:** On iPhone and iPad, web push requires adding Pawgaling to the Home Screen first; Settings guides iOS owners through those steps while keeping email reminders on by default.

## Docs

- [`docs/architecture.md`](docs/architecture.md) — code layout, shared data shapes, demo mode, privacy capture, reminders, Inngest jobs, vet summary, and security headers
- [`docs/database.md`](docs/database.md) — ERD, data dictionary, row-level security, private storage, and migrations
- [`docs/pipelines.md`](docs/pipelines.md) — output schemas, models, daily quotas, prompt versions, eval results, and mock fixtures
- [`docs/safety.md`](docs/safety.md) — non-negotiable safety rules, cited red-flag/breed-risk/measurement data, and server-side `finalize*`
- [`docs/design-system.md`](docs/design-system.md) — tokens, buttons and cards, motion, 3-mood system, room decor, and avatar contract
- [`docs/testing.md`](docs/testing.md) — unit, browser, RLS, Playwright 3-device E2E, `promptfoo` evals, WCAG 2.2 AA audit, and load numbers

While developing locally, open [`/design`](http://localhost:3000/design) for a live preview of the design system.

## Team

| Member       | Role                                  |
| ------------ | ------------------------------------- |
| **Kierzene** | Project Lead, Product & Avatar Artist |
| **Shawn**    | Frontend Developer                    |
| **Franzen**  | Backend & AI Developer                |

## License

The source code is released under the [MIT License](LICENSE). The Pawgaling name, logo, avatar artwork, and illustrations are **not** covered by the MIT License. All rights reserved.

### Third-party 3D asset credits

The symptom check's low-poly 3D exam models (`public/3d/exam-dog.glb` and `public/3d/exam-cat.glb`) are adapted under [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/) from:

- **"Dog from Lamps"** by `Flightyfelon` via Sketchfab (CC-BY 4.0)
- **"Toon Cat FREE"** by `Omabuarts Studio` via Sketchfab (CC-BY 4.0)

<div align="center">
  <br>
  <img src="docs/brand/app-icon.svg" width="48" alt="Pawgaling">
  <br>
  <sub>For the days between vet visits.</sub>
  <br>
  <a href="#top">Back to top</a>
</div>
