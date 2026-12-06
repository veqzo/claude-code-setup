---
title: to-spec
group: Plan
runner: main session
provider: both
trigger: user only
upstream: true
sidebar:
  order: 1
---

## What it does

`to-spec` turns the current conversation and codebase state into one spec issue on the configured tracker. It does not interview you again.

Before publishing, it explores the codebase, uses terms from `GLOSSARY.md`, and respects existing ADRs. It proposes the highest testing seams and asks you to confirm them. Then it writes the spec issue using a fixed template and applies the `ready-for-agent` label.

## When to use it

Run `/to-spec` right after you finish shaping a feature and agree on the design. Do not use it before open questions are settled.

## Where it fits

`to-spec` is the first step of the Plan stage.

- **Before:** shape the idea with `/skills/grill-with-docs/` or `/skills/grilling/` (and make sure `/skills/setup-matt-pocock-skills/` has configured the repo).
- **After:** run `/skills/to-tickets/` to split the spec issue into vertical-slice tickets.

This is an upstream skill from `mattpocock/skills` (`skills/engineering/to-spec`), with no local patch.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

Putting the agreed problem, user stories, implementation decisions, and testing seams into one spec issue gives every downstream agent a stable source of truth. Avoiding file paths and code snippets in the spec keeps it from going stale as files move.
