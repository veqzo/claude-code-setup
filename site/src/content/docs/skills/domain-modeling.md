---
title: domain-modeling
group: Toolbox
runner: main session
provider: both
trigger: model too
upstream: true
---

## What it does

`domain-modeling` maintains the project's domain language and architectural decisions. It challenges terms that conflict with `GLOSSARY.md`, sharpens vague words, tests relationships with concrete scenarios, cross-references terms against code, and updates `GLOSSARY.md` inline. It offers an ADR under `docs/adr/` only when a decision is hard to reverse, surprising without context, and the result of a real trade-off.

## When to use it

Use `domain-modeling` when naming domain concepts, writing or updating `GLOSSARY.md`, or deciding whether to record an ADR.

## Where it fits

`domain-modeling` feeds the shared vocabulary used across the workflow:

- [/skills/grill-with-docs/](/skills/grill-with-docs/) calls it during Shape to write `GLOSSARY.md` and ADRs.
- [/skills/improve-codebase-architecture/](/skills/improve-codebase-architecture/) calls it when naming deepened modules or recording rejected refactors.
- [/skills/tdd/](/skills/tdd/), [/skills/codebase-design/](/skills/codebase-design/), and [/skills/pr/](/skills/pr/) read `GLOSSARY.md` to stay consistent.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I use `domain-modeling` to keep `GLOSSARY.md` free of implementation details and ensure every agent uses the same domain words.

## Source and patch

Upstream skill from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), unpatched.
