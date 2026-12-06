---
title: to-tickets
group: Plan
runner: main session
provider: both
trigger: user only
upstream: true
sidebar:
  order: 2
---

## What it does

`to-tickets` splits a plan, spec issue, or conversation into tracer-bullet tickets. Each ticket is a narrow vertical slice that cuts across every layer and can be verified on its own. For wide mechanical refactors, it uses an expand–contract sequence instead.

Each ticket declares its blocking edges. The skill presents the proposed list, asks you to review granularity and dependencies, and then publishes the approved tickets as sub-issues labeled `ready-for-agent` (or as local files if configured). It does not close or edit the parent spec issue.

## When to use it

Run `/to-tickets` after a spec issue is published and ready to break into buildable work. Use it whenever a feature needs more than one ticket or has parallelizable slices.

## Where it fits

`to-tickets` is the second step of the Plan stage.

- **Before:** write the spec issue with `/skills/to-spec/` (using tracker settings from `/skills/setup-matt-pocock-skills/`).
- **After:** run `/skills/implement-spec/` to build the frontier tickets in parallel with Paseo workers, or `/skills/implement/` to build one ticket in the main session.

This is an upstream skill from `mattpocock/skills` (`skills/engineering/to-tickets`), with no local patch.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

Vertical-slice tickets with explicit blocking edges let an orchestrator find the open frontier and run up to three workers in parallel. Keeping each ticket small enough for one fresh context window reduces drift and makes diffs easy to review.
