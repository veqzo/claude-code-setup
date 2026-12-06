---
title: writing-for-agents
group: Toolbox
runner: main session
provider: both
trigger: model too
upstream: true
---

## What it does

`writing-for-agents` is a style and structure reference for documents that agents read: skills, `AGENTS.md`, `CLAUDE.md`, and referenced docs. It covers context pointers, balancing context load against cognitive load, progressive disclosure, clear completion criteria, leading words, positive prompting instead of negations, and pruning stale or duplicated instructions.

## When to use it

Use `writing-for-agents` when creating or editing a skill, updating `AGENTS.md` or `CLAUDE.md`, or trimming bloated agent instructions.

## Where it fits

`writing-for-agents` is a meta-skill in the Toolbox. [retro](/skills/retro/) calls it whenever a retrospective proposes edits to skills or steering files.

## Why it is in my setup

I use `writing-for-agents` so that skills and `CLAUDE.md` stay short and give positive instructions. Details go behind pointers, so the context that loads every time stays small.
