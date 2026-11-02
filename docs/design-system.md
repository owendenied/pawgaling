# Design system

How Pawgaling looks and moves: color tokens, buttons and cards, type, motion and the three moods.

## Color tokens

Defined with `@theme` in [`src/app/globals.css`](../src/app/globals.css). Use the token classes (`bg-ube`, `text-ink`, `border-mango/40`), never raw hex in components.

| Token       | Hex       | Use                                    |
| ----------- | --------- | -------------------------------------- |
| `ube`       | `#7B5CD6` | Brand: buttons, links, headers         |
| `mango`     | `#FFC23D` | Highlights, rewards, `monitor` urgency |
| `calamansi` | `#6CC24A` | Healthy status, completed doses        |
| `sky`       | `#3FA7D6` | Information, reminders                 |
| `papaya`    | `#FF8A5B` | `see_vet_soon` urgency                 |
| `gumamela`  | `#E5484D` | Emergency only (`go_now` urgency)      |
| `cream`     | `#FFF7EC` | Backgrounds                            |
| `ink`       | `#2B2840` | Text                                   |

The default Tailwind palette is switched off, so classes like `bg-blue-500` don't exist. Only `white` and `black` are kept, for overlays and text on dark surfaces.

Urgency is never shown by color alone: always icon + label + color.

### Text on each color

WCAG 2.2 AA needs 4.5:1 for normal text and 3:1 for large text (24px, or 18.66px bold). Checked October 2026.

| Background      | Text color | Contrast | OK for                     |
| --------------- | ---------- | -------- | -------------------------- |
| `cream`         | `ink`      | 13.35    | All text                   |
| `cream`         | `ube`      | 4.55     | All text                   |
| `ube`           | `white`    | 4.83     | All text                   |
| `secondary`     | `ube-edge` | 5.71     | All text (selected states) |
| `mango`         | `ink`      | 8.81     | All text                   |
| `calamansi`     | `ink`      | 6.39     | All text                   |
| `papaya`        | `ink`      | 6.11     | All text                   |
| `sky`           | `ink`      | 5.21     | All text                   |
| `gumamela-tint` | `ink`      | 12.15    | All text                   |
| `gumamela`      | `white`    | 3.91     | **Large text only**        |
| `cream`         | `gumamela` | 3.68     | **Large text only**        |

Never put `white` or `cream` text on `mango`, `calamansi`, `sky` or `papaya`. For a selected item on the light `secondary` tint (the active nav item, the current pet), use `ube-edge` text: plain `ube` on that tint is only 4.14:1.

### Gumamela rules

Decided October 2026 (review of PR #2):

- **Gumamela is for emergencies only.** It never marks deletes, errors or anything else.
- **Gumamela is never used for small text,** neither as the text color nor behind it. No text color reaches 4.5:1 on it.
- **Large, bold text may sit on gumamela:** `white`, at least 20px extrabold. The `emergency` button variant enforces this size.
- **Small emergency text** is `ink` on `gumamela-tint` (12.15:1), with a 2px `gumamela` border so the panel stands out from the cream background (the border reaches 3.35:1 against the tint).

### Urgency badges

`<UrgencyBadge urgency=…>` ([`urgency-badge.tsx`](../src/components/design/urgency-badge.tsx)) is the one way to show an urgency level: icon, exact label and color together, never color alone.

| Urgency        | Icon  | Look                                        |
| -------------- | ----- | ------------------------------------------- |
| `go_now`       | Siren | `ink` on `gumamela-tint`, `gumamela` border |
| `see_vet_soon` | Clock | `ink` on `papaya`                           |
| `monitor`      | Eye   | `ink` on `mango`                            |

### Shades

Mixed from the tokens in `globals.css`, never new hues:

| Token           | Mix                      | Use                                 |
| --------------- | ------------------------ | ----------------------------------- |
| `ube-edge`      | `ube` 70% + `ink`        | Bottom edge of primary buttons      |
| `gumamela-edge` | `gumamela` 70% + `ink`   | Bottom edge of the emergency button |
| `gumamela-tint` | `gumamela` 12% + `white` | Panels behind small emergency text  |

### shadcn/ui theme

shadcn/ui components (in `src/components/ui/`) use semantic colors like `bg-primary`. These are mapped onto the brand tokens in `:root` in `globals.css`:

| Semantic color                   | Brand value                                                     |
| -------------------------------- | --------------------------------------------------------------- |
| `background` / `foreground`      | `cream` / `ink`                                                 |
| `card`, `popover`                | `white`, with `ink` text                                        |
| `primary` / `primary-foreground` | `ube` / `white`                                                 |
| `secondary`, `accent`            | `ube` at 12% on `white`, with `ink` text                        |
| `muted`                          | `ink` at 6% on `cream`                                          |
| `muted-foreground`               | `ink` at 75% on `cream` (5.48:1 or more on every surface above) |
| `border`                         | `ink` at 15% on `cream` (decorative lines)                      |
| `input`                          | `ink` at 55% on `cream` (3.39:1, so form fields stay visible)   |
| `ring`                           | `ube` (focus outline)                                           |
| `destructive`                    | `ink` (gumamela is for emergencies only)                        |
| `chart-1` … `chart-5`            | `ube`, `mango`, `calamansi`, `sky`, `papaya`                    |

The base radius is `1rem` for a rounded, chunky look. There's no dark theme: `dark:` classes only apply under a `.dark` class, which the app never sets.

Form errors use `destructive` (ink): an alert icon plus a message that says what to fix, and an ink border on the field. Never red, and never color alone.

## Buttons

[`src/components/ui/button.tsx`](../src/components/ui/button.tsx). Chunky and rounded, with a darker bottom edge that the button presses down into on tap. The press is instant rather than animated: only `transform` changes, so it needs no reduced-motion handling. Hover darkens and never lightens, so text contrast can only go up.

| Variant       | Look                                  | Use                                           |
| ------------- | ------------------------------------- | --------------------------------------------- |
| `default`     | `ube`, white text, `ube-edge`         | The main action on a screen                   |
| `secondary`   | White, ink text, light edge           | Other actions                                 |
| `outline`     | Transparent, light border and edge    | Low-emphasis actions                          |
| `ghost`       | No border or edge                     | Icon buttons, toolbars                        |
| `destructive` | White, 2px `ink` border, `ink` edge   | Delete and other actions that can't be undone |
| `emergency`   | `gumamela`, white 20px extrabold text | "Go to a vet now" only                        |
| `link`        | `ube` text                            | Inline links that act like buttons            |

- **Sizes:** `default` is 48px tall, `sm` 40px, `lg` 56px; icon sizes match. Use `default` or larger for touch targets on phones.
- **Links that look like buttons:** put `buttonVariants({ variant })` on the `<Link>` instead of nesting a button in a link.
- **Destructive actions** use the neutral `destructive` variant **plus a confirmation step**: a dialog that names what will be deleted and has a second `destructive` button to confirm. Never gumamela. The dialog is shadcn's `alert-dialog` ([`src/components/ui/alert-dialog.tsx`](../src/components/ui/alert-dialog.tsx)), restyled like a card: it traps focus, closes on Escape and only fades (no zoom). Deleting a record is the first use ([`delete-record-button.tsx`](../src/components/records/delete-record-button.tsx)).

## Switches

For settings that are on or off, use a checkbox with `role="switch"` inside its label, as in [`preference-switches.tsx`](../src/components/settings/preference-switches.tsx). The track is `muted` with an `input` border when off and `ube` when on. The knob jumps instead of sliding, so a switch never animates.

## Cards

[`src/components/ui/card.tsx`](../src/components/ui/card.tsx). White, a 2px `border` outline and the same 4px bottom edge as buttons, with `rounded-3xl` corners. Use `CardHeader`, `CardTitle` (extrabold), `CardDescription`, `CardContent` and `CardFooter` from the same file.

## Choices

[`src/components/ui/choice-pills.tsx`](../src/components/ui/choice-pills.tsx). For picking one of a few options (dog or cat, coat pattern), use `ChoicePills`: chunky pills with the button edge, built on native radio inputs, so arrow keys and screen readers work. The picked pill gets a `ube` border and `ube-edge` text on the light `secondary` tint (5.71:1; plain `ube` there is only 4.14:1).

## Type

| Font         | Use                                           | Loaded in                                                       |
| ------------ | --------------------------------------------- | --------------------------------------------------------------- |
| Nunito       | All UI text (`font-sans`, the default)        | [`src/app/layout.tsx`](../src/app/layout.tsx) with `next/font`  |
| Patrick Hand | Journal and recap headings only (`font-hand`) | The journal page with `next/font`, so other pages don't load it |

`next/font` self-hosts the files at build time, so no request goes to Google when the app runs.

## Motion

Presets live in [`src/lib/design/motion.ts`](../src/lib/design/motion.ts). Reuse them; don't tune new springs in components.

| Spring   | Feel                        | Use                                      |
| -------- | --------------------------- | ---------------------------------------- |
| `bouncy` | 0.45 s, plenty of overshoot | Rewards, celebrations, playful entrances |
| `snappy` | 0.25 s, a little overshoot  | Toggles, chips, tabs                     |
| `gentle` | 0.4 s, no overshoot         | Anything on a results screen             |

- **Entrances:** `enter.fadeUp` and `enter.pop`, used with `initial="hidden" animate="shown"`.
- **Only `transform` and `opacity` are animated.** A unit test checks the entrance presets.
- **Ask for transitions through the mood:** `useMoodTransition("bouncy")` returns the spring as designed in the pet's world, `gentle` on results screens, and an instant change in an emergency.
- **Reduced motion:** `<MotionPreferences>` wraps the app. It always follows the device setting, and the in-app setting (`updatePreferences({ reduceMotion: true })`, saved in the browser for now) turns motion down even when the device doesn't.

## Moods

Every screen sits in one of three moods. Wrap each page in `<ScreenMood mood="…">` from [`src/components/design/screen-mood.tsx`](../src/components/design/screen-mood.tsx). Its rules live in [`src/lib/design/moods.ts`](../src/lib/design/moods.ts).

| Mood        | Screens                                                        | Background             | Motion                             | Sound | Avatar      |
| ----------- | -------------------------------------------------------------- | ---------------------- | ---------------------------------- | ----- | ----------- |
| `petWorld`  | Home, Health Journal, rewards                                  | Cream with paper grain | Springs as designed                | Yes   | Shown       |
| `results`   | Symptom check flow and results, records, vet summary, settings | Plain cream            | Gentle, no bounce                  | No    | Shown       |
| `emergency` | Emergency mode only                                            | White                  | None: Motion skips every animation | No    | Steps aside |

- **Results:** urgency is always icon + label + color.
- **Emergency:** one clear action ("Go to a vet now", the `emergency` button) plus the vet summary button, with no playful copy. Small text follows the gumamela rules above.
- **Sound:** a mood only allows sound effects; the owner's sound setting still has to be on.

## Avatar

`<PetAvatar />` in [`src/components/avatar/`](../src/components/avatar/). **Rive** draws it from `public/rive/pawgaling-pet.riv`. The placeholder SVG art (flat shapes animated with Motion) stays as the fallback:

- while the Rive runtime and file load
- if they fail to load
- for a species whose artboard isn't finished yet

Rive starts only for the species listed in `RIVE_SPECIES` ([`rive-file.ts`](../src/components/avatar/rive-file.ts)). Rive logs a console error for a missing file or artboard, so the app never asks for one the list doesn't name. Add `"dog"` when the file lands, and `"cat"` when its artboard does.

The Rive runtime (`@rive-app/react-canvas`) loads only in the browser, and only on pages that draw a Rive avatar. Its WASM (about 2 MB) is served by the app itself, never a CDN: [`scripts/copy-rive-wasm.mjs`](../scripts/copy-rive-wasm.mjs) copies `rive.wasm` and `rive_fallback.wasm` from the installed package into `public/rive/` before `pnpm dev` and `pnpm build`, so they always match the package version. The copies are gitignored.

### The contract

Everything outside `src/components/avatar/` builds against these props only ([`types.ts`](../src/components/avatar/types.ts)), so the renderer can change without touching any screen.

| Prop                             | Values                                                                           |
| -------------------------------- | -------------------------------------------------------------------------------- |
| `species`                        | `dog` or `cat`                                                                   |
| `coatPrimary`, `coatSecondary`   | Hex colors                                                                       |
| `pattern`                        | 0 solid, 1 patches, 2 tabby                                                      |
| `ears`, `tail`                   | 0 or 1 (two variants each, per species)                                          |
| `build`                          | 0 small, 1 medium, 2 large                                                       |
| `health`, `energy`               | 0–100                                                                            |
| `mood`                           | 0 happy, 1 neutral, 2 worried, 3 unwell                                          |
| `bandage`                        | Body region number from `bodyRegionNumber()` (head 1 … tail 12); 0 = none        |
| `examined`                       | `true` while the AI works on a check                                             |
| `celebrate()`, `eat()`, `wave()` | One-off actions, called through a `ref`                                          |
| `onRegionTap(region)`            | Tap-to-point: taps on the picture report the region. Pointer only (see Behavior) |
| `aria-label`                     | Real text for screen readers, e.g. "Bantay, looking a little worried"            |

### Rive file

State machine inputs are deprecated in Rive, so everything goes through one view model.

- **File:** `public/rive/pawgaling-pet.riv`, with artboards `Dog` and `Cat` and the state machine `PetStateMachine`.
- **View model:** `Pet`, the default for both artboards.

| Property                       | Type    | Values                                                                                                                                                         |
| ------------------------------ | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `coatPrimary`, `coatSecondary` | Color   | From the hex props                                                                                                                                             |
| `pattern`                      | Enum    | `solid`, `patches`, `tabby`                                                                                                                                    |
| `build`                        | Enum    | `small`, `medium`, `large`                                                                                                                                     |
| `ears`, `tail`                 | Number  | Variant index, starting at 0                                                                                                                                   |
| `health`, `energy`             | Number  | 0–100                                                                                                                                                          |
| `mood`                         | Enum    | `happy`, `neutral`, `worried`, `unwell`                                                                                                                        |
| `bandageArea`                  | Enum    | `none`, then the 12 regions: `head`, `eyes`, `ears`, `mouth`, `chest`, `belly`, `back`, `frontLeftLeg`, `frontRightLeg`, `backLeftLeg`, `backRightLeg`, `tail` |
| `examined`                     | Boolean | `true` while the AI works                                                                                                                                      |
| `celebrate`, `eat`, `wave`     | Trigger | One-off actions                                                                                                                                                |
| `tappedArea`                   | Enum    | Same values as `bandageArea`, set by Rive listeners on each region's hit area                                                                                  |

- Enum values are listed in the order of the prop numbers they replace, so `mood` 2 is `worried`. A unit test keeps the two in step.
- Unknown or missing values fall back to the first option without breaking: a newer variant draws variant 0, and an unknown body area draws `none`. Health and energy are clamped to 0–100.
- A property the file doesn't have yet is skipped, so a file still being drawn never breaks the app.
- The app resets `tappedArea` to `none` right after reading it, so tapping the same spot twice is reported twice. Don't drive the art from it.

[`toPetViewModel`](../src/components/avatar/use-pet-state.ts) does the whole mapping, and `regionFromTappedArea` turns a tap back into a body region.

### Behavior

- **Idles** in the pet's world. The SVG avatar breathes (slower when energy is low), blinks, and wags when happy or neutral with enough energy; on results screens it keeps only breathing and blinking. The Rive avatar idles as the file's state machine says in the pet's world, and holds still on results screens (below), since the file has no calm input.
- **Reduced motion** (the device setting or the in-app one) stops all idling.
- **Holding still** (reduced motion, or a results screen for the Rive avatar): the Rive avatar appears once its pose has settled (0.6 s, hidden behind the SVG), then stops drawing. The state machine keeps running, so taps still work. One-off actions are skipped. Keep the file's transitions short, so a later change, such as a new mood, settles quickly.
- **Tap-to-point** is pointer only: neither the SVG hit areas nor the Rive canvas can be focused. **Any screen that passes `onRegionTap` must also provide its own accessible list of regions**, wired to the same handler, like the symptom check's "Where does it hurt?" pills (which also show the selection and offer "Not sure").
- **Steps aside** on emergency screens: it renders nothing inside `<ScreenMood mood="emergency">`.
- **Never delivers medical results.** It only reacts; results are written in the app's neutral voice.

### From app data to props

[`use-pet-state.ts`](../src/components/avatar/use-pet-state.ts) is the only place that decides how the avatar looks (`derivePetState`, or the `usePetState` hook), and the only place that maps it to the Rive view model (`toPetViewModel`):

| Situation                 | Health, energy, mood                                                                                     | Bandage         |
| ------------------------- | -------------------------------------------------------------------------------------------------------- | --------------- |
| Active recovery plan      | Set by the plan's urgency; the latest check-in's trend moves health ±15; energy from the check-in answer | Affected region |
| Recent check, no plan yet | Set by the check's urgency                                                                               | None            |
| Nothing going on          | Happy and healthy                                                                                        | None            |

A "recent check" is the pet's newest finished symptom check from the last 72 hours (`recentCheck` in [`check.ts`](../src/lib/types/check.ts)): the "within 24–48 hours" window, plus a day. Home and the check screen pass it in; after that the avatar is back to healthy unless a recovery plan says otherwise.

By urgency: `go_now` → unwell, `see_vet_soon` → worried, `monitor` → neutral. Missed check-ins and doses never change the avatar: they get a gentle nudge elsewhere, never a sad pet.
