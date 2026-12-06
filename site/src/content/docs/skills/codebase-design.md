---
title: codebase-design
group: Toolbox
runner: main session
provider: both
trigger: model too
upstream: true
---

## What it does

`codebase-design` defines the shared vocabulary for designing deep modules: **module**, **interface**, **implementation**, **depth**, **seam**, **adapter**, **leverage**, and **locality**. It also provides principles such as the deletion test and a design-it-twice workflow that compares three different interface proposals in parallel.

## When to use it

Use `codebase-design` when designing a new module interface, deciding where to place a seam, or making code easier to test. It is a vocabulary reference rather than a step-by-step session.

## Where it fits

`codebase-design` supports both design and implementation skills:

- Consulted by [/skills/tdd/](/skills/tdd/) when the shape of a test seam is in question.
- Consulted by [/skills/improve-codebase-architecture/](/skills/improve-codebase-architecture/) when scanning for shallow modules and exploring alternative interfaces.
- Uses [/skills/domain-modeling/](/skills/domain-modeling/) terms from `GLOSSARY.md` when naming seams.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I keep `codebase-design` so agents use one exact vocabulary for modules and seams instead of drifting between "service", "component", and "API".

## Source and patch

Upstream skill from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT). The local patch updates `DESIGN-IT-TWICE.md` to spawn parallel Paseo `explorer` agents in their own worktrees and archive each workspace after reading the result.
