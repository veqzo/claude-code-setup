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

- **Before:** shape the idea with [grill-with-docs](/skills/grill-with-docs/) or [grilling](/skills/grilling/) (and make sure [setup-matt-pocock-skills](/skills/setup-matt-pocock-skills/) has configured the repo).
- **After:** run [to-tickets](/skills/to-tickets/) to split the spec issue into vertical-slice tickets.

## Why it is in my setup

The spec issue is the one place that holds what I agreed on: the problem, the user stories, the decisions and the test seams. Every agent after it reads that issue, not my chat. It names no file paths and has no code, so it stays correct when files move.
