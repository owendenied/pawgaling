# Database

Pawgaling stores its data in Supabase: Postgres with row-level security (RLS), Auth and Storage. Every schema change is a migration in [`supabase/migrations/`](../supabase/migrations/). Never change the hosted schema by hand.

Schema v1 (October 2026) holds consents, pets, health records and reminders. The AI usage log and cache followed with the live AI pipelines. Symptom checks came with the symptom check, and recovery plans, check-ins, medicines and dose logs with the recovery loop. Each table arrived with the feature that writes it.

## Entity relationship diagram

```mermaid
erDiagram
    AUTH_USERS ||--o{ CONSENTS : "agrees to"
    AUTH_USERS ||--o{ PETS : owns
    PETS ||--o{ HEALTH_RECORDS : has
    PETS ||--o{ REMINDERS : has
    PETS ||--o{ SYMPTOM_CHECKS : has
    SYMPTOM_CHECKS ||--o{ CHECK_MEDIA : has
    PETS ||--o{ RECOVERY_PLANS : has
    SYMPTOM_CHECKS |o--o{ RECOVERY_PLANS : starts
    RECOVERY_PLANS ||--o{ CHECK_INS : schedules
    CHECK_INS ||--o{ CHECK_IN_MEDIA : has
    RECOVERY_PLANS ||--o{ MEDICATIONS : lists
    MEDICATIONS ||--o{ DOSE_LOGS : "given as"
    CHECK_INS |o--o{ REMINDERS : "reminds about"
    MEDICATIONS |o--o{ REMINDERS : "reminds about"
    AUTH_USERS |o--o{ AI_CALLS : "made"
    AUTH_USERS ||--o{ AI_CACHE : "owns"
    HEALTH_RECORDS |o--o{ REMINDERS : "reminds about"
    AUTH_USERS ||--o{ PUSH_SUBSCRIPTIONS : "gets push at"
    PETS ||--o| VET_SUMMARIES : "is summed up in"
    PETS ||--o{ SUMMARY_LINKS : "is shared through"
    PETS ||--o{ PET_MEASUREMENTS : "is measured in"
    PETS ||--o{ PET_QUESTIONS : "is asked about in"
    SYMPTOM_CHECKS |o--o{ PET_QUESTIONS : "asked from"
    RECOVERY_PLANS |o--o{ PET_QUESTIONS : "asked from"

    AUTH_USERS {
        uuid id PK
        text email
    }
    CONSENTS {
        uuid id PK
        uuid owner_id FK
        text version
        timestamptz accepted_at
    }
    PETS {
        uuid id PK
        uuid owner_id FK
        text name
        species species
        text breed
        boolean is_mixed_breed
        date birth_date
        pet_sex sex
        numeric weight_kg
        text photo_path
        jsonb traits
        timestamptz created_at
        timestamptz updated_at
    }
    HEALTH_RECORDS {
        uuid id PK
        uuid owner_id FK
        uuid pet_id FK
        record_kind kind
        text name
        date given_on
        date next_due_on
        record_source source
        text source_image_path
        timestamptz created_at
        timestamptz updated_at
    }
    REMINDERS {
        uuid id PK
        uuid owner_id FK
        uuid pet_id FK
        uuid health_record_id FK
        reminder_kind kind
        text title
        timestamptz due_at
        reminder_channel_array channels
        timestamptz sent_at
        timestamptz created_at
        timestamptz updated_at
    }
    SYMPTOM_CHECKS {
        uuid id PK
        uuid owner_id FK
        uuid pet_id FK
        text description
        body_region body_region
        boolean person_bitten
        jsonb answers
        check_status status
        urgency urgency
        jsonb result
        timestamptz finalized_at
        timestamptz created_at
        timestamptz updated_at
    }
    CHECK_MEDIA {
        uuid id PK
        uuid owner_id FK
        uuid check_id FK
        media_kind kind
        text path
        numeric duration_seconds
        timestamptz created_at
    }
    BREED_RISKS {
        uuid id PK
        species species
        text breed
        text_array aliases
        text risk
        text note
        boolean vet_reviewed
        text reviewed_by
        date reviewed_on
        boolean active
        smallint sort_order
    }
    RECOVERY_PLANS {
        uuid id PK
        uuid owner_id FK
        uuid pet_id FK
        uuid source_check_id FK
        text title
        recovery_status status
        urgency urgency
        text_array watch_for
        date started_on
        date ended_on
    }
    CHECK_INS {
        uuid id PK
        uuid owner_id FK
        uuid plan_id FK
        timestamptz due_at
        timestamptz completed_at
        jsonb answers
        urgency urgency
        jsonb result
    }
    CHECK_IN_MEDIA {
        uuid id PK
        uuid owner_id FK
        uuid check_in_id FK
        media_kind kind
        text path
    }
    MEDICATIONS {
        uuid id PK
        uuid owner_id FK
        uuid plan_id FK
        text name
        text instructions
        text_array dose_times
        date start_on
        date end_on
    }
    DOSE_LOGS {
        uuid id PK
        uuid owner_id FK
        uuid medication_id FK
        timestamptz scheduled_for
        timestamptz given_at
    }
    PET_MEASUREMENTS {
        uuid id PK
        uuid owner_id FK
        uuid pet_id FK
        measurement_kind kind
        numeric value
        measurement_method method
        breath_context context
        timestamptz measured_at
        date measured_on
    }
    MEASUREMENT_RULES {
        uuid id PK
        text code
        measurement_kind kind
        species species
        breath_context context
        numeric above
        text source
        boolean vet_reviewed
    }
    RED_FLAG_RULES {
        uuid id PK
        text code
        species species
        text question
        text_array keywords
        text message
        boolean vet_reviewed
        text reviewed_by
        date reviewed_on
        boolean active
        smallint sort_order
    }
    AI_CALLS {
        bigint id PK
        uuid owner_id FK
        ai_task task
        text model
        ai_call_outcome outcome
        integer duration_ms
        text raw_output
        timestamptz created_at
    }
    AI_CACHE {
        bigint id PK
        uuid owner_id FK
        ai_task task
        text input_hash
        text prompt_version
        text model
        text raw_output
        jsonb output
        timestamptz created_at
    }
    PUSH_SUBSCRIPTIONS {
        uuid id PK
        uuid owner_id FK
        text endpoint
        text p256dh
        text auth
        timestamptz created_at
    }
    VET_SUMMARIES {
        uuid id PK
        uuid owner_id FK
        uuid pet_id FK
        jsonb written
        text model
        text prompt_version
        timestamptz edited_at
        timestamptz created_at
        timestamptz updated_at
    }
    SUMMARY_LINKS {
        uuid id PK
        uuid owner_id FK
        uuid pet_id FK
        text token_hash
        jsonb content
        timestamptz created_at
        timestamptz expires_at
        timestamptz revoked_at
    }
    PET_QUESTIONS {
        uuid id PK
        uuid owner_id FK
        uuid pet_id FK
        uuid check_id FK
        uuid plan_id FK
        text question
        answer_kind kind
        jsonb answer
        text raw_output
        boolean for_vet
        timestamptz created_at
    }
```

`auth.users` belongs to Supabase Auth. Pawgaling only references it; it never stores passwords or copies the email address.

## How owners are kept apart

- **Every table has an `owner_id`** that defaults to the signed-in owner (`auth.uid()`) and is deleted with the account (`on delete cascade`).
- **RLS is on for every table.** Each policy allows a row only when `owner_id` is the signed-in owner. Policies use `(select auth.uid())` so Postgres checks it once per query, not once per row.
- **Child rows can't point at someone else's pet.** `health_records` and `reminders` reference `pets (owner_id, id)` together, so the pet must belong to the same owner as the row. In the same way, a reminder's `health_record_id` references `health_records (owner_id, id)`.
- **Visitors who aren't signed in (`anon`) get no table access at all**, not even an empty result through a policy.
- **Consents can't be edited or back-dated.** Owners may insert a row and choose only its `version`; `owner_id` and `accepted_at` always come from the database.
- **The AI tables are the server's, not the owners'.** `ai_calls` and `ai_cache` have RLS on with no policies, and owners have no grants. Only the server reads and writes them, with the secret key ([`src/lib/supabase/admin.ts`](../src/lib/supabase/admin.ts)). An owner who could write to `ai_calls` could reset their own daily cap. The Security Advisor lists them as "RLS enabled, no policy" (info), which is intended.
- **Summary links are made by the server, not owners.** A link freezes a vet summary built from the owner's own rows. Owners can read their links, revoke them permanently (`revoked_at` is the only column they can change, and cannot be cleared once set) and delete them, but can't add one, so a shared summary can't carry made-up checks or results. Anyone with the link reads it through the server, never the database.
- **Vet summary AI attribution and reminder delivery state are server-only.** Owners can edit their own `vet_summaries.written` and `edited_at` fields, while `model` and `prompt_version` are written only by the server. Similarly, owners can only update unsent reminders and cannot modify `sent_at`. Storage path columns also enforce length and safe-character `CHECK` constraints (rejecting `..`, backslashes, newlines, `?` and `#`), and JSONB columns enforce byte-size caps.
- **Answers to questions are written by the server, not owners.** Every answer goes through the safety steps first ([safety.md](safety.md#questions-about-a-pet)), so owners have no insert grant and can update only `for_vet`. They can't select `raw_output`, the model's unfiltered words: only the finalized answer reaches them.
- `tests/db/rls.test.ts` proves all of this against the real project (see [testing.md](testing.md#database-tests)).

## Data dictionary

Dates are `date` (no time). Times are `timestamptz`, stored in UTC and shown in Manila time by the app. The app's Zod schemas in [`src/lib/types/`](../src/lib/types/) match these tables.

### Enums

| Enum                 | Values                                                                       |
| -------------------- | ---------------------------------------------------------------------------- |
| `species`            | `dog`, `cat`                                                                 |
| `pet_sex`            | `male`, `female`, `unknown`                                                  |
| `record_kind`        | `vaccine`, `deworming`, `vet_visit`                                          |
| `record_source`      | `manual`, `scan`                                                             |
| `reminder_kind`      | `vaccine`, `deworming`, `wellness_visit`, `check_in`, `medication`           |
| `reminder_channel`   | `email`, `push`                                                              |
| `body_region`        | the 12 avatar regions, `head` … `tail` (see `src/lib/types/body-regions.ts`) |
| `urgency`            | `go_now`, `see_vet_soon`, `monitor`                                          |
| `check_status`       | `analyzing`, `done`, `failed`                                                |
| `media_kind`         | `video`, `photo`, `voice_note`                                               |
| `recovery_status`    | `active`, `recovered`, `stopped`                                             |
| `measurement_kind`   | `energy_level`, `appetite_level`, `breaths_per_min`                          |
| `measurement_method` | `daily_check`, `tap`                                                         |
| `breath_context`     | `asleep`, `resting`, `awake`                                                 |
| `answer_kind`        | `answer`, `medicine`, `emergency`                                            |

### `consents`

One row each time an owner agrees to a version of the consent screen. A new version of the wording means owners are asked again.

| Column        | Type        | Rules                                 | Meaning                                  |
| ------------- | ----------- | ------------------------------------- | ---------------------------------------- |
| `id`          | uuid        | PK                                    |                                          |
| `owner_id`    | uuid        | FK `auth.users`, default `auth.uid()` | The owner who agreed                     |
| `version`     | text        | 1–40 characters                       | Which consent wording, e.g. `2026-12-02` |
| `accepted_at` | timestamptz | default `now()`; owners can't set it  | When they agreed                         |

Owners can read and insert; no one but the database edits or deletes a consent.

### `pets`

| Column           | Type         | Rules                                    | Meaning                                                            |
| ---------------- | ------------ | ---------------------------------------- | ------------------------------------------------------------------ |
| `id`             | uuid         | PK                                       |                                                                    |
| `owner_id`       | uuid         | FK `auth.users`, default `auth.uid()`    |                                                                    |
| `name`           | text         | 1–40 characters                          |                                                                    |
| `species`        | `species`    |                                          | Dog or cat                                                         |
| `breed`          | text         | 1–60 characters                          | As the owner names it, e.g. "Aspin" or "Shih Tzu"                  |
| `is_mixed_breed` | boolean      |                                          | Aspins, Puspins and mixes: no breed-specific risks assumed         |
| `birth_date`     | date         |                                          | An estimate is fine                                                |
| `sex`            | `pet_sex`    | default `unknown`                        |                                                                    |
| `weight_kg`      | numeric(5,2) | over 0, at most 150; optional            |                                                                    |
| `photo_path`     | text         | must start with the owner's id; optional | The photo in the `pet-media` bucket                                |
| `traits`         | jsonb        | an object with all six avatar trait keys | `coatPrimary`, `coatSecondary`, `pattern`, `ears`, `tail`, `build` |
| `created_at`     | timestamptz  | default `now()`                          |                                                                    |
| `updated_at`     | timestamptz  | set by a trigger on every update         |                                                                    |

`traits` is JSON rather than columns because the trait set is expected to grow; the app validates it with `avatarTraitsSchema`. `unique (owner_id, id)` is the target of the child tables' foreign keys.

### `health_records`

One line from a vaccine or deworming card, or a vet visit.

| Column              | Type            | Rules                                    | Meaning                                                                                                                                        |
| ------------------- | --------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                | uuid            | PK                                       |                                                                                                                                                |
| `owner_id`          | uuid            | FK `auth.users`, default `auth.uid()`    |                                                                                                                                                |
| `pet_id`            | uuid            | FK `pets (owner_id, id)` with `owner_id` |                                                                                                                                                |
| `kind`              | `record_kind`   |                                          |                                                                                                                                                |
| `name`              | text            | 1–80 characters                          | e.g. "Anti-rabies"                                                                                                                             |
| `given_on`          | date            |                                          |                                                                                                                                                |
| `next_due_on`       | date            | on or after `given_on`; optional         |                                                                                                                                                |
| `source`            | `record_source` | default `manual`                         | `scan` when read from a card and confirmed                                                                                                     |
| `source_image_path` | text            | must start with the owner's id; optional | The scanned card, in `{owner_id}/cards/` in the `pet-media` bucket; one card can serve several records, and it's deleted with the last of them |
| `created_at`        | timestamptz     | default `now()`                          |                                                                                                                                                |
| `updated_at`        | timestamptz     | set by a trigger on every update         |                                                                                                                                                |

### `reminders`

| Column             | Type                 | Rules                                                                                 | Meaning                                                                                          |
| ------------------ | -------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `id`               | uuid                 | PK                                                                                    |                                                                                                  |
| `owner_id`         | uuid                 | FK `auth.users`, default `auth.uid()`                                                 |                                                                                                  |
| `pet_id`           | uuid                 | FK `pets (owner_id, id)` with `owner_id`                                              |                                                                                                  |
| `health_record_id` | uuid                 | FK `health_records (owner_id, id)` with `owner_id`; optional; deleted with the record | The record a vaccine, deworming or wellness reminder comes from; null for check-ins and medicine |
| `check_in_id`      | uuid                 | FK `check_ins (owner_id, id)` with `owner_id`; optional; deleted with the check-in    | The check-in a `check_in` reminder is for                                                        |
| `medication_id`    | uuid                 | FK `medications (owner_id, id)` with `owner_id`; optional; deleted with the medicine  | The medicine a `medication` reminder is for                                                      |
| `kind`             | `reminder_kind`      |                                                                                       |                                                                                                  |
| `title`            | text                 | 1–120 characters                                                                      | e.g. "Mingming's anti-rabies shot is due"                                                        |
| `due_at`           | timestamptz          |                                                                                       |                                                                                                  |
| `channels`         | `reminder_channel[]` | default `{email}`; must include `email`                                               | Email always works; push is an extra                                                             |
| `sent_at`          | timestamptz          | optional                                                                              | Null until the reminder goes out                                                                 |
| `created_at`       | timestamptz          | default `now()`                                                                       |                                                                                                  |
| `updated_at`       | timestamptz          | set by a trigger on every update                                                      |                                                                                                  |

Unique on `(health_record_id, due_at)`: one reminder per record per moment. A reminder points at no more than one record, check-in or medicine; one per check-in, and one per medicine per dose time. A partial index on `due_at` where `sent_at` is null serves the daily scheduling job. An index on `(owner_id, health_record_id)` covers the foreign key to `health_records`, so deleting a record finds its reminders without a table scan. How reminders are planned: [architecture.md](architecture.md#reminders).

### `symptom_checks`

One symptom check: what the owner gave, and the result once the server has finalized it.

| Column          | Type           | Rules                                  | Meaning                                                            |
| --------------- | -------------- | -------------------------------------- | ------------------------------------------------------------------ |
| `id`            | uuid           | PK                                     |                                                                    |
| `owner_id`      | uuid           | FK `auth.users`, default `auth.uid()`  |                                                                    |
| `pet_id`        | uuid           | FK `pets (owner_id, id)`               | The pet checked; must be the owner's                               |
| `description`   | text           | up to 2,000 characters; may be empty   | The owner's words, in English, Filipino or Taglish                 |
| `body_region`   | `body_region`  | optional                               | Where they tapped on the avatar                                    |
| `person_bitten` | boolean        |                                        | A person was bitten: the result also points to a bite center       |
| `answers`       | jsonb          | an object                              | Yes/no answers to the urgent-sign questions, by red-flag rule code |
| `status`        | `check_status` | default `analyzing`                    | `done` exactly when there's a result                               |
| `urgency`       | `urgency`      | set with `result`                      | The final urgency, after the red-flag rules                        |
| `result`        | jsonb          | set only by the server's finalize step | The finalized result (`checkResultSchema`)                         |
| `finalized_at`  | timestamptz    | set with `result`                      |                                                                    |
| `created_at`    | timestamptz    | default `now()`                        |                                                                    |
| `updated_at`    | timestamptz    | set by a trigger on every update       |                                                                    |

Owners may insert (choosing only the pet, region, description, bite answer and answers), read and delete their own checks, **but never update one**: status and result are written by the server with the secret key, so a result can't be forged or edited from the browser.

### `check_media`

The clip or photo and the voice note of a check, at most one of each kind.

| Column             | Type          | Rules                                               | Meaning                             |
| ------------------ | ------------- | --------------------------------------------------- | ----------------------------------- |
| `id`               | uuid          | PK                                                  |                                     |
| `owner_id`         | uuid          | FK `auth.users`, default `auth.uid()`               |                                     |
| `check_id`         | uuid          | FK `symptom_checks (owner_id, id)`, deleted with it |                                     |
| `kind`             | `media_kind`  | unique per check                                    |                                     |
| `path`             | text          | must start with `{owner_id}/checks/`                | The file in the `pet-media` bucket  |
| `duration_seconds` | numeric(5, 2) | over 0, up to 120; optional                         | Null when the browser couldn't tell |
| `created_at`       | timestamptz   | default `now()`                                     |                                     |

Media can only be added while its check is `analyzing`, so a finished result never changes what it was based on.

### `recovery_plans`

A recovery, started from a symptom check's result. Owners name, finish and stop their plans; the urgency is written by the server, from the result that started the plan and then from each check-in, so owners can't lower it.

| Column                     | Type              | Rules                                                                             | Meaning                                                             |
| -------------------------- | ----------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `id`                       | uuid              | PK                                                                                |                                                                     |
| `owner_id`                 | uuid              | FK `auth.users`, default `auth.uid()`                                             |                                                                     |
| `pet_id`                   | uuid              | FK `pets (owner_id, id)`                                                          | One active plan per pet                                             |
| `source_check_id`          | uuid              | FK `symptom_checks (owner_id, id)`; optional; set to null if the check is deleted | The check whose result started the plan                             |
| `title`                    | text              | 1–80 characters                                                                   | e.g. "Limping, back left leg"                                       |
| `body_region`              | `body_region`     | optional                                                                          |                                                                     |
| `status`                   | `recovery_status` | default `active`; `active` exactly when `ended_on` is null                        | `active`, `recovered` or `stopped`                                  |
| `urgency`                  | `urgency`         | owners can't update it                                                            | The latest urgency                                                  |
| `watch_for`                | text[]            | 1–8 items                                                                         | "See a vet if…" signs from the result; check-ins ask about them     |
| `started_on`               | date              | default today in Manila                                                           |                                                                     |
| `ended_on`                 | date              | optional; not before `started_on`                                                 |                                                                     |
| `recap`                    | jsonb             | optional; only on a `recovered` plan; owners can't write it                       | The finalized recap for the "Galing!" celebration (`RecoveryRecap`) |
| `created_at`, `updated_at` | timestamptz       |                                                                                   |                                                                     |

### `check_ins`

A scheduled follow-up. The plan creates them as rows with a due time; the owner answers each once, and the server writes the result of the follow-up comparison.

| Column                              | Type                        | Rules                                                             | Meaning                                |
| ----------------------------------- | --------------------------- | ----------------------------------------------------------------- | -------------------------------------- |
| `id`                                | uuid                        | PK                                                                |                                        |
| `owner_id`                          | uuid                        | FK `auth.users`, default `auth.uid()`                             |                                        |
| `plan_id`                           | uuid                        | FK `recovery_plans (owner_id, id)`, deleted with the plan         |                                        |
| `due_at`                            | timestamptz                 |                                                                   | When the check-in is due               |
| `completed_at`, `answers`           | timestamptz, jsonb          | set together; owners can update them only while unanswered        | The owner's answers (`CheckInAnswers`) |
| `notes`                             | text                        | up to 1,000 characters; optional                                  |                                        |
| `urgency`, `result`, `finalized_at` | urgency, jsonb, timestamptz | set together by the server, never by owners; only after answering | The finalized follow-up comparison     |
| `created_at`, `updated_at`          | timestamptz                 |                                                                   |                                        |

Owners can delete a check-in only while it's unanswered, e.g. when a plan ends early.

### `check_in_media`

The new clip or photo, and an optional voice note, for one check-in. Like `check_media`: in the owner's `checks/` folder, one file of each kind, and added only while the check-in is unanswered.

### `medications`

A medicine exactly as the vet prescribed it, typed in by the owner. Pawgaling only records and reminds; it never suggests a medicine or dose.

| Column                     | Type        | Rules                                                     | Meaning                               |
| -------------------------- | ----------- | --------------------------------------------------------- | ------------------------------------- |
| `id`                       | uuid        | PK                                                        |                                       |
| `owner_id`                 | uuid        | FK `auth.users`, default `auth.uid()`                     |                                       |
| `plan_id`                  | uuid        | FK `recovery_plans (owner_id, id)`, deleted with the plan |                                       |
| `name`                     | text        | 1–80 characters                                           | As written on the prescription        |
| `instructions`             | text        | 1–300 characters                                          | As written on the prescription        |
| `dose_times`               | text[]      | 1–6 times as `HH:MM`                                      | When to remind the owner, Manila time |
| `start_on`, `end_on`       | date        | `end_on` optional, not before `start_on`                  |                                       |
| `created_at`, `updated_at` | timestamptz |                                                           |                                       |

### `dose_logs`

A dose the owner marked as given, for the medication streak. Unique on `(medication_id, scheduled_for)`, so marking a dose twice keeps one log; owners can delete a log to undo a mistake.

| Column          | Type        | Rules                                                      | Meaning                |
| --------------- | ----------- | ---------------------------------------------------------- | ---------------------- |
| `id`            | uuid        | PK                                                         |                        |
| `owner_id`      | uuid        | FK `auth.users`, default `auth.uid()`                      |                        |
| `medication_id` | uuid        | FK `medications (owner_id, id)`, deleted with the medicine |                        |
| `scheduled_for` | timestamptz |                                                            | The dose time it's for |
| `given_at`      | timestamptz | default `now()`                                            |                        |
| `created_at`    | timestamptz |                                                            |                        |

### `pet_measurements`

What an owner records between checks: the daily check's two answers on Home (energy and appetite, each a level: 2 normal, 1 lower or less, 0 very low or not eating), and breaths a minute counted by tapping for 30 seconds. One daily answer per kind, pet and Manila day (a partial unique index); answering again updates it. Deleted with the pet or the account.

| Column        | Type                 | Rules                                                 | Meaning                                      |
| ------------- | -------------------- | ----------------------------------------------------- | -------------------------------------------- |
| `id`          | uuid                 | PK                                                    |                                              |
| `owner_id`    | uuid                 | FK `auth.users`, default `auth.uid()`                 |                                              |
| `pet_id`      | uuid                 | FK `pets (owner_id, id)`, deleted with the pet        |                                              |
| `kind`        | `measurement_kind`   |                                                       | What was measured                            |
| `value`       | numeric(5,1)         | levels 0–2 for daily answers; 4–150 for breaths       | The answer's level, or breaths a minute      |
| `method`      | `measurement_method` | `daily_check` for levels, `tap` for breaths           | How it was recorded                          |
| `context`     | `breath_context`     | set for breaths only                                  | Whether the pet was asleep, resting or awake |
| `measured_at` | timestamptz          | default `now()`                                       |                                              |
| `measured_on` | date                 | Manila day, set by the server (owners can't write it) | The day a daily answer counts for            |
| `created_at`  | timestamptz          |                                                       |                                              |

Owners read, add, correct (`value` only) and delete their own rows.

### `measurement_rules`

Thresholds a measurement is compared with, as safety data with a published source (see [safety.md](safety.md#measurement-rules)). A rule can only raise the urgency to `see_vet_soon`; anything that needs a vet now is a red-flag rule. Not linked to owners.

| Column                       | Type               | Rules                                                         | Meaning                                                 |
| ---------------------------- | ------------------ | ------------------------------------------------------------- | ------------------------------------------------------- |
| `id`                         | uuid               | PK                                                            |                                                         |
| `code`                       | text               | unique, lowercase letters, digits and `_`                     | Stable name, e.g. `sleeping_breaths_dog`                |
| `kind`                       | `measurement_kind` |                                                               | What it applies to                                      |
| `species`                    | `species`          | optional                                                      | Null when the rule is for dogs and cats                 |
| `min_age_months`             | smallint           | default 12                                                    | Younger pets are left out                               |
| `context`                    | `breath_context`   | set for breaths only                                          | The one context the source measured                     |
| `above`                      | numeric(5,1)       |                                                               | A value above this raises the urgency                   |
| `urgency`                    | `urgency`          | always `see_vet_soon`                                         |                                                         |
| `message`                    | text               | 1–200 characters                                              | What the owner sees with the urgency, with no diagnosis |
| `source`                     | text               | 1–400 characters                                              | The published reference                                 |
| `vet_reviewed`               | boolean            | default false; true only with `reviewed_by` and `reviewed_on` | Always false (no vet review)                            |
| `reviewed_by`, `reviewed_on` | text, date         | optional                                                      |                                                         |
| `active`, `sort_order`       | boolean, smallint  |                                                               |                                                         |
| `created_at`, `updated_at`   | timestamptz        |                                                               |                                                         |

Everyone can read active rules, the demo included. No one but a migration can change them.

### `red_flag_rules`

Signs that always mean "Go to a vet now". They are safety data, written by the team from published sources: the app reads them, and only migrations change them (see [safety.md](safety.md#changing-a-rule)). Not linked to owners.

| Column                       | Type        | Rules                                                         | Meaning                                                                    |
| ---------------------------- | ----------- | ------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `id`                         | uuid        | PK                                                            | Saved in a result's `redFlagMatches`                                       |
| `code`                       | text        | unique, lowercase letters, digits and `_`                     | Stable name, used as the key in a check's `answers`                        |
| `species`                    | `species`   | optional                                                      | Null when the rule is for dogs and cats                                    |
| `question`                   | text        | 1–200 characters; optional                                    | The yes/no question asked before a check                                   |
| `keywords`                   | text[]      | a question or at least one keyword                            | Words and phrases matched in the owner's description and the AI's answer   |
| `message`                    | text        | 1–200 characters                                              | What the emergency screen says                                             |
| `vet_reviewed`               | boolean     | default false; true only with `reviewed_by` and `reviewed_on` | Whether a licensed vet has reviewed the rule; always false (no vet review) |
| `reviewed_by`, `reviewed_on` | text, date  | optional                                                      | Who reviewed it, and when                                                  |
| `active`                     | boolean     | default true                                                  | Inactive rules are ignored                                                 |
| `sort_order`                 | smallint    |                                                               | The order of the questions                                                 |
| `created_at`, `updated_at`   | timestamptz |                                                               |                                                                            |

Everyone can read active rules, the demo included, since the questions are shown before every check. No one but a migration can change them.

### `breed_risks`

What a breed is prone to, so the triage prompt knows which signs matter more for the pet. Context for the AI, never a diagnosis. Like the red-flag rules, they are safety data that only migrations change (see [safety.md](safety.md#breed-risks)). Not linked to owners.

| Column                       | Type        | Rules                                                         | Meaning                                                               |
| ---------------------------- | ----------- | ------------------------------------------------------------- | --------------------------------------------------------------------- |
| `id`                         | uuid        | PK                                                            |                                                                       |
| `species`                    | `species`   |                                                               | Dog or cat                                                            |
| `breed`                      | text        | 1–80 characters; unique with `species` and `risk`             | The breed as owners usually write it, e.g. "Shih Tzu"                 |
| `aliases`                    | text[]      | default empty                                                 | Other spellings owners use, lowercase                                 |
| `risk`                       | text        | 1–80 characters                                               | A short name, e.g. "Flat face"                                        |
| `note`                       | text        | 1–300 characters                                              | What it means for a symptom check, in plain words; sent in the prompt |
| `vet_reviewed`               | boolean     | default false; true only with `reviewed_by` and `reviewed_on` | Whether a licensed vet has reviewed it; always false (no vet review)  |
| `reviewed_by`, `reviewed_on` | text, date  | optional                                                      | Who reviewed it, and when                                             |
| `active`                     | boolean     | default true                                                  | Inactive rows are ignored                                             |
| `sort_order`                 | smallint    |                                                               | The order in the prompt                                               |
| `created_at`, `updated_at`   | timestamptz |                                                               |                                                                       |

Everyone can read active rows; there is nothing personal in them. Mixed breeds, Aspin and Puspin included, have none.

### `ai_calls`

One row per live Gemini call attempt, written by the server. It decides which model to try (each has its own daily quota) and caps each owner's calls per task per day. See [pipelines.md](pipelines.md#models-and-quota).

| Column        | Type              | Rules                                     | Meaning                                                    |
| ------------- | ----------------- | ----------------------------------------- | ---------------------------------------------------------- |
| `id`          | bigint            | PK, identity                              |                                                            |
| `owner_id`    | uuid              | FK `auth.users`, set to null when deleted | Who the call was for; null keeps the day's count anonymous |
| `task`        | `ai_task`         |                                           | Which pipeline step                                        |
| `model`       | text              | 1–100 characters                          | The exact model ID tried                                   |
| `outcome`     | `ai_call_outcome` |                                           | What happened                                              |
| `duration_ms` | integer           | ≥ 0                                       | How long the call took                                     |
| `raw_output`  | text              | optional                                  | The model's text when it didn't fit the schema             |
| `created_at`  | timestamptz       | default `now()`                           | Counts reset at midnight Pacific time                      |

Indexed on `(model, created_at)` and `(owner_id, task, created_at)`.

### `ai_cache`

One answer per owner, task, input and prompt version, so the same photo or clip is never analyzed twice.

| Column           | Type        | Rules                                     | Meaning                                                      |
| ---------------- | ----------- | ----------------------------------------- | ------------------------------------------------------------ |
| `id`             | bigint      | PK, identity                              |                                                              |
| `owner_id`       | uuid        | FK `auth.users`, deleted with the account | Answers are never shared between owners                      |
| `task`           | `ai_task`   |                                           |                                                              |
| `input_hash`     | text        | 64 lowercase hex characters               | SHA-256 of the input the server read, e.g. the photo's bytes |
| `prompt_version` | text        | 1–40 characters                           | A new prompt version means a fresh answer                    |
| `model`          | text        | 1–100 characters                          | The model that answered                                      |
| `raw_output`     | text        |                                           | The answer as the model wrote it                             |
| `output`         | jsonb       |                                           | The answer after Zod validation                              |
| `created_at`     | timestamptz | default `now()`                           |                                                              |

Unique on `(owner_id, task, input_hash, prompt_version)`.

### `push_subscriptions`

One row per browser that turned on reminder push notifications (Settings). Email stays the dependable channel; push is the extra.

| Column       | Type        | Rules                                        | Meaning                                            |
| ------------ | ----------- | -------------------------------------------- | -------------------------------------------------- |
| `id`         | uuid        | PK                                           |                                                    |
| `owner_id`   | uuid        | FK `auth.users`, deleted with the account    |                                                    |
| `endpoint`   | text        | unique, `https://`, at most 1,000 characters | The push service URL for one browser on one device |
| `p256dh`     | text        | 1–200 characters                             | The browser's key for encrypting messages          |
| `auth`       | text        | 1–100 characters                             | The browser's authentication secret                |
| `created_at` | timestamptz | default `now()`                              |                                                    |

Owners can read and delete their own rows but not add them: the server saves them with the secret key, so when someone else turns push on in the same browser the row moves to them and a device never gets another account's reminders.

### `vet_summaries`

The written part of a pet's vet summary: drafted by AI from the pet's records, then checked and edited by the owner. One per pet; writing it again replaces it.

| Column                    | Type        | Rules                                            | Meaning                                                                 |
| ------------------------- | ----------- | ------------------------------------------------ | ----------------------------------------------------------------------- |
| `id`                      | uuid        | PK                                               |                                                                         |
| `owner_id`                | uuid        | FK `auth.users`, default `auth.uid()`            |                                                                         |
| `pet_id`                  | uuid        | unique; FK `pets (owner_id, id)` with `owner_id` |                                                                         |
| `written`                 | jsonb       | an object                                        | Overview, timeline and questions for the vet (`vetSummaryOutputSchema`) |
| `model`, `prompt_version` | text        | optional                                         | Which model and prompt drafted it; null when the owner wrote it all     |
| `edited_at`               | timestamptz | optional                                         | When the owner last changed the draft                                   |
| `created_at`              | timestamptz | default `now()`                                  |                                                                         |
| `updated_at`              | timestamptz | set by a trigger on every update                 |                                                                         |

### `summary_links`

A vet summary shared without an account: `/s/{token}` opens a read-only page and its PDF.

| Column       | Type        | Rules                                       | Meaning                                                                   |
| ------------ | ----------- | ------------------------------------------- | ------------------------------------------------------------------------- |
| `id`         | uuid        | PK                                          |                                                                           |
| `owner_id`   | uuid        | FK `auth.users`                             | Set by the server                                                         |
| `pet_id`     | uuid        | FK `pets (owner_id, id)` with `owner_id`    |                                                                           |
| `token_hash` | text        | unique, 64 lowercase hex characters         | SHA-256 of the random token in the link; the token itself is never stored |
| `content`    | jsonb       | an object                                   | The whole summary as it was when the link was made (`vetSummarySchema`)   |
| `created_at` | timestamptz | default `now()`                             |                                                                           |
| `expires_at` | timestamptz | after `created_at`, at most 30 days later   | 7 days unless the owner picks otherwise                                   |
| `revoked_at` | timestamptz | optional; the only column owners can change | Set when the owner stops sharing                                          |

### `pet_questions`

"Ask about {name}": an owner's questions about one pet, each with its finalized answer. Written whole by the server after the safety steps (`finalizeAnswer`); owners read, delete and mark them for the vet. Deleted with the pet or the account.

| Column       | Type          | Rules                                                                | Meaning                                                                |
| ------------ | ------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `id`         | uuid          | PK                                                                   |                                                                        |
| `owner_id`   | uuid          | FK `auth.users`                                                      | Set by the server                                                      |
| `pet_id`     | uuid          | FK `pets (owner_id, id)` with `owner_id`                             |                                                                        |
| `check_id`   | uuid          | optional; FK `symptom_checks (owner_id, id)`, null if deleted        | The check it was asked from                                            |
| `plan_id`    | uuid          | optional; FK `recovery_plans (owner_id, id)`, null if deleted        | The recovery plan it was asked from                                    |
| `question`   | text          | 1–500 characters                                                     | As the owner typed it                                                  |
| `kind`       | `answer_kind` |                                                                      | `answer` (the AI's), `medicine` (the app's fixed reply), `emergency`   |
| `answer`     | jsonb         | an object                                                            | The finalized answer (`petAnswerSchema` in `src/lib/types/ask.ts`)     |
| `raw_output` | text          | set for every `answer`, never for `medicine`; owners can't select it | The model's output as it came back, for debugging and evaluation       |
| `for_vet`    | boolean       | default false; the only column owners can change                     | "Add to vet questions": listed on the vet summary in the owner's words |
| `created_at` | timestamptz   | default `now()`                                                      |                                                                        |

## Storage

| Bucket      | Public | Size cap | File types                                                        |
| ----------- | ------ | -------- | ----------------------------------------------------------------- |
| `pet-media` | No     | 10 MiB   | `image/jpeg`, `video/mp4`, `audio/webm`, `audio/mp4`, `audio/ogg` |

- Files live under the owner's folder: `{owner_id}/{kind}/{file}`, e.g. `…/photos/3f1c….jpg` for pet photos and `…/checks/9a2e….mp4` for check clips, photos and voice notes. Storage policies let owners read, upload and delete only inside their own folder. There's no update policy: every upload gets a new name, so replacing a pet's photo uploads a new file, points `pets.photo_path` at it, then deletes the old one.
- Browsers upload straight to storage with a **signed upload URL** that the server makes, because Vercel functions reject request bodies over 4.5 MB. Files are read only through **short-lived signed URLs**.
- The cap leaves room above the app's own output: photos are re-encoded to a 1024 px JPEG, clips to 15 s of 720p (about 2.5 MB).
- **Files aren't deleted with their rows.** Deleting a check file, a pet photo, a pet or the account removes the files in the same action (see [Deleting data](architecture.md#deleting-data)). Files are grouped by kind, not by pet, so a pet's files are found through its rows (`pets.photo_path`, `check_media`, `check_in_media`, `health_records.source_image_path`) before those rows cascade away.

## Auth settings

These live in the Supabase dashboard, not in migrations (checked October 2026):

| Setting                                            | Value                                                                      |
| -------------------------------------------------- | -------------------------------------------------------------------------- |
| Authentication > URL Configuration > Site URL      | The production URL                                                         |
| Authentication > URL Configuration > Redirect URLs | `http://localhost:3000/auth/callback` and `<production URL>/auth/callback` |
| Authentication > Sign In / Providers > Email       | On, minimum password length 8                                              |
| Authentication > Sign In / Providers > Google      | On, with the client ID and secret from Google Cloud                        |

Google sign-in and email confirmation links come back to `/auth/callback` (see [architecture.md](architecture.md#accounts-and-demo-mode)).

## Working with migrations

One-time setup on each computer, after `pnpm install` (the Supabase CLI is a dev dependency):

```bash
pnpm exec supabase login          # opens the browser
pnpm exec supabase link --project-ref <project-ref>
```

The project ref is the part before `.supabase.co` in `NEXT_PUBLIC_SUPABASE_URL`. `link` asks for the database password (Project Settings > Database).

Then:

```bash
pnpm exec supabase migration new add_something   # creates an empty file; paste the SQL in
pnpm exec supabase migration list --linked        # local and hosted versions side by side
pnpm db:push                                      # apply new migrations to the hosted project (--linked)
pnpm db:types                                     # regenerate src/lib/supabase/database.types.ts
pnpm exec supabase db advisors --linked           # Security and Performance Advisor
pnpm test:db                                      # RLS tests
```

- Never edit a migration that has been pushed. Write a new one.
- **Before pushing, check `supabase migration list --linked`.** Other branches push migrations too. Every hosted version needs a file on your branch, or the push stops. A file that reuses another branch's version is treated as already applied and silently skipped. Give a new migration a version later than the newest hosted one, and not a round hour (`20261029183700`, not `20261029180000`), and after pushing, check the new tables exist (`pnpm db:types` shows them).
- Run `pnpm db:types` after every migration and commit the result with it.
- Run `supabase migration new` from a terminal. When its input isn't a terminal it waits to read the SQL from standard input.

## Supabase Free limits

As of October 2026: 500 MB database, 1 GB storage, no automatic backups, and the project pauses after about 7 days without activity. The daily keep-alive job and weekly `supabase db dump` backups come with the background jobs.
