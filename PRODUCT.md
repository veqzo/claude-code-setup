# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: visiting developers.** They find signalbox on GitHub or X. They use Claude Code, agy or both, and want to know in a few minutes what signalbox is, how the skills connect, and how to install it.
- **Secondary: the owner.** The owner uses the Docs site as the readable source of truth for their own setup, to look up a detail they forgot without reading each `SKILL.md`.

Note: `GLOSSARY.md` still says "the owner first, and other developers second". The owner set the order above on 2026-12-06. The glossary entry needs an update.

## Product Purpose

signalbox is a multi-agent setup for Claude Code and the Antigravity CLI (agy) with Paseo. It ships a GitHub Issues workflow built on Matt Pocock's skills, guard hooks in every agent, and one config for one provider or both.

The **Docs site** at docs.veqzo.dev explains the workflow, the 26 skills, the agents and the install. Success: a visitor knows in one sentence what signalbox is, finds install at once, sees how the skills connect, and can try it in a few minutes.

## Positioning

- The main session is the orchestrator. It writes the spec and the tickets. Paseo workers on Claude or agy build one ticket each in their own git worktree. The main session reviews and merges.
- The state lives in GitHub Issues and branches, so any agent can continue the work.
- One config runs Claude only, agy only, or both, with fallback to the other provider at a usage cap.
- The same guard hooks run in Claude Code, agy and Codex.

## Operating Context

- Workflow phases: Shape → Plan → Build → Review and ship, plus a Toolbox group.
- Commands: `/grill-with-docs`, `/to-spec`, `/to-tickets`, `/implement-spec`, `/implement`, `/tdd`, `/review`, `/pr`, `/ship`, `/retro`, and others.
- Install: one prompt pasted into Claude Code or agy runs the install wizard, or two `claude plugin` commands install only the plugin.
- Visitors arrive from the GitHub README, which will link to the site.

## Capabilities and Constraints

- Stack: Astro 5 with Starlight, in `site/`. Static build, served by nginx in a container on Dokploy (ADR 0001).
- Every shipped skill has a **Skill page** with a fact box (group, runner, provider, trigger, upstream) and the sections What it does, When to use it, Where it fits, Why it is in my setup, and Source and patch for an **Upstream skill**.
- The hand-written guides in `docs/` (workflow, Paseo, bash guard, reference) are loaded into the site, not copied.
- `llms.txt` at the site root. Site search. Responsive layout.
- Dark mode only. No light theme and no theme toggle (owner decision, 2026-12-06).
- English only.
- Terms follow `GLOSSARY.md`: **Docs site**, **Skill page**, **Upstream skill**, **Guard**.
- The owner approved the tagline and every "Why it is in my setup" text (#22). That section uses the owner's voice in the first person. A new Skill page marks its text as a draft until the owner approves it.

## Brand Commitments

- Name: `signalbox`, written in lower case.
- Voice: Simplified Technical English. Short sentences, one idea per sentence, active voice, one term per concept.
- Voice: first person of the owner ("my setup"). Plain, personal, no AI tone, no marketing claims.
- It is a personal project. It is not affiliated with or endorsed by Anthropic, Google or Paseo.
- The signal box metaphor (main session as signal box, tickets as tracks, red, amber and green signals, the line ends at ship) is optional. Use it where it helps understanding. It is not required.
- The site must not copy text, layout or structure from aihero.dev.
- Look: the Docs site uses the design system of the owner's portfolio, veqzo.dev (owner decision, 2026-12-06). The two sites must read as one brand.

## Evidence on Hand

- `README.md`, `INSTALL.md`, `docs/*.md`, and the 26 Skill pages in `site/src/content/docs/skills/`.
- `docs/assets/track-panel.svg` (the workflow as a track panel), `docs/assets/guard-demo.svg` (terminal output of the bash guard), `docs/assets/header.svg`.
- `THIRD_PARTY_NOTICES.md` and `plugin/skills/THIRD_PARTY_NOTICES.md`: credits for mattpocock/skills, ECC, emilkowalski/skills, pbakaus/impeccable and ehmo/platform-design-skills.
- No testimonials, user counts, benchmarks or press. Do not invent them.

## Product Principles

1. **Install first.** A visitor reaches the install steps from every page in one click.
2. **Show how it connects.** The flow from Shape to ship is the main idea. Every skill links back to its place in the flow.
3. **One source of truth.** The site reads the repo's own data (skill folders, manifests, notices, guides). It does not repeat facts by hand.
4. **Credit the sources.** Every upstream author is named and linked where their work appears.
5. **Plain and honest.** Say what the setup does and what it does not do. No claims without evidence.
