---
title: pr
group: Review and ship
runner: main session
provider: both
trigger: model too
upstream: true
sidebar:
  order: 2
---

## What it does

`pr` writes a pull request body using a three-part template:

- **Summary**: the smallest visual that explains the change (pseudocode, call tree, component tree, shallow file tree, Mermaid diagram, or `diff` block).
- **Evidence**: before and after output, screenshots, or test runs.
- **Merge Danger**: whether the change is a one-way or two-way door, plus its blast radius.

It skips preambles, keeps prose short, and uses domain terms from `GLOSSARY.md`.

## When to use it

Use `pr` whenever you prepare a pull request description from a branch diff.

## Where it fits

`pr` sits between review and shipping:

- Before: [review](/skills/review/) checks the branch for bugs, standard breaks, and spec compliance.
- After: [ship](/skills/ship/) runs final checks and pushes the feature branch (or creates the PR when passed `pr`).

## Why it is in my setup

I use `pr` so that a pull request shows the shape of the change and its merge risk at a glance. A reviewer, or I a week later, should not have to read a wall of prose to see what changed and how hard it is to undo.
