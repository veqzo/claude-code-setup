---
name: signalbox Docs site
description: Docs for signalbox in the design system of veqzo.dev. Dark mode only.
colors:
  ground: "#08090a"
  raised: "#0f1011"
  hover: "#151617"
  line: "#ffffff14"
  line-strong: "#ffffff26"
  text: "#f7f8f8"
  text-2: "#b4b8bf"
  text-3: "#8a8f98"
  text-4: "#50545a"
  signal: "#8ee6b0"
  signal-dim: "#8ee6b033"
  diff-remove: "#e88a8a"
  backdrop: "#00000099"
typography:
  wordmark:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(3.5rem, 9vw, 6rem)"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.045em"
  page-title:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.035em"
  role-line:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  section-title:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.625
  ui:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
  mono:
    fontFamily: "Geist Mono Variable, ui-monospace, Menlo, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
  pill: "999px"
spacing:
  1: "4px"
  2: "8px"
  3: "12px"
  4: "16px"
  5: "20px"
  6: "24px"
  7: "28px"
  8: "32px"
  10: "40px"
  12: "48px"
  14: "56px"
  16: "64px"
  18: "72px"
  24: "96px"
  30: "120px"
components:
  button-primary:
    backgroundColor: "{colors.text}"
    textColor: "{colors.ground}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  button-secondary-hover:
    backgroundColor: "{colors.hover}"
  panel:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.xl}"
  tag:
    textColor: "{colors.text-3}"
    typography: "{typography.mono}"
    rounded: "{rounded.sm}"
    padding: "1px 6px"
  sidebar-link-current:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "5px 10px"
---

# Design System: signalbox Docs site

Status: built and verified on the Docs site (ticket #19), implementing the direction approved on 2026-12-06 (ticket #18).

## Overview

The Docs site uses the design system of the owner's portfolio, veqzo.dev. The two sites must read as one brand. The site is a Read surface: structure comes first, then a calm reading experience.

- Dark mode only. Set `color-scheme: dark` and `data-theme="dark"`. There is no light theme and no theme toggle.
- Keep the Starlight structure (header, search, sidebar, page frame, previous and next links) and restyle it with these tokens. Do not ship stock Starlight colours or components.
- Near-black ground, raised panels with hairline lines, grey text steps, and one green accent.
- Every value in the CSS is a custom property in `site/src/styles/tokens.css`, consumed across `site/src/styles/theme.css`, `site/src/styles/home.css`, and `site/src/styles/docs.css`. No raw hex or px values in components.

## Colors

### Primary

- **signal** `#8ee6b0`: the only accent. **signal-dim** is its 20 % ring and selection colour.

### Neutral

- **ground** `#08090a`: page background.
- **raised** `#0f1011`: panels, the facts box, the search dialog, previous and next links.
- **hover** `#151617`: hover and current-item fill, inline code background.
- **line** `#ffffff14`: hairlines between rows. **line-strong** `#ffffff26`: borders of buttons, inputs, tags, and timeline spines.
- **text** `#f7f8f8`: titles and strong text. **text-2** `#b4b8bf`: body text and leads. **text-3** `#8a8f98`: labels, descriptions, lever numbers, counts, trigger metadata, search hints, breadcrumbs, and mono metadata. **text-4** `#50545a`: icons, chevrons, non-green dots, and underline rules only. Never use it for text (2.5:1 contrast ratio on ground).
- **backdrop** `#00000099`: the layer behind the search dialog and the drawer.
- **diff-remove** `#e88a8a`: only the removed-line count in a patch. The added-line count uses **signal**.

### Named Rules

- **Green means "now".** Use **signal** only for these: a skill that runs now in a Paseo worker, the "Shipped" step of a source timeline, the moving worker dots in the hero, the number of the current page in the sidebar and the search list, the "On this page" marker, the focus ring, and the ring of the section rail icons. Never use green for decoration, headings, or buttons.
- **No second accent.** Workflow phases do not get colours. Phases are told apart by labels and numbers.
- **Contrast.** Body text (text-2 on ground or raised) and labels (text-3 on ground or raised) meet WCAG AA.

## Typography

- **Geist Variable** for all text. **Geist Mono Variable** only for numbers, dates, counts, commands, file paths, keyboard keys, and tags.
- Self-host both fonts in `site/` via `@fontsource-variable/geist` and `@fontsource-variable/geist-mono`. Do not load fonts from a third-party host.

### Hierarchy

| Role | Size | Weight | Use |
|---|---|---|---|
| wordmark | 56–96 px (fluid) | 600 | "signalbox" on the home page only |
| page-title | 40 px, 32 px on phones | 600 | `h1` of each page |
| role-line | 24 px, 20 px on phones | 400 | the grey line under the wordmark |
| section-title | 22 px | 600 | `h2` in the page body |
| lead | 18 px | 400 | the first paragraph under a page title |
| body | 15 px / 1.625 | 400 | running text, max width 68ch |
| ui | 13.5–14 px | 500 | navigation, buttons, rows, facts |
| mono | 11.5–12.5 px | 400 | lever numbers, counts, tags, breadcrumbs, status |

### Named Rules

- **Lever numbers.** Each skill has a two-digit number 01–26. The build calculates it: the workflow order first (Shape, Plan, Build, Review and ship), then the Toolbox in alphabetical order. Show it in mono **text-3**. Nobody keeps the numbers by hand.
- **Tight titles.** Titles use negative letter spacing as in the table. Body text uses none.
- No all-caps eyebrow labels above titles.

## Layout

- Spacing uses the 4 px grid in the `spacing` tokens.
- Content width on the home page: 1024 px plus 24 px side padding.
- Skill and guide pages: a three-column frame, max 1400 px: sidebar 260 px, reading column (body max 68ch), facts column 300 px, 48 px gaps.
- The header is 56 px high and sticky, with a blurred **ground** background at 88 % opacity.
- More space above a heading than below it: `h2` has 48 px above and 12 px below.

### Home page rules

1. **Hero, first viewport.** Left: the wordmark, the role line, a pitch of two sentences (max 52ch, text-3), then a white Install button and an outlined "Read the workflow" button. Right: a hairline track drawing (line-strong strokes) in which green dots move along the worker tracks, with mono labels such as `#12 claude`. The drawing is decoration; it is hidden for screen readers.
2. **Install panel.** One panel, header "Install" with a mono count (`2 ways`). One row per install path: icon box, bold name, the command in mono, a Copy button, and a footer link to `/install/`. Copy changes to "Copied" for 1.6 s.
3. **Workflow section.** A section rail on the left (ringed circle icon, title, one-line description; sticky). On the right, one panel with a sticky jump bar (Shape, Plan, Build, Review and ship, Toolbox), mono phase labels, and timeline rows: mono number and trigger in the left column, a spine with a dot, the skill name with its runner in grey, a one-line description, and an arrow that slides in on hover. A row has a green dot only when the skill runs in a Paseo worker.
4. **Guides section.** The same rail and panel, with one row per guide.
5. **Footer.** A hairline on top, credits to the upstream authors, and the "not affiliated" line.
6. No feature cards, no stats, no testimonials, no gradient.

### Phone rules

- Under 64 rem: the docs frame becomes one column. The sidebar moves into the drawer. The facts box comes after the page head. "On this page" is hidden.
- Under 48 rem: the header shows the brand, the GitHub icon, and a menu button. The menu opens a drawer from the left (max 320 px) with search, an `Install` link, the sidebar filter, and the full sidebar. The hero drawing is hidden. Rows and timeline rows stack into two columns. The rail is not sticky.
- Touch targets are at least 32 px high.

## Elevation & Depth

- Depth comes from the **raised** colour and hairlines, not from shadows.
- One shadow only: the search dialog (`0 24px 64px rgb(0 0 0 / 0.55)`) over a 60 % black backdrop.

## Shapes

- Radii: 4 px for tags, inline code, and keys; 6 px for buttons, inputs, and nav items; 8 px for previous and next links; 12 px for panels and the search dialog; pill for the draft marker and status chips.
- Icons: 16 px line icons, 1.6 px stroke, round caps. No emoji.

## Components

### Buttons

- **Primary:** white fill, ground-colour text. Only one per view (Install).
- **Secondary:** transparent with a line-strong border; hover fill **hover**.
- **Header buttons:** 32 px high. Hero buttons: 40 px high.

### Chips

- **Tag:** mono, text-3, line-strong border, radius 4 px.
- **Draft marker:** a mono pill with a dashed border and a hollow dot, text "Draft · not approved". Put it on every "Why it is in my setup" text that the owner has not approved yet. Write it as `:::caution[Draft]` above the text; docs.css styles it.
- **Status:** mono text-3 with a 6 px dot. A green dot with a dim ring means "runs now".

### Cards / Containers

- **Panel:** raised fill, line border, 12 px radius, `overflow: clip` so sticky children work. A panel header has a bold title on the left and mono metadata on the right. Rows inside a panel are split by hairlines. Never put a panel inside a panel.

### Inputs / Fields

- **Search:** a header button with an icon, "Search docs", and a `Ctrl K` key (`⌘ K` on Apple platforms). `Ctrl K`, `Cmd K` and `/` open a dialog. The dialog ranks pages from the site catalog as the visitor types (supplemented by Pagefind body search in production), shows the lever number and the group, and supports the arrow keys and Enter. Empty state: "No page matches. Try a skill name such as `tdd`."
- **Sidebar filter:** a 32 px input at the top of the sidebar. It hides links and groups that do not match.
- Hide the browser's native clear button in search inputs.

### Navigation

- **Sidebar:** collapsible groups (Shape, Plan, Build, Review and ship, Toolbox, Guides) with a count in mono. The group of the current page is open. Each skill link shows its lever number. The current link has a **hover** fill and a green number.
- **Breadcrumb:** mono, for example "Skills / Build / 05".
- **Previous and next:** two raised links at the end of each page. Each shows the direction, the phase, the lever number, and the page name.

### Fact box (Skill pages)

- A sticky panel in the right column (static on phones, after the page head).
- Header: "Facts" on the left, the group and lever number in mono on the right.
- Key/value rows, key in text-3 (96 px column), value in text with weight 500: **Runner**, **Provider**, **Trigger**, **Command** (inline code), **Source** (upstream and patched, or own skill). Runner shows a green dot only for a Paseo worker.
- Under the rows: "On this page", a list of the page sections with a 1 px line on the left and a green marker that slides to the section in view. Guide and Install pages render this sticky "On this page" panel alone in the right column (hidden under 64 rem).
- All values come from the repo data. Nobody types them by hand.

### Source and patch timeline

- A panel with timeline rows: Upstream (repo, path, commit), Local patch (patch file, files, `+n` in signal, `−n` in diff-remove), Shipped (green dot).

## Motion

- One curve for all motion: `cubic-bezier(.16, 1, .3, 1)`.
- Page head and content rise 10 px and fade in once on load (0.7 s).
- Hero: green dots move along the worker tracks (6 s loop, the second dot starts 1.8 s later).
- Hover: row arrows slide in (0.3 s); fills change in 0.15 s.
- The search dialog and the drawer open with a short slide (0.25–0.3 s).
- With `prefers-reduced-motion: reduce`, all animations and transitions stop, and the hero shows still dots.
- No bounce or elastic easing. Do not animate every element.

## Do's and Don'ts

### Do:

- Use the tokens in this file for every colour, size, radius, and space.
- Keep green for "now" only.
- Mark every text that the owner has not approved with the draft marker.
- Credit the upstream authors where their work appears.

### Don't:

- Don't add a light theme or a theme toggle.
- Don't use gradient text, glow, glassmorphism as decoration, coloured side borders, nested panels, or emoji icons.
- Don't use a second accent colour or colour the workflow phases.
- Don't copy text, layout, or structure from aihero.dev.
- Don't load fonts from a third-party host.
