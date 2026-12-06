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

- **Before:** write the spec issue with [to-spec](/skills/to-spec/) (using tracker settings from [setup-matt-pocock-skills](/skills/setup-matt-pocock-skills/)).
- **After:** run [implement-spec](/skills/implement-spec/) to build the frontier tickets in parallel with Paseo workers, or [implement](/skills/implement/) to build one ticket in the main session.

## Why it is in my setup

I want workers to run in parallel without getting in each other's way. Each ticket is a thin slice that one worker can finish in one fresh context, and it names the tickets that block it. So the orchestrator can start up to three workers on the open tickets, and each diff stays small enough for me to review.
