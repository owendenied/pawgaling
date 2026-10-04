# Design system

How Pawgaling looks: color tokens and type. Motion presets, the three moods and the avatar contract are added here as they're built.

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

| Background  | Text color | Contrast | OK for              |
| ----------- | ---------- | -------- | ------------------- |
| `cream`     | `ink`      | 13.35    | All text            |
| `cream`     | `ube`      | 4.55     | All text            |
| `ube`       | `white`    | 4.83     | All text            |
| `mango`     | `ink`      | 8.81     | All text            |
| `calamansi` | `ink`      | 6.39     | All text            |
| `papaya`    | `ink`      | 6.11     | All text            |
| `sky`       | `ink`      | 5.21     | All text            |
| `gumamela`  | `white`    | 3.91     | **Large text only** |
| `cream`     | `gumamela` | 3.68     | **Large text only** |

No text color reaches 4.5:1 on `gumamela`, so keep text on it large and bold (like the "Go to a vet now" button), and put smaller emergency text in `ink` on `cream`. Never put `white` or `cream` text on `mango`, `calamansi`, `sky` or `papaya`.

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
| `destructive`                    | `gumamela`                                                      |
| `chart-1` … `chart-5`            | `ube`, `mango`, `calamansi`, `sky`, `papaya`                    |

The base radius is `1rem` for a rounded, chunky look. There's no dark theme: `dark:` classes only apply under a `.dark` class, which the app never sets.

## Type

| Font         | Use                                             | Loaded in                                                      |
| ------------ | ----------------------------------------------- | -------------------------------------------------------------- |
| Nunito       | All UI text (`font-sans`, the default)          | [`src/app/layout.tsx`](../src/app/layout.tsx) with `next/font` |
| Patrick Hand | Health Journal and recovery recap headings only | Added with the journal                                         |

`next/font` self-hosts the files at build time, so no request goes to Google when the app runs.
