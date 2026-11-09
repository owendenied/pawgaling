# Design system

How Pawgaling looks, reads and moves: the story behind the screens, the tokens, type, shape, the logo, layouts, components, motion and the three moods. Checked November 2026.

## The story: the pet's home

Pawgaling is the pet's home, and every section is a place in it. Screens should feel like rooms, not lists.

| Section  | Place                  | Feels like                                                                                 |
| -------- | ---------------------- | ------------------------------------------------------------------------------------------ |
| Home     | the living room        | The pet in its room: a capiz window showing Manila's sky, a banig mat, a polaroid, a plant |
| Check    | the clinic corner      | Quieter, tidy and focused (the results mood)                                               |
| Journal  | the scrapbook          | Polaroids, captions and tape; the one place with handmade touches                          |
| Records  | the drawer by the door | Neat, organized, practical                                                                 |
| Settings | none                   | Plain settings                                                                             |

- On desktop, each nav item shows its place as a small caption under the label ("Home", then "the living room"). On phones the nav shows plain labels only.
- The window's sky follows the time in Manila: morning (pale blue and mango), golden hour (mango, peach and coral bands) and night (deep ube with a few stars). Skies are flat bands of color, never gradients.
- The greeting follows Manila time too: "Magandang umaga", "Magandang hapon" or "Magandang gabi", then the owner's first name.

## Color tokens

Defined with `@theme` in [`src/app/globals.css`](../src/app/globals.css). Use the token classes (`bg-paper`, `text-muted`, `border-line`), never raw hex in components. The default Tailwind palette is switched off, so classes like `bg-blue-500` don't exist; only `white` and `black` are kept, for overlays.

| Token                      | Hex                   | Use                                                          |
| -------------------------- | --------------------- | ------------------------------------------------------------ |
| `ink`                      | `#2B2840`             | Text and icons                                               |
| `ink-soft`                 | `#4A4560`             | Long body copy                                               |
| `muted`                    | `#615C76`             | Secondary text                                               |
| `ube`                      | `#6B4FCB`             | Brand, primary buttons, links, the active nav item           |
| `ube-press`                | `#4F36A8`             | The bottom edge of ube buttons; selected text on `ube-tint`  |
| `ube-tint`                 | `#F2ECFF`             | Selected states                                              |
| `mango`                    | `#FFC23D`             | The sun, highlights, the paw on ube; `monitor` urgency       |
| `papaya`                   | `#FF8A5B`             | `see_vet_soon` urgency, warm accents                         |
| `calamansi`                | `#5FB33F`             | The healthy status dot, completed items                      |
| `gumamela`                 | `#E5484D`             | Emergency only, never decoration                             |
| `sky-tint` / `sky-ink`     | `#E1F1F9` / `#21759B` | Info and reminder icon tiles                                 |
| `mango-tint` / `mango-ink` | `#FFF0C9` / `#8A5A00` | Journal icon tiles                                           |
| `wall`                     | `#F3E2CC`             | The page on phones; the room's walls                         |
| `wall-light`               | `#F8E9D5`             | The landing page's room, a shade lighter than its page       |
| `room`                     | `#EFE0CB`             | The page on desktop                                          |
| `paper`                    | `#FFF8EF`             | Sheets, panels, the sidebar and nav; the results mood's page |
| `card`                     | `#FFFFFF`             | Rows, cards and polaroids sitting on paper                   |
| `line`                     | `#E2D4C2`             | Borders of secondary buttons and chips                       |
| `divider`                  | `#EADFCF`             | Hairlines, the switch track, neutral fills                   |

**Scene colors** are for the room's illustrations only, never for UI: `floor`, `planks`, `wood`, `wood-dark`, `leaf`, `leaf-dark`, `leaf-light`, `leaf-mid`, `trunk`, `rooftop`, `sun`, the night versions (`rooftop-night`, `tree-night`, `tree-night-dark`), the window's sky bands (`sky-morning-1` to `-4`, `sky-golden-1` to `-4`, `sky-night-1` to `-4`), the banig (`banig`, `banig-shade`, `banig-weave`, `banig-rim`, `mat-shadow`), the plant's pot (`pot`, `pot-rim`) the little photos (`photo-sky`, `photo-sun`) and the pet (`muzzle` for its muzzle and socks, `tongue`). Their values are in `globals.css`.

**Mixed shades** come from the tokens, never new hues: `gumamela-edge` (gumamela 70% with ink, the emergency button's edge) and `gumamela-tint` (gumamela 12% on white, behind small emergency text).

**Outside CSS** (the manifest, the browser's theme color, the app icons), the few colors needed are in [`brand-colors.ts`](../src/lib/design/brand-colors.ts); a unit test keeps them equal to `globals.css`. The reminder email and the vet summary PDF write their tokens out as hex too, since neither can read our CSS.

### Text on each color

WCAG 2.2 AA needs 4.5:1 for normal text, and 3:1 for large text (24px, or 18.66px bold) and for icons and other graphics. Checked November 2026.

| Text or graphic   | On                 | Contrast    | OK for                      |
| ----------------- | ------------------ | ----------- | --------------------------- |
| `ink`             | `paper` / `card`   | 13.5 / 14.2 | All text                    |
| `ink`             | `wall` / `room`    | 11.2 / 10.9 | All text                    |
| `ink-soft`        | `paper`            | 8.6         | All text                    |
| `muted`           | `paper` / `card`   | 6.0 / 6.4   | All text                    |
| `muted`           | `wall` / `room`    | 5.0 / 4.9   | All text                    |
| `ube`             | `paper` / `card`   | 5.5 / 5.8   | All text                    |
| `ube`             | `wall`             | 4.6         | All text                    |
| `ube`             | `room`             | 4.49        | **Not for text**            |
| `ube`             | `ube-tint`         | 5.1         | All text                    |
| `ube-press`       | `ube-tint`         | 7.5         | All text (selected chips)   |
| `white`           | `ube`              | 5.8         | All text                    |
| `mango-ink`       | `mango-tint`       | 5.2         | All text                    |
| `sky-ink`         | `sky-tint`         | 4.45        | **Icons only**              |
| `mango` (the paw) | `ube`              | 3.6         | **Graphics only**           |
| `ink`             | `mango` / `papaya` | 8.8 / 6.1   | All text                    |
| `ink`             | `calamansi`        | 5.4         | All text                    |
| `ink`             | `gumamela-tint`    | 12.2        | All text                    |
| `white`           | `gumamela`         | 3.9         | **Large text only (24px+)** |
| `gumamela`        | `paper`            | 3.7         | **Never text**              |
| `input` border    | `paper` / `card`   | 3.8 / 4.1   | Form field outlines         |
| `input` border    | `wall`             | 3.2         | Form field outlines         |

- Never put white or paper text on `mango`, `papaya`, `calamansi` or the tints.
- On desktop, links sit on `paper` panels, never straight on the `room` ground.
- The healthy dot (`calamansi`) always sits next to a text label, so it doesn't need 3:1 on its own.

### Gumamela rules

- **Gumamela is for emergencies only.** It never marks deletes, errors or anything else.
- **No small text on or in gumamela.** No text color reaches 4.5:1 on it.
- **Large text may sit on gumamela:** white, 24px or larger. The `emergency` button variant fixes that size.
- **Small emergency text** is `ink` on `gumamela-tint`, with a 2px `gumamela` border so the panel stands out (3.35:1 against the tint).

### Urgency

`<UrgencyBadge urgency=…>` ([`urgency-badge.tsx`](../src/components/design/urgency-badge.tsx)) is the one way to show an urgency level: icon, exact label and color together, never color alone.

| Urgency        | Label                                 | Icon  | Look                                        |
| -------------- | ------------------------------------- | ----- | ------------------------------------------- |
| `go_now`       | Go to a vet now                       | Siren | `ink` on `gumamela-tint`, `gumamela` border |
| `see_vet_soon` | See a vet within 24–48 hours          | Clock | `ink` on `papaya`                           |
| `monitor`      | Monitor at home and check in tomorrow | Eye   | `ink` on `mango`                            |

### shadcn/ui theme

The primitives in `src/components/ui/` use semantic colors like `bg-primary`. They're mapped onto the brand tokens in `:root` in `globals.css`: `background` is `paper`, `primary` is `ube`, `secondary` and `accent` are `ube-tint`, `border` is `divider`, `input` is ink at 55% mixed into `wall` (a warm grey), `ring` is `ube`, and `destructive` is `ink` (gumamela is for emergencies only).

`card` and `muted` are brand tokens, so shadcn's own `muted` surface doesn't exist: `bg-muted` is the text color. Restyle any component that `shadcn add` brings in to our tokens. There's no dark theme: `dark:` classes only apply under a `.dark` class, which the app never sets.

Form errors use `destructive` (ink): an alert icon plus a message that says what to fix, and an ink border on the field. Never red, and never color alone.

## Type

| Font    | Weights | Use                                                | Loaded in                                                      |
| ------- | ------- | -------------------------------------------------- | -------------------------------------------------------------- |
| Fredoka | 600     | Headings, buttons, the wordmark, polaroid captions | [`src/app/layout.tsx`](../src/app/layout.tsx) with `next/font` |
| Nunito  | 400–800 | Everything else (`font-sans`, the default)         | [`src/app/layout.tsx`](../src/app/layout.tsx) with `next/font` |

These two are the only fonts on every screen, the Health Journal and the recovery recap included. The one exception is the vet summary PDF, which uses Helvetica because every PDF reader has it ([architecture.md](architecture.md)). Every heading, `h1` to `h6`, is Fredoka 600 by default, with balanced line breaks; anything else opts in with `font-heading`. Paragraphs wrap so a single word is never left alone on the last line. Fredoka is loaded at 600 only and the page turns off synthetic bold, so a heading that still asks for a heavier weight renders at 600 instead of a smeared fake bold. `next/font` self-hosts the files at build time, so no request goes to Google when the app runs. Never Inter, Roboto or a system font.

| Role             | Phone                                           | Desktop                   |
| ---------------- | ----------------------------------------------- | ------------------------- |
| Page title       | Fredoka 28                                      | Fredoka 42 (on the stage) |
| Landing headline | Fredoka 44                                      | Fredoka 64                |
| Card headline    | Fredoka 22                                      | Fredoka 28                |
| Section title    | Fredoka 21                                      | Fredoka 22                |
| Body             | Nunito 15                                       | Nunito 15–18              |
| Caption          | Nunito 13                                       | Nunito 13                 |
| Eyebrow          | Nunito 800, 12–14px, 0.08em tracking, uppercase | Same                      |

Write sizes as arbitrary values (`text-[17px]`, `text-[28px]`), not as new theme names: `cn` reads an unknown name such as `text-title` as a color, so `cn("text-title text-ink")` silently drops the size.

## Shape

Not one radius everywhere. Tailwind's own scale covers most of it; the sizes in between are tokens.

| Thing                     | Radius | Class               |
| ------------------------- | ------ | ------------------- |
| Icon tiles, small buttons | 12px   | `rounded-xl`        |
| Rows, buttons             | 16px   | `rounded-2xl`       |
| Large buttons             | 18px   | `rounded-button-lg` |
| Cards                     | 24px   | `rounded-3xl`       |
| Desktop panels            | 26px   | `rounded-panel`     |
| The phone sheet's top     | 28px   | `rounded-t-sheet`   |
| The stage                 | 32px   | `rounded-4xl`       |
| Chips                     | Round  | `rounded-full`      |

`cn` doesn't know the custom radius names, so it can't resolve `rounded-2xl rounded-panel`. Give an element one radius class, never one class to override another.

## Depth

Solid and toy-like: objects stand on a hard edge, never a blur. Tailwind's blurred shadows are switched off.

| Shadow            | Value                       | Use                                              |
| ----------------- | --------------------------- | ------------------------------------------------ |
| Button edge       | `0 4px 0` in the edge color | Filled buttons, pressing down 2px on tap         |
| `shadow-row`      | `0 1px 0`, ink at 6%        | Rows on paper                                    |
| `shadow-card`     | `0 2px 0`, ink at 8%        | Cards                                            |
| `shadow-chip`     | `0 2px 0`, ink at 10%       | Chips, status pills                              |
| `shadow-polaroid` | `0 3px 0`, ink at 10%       | Polaroids                                        |
| `shadow-sheet`    | `0 -8px 24px`, ink at 8%    | The phone's Home sheet only: the one soft shadow |

The browser's own parts follow the palette as well: text selection is `ube-tint`, the caret, checkboxes and sliders are `ube`, and scrollbars are `line`.

**Focus:** every control shows a 3px `ube` ring on keyboard focus, 2px out (3px on chips, clear of the picked border). Write it as `outline-hidden focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ube`. Leave out `outline-solid` and the ring never shows: `outline-hidden` sets the outline style to none, and `outline-3` only sets the width. `outline-hidden`, unlike `outline-none`, still draws a ring in Windows high-contrast mode.

## Logo

- The lowercase wordmark **pawgaling** in Fredoka 600, with the **w** drawn as the w-paw: a thick rounded w with four toe beans above it.
- `<Wordmark>` ([`wordmark.tsx`](../src/components/brand/wordmark.tsx)) draws it as text plus an inline SVG, and screen readers read it as "pawgaling". The paw is 0.85 times the letter size tall and 1.1 times as wide as it is tall, sitting on the baseline. Set the size with a font-size class.
- Colors: ink letters with an ube paw on light surfaces (`tone="ink"`), white letters with a mango paw on ube (`tone="white"`). Nothing else. Never stretch it, outline it or add effects.
- The smallest wordmark is 18px. Below that, use the app icon.
- **App icon and favicon:** the white paw on an ube square with 25% rounded corners. The paw's shapes live once, in [`paw-mark.ts`](../src/lib/design/paw-mark.ts), and every icon is drawn from them:

| File                                                                          | What                                                                     |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [`src/app/icon.tsx`](../src/app/icon.tsx)                                     | The browser tab icon, as SVG                                             |
| [`src/app/apple-icon.tsx`](../src/app/apple-icon.tsx)                         | The iPhone Home Screen icon, a 180px PNG (iOS rounds the corners itself) |
| [`src/app/app-icons/[name]/route.tsx`](../src/app/app-icons/[name]/route.tsx) | The installed app's PNGs at 192 and 512, and a square maskable one       |

The manifest ([`manifest.ts`](../src/app/manifest.ts)) lists the PNGs. Its launch screen and the browser's theme color are `wall`, so the app opens into the room.

## Layouts

Phone and desktop are different designs, never one layout stretched.

- **Phone (under 768px):** the room fills the top half, and a paper sheet slides over the bottom with one thing (the news or the next reminder) and one primary action. The bottom nav has five items: Home, Journal, a raised Check in the middle, Records and Settings.
- **Tablet (768–1023px):** the sidebar becomes a top bar, with the stage on top and the panel below.
- **Desktop (1024px and up):** a paper sidebar (the wordmark, the pet switcher, the places nav with captions, Settings). The main area is a **stage** (the room, about three fifths of the width, with the page title on it) beside a **panel** (about two fifths: a status card with the main actions, Coming up, and From the scrapbook). The stage is as tall as the panel.
- **Landing page (`/`, signed out):** a header (the wordmark, How it works, Safety, Privacy, Sign in), then the hero: an eyebrow, "For the days between vet visits.", one paragraph, **Open Pawgaling** (primary), **Get the Android app** (secondary), the iPhone line under them and the sample pet on a line of its own. The room scene beside it shows a polaroid becoming the pet. Below: "A companion to veterinary care, never a replacement for it." and three numbered steps.

Check every screen at 390 × 844 and 1440 × 900.

### The shell

[`app-shell.tsx`](../src/components/shell/app-shell.tsx) puts the three layouts together; each one only shows at its own size.

| Size             | Navigation                                                     | File                                                         |
| ---------------- | -------------------------------------------------------------- | ------------------------------------------------------------ |
| Phone, under 768 | The bottom bar: plain labels, Check raised on its own ube edge | [`bottom-nav.tsx`](../src/components/shell/bottom-nav.tsx)   |
| Tablet, 768–1023 | A top bar with the wordmark and the places, no captions        | [`top-bar.tsx`](../src/components/shell/top-bar.tsx)         |
| Desktop, 1024 up | The paper sidebar: wordmark, Your pets, places with captions   | [`app-sidebar.tsx`](../src/components/shell/app-sidebar.tsx) |

- The nav items and their order live in [`nav-items.ts`](../src/components/shell/nav-items.ts): Home, Check, Journal, Records and Settings on the sidebar and top bar; Home, Journal, the raised Check, Records and Settings on phones. Each place has the same name everywhere. Each landmark is named "Main", and only one shows at a time.
- The current place is filled `ube` with white text on desktop and tablet. On phones it's `ube` text with a short `ube` bar above the icon, so it doesn't rely on color alone. A place's caption is part of the story, not its name: screen readers read just the label.
- Recovery counts as Home and the vet summary as Records (`also` in `nav-items.ts`), so a place is always lit.
- **On an emergency screen the navigation steps back** (the `emergency:` variant): the raised Check lies flat like the other tabs, the current place is only tinted, and the captions go. It stays on screen as the way out, but "Go to a vet now" is the one clear action.
- **Your pets** ([`sidebar-pets.tsx`](../src/components/shell/sidebar-pets.tsx)) lists the pets with their coat color (with a faint edge, so a white coat still shows), breed and age, then "Add a pet". A long list scrolls on its own, so the places never move. Switching keeps you in the same section, through the `pet` search parameter, as the pet chips do on smaller screens. The chips hide on desktop, so there's one switcher per screen.
- The sidebar comes first in the page, so keyboard users reach it before the content, after the skip link.
- Phones have no header: each screen starts with its own title, as the room does on Home.
- Page titles ([`page.tsx`](../src/components/shell/page.tsx)) are Fredoka 28 on phones, 36 on tablets and 42 on desktop.

### Home: the living room

[`home/page.tsx`](<../src/app/(app)/home/page.tsx>) is one set of elements laid out per size: the phone's room and sheet; from 768px the stage with the panel below it, and from 1024px beside it. Nothing is drawn twice, so each text appears once in the page.

- **The room** ([`room-art.tsx`](../src/components/home/room-art.tsx)): the capiz window, a polaroid of the pet in its own coat color, a plant (phones), the plank floor and the banig mat, all flat inline SVG from the scene tokens.
  - On phones it's laid out as shares of a 390 × 406 scene, `--scene-w` wide: the screen's width, but narrower on a short phone, so the room stays about the top half and the sheet keeps room for its button.
  - From 768px it's a stage with 32px corners whose furniture is sized by the stage's own width (`cqw`), so it scales the same way wherever the stage is.
  - From 1024px the stage stretches to the panel's height, up to the screen's, and stays pinned while a longer panel scrolls, so there's no empty band beside the panel and the pet stays in view. It never gets shorter than its own 81:80 shape. The window and the photos stand on the floor, so a taller stage only adds wall above them. The day and time join the greeting where the stage is at least 600px wide.
- **The sky** follows Manila time ([`time-of-day.ts`](../src/lib/format/time-of-day.ts)): morning from 5:30 AM, golden hour from 3:30 PM and night from 6 PM, with stars and a moon. The window carries `data-sky`.
- **The greeting** is "Magandang umaga" until noon, "Magandang hapon" until 6 PM, then "Magandang gabi", with the owner's first name when the sign-in profile has one (Google sign-ins do). Desktop adds the day and time in Manila. The title is "{name}'s room".
- **The status chip** sits under the title on phones and beside it from 768px, where it can't touch the pet at any size: "Feeling good" with a calamansi dot on calm days; "Recovering" or "Checked today" with an ube dot when there's news. The dot never stands for an urgency.
- **The status card** ([`status-card.tsx`](../src/components/home/status-card.tsx)) says how the pet is doing, worked out by [`status.ts`](../src/lib/home/status.ts) the same way the avatar is: an active recovery ("Pagaling ka, {name}!", the next check-in), a recent check ("Latest check", when it was made) or calm ("Nothing to follow up", the last check). The urgency badge sits under its headline. Home's words are the app's own: the AI's summary of a check stays on the result, with its disclaimer.
- **The one main action follows the status** (`homeActions`): the check-in once it's time, otherwise the recovery plan; a recent check's result; on a calm day, a new check. A new check is always one tap away on the nav's Check. On desktop the status card holds the main action and a second one.
- **Coming up** ([`coming-up.tsx`](../src/components/home/coming-up.tsx)): the next reminders, whenever they're due, with "See all records" beside the heading. A check-in or a dose opens the recovery plan, the rest Records. While a plan is on, the check-in reminder is left out, since the status card says when it is.
- **From the scrapbook** (desktop, [`scrapbook-strip.tsx`](../src/components/home/scrapbook-strip.tsx)): the three newest journal entries as tilted polaroids with their titles and days, each opening the journal.
- **Phones keep the sheet short:** one thing, then the main action, so nothing peeks out from under the button: the status card when there's news, or on a calm day Coming up with its first reminder. The rest is a tap away. If the sheet still runs past the screen, the action floats above the bottom bar and its raised Check, except on a phone under 760px tall, where it follows the sheet so it never covers part of the news; there it's a short scroll away, and Check is always in the nav. The sheet rises 24px into place in 240ms when Home opens (`animate-sheet-rise`, a CSS animation so it stays smooth while the page loads), and only fades with reduced motion.
- **Switching pets** on phones and tablets is the button at the top of the room, which shows the pet's coat ([`pet-menu.tsx`](../src/components/home/pet-menu.tsx)): the pets with their coat color, breed and age, and Add a pet. Settings is in the nav. It opens from the button, scaling up from 97% in 200ms, and closes a little faster, in 150ms.

### The landing page

[`(marketing)/page.tsx`](<../src/app/(marketing)/page.tsx>) is for visitors who aren't signed in; the proxy sends a signed-in owner from `/` straight to Home.

- The hero: the eyebrow, "For the days between vet visits.", one paragraph, **Open Pawgaling** (the web app, which asks a visitor to sign in) and **Get the Android app**, then the iPhone line and, on its own line, "Or try it with a sample pet". On phones "days between" stays together in the headline, so balancing doesn't leave "between" alone on a line. On phones the two buttons are full width and 56px tall, and the body text is 15px, so the headline, both buttons and the iPhone line fit above the fold on a 390 × 844 screen.
- **The sample pet** starts from a form, not a link, so prefetching can never switch the demo on. Its button ([`demo-button.tsx`](../src/components/landing/demo-button.tsx)) says "Opening the sample pet…" while the demo starts and can't be pressed twice. The page offers it again, as a secondary button, at the end of Safety.
- **The Android button** ([`android-note.tsx`](../src/components/landing/android-note.tsx)) opens a short note until the app exists: it's coming soon, and the web app works in the phone's browser for now. It's never a dead link. The note opens from the button like the pet menu.
- **The room** ([`landing-room.tsx`](../src/components/landing/landing-room.tsx)): the window at golden hour, the photo on the wall and a dashed arrow to the pet it became, on the banig. It's sized by its own width (`cqw`), so it's the same picture on any screen, on a `wall-light` ground, and at most 560px wide until it sits beside the hero on desktop. Only the pet moves.
- Below: How it works (the positioning line and the three numbered steps), the promises (Safety) and the footer's positioning statement with the privacy notice.
- The page is in the pet's-world mood, with a skip link past the header. Header links and the privacy link are 44px tall. If the page can't load, [`(marketing)/error.tsx`](<../src/app/(marketing)/error.tsx>) shows the wordmark, a calm "This page didn't load" and Try again.
- Polaroid captions are Fredoka 600 and never smaller than 12px, at any scene width.

## Components

### Buttons

[`src/components/ui/button.tsx`](../src/components/ui/button.tsx). Chunky and rounded, in Fredoka 600. Filled buttons stand on a solid bottom edge and press down 2px into it on tap, in 80ms; the edge shrinks by the same 2px, so the bottom stays put. Outlined and plain buttons have no edge and shrink to 98% instead. Hover darkens and never lightens, so text contrast can only go up.

| Variant       | Look                                      | Use                                           |
| ------------- | ----------------------------------------- | --------------------------------------------- |
| `default`     | `ube`, white text, `ube-press` edge       | The main action. One per screen               |
| `secondary`   | `card` white, 2px `line` border, ink text | Other actions                                 |
| `outline`     | Transparent, 2px `line` border            | Low-emphasis actions                          |
| `ghost`       | No border                                 | Icon buttons, toolbars                        |
| `destructive` | White, 2px `ink` border, `ink` edge       | Delete and other actions that can't be undone |
| `emergency`   | `gumamela`, white 24px text               | "Go to a vet now" only                        |
| `link`        | `ube` text                                | Inline links that act like buttons            |

- **Sizes:** `default` is 48px tall with 17px text, `sm` 40px, `lg` 56px with 18px text. Use `default` or larger for touch targets on phones.
- **Links that look like buttons:** put `buttonVariants({ variant })` on the `<Link>` instead of nesting a button in a link. It merges the classes with `cn`, so the variant's border and the emergency size win over the base and size classes exactly as they do on `<Button>`. The design preview at `/design` shows every variant both ways.
- **Disabled** buttons fade to 50% and lose their bottom edge, since they can't be pressed.
- **Destructive actions** use the `destructive` variant **plus a confirmation step**: a dialog that names what will be deleted and has a second `destructive` button to confirm. Never gumamela. The dialog is shadcn's `alert-dialog` ([`alert-dialog.tsx`](../src/components/ui/alert-dialog.tsx)), restyled like a card: it traps focus, closes on Escape and only fades.

### Cards and rows

- **Cards** ([`card.tsx`](../src/components/ui/card.tsx)): `card` white, 24px corners, no outline, on `shadow-card`. Titles are Fredoka 22. Never a gray-bordered box.
- **Coming up rows:** white on paper, a 40px tinted icon tile with 12px corners, a title in Nunito 700 15px and a subtitle in 13px `muted`. One on a phone, three on desktop.
- **Status chip:** a paper pill with a colored dot and a text label. Never color alone.
- **Polaroid:** a white frame with a slight tilt (−5° to 5°) and a Fredoka caption, on `shadow-polaroid`.
- **Icons:** 24px stroke icons with a 2px stroke and round caps. No emoji anywhere.

### Choices and switches

- **Chips** ([`chip.ts`](../src/components/ui/chip.ts)) are the one look for picking one of a few things: 44px tall, fully round, a `line` border on white on `shadow-chip`, and when picked an `ube` border with `ube-press` text on `ube-tint`. They shrink to 97% when pressed.
- **Choices** ([`choice-pills.tsx`](../src/components/ui/choice-pills.tsx)): chips on native radio inputs, so arrow keys and screen readers work. The pet switcher and the design preview's toggles use the same chips.
- **Switches:** for settings that are on or off, a checkbox with `role="switch"` inside its label, as in [`preference-switches.tsx`](../src/components/settings/preference-switches.tsx). The track is `divider` with an `input` border and a `muted` knob when off, and `ube` with a white knob when on, so the state shows in more than the track color. The knob jumps instead of sliding, so a switch never animates.

## Illustration

- Flat fills, at most three tones per object, and flat color bands for skies. No gradient washes, glow or glass.
- Local details, drawn simply: a capiz window grid, a banig weave, a mango tree, sari-sari-style rooftops.
- Drawn as inline SVG components, so their colors come from the tokens.
- One light direction (top-left) and no outlines in the living-room art.

## Motion

Presets live in [`src/lib/design/motion.ts`](../src/lib/design/motion.ts). Reuse them; don't tune new springs in components.

| Spring   | Feel                        | Use                                      |
| -------- | --------------------------- | ---------------------------------------- |
| `bouncy` | 0.45 s, plenty of overshoot | Rewards, celebrations, playful entrances |
| `snappy` | 0.25 s, a little overshoot  | Toggles, chips, tabs                     |
| `gentle` | 0.4 s, no overshoot         | Anything on a results screen             |

- **UI moves in 150–250ms**, easing out when something enters. Buttons press in 80ms. Things that answer a tap use the strong ease-out (`ease-out-strong`).
- **Only `transform` and `opacity` are animated.** A unit test checks the entrance presets.
- **In the scene, only the pet idles.** Nothing else loops.
- **Entrances:** `enter.fadeUp` and `enter.pop`, used with `initial="hidden" animate="shown"`.
- **Ask for transitions through the mood:** `useMoodTransition("bouncy")` returns the spring as designed in the pet's world, `gentle` on results screens, and an instant change in an emergency.
- **Reduced motion** (the device's setting or the in-app one): no idle and no slides, fades only. `<MotionPreferences>` wraps the app. It always follows the device setting, and the in-app setting (`updatePreferences({ reduceMotion: true })`, saved in the browser) turns motion down even when the device doesn't. Motion reads it from `MotionConfig`; CSS uses the `reduce-motion:` variant (for example `reduce-motion:transition-none`), which covers both settings. Don't use Tailwind's `motion-reduce:`, which only knows the device's.
- **Navigation doesn't animate.** People switch sections all day, so a tap only gets the 80ms press; there's no sliding indicator or page transition. Phones don't flash their own tap highlight.

## Moods

Every screen sits in one of three moods, and the moods win over every other rule here. Wrap each page in `<Page mood=…>` or `<ScreenMood mood="…">` from [`screen-mood.tsx`](../src/components/design/screen-mood.tsx). The rules live in [`src/lib/design/moods.ts`](../src/lib/design/moods.ts).

| Mood        | Screens                                                        | Page             | Motion                             | Sound | Avatar      |
| ----------- | -------------------------------------------------------------- | ---------------- | ---------------------------------- | ----- | ----------- |
| `petWorld`  | Home, Health Journal, rewards                                  | `wall`, the room | Springs as designed; the pet idles | Yes   | Shown       |
| `results`   | Symptom check flow and results, records, vet summary, settings | `paper`          | Gentle, no bounce; no scene motion | No    | Shown       |
| `emergency` | Emergency mode only                                            | White            | None: Motion skips every animation | No    | Steps aside |

- **Results:** calm copy, and urgency is always icon + label + color.
- **Emergency:** still. No scene, no pet, no motion and no sound, with one clear action ("Go to a vet now", the `emergency` button) plus the vet summary button. Small text follows the gumamela rules above. While an emergency screen shows, a rule in `globals.css` stops every CSS transition and animation on the whole page, the navigation included.
- **Sound:** a mood only allows sound effects; the owner's sound setting still has to be on.

## Copy

- Warm, short and specific. Filipino touches in greetings and celebrations ("Magandang hapon", "Galing!"), plain English for anything medical.
- Health information is written in the app's neutral voice. The pet never speaks medical results.
- No pileups of exclamation marks, no "Oops!", no filler.

## What we never do

Gradient blobs or washes · glass effects · cards with a colored left border · grids of icon + title + description tiles · emoji as icons · a centered hero with gradient text · default gray-bordered cards · one radius on everything · random "New!" badges · stock illustrations · placeholder text or invented numbers · Inter or Roboto · more than one primary button on a screen.

## Avatar

`<PetAvatar />` in [`src/components/avatar/`](../src/components/avatar/). **Rive** draws it from `public/rive/pawgaling-pet.riv`. The SVG pet (below, animated with Motion) stays as the fallback:

- while the Rive runtime and file load
- if they fail to load
- for a species whose artboard isn't finished yet

`RIVE_SPECIES` ([`rive-file.ts`](../src/components/avatar/rive-file.ts)) enables both species for a development preview when `NEXT_PUBLIC_RIVE_PREVIEW=1` and Supabase is unconfigured. Place a signed test export at `public/rive/pawgaling-pet.riv` for that session and keep watermarked exports out of Git. Other sessions use SVG so each owner's avatar reflects their saved traits.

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
- **View model:** `Pet`, with the named `White cat` instance for the cat portrait.

The development preview uses `DogHome`, `CatHome`, `DogHomePhone` and
`CatHomePhone` for the backyard. They use `HomeStateMachine` and a separate
`pet` and `scene` instance per avatar. Home sets `scene/timeOfDay` from
the Manila schedule.

The trait-enabled Rive candidate uses the two saved coat colors for fur and
accent shapes, with optional patches or tabby stripes. Build changes the
proportions around the paws' ground anchor. Ear and tail variants carry their
own hit targets and bandage positions. The default trait values keep the
golden dog and white cat reference artwork. Use a signed export from the
trait-enabled candidate to review these variants in the app.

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

### The SVG pet

[`svg-pet-avatar.tsx`](../src/components/avatar/svg-pet-avatar.tsx) and [`parts/shapes.tsx`](../src/components/avatar/parts/shapes.tsx) draw the pet as a vinyl toy, in a 240 × 200 box with the body facing left:

- **Chunky shapes:** a big round head in front of a pill-shaped body, short legs, and a soft shadow on the floor.
- **Three tones on each part:** the coat, an ink shade of 8–12% where the light doesn't reach (the head's lower right, the underside, the far legs and ear, the inside of pointy ears) and a white highlight from the top left. No outlines.
- **Glossy eyes** with two highlights, a glossy nose, a white muzzle and white socks on the near legs, and a tongue when a dog is happy.
- **An ube collar with a mango tag** under the chin. It moves with the head.
- **The coat comes from the pet:** `coatPrimary` everywhere, `coatSecondary` for patches and tabby stripes, and a light belly on a patched coat. As health drops, the whole pet, legs, ears and tail included, mixes toward white.
- **Every coat keeps a readable face** ([`parts/coat.ts`](../src/components/avatar/parts/coat.ts)). On a dark coat (black, dark brown), where ink would sit under 2:1, the eyes get a light rim and the brows, lids and whiskers turn light. On a coat close to the wall (white, cream, under 1.3:1), the head's shade goes up to 12%, the tail is drawn a shade darker, and the muzzle and socks turn pure white.
- **Moods read from the face and the head:** happy smiles with blush (and a tongue on a dog); neutral has a faint, calm smile; worried raises its brows, with a wavy mouth and a sweat drop, and its head sinks a little; unwell closes its eyes halfway with lids drooping outward, a small soft frown and a drooping, tilted head. Never angry brows: an unwell pet looks tired, not cross.
- **A bandage** is a wrap around a leg and an adhesive strip elsewhere, shaded like the rest of the toy, never outlined.
- **The shapes keep to the hit areas** in [`parts/regions.tsx`](../src/components/avatar/parts/regions.tsx), so a tap lands on the part it looks like. Move a shape and its hit area together, or not at all.

### Behavior

- **Idles** in the pet's world. The SVG avatar breathes (slower when energy is low), blinks, and wags when happy or neutral with enough energy. On results screens it keeps only breathing and blinking. The Rive avatar idles in the pet's world and holds still on results screens.
- **Reduced motion** (the device setting or the in-app one) stops all idling.
- **Holding still** uses the `reducedMotion` and `calm` fields. The `examined` field locks selection and holds the examination pose. On the region-picking step, `regionSelection` keeps the avatar still and accepts body-region taps. The check flow owns the selected region and mirrors it to the portrait. Choosing Back or Not sure clears the visible highlight. Only a direct tap reports `tappedArea`.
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
