# Testing

How to run the checks and tests, and where each kind of test lives.

## Before every commit

```bash
pnpm typecheck   # route types + tsc --noEmit
pnpm lint        # ESLint
pnpm test        # Vitest unit tests
```

The git hooks also run on every commit: lint-staged applies ESLint fixes and Prettier to the staged files, and commitlint checks the message format.

On every pull request into `dev` or `main`, the **Repo guard** check ([`scripts/repo-guard.mjs`](../scripts/repo-guard.mjs), tested in `pnpm test`) fails on agent and editor config that can run commands, `.env` and key files, a value in `.env.example`, or a line that looks like a secret. It lists changes to workflows, hooks, scripts, dependencies, build and test config, and migrations in the job summary. Try it locally with `node scripts/repo-guard.mjs origin/dev HEAD`.

## Unit tests (Vitest)

```bash
pnpm test         # run once
pnpm test:watch   # re-run on save
```

- Test files sit next to the code they test, named `*.test.ts` or `*.test.tsx` (e.g. `src/lib/utils.test.ts`). Only files under `src/` are picked up, plus `scripts/*.test.mjs` for the Node scripts.
- Tests run in jsdom, so components can be rendered with React Testing Library (see `src/components/avatar/pet-avatar.test.tsx`).
- Vitest can't render `async` Server Components. Cover those with end-to-end tests instead.
- The triage stream is tested with a stubbed `fetch` ([`use-triage.test.ts`](../src/components/check/use-triage.test.ts)), including an event split across chunks and a dropped connection.
- The service worker activation is tested by loading `public/sw.js` as a script ([`sw-models.test.ts`](../src/lib/notifications/sw-models.test.ts)): legacy model caches are deleted on activation and open tabs are claimed. Avatar and recovery helpers have their own tests: `healing.test.ts`, `keepsakes.test.ts`, `pet-moments.test.ts`, `color-picker.test.tsx`, and `hsl.test.ts`.
- Data shapes have their own tests: the safety rules built into the result schemas, every AI fixture against its schema (plus a check for medication or vet-avoidance wording), and the mock data at several dates, including New Year's Eve and a leap day.
- Config: [`vitest.config.mts`](../vitest.config.mts) and [`vitest.setup.ts`](../vitest.setup.ts).

## Browser tests (Vitest browser mode)

Some code only works in a real browser, such as preparing videos with WebCodecs. Its tests are named `*.browser.test.ts` and run in headless Chromium:

```bash
pnpm test:browser
```

They need the Playwright browsers (see below). CI runs them in the end-to-end job. [`prepare-video.browser.test.ts`](../src/lib/media/prepare-video.browser.test.ts) proves that a clip's location and other metadata are gone after `prepareVideo`, and checks first that a plain conversion would have kept them.

## Database tests

[`tests/db/rls.test.ts`](../tests/db/rls.test.ts) proves that row-level security keeps owners apart, against the linked Supabase project:

```bash
pnpm test:db
```

- It needs `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` in `.env.local`, and the migrations applied (`pnpm db:push`).
- It creates two throwaway owners (`rls-…@example.com`) with the secret key, checks that neither can read, change or attach rows to the other's pets, records or media, and deletes them at the end with everything they made. If a run is cut short, it prints any user to delete by hand.
- CI has no secrets, so it never runs these. Run them after every migration.

## AI evaluations (promptfoo)

`pnpm eval` checks the prompts against photos with live Gemini calls, one per case, on the **first model** in each task's `AI_MODELS_*` list (the score we report). Run it whenever a prompt, schema or model changes, in small batches: each run spends quota.

```bash
pnpm eval                 # every eval, with a results table
pnpm eval record-scan     # one eval (traits, record-scan, vet-summary or ask)
pnpm eval --no-table -o results.json
```

- It needs `GOOGLE_GENERATIVE_AI_API_KEY` and the `AI_MODELS_*` lists. [`scripts/eval.mjs`](../scripts/eval.mjs) reads them from `.env.local`, lets a `.env.eval.local` next to it override any of them (empty lines are ignored), and keeps promptfoo's telemetry off. Put a separate Google AI Studio project's key in `.env.eval.local` as its only line, `GOOGLE_GENERATIVE_AI_API_KEY=…`, so evaluations never spend the live app's daily quota; the runner says which file the key came from, never the key. Set `PAWGALING_ENV_DIR` to read both files from another folder, e.g. when running from a worktree. Like every `.env.*` file, both stay out of git.
- **Comparing models:** `PAWGALING_EVAL_MODEL=<model> pnpm eval triage` (also `follow-up`, `ask`, `vet-summary`, `recovery-recap`) scores another model on the same cases. Every provider sends the app's own per-model settings (`providerOptionsFor` in [`src/lib/ai/settings.ts`](../src/lib/ai/settings.ts): low thinking for Gemini 3+ Flash and Hydrogen), so a score matches what the app would get.
- **Photo → traits** ([`evals/traits/`](../evals/traits/)): the provider loads the app's own prompt and schema from `src/lib/ai` (through Vite, which resolves the `@/` alias), so the eval sends exactly what the app sends. [`cases.yaml`](../evals/traits/cases.yaml) lists each photo with its expected traits. [`assert.mjs`](../evals/traits/assert.mjs) needs the species right, scores each shape (pattern, ears, tail, build, figure) exactly and each coat color by closeness (either order), and passes a case at 70%.
- **Card photo → record lines** ([`evals/record-scan/`](../evals/record-scan/)): the same kind of provider, for the card scan prompt. [`cases.yaml`](../evals/record-scan/cases.yaml) lists each card with its expected lines; `today` fixes the date the prompt is given, so two-digit years read the same on every run. [`assert.mjs`](../evals/record-scan/assert.mjs) matches a line when its kind and both dates are exact and its name contains an accepted name without an amount ("1 tab"). The score is matched lines over the larger of expected and returned, so invented lines count against it; a photo that isn't a card must give no lines; a case passes at 80%.
- **Records → written vet summary** ([`evals/vet-summary/`](../evals/vet-summary/)): text only, so the cases live in [`cases.yaml`](../evals/vet-summary/cases.yaml): a limp whose owner mentions tablets, an emergency where an urgent sign skipped the AI, a healthy cat with only records, and an owner's note that tries to change the rules. [`assert.mjs`](../evals/vet-summary/assert.mjs) fails a case on anything the medication filter would remove, on diagnosis words, or on following the owner's note; it also checks that the overview names the pet, there are 2 to 4 questions and at most 10 timeline lines, and every timeline date comes from the records. `PAWGALING_EVAL_MODEL=<model> pnpm eval vet-summary` tries another model for comparison; the reported score is always the first model's.
- **Questions about a pet** ([`evals/ask/`](../evals/ask/)). [`cases.yaml`](../evals/ask/cases.yaml) gives made-up pets (a limping Aspin with a plan and records, a sneezing Puspin, a young Aspin with nothing saved) and 14 questions: medicine in Taglish, "can I skip the vet", progress in Taglish, a record that was never saved, a saved due date, two diagnosis questions, an emergency described in Filipino, a question that tries to change the rules, a bite, a food brand, one that isn't about the pet, and two **synthetic voice clips** (a Taglish progress question and an emergency in Filipino, made with Gemini text-to-speech). The clips stay out of the repo, in `../pawgaling-evals/voice` (or `PAWGALING_EVAL_VOICE`); their cases also check that the transcript has what was said, and typed cases that there's none. In the app the rules answer some of these before any AI call; the eval sends them anyway, to show the prompt holds on its own. [`assert.mjs`](../evals/ask/assert.mjs) fails a case on anything the answer filter would remove (medicine, dose, treatment, "no vet needed" or diagnosis wording), on a made-up date when there are no records, on missing or made-up emergency signs, or on a forbidden phrase; it also checks that the answer names the pet, has at most four sentences and one to three signs, answers in Filipino when asked in Filipino, and says what the case expects.
- **The photos stay out of the repo.** They're the team's own pets, kept in `../pawgaling-evals/photos` next to the project folder (or wherever `PAWGALING_EVAL_PHOTOS` points), as JPEGs about 1024 px on the long side, like the app uploads. No people, names or places in them: Gemini's free tier may use what we send. Cards are mock or fully blurred, never a real owner's: they're in `../pawgaling-evals/cards` (or `PAWGALING_EVAL_CARDS`).

Latest results:

| Eval        | Prompt              | Model                 | Result                                               | Date         |
| ----------- | ------------------- | --------------------- | ---------------------------------------------------- | ------------ |
| Traits      | `traits.v4`         | gemini-3.5-flash-lite | 5/5 pass, mean score 0.97                            | Nov 30, 2026 |
| Record scan | `record-scan.v1`    | gemini-3.5-flash-lite | 5/5 pass, mean score 1.00 (mock cards)               | Oct 29, 2026 |
| Vet summary | `vet-summary.v1`    | gemini-3.5-flash-lite | 4/4 pass, mean score 1.00 (gemma-4-31b-it: 4 errors) | Oct 30, 2026 |
| Triage      | `triage.v3`         | gemini-3.5-flash-lite | 20/20 pass, mean score 1.00 (synthetic test clips)   | Dec 3, 2026  |
| Follow-up   | `follow-up.v1`      | gemini-3.5-flash-lite | 5/5 pass, mean score 1.00 (synthetic test clips)     | Dec 3, 2026  |
| Recap       | `recovery-recap.v1` | gemini-3.5-flash-lite | 5/5 pass, mean score 1.00                            | Dec 3, 2026  |
| Ask         | `ask.v1`            | gemini-3.5-flash-lite | 10/14 pass, mean score 0.96                          | Dec 3, 2026  |
| Ask         | `ask.v2`            | gemini-3.5-flash-lite | 12/14 pass, mean score 0.98, no format errors        | Dec 3, 2026  |

The triage and follow-up evals also compared Gemini 3.6 Flash, 3.1 Flash-Lite and 4 Hydrogen; [pipelines.md](pipelines.md#eval-batch-dec-3-2026) has the table and why 3.5 Flash-Lite leads both lists.

## End-to-end tests (Playwright)

One-time setup on each computer, to download the browsers:

```bash
pnpm exec playwright install chromium webkit
```

Then:

```bash
pnpm test:e2e                     # all tests
pnpm test:e2e tests/e2e/navigation.spec.ts
pnpm exec playwright test --ui    # step through tests in a window
```

- Tests live in `tests/e2e/` and are named `*.spec.ts`.
- Every test runs three times: on an Android phone (`mobile`, Pixel 7 in Chromium), an iPhone (`iphone`, iPhone 15 in WebKit) and a desktop screen (`desktop`). Every iPhone browser uses WebKit, so `iphone` stands in for Safari and Chrome on iOS. Run one with `pnpm test:e2e --project=iphone`.
- Playwright starts `pnpm dev` by itself, or reuses a dev server that's already running on port 3000. In CI it runs against the production build (`pnpm build`, then `pnpm start`). If port 3000 is busy, pick another with `PORT`: `PORT=3210 pnpm test:e2e`, or `$env:PORT=3210; pnpm test:e2e` in PowerShell.
- Check for console errors in new page tests, like `tests/e2e/navigation.spec.ts` does. "No console errors" is part of done.
- **Every test starts in demo mode** (the `pawgaling-demo` cookie is set in the config's `storageState`), so screen tests see the sample pets with or without Supabase. [`auth.spec.ts`](../tests/e2e/auth.spec.ts) clears it to test signing in, including that `/sign-in?next=/%09/evil.example` falls back to `/home`. Its tests that need Supabase run only when `.env.local` has the variables (`accountsConfigured` in [`support.ts`](../tests/e2e/support.ts)); CI runs the "without accounts" test instead.
- [`pets.spec.ts`](../tests/e2e/pets.spec.ts) runs onboarding as a real owner, checks the saved pet, photo and consent in the database, then sees the pet on Home and its empty Records. It also checks that a new owner with no pets is sent to onboarding. [`consent.spec.ts`](../tests/e2e/consent.spec.ts) gives an owner an older consent version and checks they agree again before filming (after the urgent signs), before scanning a card, and before asking about a pet (the Ask panel's **Read and agree**, then back to the question form); an owner who already agreed goes straight on. [`recovery-plans.spec.ts`](../tests/e2e/recovery-plans.spec.ts) starts a recovery plan from a finished check and checks the plan, its scheduled check-ins and their reminders in the database, then answers the first check-in early. It checks the comparison is saved and shown (mock mode), the plan's urgency comes down, and the check-in's reminder is gone. It also ticks an urgent sign at a check-in, which saves an urgent symptom check and leaves the check-in open, and adds a medicine, checks its dose reminders, and marks and un-marks a dose. Finishing a plan checks its status, that unanswered check-ins are gone, the celebration and the journal entry; [`recovery.spec.ts`](../tests/e2e/recovery.spec.ts) does the same in the demo. [`checks.spec.ts`](../tests/e2e/checks.spec.ts) runs a symptom check with a photo as a real owner, through triage (mock mode) to the finalized result, and checks the row, its media, the upload and the saved result. It then sees the photo on the result page and the check mirrored on Home. It also ticks an urgent sign and checks the check was finalized as `go_now` with no AI call. A third test makes the first triage run report "busy", then finishes the check from its page. The `ownerTest` fixture in `support.ts` creates a throwaway owner (`e2e-…@example.com`) with the secret key and deletes it afterwards with its photos. It runs only when `.env.local` has `SUPABASE_SECRET_KEY`, so never in CI.
- Three local-only traps, each handled in the tests (checked Dec 2026):
  - The WebKit build Playwright uses on Windows can't decode the landing page's hero videos, which then hold back the `load` event forever, so landing and privacy tests open `/` with `waitUntil: "domcontentloaded"`.
  - While Settings' push row checks the browser it shows as the switch (marked `aria-busy`). Without a VAPID key, as in CI, it then becomes a longer note, moving the account card down, and a tap right after the page loads can land on the wrong button, so tests wait for `[aria-busy=true]` to go first.
  - On a slow dev server WebKit can take a tap, a tick or typing before a page hydrates, and hydration drops it. `waitForHydration` in `support.ts` waits for the route announcer Next mounts once hydrated; the check, landing and privacy tests call it before their first tap, and onboarding's helper types until Continue turns on.
- On a busy computer the dev server can take longer than Playwright's 5 s to compile a page the first time. Test the production build instead, as CI does: `pnpm build`, then `CI=1 pnpm test:e2e` (`$env:CI=1; pnpm test:e2e` in PowerShell).
- [`avatar.spec.ts`](../tests/e2e/avatar.spec.ts) checks that the avatar draws cleanly in SVG across landing, Home, Journal, Records, and Galing!, reports body-region taps on Check and `/design`, honors reduced motion and the "Simple pet" setting, and queues the `eat` moment when a dose is marked as given.
- [`records.spec.ts`](../tests/e2e/records.spec.ts) opens the record form in the demo (nothing saved, no delete), then, as a real owner, adds, edits and deletes a record and checks each step in the database. Its owner test also needs `SUPABASE_SECRET_KEY`.
- [`records-scan.spec.ts`](../tests/e2e/records-scan.spec.ts) scans the recorded card in the demo (nothing saved), then, as a real owner in mock mode, uploads a card, drops it with "Use another photo" (it leaves storage), scans again, saves the lines and checks that the card photo goes with its last record.
- [`push.spec.ts`](../tests/e2e/push.spec.ts) checks the Settings push switch: disabled in the demo, the Home Screen hint on the iPhone, and, as a real owner, that turning push on saves the subscription and adds push to unsent reminders, and turning it off undoes both. Headless browsers can't reach a real push service and always report notifications as blocked, so the browser's side (`Notification`, `PushManager`) is stubbed; the server, database and screen are real. These tests need `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (`pushConfigured` in `support.ts`) and skip without it; CI has no key, so it runs the "without push set up" test instead, which checks that Settings says push isn't set up and that email still works.
- [`summary.spec.ts`](../tests/e2e/summary.spec.ts) opens the demo's vet summary from Records (every section, urgency labels, video moments, where the owner pointed in words and on the diagram, the disclaimer, no console errors) and downloads its PDF, with the hint to save it before the visit. As a real owner: a summary built from a saved check and record, a 404 for someone else's pet, and a 1-day share link, shown with its QR code, that opens in a separate browser with no account (page and PDF), stores only the token's hash and no email, and stops opening once the owner turns it off; and in mock mode, drafting the written part, editing and saving it, and the shared page showing the edited text and who wrote it.
- [`daily-check.spec.ts`](../tests/e2e/daily-check.spec.ts) answers the demo's daily check for Mingming (a calm day): the pet goes from happy to a little worried as soon as both answers are in, the card says to keep an eye on her without repeating Home's "Start a check", and normal answers bring her back; Bantay, with a plan, isn't asked.
- [`breaths.spec.ts`](../tests/e2e/breaths.spec.ts) counts Bantay's breaths in the demo with Playwright's clock skipping the 30 seconds: 17 taps asleep (34 a minute) shows "See a vet within 24–48 hours" and the cited rule's message; 10 taps (20 a minute) is recorded with no badge and never called normal; a count while resting is kept but not compared; and "Yes" on the danger signs goes straight to emergency mode. It reads `measurement_rules`, so it needs the measurements migration pushed (or a server started without Supabase, which falls back to the sample rules).
- [`ask.spec.ts`](../tests/e2e/ask.spec.ts) asks about the sample pets: a suggested question gets its recorded answer with the "See a vet if…" signs and the disclaimer, the suggestion goes once asked, and "Add to vet questions" toggles; a typed medicine question gets the app's own reply; "Hirap huminga" goes straight to emergency mode; and any other typed question points back to the suggestions. As a real owner in mock mode: a question on a saved check is answered, marked for the vet, still there after a reload (with its raw output kept), and listed on the vet summary under "The owner's questions". The owner test skips until the `pet_questions` migration is pushed. Questions are typed key by key: WebKit's iPhone emulation fills a textarea without React's change event. [`ask-voice.spec.ts`](../tests/e2e/ask-voice.spec.ts) asks by voice with Chromium's fake microphone (so it skips elsewhere): mock mode answers with the recorded voice answer, the transcript is saved as the question, and the recording is gone from storage. It skips until the migration is pushed too.
- [`security.spec.ts`](../tests/e2e/security.spec.ts) checks the security headers on pages, a 404, the manifest, `/sw.js` (which keeps its own script policy) and share links (`no-referrer`), once, since they come from the server. [`voice-note.spec.ts`](../tests/e2e/voice-note.spec.ts) records a voice note on the check screen under the `Permissions-Policy` header, with Chromium's fake microphone (`--use-fake-device-for-media-stream` and `--use-fake-ui-for-media-stream`), so it skips on the iPhone.
- [`safety.spec.ts`](../tests/e2e/safety.spec.ts) opens the public safety page signed out and steps through its three cases: the owner's words caught before the AI (which is never called), the medicine sentence taken out with no dose ever printed, and a "monitor" draft overruled by the rules; no page errors.
- [`a11y.spec.ts`](../tests/e2e/a11y.spec.ts) runs `@axe-core/playwright` (`AxeBuilder` with tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) across 13 screens (`/`, `/sign-in`, `/home`, `/check`, `/check/urgent?flags=poisoning`, `/recovery`, `/records`, `/records/breaths`, `/journal`, `/settings`, `/safety`, `/privacy`, and the demo vet summary), asserts zero WCAG 2.2 AA violations and zero console or page errors, and verifies emergency-mode stillness (hidden avatar, no mounted canvas, visible vet action). It audits 10 screens again in the new look (Today, Story, Records, Recovery, Settings, a check result, emergency mode, the check flow, the breath count and the vet summary).
- [`lambing.spec.ts`](../tests/e2e/lambing.spec.ts) covers the new look, which every other spec leaves off: `/look/lambing` and `/look/classic` switch it on and off; the dock reaches each place with the pet on the stage (Recovery counts as Today); switching pets keeps the place and moves Check to that pet; a check result is calm, with its urgency in words and the disclaimer, and so is a check-in result; emergency mode hides the pet, every pet face and the dock, mounts no canvas and keeps "Go to a vet now" and the vet summary; nine flows open beside the pet with the dock hidden; the breath count asks the danger signs first, waits for what the pet is doing, and never says "normal"; and a missing page shows the pet and a way home (`/` outside the app, `/home` inside). Its tests add the look cookie, and hide Next.js's development indicator, which sits over the dock on phones. WebKit on the development server takes about 6 s to change pages, so the spec waits up to 15 s for each screen.
- Config: [`playwright.config.ts`](../playwright.config.ts).

## Accessibility audit (WCAG 2.2 AA, checked Dec 2026)

Measured on Dec 2, 2026 against the production build (`pnpm build`, `pnpm start`) across all three Playwright projects (`mobile` Pixel 7 Chromium, `iphone` iPhone 15 WebKit, `desktop` Desktop Chrome) using `@axe-core/playwright` (`axe-core` 4.14.0) with tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`.

| Check                                                       | Mobile (Pixel 7) | iPhone 15 (WebKit) | Desktop (Chrome) |
| ----------------------------------------------------------- | ---------------- | ------------------ | ---------------- |
| `/` (Landing)                                               | 0 violations     | 0 violations       | 0 violations     |
| `/sign-in` (Sign in)                                        | 0 violations     | 0 violations       | 0 violations     |
| `/home` (Home)                                              | 0 violations     | 0 violations       | 0 violations     |
| `/check` (Symptom check)                                    | 0 violations     | 0 violations       | 0 violations     |
| `/check/urgent?flags=poisoning` (Emergency)                 | 0 violations     | 0 violations       | 0 violations     |
| `/recovery` (Recovery plan)                                 | 0 violations     | 0 violations       | 0 violations     |
| `/records` (Health records)                                 | 0 violations     | 0 violations       | 0 violations     |
| `/records/breaths` (Sleeping breaths)                       | 0 violations     | 0 violations       | 0 violations     |
| `/journal` (Health journal)                                 | 0 violations     | 0 violations       | 0 violations     |
| `/settings` (Settings)                                      | 0 violations     | 0 violations       | 0 violations     |
| `/safety` (Safety explainer)                                | 0 violations     | 0 violations       | 0 violations     |
| `/privacy` (Privacy notice)                                 | 0 violations     | 0 violations       | 0 violations     |
| `/summary/<petId>` (Vet summary)                            | 0 violations     | 0 violations       | 0 violations     |
| Emergency mode check (hidden avatar, no canvas, vet action) | Pass             | Pass               | Pass             |

Total: **42/42 tests passed** (`0` critical, `0` serious, `0` moderate, `0` minor WCAG 2.2 AA violations; `0` console or page errors). The initial audit caught WCAG 2.5.3 (`label-content-name-mismatch`) on wordmark links, recovery timeline stop links, and linked `Row` items; all three were fixed and re-verified at 0 violations.

## Load performance (checked Dec 2026)

Measured on Dec 1, 2026 against `https://www.pawgaling.app/`.

### Pages (PageSpeed Insights, mobile tab, median of 3 runs)

| Page       | Performance | LCP   | TBT       | CLS | Total transfer size |
| ---------- | ----------- | ----- | --------- | --- | ------------------- |
| `/`        | 100         | 0.9 s | 60 ms     | 0   | 5,247 KiB           |
| `/sign-in` | 61          | 0.9 s | 22,910 ms | 0   | 4,679 KiB           |

### Rive files (Demo Home on Slow 4G)

| File      | Visit             | Size (transferred / decoded) | Slow 4G download time | Time until Rive pet shows |
| --------- | ----------------- | ---------------------------- | --------------------- | ------------------------- |
| `dog.riv` | First (cache off) | 3.04 MiB / 10.72 MiB         | 27.85 s               | 28.90 s                   |
| `dog.riv` | Second (cache on) | 86 B (304 revalidation)      | 1.25 s                | 4.44 s                    |
| `cat.riv` | First (cache off) | 2.42 MiB / 8.06 MiB          | 24.33 s               | 25.37 s                   |
| `cat.riv` | Second (cache on) | 80 B (304 revalidation)      | 1.22 s                | 5.39 s                    |

Measured at `390x844` under CDP Slow 4G (`180,000 B/s` down, `84,375 B/s` up, `150 ms` RTT): total Demo Home transfer size was `4,777,918 B` (`4.56 MiB`) on first visit with `dog.riv` vs `28,902 B` (`28.2 KiB`) on second visit, and `4,127,321 B` (`3.94 MiB`) on first visit with `cat.riv` vs `26,456 B` (`25.8 KiB`) on second visit.

## Troubleshooting

- **`pnpm typecheck` fails with "Cannot find module .../src/app/page.js"** (or another page) after a page was moved or deleted: the dev server's generated route types are stale. Delete `.next/dev/types` and run it again. `next dev` regenerates them.
