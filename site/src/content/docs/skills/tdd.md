---
title: tdd
group: Build
runner: Paseo worker
provider: both
trigger: model too
upstream: true
sidebar:
  order: 3
---

## What it does

`tdd` guides test-driven development through the red-green loop. It reads `GLOSSARY.md` and nearby ADRs first so test names match the domain vocabulary.

Before writing tests, it asks you to confirm the public interfaces (seams) under test. It then works in vertical slices: one failing test at a seam, then only enough code to pass it. It guards against implementation-coupled mocks, tautological assertions, and writing all tests before any implementation. Refactoring stays out of the loop and happens during review.

## When to use it

Use `tdd` when building features or fixing bugs test-first, when a prompt asks for red-green-refactor, or when adding integration tests.

Paseo workers started by [/skills/implement-spec/](/skills/implement-spec/) also invoke `tdd` to build each ticket.

## Where it fits

`tdd` runs inside the Build phase:

- Before and during: called by [/skills/implement-spec/](/skills/implement-spec/) workers and by [/skills/implement/](/skills/implement/).
- Related: consults [/skills/codebase-design/](/skills/codebase-design/) when the shape of a module interface or seam is unclear.
- After: refactoring and cleanup happen in [/skills/review/](/skills/review/).

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I use `tdd` so agents test behavior at public seams instead of coupling tests to private helpers or mocking everything away. Confirming seams up front keeps test effort focused on critical paths.

## Source and patch

Upstream skill from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), unpatched.
