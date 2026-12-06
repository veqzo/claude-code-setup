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

- Before: [/skills/review/](/skills/review/) checks the branch for bugs, standard breaks, and spec compliance.
- After: [/skills/ship/](/skills/ship/) runs final checks and pushes the feature branch (or creates the PR when passed `pr`).

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I use `pr` so pull requests show the shape of a change and its merge risk at a glance instead of walls of prose.

## Source and patch

Upstream skill from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), crediting Dex Horthy / Humanlayer (`show-me`). Unpatched.
