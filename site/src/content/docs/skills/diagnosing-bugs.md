---
title: diagnosing-bugs
group: Toolbox
runner: main session
provider: both
trigger: model too
upstream: true
---

## What it does

`diagnosing-bugs` enforces a structured diagnosis loop for hard bugs and performance regressions. It blocks guessing or reading code for theories until you build a tight, deterministic, red-capable feedback loop (failing test, curl script, CLI fixture, or browser script) that reproduces the exact symptom.

After building the loop, it minimizes the reproduction, forms and tests hypotheses, and redacts any secrets before showing command outputs or traces.

## When to use it

Use `diagnosing-bugs` when something is broken, throwing errors, flaking, or running slow and the root cause is not obvious.

## Where it fits

`diagnosing-bugs` is an investigative entry point outside the normal feature flow. Once you isolate the root cause, fix it test-first with [/skills/tdd/](/skills/tdd/) or capture the issue with [/skills/triage/](/skills/triage/).

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I use `diagnosing-bugs` so agents build a fast, repeatable reproduction before proposing fixes instead of editing code on guesswork.

## Source and patch

Upstream skill from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), unpatched.
