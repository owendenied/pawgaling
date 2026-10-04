# AI pipelines

The Gemini features, the shape each one must return, and how mock mode works. Prompts, models and evaluation results get added here as each pipeline is built.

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
- **The record scan never reads personal details:** no names, addresses or clinic details.

## After the AI answers

The UI never sees raw output. Each result is finalized first: validated, checked against the red-flag rules, filtered for medication wording, then saved. The finalized shapes are `checkResultSchema` ([`src/lib/types/check.ts`](../src/lib/types/check.ts)) and `checkInResultSchema` ([`src/lib/types/recovery.ts`](../src/lib/types/recovery.ts)):

| Field                    | Meaning                                                   |
| ------------------------ | --------------------------------------------------------- |
| `urgency`                | The urgency shown to the owner, after the red-flag rules  |
| `redFlagMatches`         | Vet-reviewed rules that matched, with the message to show |
| `ai`                     | The AI output after the safety checks                     |
| `model`, `promptVersion` | Which model and prompt answered                           |

The schemas themselves enforce the red-flag override: any match means `go_now`, and `ai` may only be null when a rule matched before the AI was called (no call is made then).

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
