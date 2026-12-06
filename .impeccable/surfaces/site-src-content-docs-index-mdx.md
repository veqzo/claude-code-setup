---
version: 1
slug: "site-src-content-docs-index-mdx"
primary_target: "site/src/content/docs/index.mdx"
related_targets: ["site/src/content/docs/skills","site/src/content/docs/install.md"]
---

# Docs site (docs.veqzo.dev)

## Scope and mode

Mode: Read, on every page, the home page included. Scope: the Starlight site in `site/`: home page, Install page, 26 Skill pages, 4 guides. Dark mode only. Phone and desktop.

## Audience, job, constraints

- Visiting developers first, the owner second.
- Job: install the plugin, then understand how the 26 skills connect and where each one comes from.
- Keep the Starlight structure (search, sidebar, page frame) and skin it. No theme toggle.
- Brand pin by the owner (2026-12-06): the site must look exactly like the owner's portfolio, veqzo.dev. The portfolio's design system is the visual source of truth.

## Direction contract

THESIS: Docs that read like a page of the owner's portfolio, not stock Starlight. Refuse the default docs shell with a coloured hero, feature cards and a theme toggle.

OWN-WORLD: The veqzo.dev system: near-black ground #08090a, raised panels #0f1011 with hairline #ffffff14 lines, four grey text steps, one accent #8ee6b0 that only means "runs now". Geist for text, Geist Mono only for numbers, dates, commands and tags. Panel lists with icon boxes and mono status, a section rail with ringed circle icons, timeline rows with a mono left column.

STORY: The visitor sees what signalbox is, copies an install line, then follows the workflow 01 to 26 from Shape to Ship, and opens any skill to read what it does, when to use it, why the owner uses it, and its source and patch.

FIRST VIEWPORT: Left: the 96px "signalbox" wordmark, a grey role line, a two-sentence pitch, a white Install button and an outlined "Read the workflow" button. Right: a hairline track drawing where green dots travel along worker tracks. The Install panel starts just below the fold line.

FORM: Brief-pinned veqzo.dev system (owner pin replaces the rolled form; first choice on the list). seed:8bf83346957be405

Signature interaction: green worker dots travel the hero tracks; Ctrl K / "/" search dialog; the "On this page" marker slides to the current section.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Memorable moment

The hero track drawing with live green worker dots, the same grammar as the "Running now" panel on veqzo.dev.

## Prototype

`.impeccable/mocks/prototype-v2/` (index.html, skill.html, proto.css, proto.js), approved by the owner on 2026-12-06. It is the critique reference for #19.

## Unresolved decisions

- Pitch sentence "My own setup, published as a plugin with 26 skills." stays marked Draft until the owner confirms the text.
- The "Why it is in my setup" text on each Skill page stays marked Draft until the owner writes or approves it.
