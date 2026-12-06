---
title: retro
group: Review and ship
runner: main session
provider: both
trigger: user only
upstream: true
sidebar:
  order: 5
---

## What it does

`retro` reviews the current coding session (or a specified session log) and proposes improvements to the agent's environment. It looks for gaps in seven areas: navigation pointers, automated checks, coding standards, global `AGENTS.md` size, tool economy, unused instructions, and missing information access.

It prefers deterministic guardrails (linters, pre-commit hooks, CI checks) over new prompt rules for mechanical mistakes, and lists candidates in order of severity.

## When to use it

Run `/retro` at the end of a session when an agent struggled to find files, hit an expensive tool loop, or made a mistake that an automated check could catch.

## Where it fits

`retro` is the last step after shipping:

- Before: [/skills/ship/](/skills/ship/) or [/skills/release/](/skills/release/) finishes the code delivery.
- During: consults [/skills/writing-for-agents/](/skills/writing-for-agents/) for style rules when proposing updates to steering files or skills.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I use `retro` so recurring friction turns into lint rules, navigation pointers, or CI checks instead of growing `CLAUDE.md` with prose warnings.

## Source and patch

Upstream skill from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), unpatched.
