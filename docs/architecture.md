# Architecture

How the code is organized. The system diagram, the symptom check flow and background jobs get added here as they're built.

## Code layout

| Folder                   | What's in it                                                                                 |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| `src/app/(marketing)/`   | The landing page, the privacy notice and the safety page (`/safety`)                         |
| `src/app/(app)/`         | The app's screens, inside the app shell                                                      |
| `src/components/ui/`     | shadcn/ui components, restyled (buttons, cards)                                              |
| `src/components/shell/`  | The app shell, navigation and the `Page` wrapper                                             |
| `src/components/design/` | Screen moods, motion preferences, the `/design` preview                                      |
| `src/components/avatar/` | `<PetAvatar />`, `<LiveRoom />`, SVG fallback artwork and the data-to-props mapping          |
| `src/lib/types/`         | Zod schemas for every data shape: pets, checks, recovery, records, settings                  |
| `src/lib/ai/`            | Prompts, schemas, pipelines, model routing and cache; mock-mode fixtures                     |
| `src/lib/mock/`          | Sample data for building screens before the backend exists                                   |
| `src/lib/design/`        | Motion presets, mood rules, the preferences store                                            |
| `src/lib/supabase/`      | Supabase clients (browser, server, proxy) and the generated database types                   |
| `src/lib/auth/`          | Who is using the app (owner or demo), sign-in Server Actions, route rules                    |
| `src/lib/data/`          | What screens read: sample data in the demo, the owner's rows otherwise                       |
| `src/lib/media/`         | On-phone photo/video cleanup, optional face blur, vaccine card redaction, and signed uploads |
| `src/lib/pets/`          | Breed choices and the pet details form rules                                                 |
| `src/lib/records/`       | The record form's rules; scanned card photos                                                 |
| `src/lib/reminders/`     | Planning reminders from records, scheduling and sending them                                 |
| `src/lib/inngest/`       | The Inngest client, the reminder event and the background jobs                               |
| `src/lib/notifications/` | Reminder emails (Resend) and push notifications                                              |
| `src/app/(auth)/`        | Sign-in and sign-up screens; `src/app/auth/callback` finishes sign-in                        |
| `src/proxy.ts`           | Runs before every request: refreshes the session, guards the app screens                     |
| `supabase/`              | CLI config and migrations (see [database.md](database.md))                                   |
| `evals/`                 | promptfoo AI evaluations (see [testing.md](testing.md#ai-evaluations-promptfoo))             |

## Supabase clients

All three clients use the publishable key, so every query runs as the signed-in owner under row-level security. The secret key never reaches the browser.

| Client  | File                         | Used in                                           |
| ------- | ---------------------------- | ------------------------------------------------- |
| Browser | `src/lib/supabase/client.ts` | Client components                                 |
| Server  | `src/lib/supabase/server.ts` | Server Components, Server Actions, route handlers |
| Proxy   | `src/lib/supabase/proxy.ts`  | `src/proxy.ts`, to refresh expired sessions       |

Access tokens last an hour. On every request, the proxy verifies the token (`getClaims`), swaps an expired one for a new one, and writes the new cookies to both the request and the response. Server Components can't set cookies, so they rely on this. Without the Supabase variables (as in CI), the proxy does nothing and the app runs on sample data.

## Shared data shapes

The Zod schemas in `src/lib/types/` are the single source of truth: TypeScript types are inferred from them (`z.infer`), and the same schemas validate forms, route handlers and AI output. The mock data and the real backend return exactly these shapes, so a screen built on mock data works unchanged once the database is connected.

- **Ids** are UUIDs. **Dates** are `YYYY-MM-DD`; **times** always carry their offset (`+08:00`), so Manila times are never read as UTC.
- **Dates are shown in Manila time** on every device, through [`src/lib/format/dates.ts`](../src/lib/format/dates.ts) ("Tomorrow, 9:00 AM", "Due in 7 days"). Screens that show relative dates read the request time, so they never go stale.
- **The chosen pet** is kept in the `pet` search parameter (`/home?pet=…`), so it survives a reload and can be linked to.
- **Media** is referenced by its path in private storage. The UI asks the server for a short-lived signed URL; it never gets a public link.
- **Medication** is stored exactly as the owner types it from the vet's prescription. There is no field anywhere for the app to suggest one.

## Mock data

`createMockData(now)` in [`src/lib/mock/`](../src/lib/mock/) builds the sample world:

- **Bantay**, an Aspin recovering from a limp: an active recovery plan, one improving check-in, the next one due tomorrow, and a logged dose.
- **Mingming**, a Puspin with a vaccine and a wellness visit due in a week.
- An older emergency check where a red-flag rule matched before the AI was called.

Dates are relative to `now`, so reminders stay "due in a week" whenever the app is opened. Results reuse the AI fixtures (see [pipelines.md](pipelines.md)).

## Reading data

Screens don't call `createMockData` or Supabase themselves. They call the loaders in [`src/lib/data/`](../src/lib/data/index.ts), which ask `getViewer()` (below) and return the same shapes either way:

| Loader               | Demo                     | Owner                                       |
| -------------------- | ------------------------ | ------------------------------------------- |
| `getPets()`          | Bantay and Mingming      | Their pets, oldest first                    |
| `getPetRecords(pet)` | The sample records       | That pet's `health_records` and `reminders` |
| `getRecovery()`      | The sample recovery plan | None yet; the recovery tables come with F3  |

- Rows are mapped and checked with the Zod schemas on the way in ([`rows.ts`](../src/lib/data/rows.ts)), so a bad row fails loudly instead of half-rendering a screen. A failed query shows the app's "This screen didn't load" screen with Try again (`src/app/(app)/error.tsx`).
- Home and Records use the loaders. An owner with no pets yet is sent to `/onboarding` from either, and Home has "Add another pet".
- Check, recovery, journal and the vet summary still show the sample data until their features are built.

## Changing records

Owners add, edit and delete vaccines, deworming and vet visits from Records:

| Screen                     | What it does                                                                                   |
| -------------------------- | ---------------------------------------------------------------------------------------------- |
| `/records/new?pet=…&kind=` | Adds a record to that pet; `kind` (optional) picks vaccine, deworming or vet visit up front    |
| `/records/[id]/edit`       | Edits a record (`getRecord` loads it); "Delete record" asks in a dialog first, then deletes it |

- One form serves both ([`record-form.tsx`](../src/components/records/record-form.tsx)): the kind, the name as written on the card (common Philippine names are suggested), the date given and an optional next due date. [`src/lib/records/form.ts`](../src/lib/records/form.ts) holds its rules: the date given can't be in the future, and next due can't be before it.
- Saving and deleting are Server Actions ([`records/actions.ts`](<../src/app/(app)/records/actions.ts>)). They check the fields again with `recordFieldsSchema`, take only the pet and record ids from the browser, and redirect back to that pet's Records. Row-level security and the composite foreign key to `pets` mean an owner can only touch their own pets' records.
- In the demo the forms open, but Save only says that nothing is saved, and there's no delete.
- **Scan a card** (`/records/scan`) reads a vaccine or deworming card photo into lines the owner checks before saving them as records; see [pipelines.md](pipelines.md#card-photo--records). Before upload, [`redact-card.ts`](../src/lib/media/redact-card.ts) (lazy-loading `tesseract.js` via dynamic `import()`) suggests blackout boxes over detected names, addresses, phone numbers and emails on the device that the owner can toggle or confirm, with graceful fallback if browser OCR is unavailable. The form's fields are shared with each scanned line ([`record-fields.tsx`](../src/components/records/record-fields.tsx)).
- **Count breaths** (`/records/breaths?pet=…`) counts breaths a minute by tapping, in the results mood ([`breath-counter.tsx`](../src/components/records/breath-counter.tsx)):
  1. The breathing red-flag rule's signs come first. "Yes" goes straight to emergency mode (`/check/urgent?flags=breathing`), with no count.
  2. The owner says whether the pet is asleep, resting or awake.
  3. Thirty seconds of one tap per breath in. The time starts with the first tap; [`breathsPerMinute`](../src/lib/measurements/breaths.ts) doubles the taps.
  4. The count in plain words. Only a count over a cited `measurement_rules` line shows the "See a vet within 24–48 hours" card ([`breathRuleFor`](../src/lib/safety/measurements.ts)); see [safety.md](safety.md). The danger signs stay in view whatever the count.

  An owner's count is saved by a Server Action ([`breaths/actions.ts`](<../src/app/(app)/records/breaths/actions.ts>)), which checks it with Zod (4–150 a minute) and inserts only the grant's columns; the page lists the last five. The demo counts but saves nothing. The page reads the rules from the database and fails closed: if `measurement_rules` can't be read, it shows the error screen rather than a count with no comparison.

## Reminders

Every next due date on a pet's records gets **two reminders, 7 days before and on the day, both at 9:00 AM Manila time**, so owners have time to book the vet. [`planReminders`](../src/lib/reminders/plan.ts) decides which:

| Record                    | Due date                                  | Title, e.g.                                       |
| ------------------------- | ----------------------------------------- | ------------------------------------------------- |
| Vaccine with a next due   | Its next due                              | "Bantay's Anti-rabies vaccine is due in a week"   |
| Deworming with a next due | Its next due                              | "Bantay's deworming is due today"                 |
| The latest vet visit      | Its next visit, or a year after the visit | "Bantay's yearly wellness visit is due in a week" |

- Only the **latest record of each vaccine or deworming** counts (names compared without case, spaces or punctuation), so a shot given again replaces the old due date.
- Reminders whose time has already passed aren't made: a record added late doesn't remind about a day that's gone.
- After every add, edit, delete or scan, [`syncPetReminders`](../src/lib/reminders/sync.ts) compares the pet's saved record reminders with the plan (`diffReminders`) and adds, updates or removes unsent ones. Sent reminders are never changed. Each points at its record through `health_record_id`, and deleting the record deletes them. A failed sync is logged but never blocks the save; the next save fixes it.
- The demo's reminders are sample data and aren't planned.

## Background jobs

[Inngest](https://www.inngest.com/) runs the work that happens later: sending reminders and keeping the database awake. Its functions live in [`src/lib/inngest/functions/`](../src/lib/inngest/functions/) and are served at `/api/inngest` (the proxy skips that route: Inngest's calls carry no session).

| Function                 | Runs                                   | Does                                                                                       |
| ------------------------ | -------------------------------------- | ------------------------------------------------------------------------------------------ |
| `send-reminder`          | On each `pawgaling/reminder.due` event | Sleeps until the reminder is due, claims it, emails the owner and pushes to their browsers |
| `schedule-due-reminders` | Daily at midnight, Manila time         | Sends one `reminder.due` event per unsent reminder due in the next 36 hours                |
| `keep-database-awake`    | Daily at 6:00 AM, Manila time          | Counts pets, so Supabase Free doesn't pause the project after a quiet week                 |

```mermaid
sequenceDiagram
  participant A as Server Action (save record)
  participant D as Database
  participant I as Inngest
  participant F as send-reminder
  participant R as Resend
  A->>D: syncPetReminders: add, update, remove reminders
  A->>I: reminder.due events, for reminders due within 36 h
  Note over I: Daily at midnight: schedule-due-reminders sends the rest as they come close
  I->>F: one run per event
  F->>F: sleep until due (9:00 AM Manila)
  F->>D: claim: set sent_at where still unsent and due then
  F->>R: email the owner (idempotency key per reminder)
```

- **Each reminder is its own event.** On the free plan a run lasts at most 30 days, so reminders a year away can't sleep from the start. They get their event once they're within 36 hours: from the daily job, or straight away when a save makes one due that soon.
- **A reminder goes out once.** The event id names the reminder and its due time, so Inngest drops repeats sent within a day. The claim is a single update (`sent_at` set only if still null and still due at that time), so when two runs wake together only one sends. A reminder that was edited or deleted meanwhile isn't claimed, and one more than 12 hours late (Inngest was down) is skipped. Claiming before sending means a send that fails every retry isn't tried again: a missed reminder is better than a repeated one.
- **Email** goes through Resend ([`email.ts`](../src/lib/notifications/email.ts)) to the owner's sign-in address, with a link to the pet's Records. Rate limits and outages are retried by the step; Resend's idempotency key makes a retry that already went through a no-op. The verified sending domain is `send.pawgaling.app` (December 2026), so `EMAIL_FROM` is `Pawgaling <reminders@send.pawgaling.app>`. Where `EMAIL_FROM` is empty (local copies and CI), emails come from Resend's test address and only reach the Resend account's own inbox, and Settings says so.

- **Push** is the extra channel ([`push.ts`](../src/lib/notifications/push.ts)). It runs beside the email step, so neither holds up the other. Each browser the owner turned push on in gets a short notification that opens the pet's Records; browsers the push service says are gone (404 or 410) are forgotten.

### Push notifications

- **Settings** has a push switch for this browser ([`push-settings.tsx`](../src/components/settings/push-settings.tsx)). Turning it on registers the service worker, asks for notification permission, subscribes with the VAPID public key and saves the subscription (`savePushSubscription`). Turning it off unsubscribes and deletes it. Once it's on, "Send a test notification" checks it works.
- **iPhone and iPad** only allow push in the app added to the Home Screen, so a Safari tab shows the Add to Home Screen steps instead of the switch. Browsers without push, and ones where notifications are blocked, say so; email still works.
- **Channels:** while an owner has at least one browser with push on, their unsent reminders list `email` and `push` (Records shows both); with none, only `email`.
- **One account per browser:** an endpoint belongs to one browser, so saving it moves any earlier row (another account on the same device) to the current owner.
- **The service worker** ([`public/sw.js`](../public/sw.js)) only shows notifications and opens the app on a tap, for now. A tap only opens a page on this site: a notification URL on another site, or one that isn't a URL, opens `/home` instead. A tap moves an open Pawgaling window to the reminder's page, or opens a new one when there's none or the window can't be moved; the worker takes charge of already-open pages when it activates, since Settings registers it while they're open. It's served with `no-cache` and a same-origin script policy (`next.config.ts`), and the proxy skips it. **The manifest** ([`src/app/manifest.ts`](../src/app/manifest.ts)) is what lets Pawgaling be added to a Home Screen, with the w-paw app icons generated from code (see [Logo](design-system.md#logo)); the PWA work adds offline support on top of both.
- The VAPID key pair comes from `pnpm dlx web-push generate-vapid-keys`; `VAPID_SUBJECT` is a `mailto:` contact for the push services.

Locally, run `pnpm inngest:dev` next to `pnpm dev`, with `INNGEST_DEV=1` in `.env.local` (set `PORT` for both if the app isn't on 3000). The dev server's dashboard at http://localhost:8288 shows every event and run, and can invoke the daily jobs by hand. Deployed, the Inngest Vercel integration sets `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY`.

## Accounts and demo mode

Every screen asks one question first: who is using the app? `getViewer()` ([`src/lib/auth/viewer.ts`](../src/lib/auth/viewer.ts)) answers it once per request:

| Viewer                      | When                                                    | Screens show                       |
| --------------------------- | ------------------------------------------------------- | ---------------------------------- |
| `owner`                     | Signed in (verified with `getClaims`)                   | The owner's own data               |
| `demo`, reason `chosen`     | "Try with a sample pet" set the `pawgaling-demo` cookie | The sample pets; nothing is saved  |
| `demo`, reason `no-backend` | The Supabase variables are missing (CI, before setup)   | The sample pets; no sign-in at all |
| none                        | Signed out, no demo                                     | Sent to `/sign-in?next=…`          |

A signed-in owner always wins over the demo cookie, and signing in clears it. An owner's viewer also carries a `firstName` from the sign-in profile (Google sign-ins have one, email sign-ups don't), used only for Home's greeting.

```mermaid
flowchart LR
    landing["Landing page"] -->|Open Pawgaling| signin
    landing -->|Or try it with a sample pet| demo["Home with sample pets"]
    signin -->|Create an account| signup["/sign-up"]
    signup -->|email and password| onboarding["/onboarding"]
    signup -->|Google| callback["/auth/callback"] --> onboarding
    signin["/sign-in"] -->|email and password, or Google| next["The page they asked for"]
    signin -->|Forgot password?| forgot["/forgot-password"] -->|emailed link| reset["/reset-password"] --> home["/home"]
```

- **Sign-in** happens in Server Actions ([`src/lib/auth/actions.ts`](../src/lib/auth/actions.ts)): email and password, or Google through Supabase. Google and email confirmation links come back to `/auth/callback`, which swaps the one-time code for a session (PKCE). If email confirmation is on, sign-up shows "Check your email" until the link is opened.
- **Guarding screens** happens three times: the proxy redirects signed-out visitors before any app screen renders (and sends signed-in owners past the sign-in screens and the landing page, to Home); the `(app)` and `(onboarding)` layouts check again on the server; and row-level security guards the data itself. `next` only ever points at a path on this site (`safeNext`), so it can't be used to bounce owners to another site. Browsers drop tabs and newlines from URLs (`/%09/evil.example` in a link arrives as a tab, and `"/\t/evil.example"` becomes `//evil.example`), so `safeNext` refuses any whitespace or control character, resolves `next` against a placeholder origin to check it stays there, and keeps only its path, query and hash.
- **The demo** starts from a form (a Server Action), not a link, so link prefetching can never switch it on. A banner says nothing is saved, and Settings can leave it.
- **Forgot password:** "Forgot password?" on the sign-in screen opens `/forgot-password`, which asks Supabase to email a reset link (`requestPasswordReset`). It answers the same whether or not the email has an account, so it can't be used to find out who uses Pawgaling. The link signs the owner in and opens `/reset-password`, where they type a new password twice (`updatePassword`) and go Home. Without a session, `/reset-password` offers a new link instead of the form.
  - The Supabase "Reset Password" email template links to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery` (Authentication > Emails in the dashboard; set December 2026). `/auth/confirm` checks the `token_hash`, which works in any browser, so a link asked for on a laptop still opens on a phone. The e2e test uses this route with a link made by the secret key, so no email is sent.
  - `/auth/callback` still accepts a reset link with a one-time code (Supabase's default template). That code only works in the browser that asked for it; opened anywhere else, it lands on `/forgot-password` with a note to ask again.
  - Reset emails are sent by Supabase Auth through custom SMTP: Resend (`smtp.resend.com`, port 465) from `account@send.pawgaling.app`, the same settings as sign-up confirmations. Supabase limits how many go out per hour; a rate limit is the one error the form shows.
- **Signing out** is in Settings.

### Deleting data

The privacy page and consent screen promise owners can delete a pet, any photo or video, or the whole account (RA 10173). Storage keeps a file when its row is deleted, so each delete removes the files itself, with the helpers in [`src/lib/media/delete.ts`](../src/lib/media/delete.ts). Every delete asks in a dialog first, and none is offered in the demo.

| What                                 | Where                                                | How                                                                                                                                                                                                                              |
| ------------------------------------ | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A check's video, photo or voice note | The result page, under each file                     | Deletes the `check_media` row, then the file. The result and transcript stay; check-ins compare against the written result. Emergency results have no button, since that screen stays still.                                     |
| A check-in's clip or photo           | The check-in's result page, under "What you sent"    | Deletes the `check_in_media` row, then the file. Offered only once the comparison has run, so the result stays as written. Urgent check-in results have no button.                                                               |
| The pet's photo                      | The avatar editor, beside "Suggest from saved photo" | Clears `pets.photo_path`, then deletes the file. The avatar keeps its traits. **Replace photo** deletes the old file too, once the pet points at the new one (see [Photo uploads](#photo-uploads)).                              |
| A pet                                | Settings > Your pets                                 | Reads the pet's files from its rows (photo, check and check-in files, card photos), deletes the pet (child rows cascade), then the files. If the files can't be read, nothing is deleted.                                        |
| The account                          | Settings, under Sign out                             | Deletes every file in the owner's `photos/`, `checks/` and `cards/` folders, then the auth user with the secret key (the only owner action that uses it), which cascades to every table. If a file stays, the account stays too. |

Row first, file second: a page never links to a file that's gone, and a file a failed step leaves behind is still swept when the account goes.

### Security headers

Every response carries these headers (`next.config.ts`):

| Header                    | Value                                              | Why                                                                            |
| ------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------ |
| `X-Frame-Options`         | `DENY`                                             | No other site can show Pawgaling in a frame (clickjacking); for older browsers |
| `Content-Security-Policy` | `frame-ancestors 'none'`                           | The same, for current browsers                                                 |
| `X-Content-Type-Options`  | `nosniff`                                          | Files are only read as the type the server says                                |
| `Referrer-Policy`         | `strict-origin-when-cross-origin`                  | Other sites see only our origin, never the page or its query                   |
| `Permissions-Policy`      | `camera=(self), microphone=(self), geolocation=()` | Camera and microphone (voice notes) only for our own pages; no location        |

The `X-Powered-By: Next.js` header is turned off (`poweredByHeader: false`). When two rules set the same header, the later one wins. `/sw.js` keeps its own script policy (`default-src 'self'; script-src 'self'`), and share links (`/s/…`) send `Referrer-Policy: no-referrer` and `X-Robots-Tag: noindex, nofollow`, so a link's token never reaches another site. The video picker is a file input, which opens the phone's camera app and isn't governed by `Permissions-Policy`.

## Onboarding

`/onboarding` runs five steps in one client component ([`onboarding-flow.tsx`](../src/components/onboarding/onboarding-flow.tsx)). New owners arrive here right after creating an account.

1. **The pet**: its name and dog or cat. Nothing here is uploaded or saved yet; it comes first so the owner starts with their pet, not paperwork.
2. **Consent**, before anything is uploaded (the photo comes next). It names the Gemini free-tier terms in plain words and links to them, says that deleting can't recall copies Google may have kept and that an endangered pet goes to a vet now, and links the privacy notice at `/privacy`. Continue only works once both boxes are checked; the second also confirms the owner is 18 or older (or has a parent's or guardian's permission). For a signed-in owner, Continue saves a row in `consents` with the current `CONSENT_VERSION` ([`src/lib/consent.ts`](../src/lib/consent.ts)) and the database's timestamp; the step is skipped next time unless the version has changed. Every signed upload URL (pet photo, check media, card photo) and every question in "Ask about {name}" is refused until the owner has a consent row with the current version (`hasCurrentConsent`, [`consent-status.ts`](../src/lib/consent-status.ts)). When the wording changes, owners are asked again at `/consent`, which shows the same two screens and returns them to where they were: the symptom check and check-in ask after the urgent-signs step, so an emergency is never held up, card scanning asks when it opens, the avatar editor's **Add a photo** goes there before the file picker opens, and the Ask panel shows **Read and agree** in place of its question form.
   - **Versions:** `2026-10-04` (first), `2026-12-02` (adds the questions owners type or say about a pet, sent to Gemini with its checks, recovery plan and records, and that a spoken question is kept as words).
3. **Photo** (optional). `preparePhoto` re-encodes the photo in the browser (at most 1024 px, JPEG), which drops all metadata, including location. For a signed-in owner, the photo starts uploading when they continue.
4. **Details**: breed, birthday or a rough age, sex, and an optional weight ([`src/lib/pets/details.ts`](../src/lib/pets/details.ts)). Breed is Aspin (dogs) or Puspin (cats), another mix, or a named breed with suggestions. The first two are saved as mixed breeds, so no breed-specific risks are assumed. A rough age becomes an estimated birth date, which is all triage needs.
5. **Reveal**: the photo is read for avatar traits (live Gemini for owners when `AI_MODE=live`, the fixture otherwise; see [pipelines.md](pipelines.md#photo--avatar-traits)). [`reveal-step.tsx`](../src/components/onboarding/reveal-step.tsx) and [`twin-reveal-sequence.ts`](../src/components/onboarding/twin-reveal-sequence.ts) progressively build the twin part by part beside the framed photo (body → coat → ears → tail → wag, or whole immediately under reduced motion) and surface clickable trait pills that open the matching part in `TraitEditor`, plus a `"Compare with photo"` toggle shared with `/settings/pets/[petId]/avatar` ([`profile-avatar-editor.tsx`](<../src/app/(app)/settings/pets/[petId]/avatar/profile-avatar-editor.tsx>)). If the photo can't be read, owners can try again or set the look themselves. "Looks like …!" saves the pet with the confirmed traits (`savePet`) and opens Home on it. If the photo upload failed, it's retried then.

In the demo nothing is saved: not the consent, the photo or the pet.

A pet saved without a photo gets one later in the avatar editor (`/settings/pets/[petId]/avatar`): **Add a photo**, or **Replace photo** once there is one. It takes the same path as step 3, with the same hint ("Just your pet, in good light, facing the camera. No people's faces."), then `savePetPhoto` saves it on the pet (see [Photo uploads](#photo-uploads)). The page then shows the photo beside the avatar, and Home puts it on the wall. The demo's sample pets get no button.

After onboarding, Settings > Your pets > Details changes a pet's name, breed, birthday, sex and weight (`/settings/pets/[petId]/details`, `savePetDetails`). It uses the same fields and checks as step 4 ([`pet-details-fields.tsx`](../src/components/pets/pet-details-fields.tsx)), filled in from the saved pet; a saved birth date shows as a birthday. Species can't be changed, since the avatar and checks are made for it; the screen says to add a new pet instead. The demo shows the form but can't save it.

### Photo uploads

Photos go from the browser straight to the private `pet-media` bucket, never through our server, whose functions reject bodies over 4.5 MB:

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Server Action
  participant St as Supabase Storage
  B->>S: createPhotoUpload()
  S->>St: createSignedUploadUrl({owner}/photos/{uuid}.jpg)
  St-->>S: path + token
  S-->>B: path + token
  B->>St: uploadToSignedUrl(path, token, JPEG)
  B->>S: savePet({ ..., photoPath }) or savePetPhoto({ petId, photoPath })
  S->>S: check the path is in the owner's folder
```

The server picks the path, so a browser can't write outside its owner's folder, and the storage policies check the same thing. Code: [`upload-media.ts`](../src/lib/media/upload-media.ts) and [`upload-actions.ts`](../src/lib/media/upload-actions.ts).

Onboarding saves the path with the new pet (`savePet`); the avatar editor saves it on an existing pet with `savePetPhoto` ([`actions.ts`](<../src/app/(app)/settings/pets/[petId]/avatar/actions.ts>)). That action checks the path with Zod and `isOwnedStoragePath`, and refuses one that another of the owner's pets already uses, so a replace can never delete a sibling's photo. It points the pet at the new file first, then deletes the photo it replaced; if the pet can't be updated, it deletes the new file instead, so nothing is left in storage. Then it revalidates the app layout, so Home's wall and the pet photos in the sidebar and top bar sign the new photo.

## Symptom check

`/check` runs five steps in [`check-flow.tsx`](../src/components/check/check-flow.tsx):

1. **Urgent signs**: the red-flag questions, before anything else (see [safety.md](safety.md#red-flag-rules)). Any ticked sign saves the check and opens emergency mode at once, with no AI call; "None of these" goes on.
2. **Capture**: a clip or a photo, with three short filming tips (a limp from the side while walking; eyes, ears, mouth or skin close up in bright light; breathing from the side at rest). The tips show together because the where step comes after this one. Clips over 15 s get a slider to choose which 15 s to keep. `prepareVideo` and `preparePhoto` clean everything in the browser, so no location data leaves the phone; during video prep, [`blur-faces.ts`](../src/lib/media/blur-faces.ts) (lazy-loading `@mediapipe/tasks-vision` via dynamic `import()`) can also detect and blur human faces on the device, falling back cleanly to metadata stripping and compression if browser WASM/model loading isn't available. The screen reports each on-phone privacy step while it works and once it's done. Owners can skip this and just describe.
3. **Describe**: words in English, Filipino or Taglish, or a voice note (typing is always offered), plus whether the pet bit someone. While a voice note records, a live meter ([`voice-levels.tsx`](../src/components/check/voice-levels.tsx)) shows the voice as bars from the browser's own audio analyser, moved with transforms only, and a timer toward the one-minute limit; with reduced motion the bars give way to a still dot.
4. **Where**: rotate and tap a low-poly 3D exam body ([`exam-body-3d.tsx`](../src/components/check/exam-body-3d.tsx), lazy-loading Three.js, React Three Fiber and the self-hosted Draco decoder in `public/draco/` on this step only; past problem areas from earlier checks and plans glow softly in `mango`), or pick a region from the accessible radio chips underneath. With reduced motion, the "Simple pet" setting, missing WebGL, or the "2D pet" toggle, it uses the 2D drawn avatar; it never mounts in emergency mode.
5. **Waiting**: the avatar is examined while the steps tick off. For owners each step is real, streamed from the triage route (below); the demo walks through them on a timer.

The result page (`/check/[id]`) reads a finalized result, never raw AI output. It shows the saved files through signed links that last 15 minutes (`getCheckMediaUrls` in [`checks.ts`](../src/lib/data/checks.ts)):

- **The clip**, with each moment the AI pointed out as a still frame from that point. Tapping one plays the clip from there ([`clip-moments.tsx`](../src/components/check/clip-moments.tsx)). The browser draws each still itself from the `#t=` time in the link, so nothing extra is stored. The demo's two sample checks play synthetic test clips (no real pets, people or homes) from `public/demo/`, mapped from their made-up storage paths in [`media.ts`](../src/lib/mock/media.ts); the demo never shows a delete button for them. With no clip to play (a clip that's gone, or a sample file the demo doesn't ship), the moments are a plain list with the time as a quiet note, "(at 0:04 in the video)", never a chip that looks tappable.
- The photo, the typed description, and the voice note with a player, its transcript and its English summary.
- The disclaimer saved with the result.

Home shows the latest finished check from the last 72 hours, and the avatar on Home and the check screen mirrors it (see [design-system.md](design-system.md#from-app-data-to-props)).

On a calm day (no plan, no recent check), Home asks the **daily check** ([`daily-check.tsx`](../src/components/home/daily-check.tsx)): "How's {name} today?", energy and eating in two taps with the check-in's options, in place of one of the two rows a phone shows. The pet shows the answers at once; an owner's are saved for the Manila day (`saveDailyCheck`, one per kind and day, answering again changes them), and the demo keeps them on the page. Anything other than normal says, in plain words, to keep an eye on the pet and to start a check or see the vet if it goes on; it points to Home's own "Start a check" rather than repeating it, and two taps never become an urgency. A day with the daily check answered counts toward the care streak, like a day with every dose given ([`careStreak`](../src/lib/home/streak.ts)), so a pet with no medicine can keep one.

A `go_now` result opens **emergency mode** instead: the emergency mood (white, still, no avatar), the plain instruction "Go to the nearest vet clinic or animal hospital now." (so it works without Maps), one "Go to a vet now" button that opens a Google Maps search for nearby clinics, and the vet summary button. If someone was bitten, both screens point to an Animal Bite Treatment Center: the note says so in plain words, then links to a Google Maps search for nearby bite centers inside the note, never as a second button next to "Go to a vet now".

**Saving a check** (signed-in owners): when the owner taps "Check …", the clip or photo and the voice note upload straight to the private bucket with signed URLs, into `{owner}/checks/` (`uploadCheckMedia` in [`upload-media.ts`](../src/lib/media/upload-media.ts), the same way as pet photos). Then `saveCheck` ([`check/actions.ts`](<../src/app/(app)/check/actions.ts>)) saves the pet, region, description, bite answer and urgent-sign answers, with the media paths, and the flow opens `/check/[id]`. The check starts as `analyzing`; owners can never write its result (see [database.md](database.md#symptom_checks)). If an upload or the save fails, the owner lands back on the last step with a plain message.

After saving, `saveCheck` runs the red-flag rules on the answers and the description; a match finalizes the check as `go_now` without the AI. The demo runs the same rules without saving (`previewRedFlags`) and shows emergency mode at `/check/urgent`, which is also where an owner's urgent check goes if it can't be saved.

**Triage** (signed-in owners): when no rule matched, the flow calls the streaming route `POST /api/checks/[id]/triage` ([`route.ts`](../src/app/api/checks/[id]/triage/route.ts)). It sends one JSON event per line (`TriageEvent` in [`check.ts`](../src/lib/types/check.ts)) as it works, and the waiting screen follows them ([`use-triage.ts`](../src/components/check/use-triage.ts)):

```mermaid
sequenceDiagram
    participant B as Browser
    participant R as Triage route
    participant S as Storage
    participant G as Gemini
    participant D as Database
    B->>R: POST /api/checks/{id}/triage
    R-->>B: step "urgent"
    R->>R: red-flag rules again
    R-->>B: step "media"
    R->>S: read the clip or photo and the voice note, as the owner
    R-->>B: step "ai"
    R->>G: one call with the media, words and region
    G-->>R: triage answer
    R-->>B: step "safety"
    R->>D: finalizeCheck saves the result
    R-->>B: done
    B->>B: open /check/{id}, which reads the saved result
```

- **Problems** (busy, a timeout, today's limit, an answer that doesn't fit, a dropped connection) show a calm screen with **Try again** where it can help. The check stays saved as `analyzing`, so a retry reuses its media without uploading again. Every problem screen says to go to a vet now if the pet seems worse.
- **Unfinished checks** (the owner left, or reached today's limit) are listed under "Earlier checks" as "Not finished yet". Their page offers **Finish the check**, which runs the same route ([`finish-check.tsx`](../src/components/check/finish-check.tsx)).
- A finished check only reports "done", so a retry or a second tab never makes another AI call. If the owner leaves mid-run, the route still finishes and saves the result.
- When today's triage quota is nearly used up, the first step says so before the owner starts.
- `AI_MODE=mock` runs every step, with a recorded answer in place of the Gemini call (see [pipelines.md](pipelines.md#symptom-triage)).

Screens read checks through `getCheck` and `getChecks` ([`src/lib/data/checks.ts`](../src/lib/data/checks.ts)): the sample checks in the demo, the owner's own otherwise. The demo saves nothing: the flow ends on the pet's latest recorded check, and the bite answer is passed as `?bitten=1`.

## Recovery, journal and vet summary

- **Starting a plan** (`/recovery/new?check=…`, from a result's "Start a recovery plan"): the owner names the plan and picks how often to check in (once or twice a day, or every other day), morning (9:00 AM) or evening (6:00 PM) Manila time, and for how long (3 days to 2 weeks). `startPlan` ([`recovery/actions.ts`](<../src/app/(app)/recovery/actions.ts>)) saves the plan with the result's urgency and "See a vet if…" signs, and every check-in as a row with its due time.
  - The first check-in is the first slot at least half the result's follow-up time away, so "check in again in 24 hours" lands on tomorrow morning ([`schedule.ts`](../src/lib/recovery/schedule.ts)).
  - One active plan per pet. A plan's urgency is written only by the server, so an owner can't lower it after a check-in raised it.
- **Recovery plan** (`/recovery`): the plan's urgency, what to watch for and the next check-in, with a gentle nudge when one is missed. Each medicine appears exactly as entered, with today's doses and a streak (`doseStreak`).
  - **Then and now** ([`then-and-now.tsx`](../src/components/recovery/then-and-now.tsx)): once a check-in is done, the clip from the check that started the plan sits beside a finished check-in's clip, labeled with the timeline's day names and that check-in's trend (icon, label and color). One button plays both from the start, muted; nothing plays by itself. The newest check-in is shown first, the others are a tap away, and a stop without a clip says so. The clips sit side by side only when the card is wide enough (a container query), so a desktop rail never squeezes them.
  - In the demo, Bantay's finished check-in plays a synthetic day-4 clip from `public/demo/`, and the check-in page never offers to delete it.
- **Medicines** (`/recovery/medicines/new`): the owner copies a medicine from the vet's prescription, word for word: its name, the instructions, the Manila times to give it, and the first and last days. Pawgaling never suggests a medicine or dose; it only records and reminds.
  - `addMedicine` ([`medicine-actions.ts`](<../src/app/(app)/recovery/medicine-actions.ts>)) gives each upcoming dose its own `reminders` row (kind `medication`), for up to two weeks ([`doseTimes`](../src/lib/recovery/schedule.ts)), sent like check-in reminders.
  - **Mark as given** saves a dose log, unique per dose time, and drops that dose's unsent reminder; **Undo** removes the log. The streak counts days with every dose marked.
  - A dose earlier today that isn't marked gets a gentle note: mark it if it was given, or ask the vet about a missed one. The avatar never changes for a missed dose.
  - Removing a medicine takes its reminders and logs with it, after a confirmation that says to stop a medicine only when the vet says so. Screens read a pet's recovery through `getPetRecovery` ([`data/recovery.ts`](../src/lib/data/recovery.ts)): the sample recovery in the demo, the owner's rows otherwise.
- **Check-in reminders:** every check-in gets its own `reminders` row (kind `check_in`), sent by the same Inngest, email and push path as record reminders ([`recovery/reminders.ts`](../src/lib/recovery/reminders.ts)). Those due within 36 hours get their event when the plan starts; the daily job hands over the rest. So each check-in is its own event, and no run sleeps for a whole recovery. A reminder opens the check-in; one for a dose opens the plan.
- **Check-in** (`/recovery/check-in`): the owner answers the next open check-in, early or late.
  - **Urgent signs first,** as in a symptom check. Any ticked sign is saved as an urgent symptom check (finalized as "Go to a vet now", no AI) and opens emergency mode; the scheduled check-in stays open for later.
  - Then better, same or worse; eating; energy; whether any of the plan's "See a vet if…" signs appeared; optional notes; and an optional new clip or photo through the symptom check's capture step.
  - `saveCheckIn` ([`recovery/actions.ts`](<../src/app/(app)/recovery/actions.ts>)) saves the file, then the answers. An answered check-in can't be answered again. Its unsent reminder is removed, and the red-flag rules run on the notes; a match finalizes it as "Go to a vet now" without the AI and opens emergency mode.
  - Then the **follow-up comparison** streams from `POST /api/check-ins/[id]/follow-up` (see [pipelines.md](pipelines.md#follow-up-comparison)) while the waiting screen follows its steps. The result is saved through `finalizeCheckIn`, which also sets the plan's urgency, and shown at `/recovery/check-in/[id]`. "Go to a vet now" opens emergency mode there.
  - If the comparison couldn't finish, the same retry screens as triage apply, and the check-in's page offers **Compare it now**.
  - The demo saves nothing. It shows the recorded "worse" comparison when the owner reports worse, not eating or a watched sign, and "better" otherwise, with the disclaimer and a note when the urgency went up.
- **Ending a plan:** "{name} is all better" or "Stop the plan", each after a confirmation. `endPlan` ([`recovery/actions.ts`](<../src/app/(app)/recovery/actions.ts>)) marks the plan `recovered` or `stopped` with today's Manila date.
  - Check-ins not answered yet go, with their reminders, and so do medicine reminders still to come.
  - Answered check-ins, medicines and dose logs stay for the journal and the vet summary.
  - "All better" writes the plan's **recap** with the writing models (see [pipelines.md](pipelines.md#recovery-recap)) and opens the **Galing!** celebration (`/recovery/galing`). The healed avatar celebrates once (not with reduced motion), above a storybook recap card: the recap's headline, story and highlights with the disclaimer, then the plan's dates, days, check-ins and doses marked. Without a recap (the AI was busy), the card shows the numbers alone. The demo saves nothing and shows the recorded recap.
- **Health Journal** (`/journal`): `journalEntries` gathers the pet's real checks, recoveries (a "Galing! All better" entry when one ends in recovery), check-ins and records, newest first; entries with media are polaroids.
- **Vet summary** (`/summary/[id]`): see [Vet summary](#vet-summary).

## Ask about {name}

A check's result and a recovery plan end with **Ask about {name}** ([`ask-panel.tsx`](../src/components/ask/ask-panel.tsx)): a turn-based conversation about one pet, in the calm results mood with no sound. The pet never answers; answers are in the app's neutral voice. It isn't on emergency screens.

```mermaid
sequenceDiagram
    participant B as Browser (AskPanel)
    participant A as askAboutPet (Server Action)
    participant S as src/lib/safety
    participant G as Gemini (writing models)
    participant D as Supabase
    B->>A: question + the check or plan
    A->>S: screenQuestion (red flags, medicine)
    alt a rule decides it
        S-->>A: emergency or the medicine reply
    else
        A->>D: askContext reads the check, plan, records, last questions
        A->>G: runAsk: one call
        G-->>A: answer
    end
    A->>S: finalizeAnswer
    S->>D: saves the question and its answer
    A-->>B: the answer, and emergency mode's link if it's one
```

- **One question, one server action** ([`ask/actions.ts`](<../src/app/(app)/ask/actions.ts>)), at most one AI call. The rules and the safety steps are in [safety.md](safety.md#questions-about-a-pet); the prompt is in [pipelines.md](pipelines.md#questions-about-a-pet).
- **The context** comes from [`askContext`](../src/lib/ask/context.ts), read with the owner's own access: the check or plan the panel is on, the pet's records and the last three questions there. A check or plan that isn't the owner's is left out, so its id is never saved.
- **Emergency mode:** an emergency answer opens `/check/urgent` straight away ([`emergencyHref`](../src/lib/ask/emergency.ts)): by rule code, like a ticked sign, or, for signs the AI listed that no rule matched, by the saved question's id, so the signs come from the database. The conversation then closes, with the "Go to a vet now" card in its place.
- **Each answer** shows its "See a vet if…" signs, the bite note when someone was bitten, **Add to vet questions** (the owner's question, in their words, goes on the vet summary under "The owner's questions"; `for_vet` is the only column they can change) and, when the owner described something new, **Start a symptom check**, which carries the question into the check's description through session storage ([`prefill.ts`](../src/lib/ask/prefill.ts)), never the URL.
- **The disclaimer** sits at the bottom of the panel once it holds an AI answer; before that, the result card above carries it.
- **Owners** see their conversation there ([`getPetQuestions`](../src/lib/data/questions.ts)) and two suggestions before the first question. Problems (busy, a timeout, today's limit of 20) show a short message and keep the typed question.
- **Say it instead:** owners can ask by voice, up to half a minute ([`use-voice-recorder.ts`](../src/lib/media/use-voice-recorder.ts)). The recording goes straight to their `checks/` folder with a signed upload URL (`uploadCheckMedia`), the action sends it with the question's context in the one call, and deletes it once answered; the transcript becomes the question. Typing always stays, and the demo, which never calls the AI, has no voice button.
- **Consent first:** questions go to Gemini, so an owner who agreed to a consent version from before questions existed sees **Read and agree** (to `/consent`, which brings them back) in place of the question form, and `askAboutPet` refuses a question without the current consent ([`askPanelProps`](../src/lib/ask/panel.ts)).
- **The demo** saves nothing. It suggests three questions per sample pet ([`src/lib/mock/questions.ts`](../src/lib/mock/questions.ts)), answered from recorded answers through the same safety steps, and runs the rules on anything typed: an emergency sign opens emergency mode and a medicine question gets the app's reply, with no AI. Other typed questions point back to the suggestions.

## From data to the avatar

Screens never set avatar props by hand. They pass the pet's data to `LivePetAvatar`, and [`use-pet-state.ts`](../src/components/avatar/use-pet-state.ts) maps it to the avatar contract. The rules are in [design-system.md](design-system.md#avatar).

## The pet avatar and rooms

`<PetAvatar />` and `<LiveRoom />` wrap the pet and its five rooms (living room, clinic corner, scrapbook nook, entryway, and backyard). The page's main pet is drawn by the Rive dog scene (`public/rive/dog.riv`) when it is a dog the scene supports; every other pet, and every room, is the lightweight SVG pet and drawn 2D art. See [design-system.md](design-system.md#avatar) for when each renderer is used.

- **Single state contract:** screens pass pet data to `LivePetAvatar` / `LiveRoom`, and [`use-pet-state.ts`](../src/components/avatar/use-pet-state.ts) maps it to `PetAvatarProps`. `LiveRoom` also carries `framePhoto`, `bowl`, `keepsakes`, `lighting`, and `nowIso` so the 2D `RoomDecor` layer and future Rive full scenes share one contract.
- **Room decor, bowl & wall frame:** [`RoomDecor`](../src/components/home/room-art.tsx) is shared by Home's [`PetStage`](../src/components/home/pet-stage.tsx) and [`GalingCelebration`](../src/components/recovery/galing-celebration.tsx). It renders four-part Manila-time ambient lighting, an earned `KeepsakeShelf` (linking to finished recovery recaps/plans), a `FoodBowl` wired live to `TodayCheckProvider` on calm days (`#daily-check`) or the latest recovery check-in's eating answer (`/recovery`), and a profile-photo-only wall frame linking to `/settings/pets/[petId]/avatar` (never a check or wound photo) paired with a `"Compare with photo"` popover.
- **Fallbacks & safety:** the SVG pet and drawn rooms stay available for reduced motion, the "Simple pet" setting, calm screens, and while (or if) the Rive file loads. Emergency mode hides the avatar and room decor completely, unmounting the Rive canvas.
- **Life & moments:** [`pet-moments.ts`](../src/components/avatar/pet-moments.ts) queues one-off moments (eating after a dose, waving after a good check-in); [`healing.ts`](../src/lib/recovery/healing.ts) scales recovery state; [`keepsakes.ts`](../src/lib/recovery/keepsakes.ts) derives earned keepsakes.

## Vet summary

`/summary/[id]` puts a pet's records together for the vet. The id can be a pet's (Records has "Vet summary for …"), a check's (the result's "Make a vet summary") or a recovery plan's; a check or plan makes sure that check is included. [`getVetSummary`](../src/lib/data/summary.ts) finds the pet, loads its checks, recovery ([`getPetRecovery`](../src/lib/data/recovery.ts)) and records, and [`buildVetSummary`](../src/lib/summary/build.ts) turns them into one plain-text shape, `VetSummary` ([`src/lib/types/summary.ts`](../src/lib/types/summary.ts)):

| Part                  | What's in it                                                                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The pet               | Name, species, breed (mixed or not), age and birth date (may be an estimate), sex, weight                                                                                                              |
| Symptom checks        | Finalized checks from the last 90 days, at most 5, newest first: urgency (label and color), the owner's words, where, a bite, urgent signs, what the check saw, the video's moments, what to watch for |
| Recovery              | Plans active or ended in the last 90 days: urgency, status, dates, completed check-ins (trend, eating, energy), and each medicine as entered with doses given out of doses due so far                  |
| Health records        | Vaccines, deworming and vet visits, newest first, with next due dates                                                                                                                                  |
| The owner's questions | Questions the owner added from "Ask about {name}", in their own words, oldest first (none in the demo or on older share links)                                                                         |

- The shape holds no ids, file paths or owner details, so the same object can be printed, saved as a PDF or frozen into a share link. Dates are written out in full ("Mar 14, 2026, 9:00 AM"), never "Yesterday", since a vet may read it days later.
- **Where the owner pointed** shows twice: "Where: Back left leg", and a plain side-view diagram of a pet with that region filled in ube ([`region-diagram.ts`](../src/lib/summary/region-diagram.ts)). It's deliberately neutral, not the cute avatar. The shapes are plain path data, drawn as SVG on the page and with react-pdf's own shapes in the PDF, so both match.
- [`SummaryDocument`](../src/components/summary/summary-document.tsx) renders it, ending with "Prepared … from the owner's records in Pawgaling", the companion-not-a-vet line and the AI disclaimer. Empty parts say so ("No symptom checks in the last 90 days.").
- Owners' recovery data arrives with the recovery feature, which fills in `getPetRecovery`; until then owners see "No recovery plan in the last 90 days" and the demo shows the sample recovery.

### The written part

Above the records, the summary can have a short **overview, timeline and questions for the vet**. AI drafts them from the summary's facts, and the owner checks and can change every line before sharing ([pipelines.md](pipelines.md#vet-summary-writing)). The owner's page shows the editor ([`written-editor.tsx`](../src/components/summary/written-editor.tsx)), keyed by the saved text so a new draft or a save starts it afresh. The shared page and the PDF show the saved text and who wrote it. The demo shows the sample pet's recorded text, read-only.

### PDF and share links

- **Download PDF** (`/summary/[id]/pdf`) makes the same summary as a PDF with react-pdf ([`pdf.tsx`](../src/lib/summary/pdf.tsx)): the same parts and words as the page (both use [`summary-words.ts`](../src/components/summary/summary-words.ts)), urgency as a colored dot with its label, and the AI disclaimer in English and Filipino plus page numbers on every page. It's named like `Bantay-vet-summary-2026-10-30.pdf` and uses Helvetica, which every PDF reader has. Print still works too. A line under the button suggests downloading it before the visit, since a saved PDF opens without signal and a share link doesn't.
- **Share with your vet** makes a link that opens the summary without an account: `/s/{token}`, and `/s/{token}/pdf` for its PDF. The owner picks how long it works (1, **7** or 30 days) and can **stop sharing** any open link, which takes effect straight away.
- **The QR code** shows the same link for the vet to scan from the owner's screen. `shareSummary` builds the full link from the page's origin and draws the code on the server ([`qr.ts`](../src/lib/summary/qr.ts), with `qrcode-generator`: no dependencies, level M error correction, a four-module quiet zone) as SVG path data, which the panel renders black on white. No QR library ships to the browser, and like the link, the code is shown once.

```mermaid
sequenceDiagram
  participant O as Owner
  participant A as shareSummary (Server Action)
  participant D as Database
  participant V as Vet (no account)
  O->>A: share for 7 days
  A->>A: getVetSummary: build from the owner's own rows
  A->>D: summary_links: SHA-256 of a new random token, frozen summary, expiry (secret key)
  A-->>O: /s/{token}, shown once
  O->>V: sends the link
  V->>D: /s/{token}: look up the token's hash (secret key)
  D-->>V: the frozen summary, while it's open
```

- **What a link shows** is frozen when it's made: later checks or edits don't change a link already sent. It holds no owner name, email, photos or videos, and the share panel says so.
- **The token** is 32 random bytes; only its SHA-256 is stored ([`links.ts`](../src/lib/summary/links.ts)), so the link can't be shown again. Open links are listed with when they stop working, and the owner can make a new one any time.
- **Unknown, expired and turned-off links** all show the same "This link doesn't open any more" page (and a 404 for the PDF), so a link's history isn't given away.
- **Shared pages** sit outside the app shell, ask search engines not to index them, and send no Referer, so the token can't leak to another site. Their PDF isn't cached.
- In the demo, the PDF works but sharing doesn't.
