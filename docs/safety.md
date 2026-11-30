# Safety

Pawgaling is a companion to veterinary care, not a replacement for it. These rules override everything else in the app, and the code is built so they can't be skipped by accident.

## The rules

1. **There is no "no vet needed" result.** The lowest urgency is "Monitor at home and check in tomorrow", always with "See a vet if…" signs.
2. **No medication, doses or treatments.** No schema has a field for them, prompts forbid them, and results are filtered for them. The app only records medicine exactly as the owner's vet prescribed it.
3. **Red flags override the AI.** Rule-based checks run before the AI call and again after it. Any match means "Go to a vet now", whatever the AI said.
4. **No AI result reaches the screen unprocessed.** Every result goes through the one finalize step (below).
5. **Every AI result shows the disclaimer**, in English and Filipino, built into the result card ([`disclaimers.ts`](../src/lib/safety/disclaimers.ts)): the footer of a check's result card and of a check-in's result card alike.
6. **The avatar never delivers medical results.** Results are written in the app's neutral voice.
7. **Emergency mode is calm and still:** no avatar, motion or sound, and one clear action, "Go to a vet now", plus a vet summary: the check's own, or the pet's when nothing could be saved (the demo, or a save that failed).

A result's main action follows its urgency. "See a vet within 24–48 hours" leads with "Make a vet summary", because the next step is the vet; "Monitor at home" leads with a recovery plan. A pet that already has a plan gets a link to it instead of a second one. 8. **Bites:** if a person was bitten, the result also points them to an Animal Bite Treatment Center.

## Red-flag rules

Red flags are signs that always mean "Go to a vet now": trouble breathing, collapse, a seizure, bleeding that won't stop, possible poisoning, a serious injury, a swollen belly with retching (dogs), straining to pee with nothing coming out (cats), heatstroke. They live in the `red_flag_rules` table (see [database.md](database.md#red_flag_rules)), never in code.

Each rule has:

- **A yes/no question**, asked as the first step of every symptom check: "Is any of this happening right now?" Any ticked sign goes straight to emergency mode, before the owner films anything.
- **Keywords** in English, Filipino and Taglish, matched in the owner's description (and, after the AI, in its answer and the voice note's transcript).
- **A message** for the emergency screen.

How matching works ([`red-flags.ts`](../src/lib/safety/red-flags.ts)):

- Text is compared in lowercase without accents or punctuation, and keywords must appear as whole words: "chocolate" matches "kumain ng chocolate" but not "chocolates".
- A keyword right after a negation within three words doesn't count: "hindi siya hirap huminga" and "no chocolate in the house" don't match. Further back still matches, to stay on the safe side.
- Rules can be for dogs, cats or both.

When a rule matches the owner's answers or description, the check is finalized as `go_now` and **no AI call is made**. If saving that result fails, the owner still sees emergency mode: the result page runs the same rules on any unfinished check. When nothing is saved (the demo, or a failed save), the flow opens `/check/urgent` with the ticked signs' codes. That screen shows emergency mode for any code it's given, even one it can't match to a rule (then without a reason box); opened with no code at all, it starts a new check instead. While that screen loads, the flow shows only "One moment" and "Getting the next steps ready…": no pet, no steps, no tips, in the symptom check and the recovery check-in alike.

### Changing a rule

Rules are safety data, written by the team from published veterinary references, never code. The project has no veterinary review: `vet_reviewed` stays false, nothing in the app relies on it, and nothing in the app or these docs says a vet reviewed a rule. To add or change one:

1. Write a new migration that inserts or updates the row, leaving `vet_reviewed` false.
2. Cite the published source for the sign, its keywords and its message in [Sources](#sources) below.
3. Tell the team.

Never edit rules in the dashboard: every change goes through a migration, so it's reviewed and recorded.

## Breed risks

Some breeds are prone to particular problems: flat-faced dogs and cats breathe less easily, long-backed dogs are prone to disc problems, large dogs to joint problems. The `breed_risks` table (see [database.md](database.md#breed_risks)) lists these, and the triage prompt gets the ones for the pet's breed, so it knows which signs matter more. The prompt may never name a condition from them, or lower the urgency because of them.

- Matching ignores case, spaces and punctuation, and knows other spellings ("shitzu", "GSD").
- **Mixed breeds, Aspin and Puspin included, get none:** a mix's risks can't be read from a breed name.
- They are safety data, changed the same way as a red-flag rule (above): a migration, with its published source cited in [Sources](#sources).

## The finalize step

[`finalizeCheck`](../src/lib/safety/finalize.ts) is the only code that saves a symptom check's result. Owners can't update checks at all (see [database.md](database.md#symptom_checks)), so it saves with the secret key, and only a check that is still being analyzed.

When a rule matched the owner's answers or description, no AI call is made: the result is `go_now` with the rule's message. Otherwise the AI's answer goes through every step, in this order:

1. **Validate.** The answer is parsed with the triage schema again, even when it came from the cache or a fixture.
2. **Red flags again.** The rules run on everything the AI wrote (summary, reasoning, video moments, the red flags it noticed) and on the voice note's transcript and summary, before anything is removed. The pre-AI check can't hear a voice note, so this is where "kumain ng chocolate" in a voice note is caught. "See a vet if…" signs are left out: they name emergencies that haven't happened. Any match, or any red flag the AI noticed itself, means `go_now`, whatever urgency the AI chose.
3. **Medication filter.** See below.
4. **Disclaimer.** The bilingual disclaimer is attached, word for word.
5. **Check the whole result** against `checkResultSchema`, which itself refuses a red-flag match that isn't `go_now`, and a result with no AI answer unless a rule matched first.
6. **Save, then show.** The result page reads only the saved result. The model's raw answer is kept in `ai_cache` (see [pipelines.md](pipelines.md#models-and-quota)).

The saved `ai` keeps the AI's own urgency; the top-level `urgency` is the one shown.

### Medication filter

[`medication-filter.ts`](../src/lib/safety/medication-filter.ts) removes every sentence the AI wrote that has:

- **Medicine, dose or treatment wording,** in English and Filipino: doses ("250 mg", "5 ml"), "dose", "medicine", "gamot", "tablet", "syrup", medicine types (antibiotics, painkillers, dewormers) and common names (paracetamol, ibuprofen, amoxicillin and more), and first aid only a vet should direct ("induce vomiting", "hydrogen peroxide").
- **"No vet needed" wording,** such as "no need to see a vet", "a vet visit isn't needed" or "hindi na kailangan ng vet".

It errs on the safe side: a sentence that only mentions a medicine goes too. A field left empty gets a neutral sentence ("Part of this answer was left out because it gave care advice only a vet should give."), and an empty "See a vet if…" list gets "Your pet seems worse, or you're worried", so there is always one. The voice note's transcript is the owner's own words and is kept as spoken; the red-flag rules still read it.

### Check-ins and escalation

A recovery check-in's follow-up comparison goes through the same steps, in [`finalizeCheckIn`](../src/lib/safety/finalize.ts): validate, red flags again (on what the AI wrote and the owner's notes), the medication filter, the disclaimer, then save. The result also sets the plan's urgency, which owners can't change themselves:

- **Any red flag,** a matched rule or one the AI noticed itself, means `go_now`.
- **Worse means escalate.** When the AI or the owner says it's worse, or one of the plan's "See a vet if…" signs appeared, the urgency goes at least one level above the plan's: from "Monitor" to "See a vet within 24–48 hours", and from that to "Go to a vet now".
- **Better can bring it down:** the AI's re-assessed urgency stands, so a plan comes down as the pet heals. It never goes below "Monitor at home", which still lists when to see a vet.
- **Urgent signs at a check-in** are saved as an urgent symptom check (no AI), and any "Go to a vet now" check during a recovery raises the active plan to `go_now` too. A red flag in the owner's notes finalizes the check-in as `go_now` without the AI, like a symptom check's description.

### Recovery recaps

The recap on the "Galing!" card is AI-written too, so it goes through [`finalizeRecap`](../src/lib/safety/finalize.ts): validate, the medication filter, the disclaimer, then save. Only the server writes it. The prompt never sees medicine names, and the card shows the disclaimer under the story.

## Sources

The published references each red-flag rule and breed risk is based on. Add a row with every migration that adds or changes one.

| Rows                                  | Added        | Source                                                          |
| ------------------------------------- | ------------ | --------------------------------------------------------------- |
| The 9 starter red-flag rules          | Oct 29, 2026 | Not cited yet: written by the team from common emergency signs  |
| The 17 starter breed risks, 13 breeds | Oct 29, 2026 | Not cited yet: written by the team from well-known breed traits |
