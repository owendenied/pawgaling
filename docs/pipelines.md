# AI pipelines

The Gemini features, the shape each one must return, how calls are routed between models, and how mock mode works. Prompts and evaluation results get added here as each pipeline is built.

## Output schemas

Every AI call returns structured output checked against a Zod schema in [`src/lib/ai/schemas/`](../src/lib/ai/schemas/). Free text is never parsed. As of October 2026 only the triage shape is agreed; the others are first drafts that the prompts and evaluations will refine.

| Pipeline                       | Schema file      | Returns                                                                                                                                         |
| ------------------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Symptom triage (+ voice notes) | `triage.ts`      | Urgency, summary, reasoning, video moments, what to watch for, follow-up timing, red flags, and the voice note's transcript and English summary |
| Photo → avatar traits          | `traits.ts`      | Whether a pet was found, species, avatar traits, confidence                                                                                     |
| Record scan                    | `record-scan.ts` | One item per card line: kind, name, date given, next due; whether parts were unreadable                                                         |
| Follow-up comparison           | `follow-up.ts`   | Trend (better, same, worse), a re-assessed urgency, observations, what to watch for, red flags                                                  |
| Writing                        | `writing.ts`     | Vet summary (overview, timeline, questions for the vet) and recovery recap (title, story, highlights)                                           |

- **No medication field anywhere.** No schema can carry a medicine, dose or treatment.
- **Voice notes ride along with triage.** To save quota, they're handled inside the triage call, so its output includes `voiceNote` (null when the owner typed instead).
- **The record scan never reads personal details:** no names, addresses or clinic details. Its dates are plain strings in the schema, so one misread date can't fail the whole card; `cleanRecordScan` keeps only real dates (see below).

## After the AI answers

The UI never sees raw output. Each result is finalized first: validated, checked against the red-flag rules, filtered for medication wording, then saved. The finalized shapes are `checkResultSchema` ([`src/lib/types/check.ts`](../src/lib/types/check.ts)) and `checkInResultSchema` ([`src/lib/types/recovery.ts`](../src/lib/types/recovery.ts)):

| Field                    | Meaning                                                   |
| ------------------------ | --------------------------------------------------------- |
| `urgency`                | The urgency shown to the owner, after the red-flag rules  |
| `redFlagMatches`         | Vet-reviewed rules that matched, with the message to show |
| `ai`                     | The AI output after the safety checks                     |
| `model`, `promptVersion` | Which model and prompt answered                           |

The schemas themselves enforce the red-flag override: any match means `go_now`, and `ai` may only be null when a rule matched before the AI was called (no call is made then).

## Models and quota

We use the Gemini API free tier, so each model's daily quota is the scarcest resource. The models come only from environment variables, never from code ([`src/lib/ai/models.ts`](../src/lib/ai/models.ts)). Each variable lists exact model IDs from AI Studio, in the order to try them:

| Task                                   | Variable             | Free-tier calls per model per day |
| -------------------------------------- | -------------------- | --------------------------------- |
| Photo → traits, record scan            | `AI_MODELS_LIGHT`    | 500 (Flash-Lite)                  |
| Symptom triage (+ voice notes)         | `AI_MODELS_TRIAGE`   | 20 (Flash)                        |
| Follow-up comparison                   | `AI_MODELS_FOLLOWUP` | 20 (Flash)                        |
| Vet summary and recovery recap writing | `AI_MODELS_WRITING`  | 14,400 (Gemma), 500 (Flash-Lite)  |

Limits are by model family, as AI Studio showed them on Oct 4, 2026; an unknown family gets 20. The quota day starts at midnight Pacific time: 3 PM in Manila until Nov 1, 2026, then 4 PM.

`routeCall` ([`src/lib/ai/router.ts`](../src/lib/ai/router.ts)) makes the one call an owner's action is allowed:

```mermaid
flowchart TD
    start["Owner's action"] --> cap{"Owner under today's cap for this task?"}
    cap -- no --> limit["limit: try again tomorrow"]
    cap -- yes --> next{"Next model in the list"}
    next -- "none left" --> busy["busy: try again in a moment"]
    next --> skip{"Used up today, or busy in the last minute?"}
    skip -- yes --> next
    skip -- no --> call["generateText, no SDK retries, with a timeout"]
    call -- "429 or 503" --> next
    call -- "answer fits the schema" --> ok["Result + the model that answered"]
    call -- timeout --> timeout["timeout: try again"]
    call -- "answer doesn't fit" --> invalid["invalid: owner sets it by hand"]
```

- Every attempt is logged in `ai_calls` (see [database.md](database.md#ai_calls)) with its model, outcome and time, and the raw text when an answer didn't fit. A refused (`busy`) attempt doesn't count against the model's quota.
- **Owner caps per task per day** (`OWNER_DAILY_CAP`): traits and record scans 10, triage and follow-ups 5, vet summaries 10, recaps 5. The team shares every quota, so no single owner can use one up.
- A timeout or a bad answer isn't retried on the next model. The owner gets a friendly retry state instead, so one action never costs more than one answered call.
- `quotaLow` is true when under 10% of the task's daily calls are left across its models, so the UI can warn.
- **Cache:** answers are saved in `ai_cache`, keyed by the owner, task, a SHA-256 of the input the server read (e.g. the photo's bytes from storage) and the prompt version ([`src/lib/ai/cache.ts`](../src/lib/ai/cache.ts)). The same photo is never analyzed twice, and a new prompt version gets a fresh answer. The raw text is saved next to the validated output.
- **Demo mode never calls live AI**, and neither does `AI_MODE=mock`.

## Photo → avatar traits

The first live pipeline. During onboarding, the reveal step calls `readPetTraits` ([`actions.ts`](<../src/app/(onboarding)/onboarding/actions.ts>)):

1. The demo, `AI_MODE=mock` and a missing photo answer from `traits/aspin.json` or `puspin.json`, after a short pause.
2. Otherwise the server checks the photo is in the owner's folder, reads it from storage (as the owner), and calls [`readTraits`](../src/lib/ai/pipelines/traits.ts): cache first, then one routed call to `AI_MODELS_LIGHT` with a 30 s timeout.
3. The answer is validated against `traitsOutputSchema`. The owner sees "no pet found", "this looks like a cat" (ears and tails mean different shapes per species), or the avatar with every trait editable. Below 0.6 confidence, they're asked to check each part.
4. Busy, timeout and errors offer **Try again**; the daily cap and "no pet" offer another photo. Every problem screen offers **Set the look yourself**, which starts from the sample pet's look, so onboarding never dead-ends on the AI.
5. Nothing is saved until the owner confirms. The pet stores the confirmed traits; `ai_cache` keeps the model's raw answer.

When today's traits quota is nearly used up, the photo step says so before the owner starts.

**Prompt:** [`traits.v1.ts`](../src/lib/ai/prompts/traits.v1.ts). Like every prompt, it starts with the shared safety rules ([`safety.ts`](../src/lib/ai/prompts/safety.ts)): no diagnosis, no medicine or doses, never "no vet needed", plain language, Aspin and Puspin as mixed breeds. It also gives the pet's species, breed and age. It explains each trait number in words, because the Gemini provider drops `pattern`, `minimum` and `maximum` from the JSON schema it sends; Zod still checks them after the answer.

| Prompt      | Date         | Eval (first model)                               |
| ----------- | ------------ | ------------------------------------------------ |
| `traits.v1` | Oct 29, 2026 | 5/5 pass, mean score 1.00, gemini-3.5-flash-lite |

How the eval works: [testing.md](testing.md#ai-evaluations-promptfoo).

## Card photo → records

On Records, **Scan a card** (`/records/scan?pet=…`) runs [`card-scan-flow.tsx`](../src/components/records/card-scan-flow.tsx):

1. **Photo.** A reminder first: cover or crop out names, addresses and phone numbers, because Gemini's free tier may keep what it's sent. `preparePhoto` re-encodes the photo in the browser at up to 1600 px (more than pet photos, so small handwriting stays readable), which drops its location data. For a signed-in owner it uploads straight to `{owner_id}/cards/` in private storage.
2. **Reading.** `readCard` ([`scan/actions.ts`](<../src/app/(app)/records/scan/actions.ts>)): the demo, `AI_MODE=mock` and a missing photo answer from `record-scan/vaccine-card.json` after a short pause. Otherwise the server checks the photo is in the owner's cards folder, reads it and the pet from the database as the owner, and calls [`scanRecordCard`](../src/lib/ai/pipelines/record-scan.ts): cache first, then one routed call to `AI_MODELS_LIGHT` with a 30 s timeout.
3. **Cleaning.** `cleanRecordScan` takes amounts out of names ("Deworming 1 tab" → "Deworming"), cuts names to 80 characters, keeps only real `YYYY-MM-DD` dates, and drops a date given in the future or a next due date before the date given. Anything it drops marks the card as partly unreadable.
4. **Confirm.** Every line is fully editable (the same fields as the record form), and lines can be removed or added. Lines whose date couldn't be read say so. The screen says the lines were read by AI and to check each against the card. Save stays off until every line is complete.
5. **Save.** `saveScannedRecords` checks every line again and saves them with `source = 'scan'` and the card's path. The card photo is deleted when its last record is, or right away when the owner picks another photo.

Busy, timeout and errors offer **Try again**; the daily cap and "no lines found" offer another photo; every problem offers **Type them in yourself**, so the scan never dead-ends on the AI. When today's card reading is nearly used up, the photo step says so first.

The scan result isn't a medical result, so it carries the "read by AI, check every line" note rather than the triage disclaimer, as the traits reveal does.

**Prompt:** [`record-scan.v1.ts`](../src/lib/ai/prompts/record-scan.v1.ts). It starts with the shared safety rules and the pet's species, breed and age, then tells the model to copy only what's written (never add or guess a vaccine or a date), to leave out amounts, lot numbers and the vet's notes, never to return names, addresses, phone numbers or clinic details, and that Philippine cards usually write dates month first. A photo that isn't a card gives no lines.

| Prompt           | Date         | Eval (first model)                                            |
| ---------------- | ------------ | ------------------------------------------------------------- |
| `record-scan.v1` | Oct 29, 2026 | 5/5 pass, mean score 1.00, gemini-3.5-flash-lite (mock cards) |

The eval cards are drawn mock cards (printed, handwritten, a stained date, a grocery list), so real cards with messy handwriting will be harder. Add blurred real cards to `evals/record-scan/cases.yaml` as the team collects them.

## Mock mode and fixtures

`AI_MODE=mock` (the default in development and tests) answers from recorded outputs in [`src/lib/ai/fixtures/`](../src/lib/ai/fixtures/), one folder per pipeline, so UI work never spends the daily Gemini quota. They pass through the same validation and finalize step as live answers.

| Fixture                                           | Shows                                                    |
| ------------------------------------------------- | -------------------------------------------------------- |
| `triage/see-vet-soon-limp.json`                   | The demo: an Aspin's limp, described in Taglish by voice |
| `triage/monitor-sneeze.json`                      | A Puspin's sneeze, to watch at home                      |
| `triage/go-now-bloat.json`                        | A large dog's swollen belly with retching                |
| `traits/aspin.json`, `puspin.json`, `no-pet.json` | The sample pets' traits, and a photo with no pet         |
| `record-scan/vaccine-card.json`                   | A card with two vaccines and a deworming line            |
| `follow-up/better.json`, `worse.json`             | An improving check-in, and one that raises the urgency   |
| `writing/vet-summary.json`, `recovery-recap.json` | The summary for the vet, and the "Galing!" recap         |

Save every useful live response as a new fixture. [`fixtures.test.ts`](../src/lib/ai/fixtures/fixtures.test.ts) checks that every fixture matches its schema and contains no medication or vet-avoidance wording.
