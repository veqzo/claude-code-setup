---
title: ship
group: Review and ship
runner: main session
provider: Claude
trigger: user only
upstream: false
sidebar:
  order: 3
---

## What it does

`ship` commits staged task changes, runs the project's checks, and pushes the current feature branch once. Calling `/ship` counts as approval for that single push.

It enforces hard limits: it never pushes `master`, `main`, or `release/*`, never force-pushes, never uses `--no-verify`, never merges a PR, and never commits secrets, `.env*` files, or build output. Before pushing, it runs `/verify` in pre-commit mode (or the `check` script in `paseo.json`). If passed the `pr` argument, it drafts a PR title, body, and test plan and waits for your approval before creating the PR.

## When to use it

Run `/ship` when your feature branch is ready to push, or `/ship pr` when you also want to open a pull request.

## Where it fits

`ship` is the push step in Review and ship:

- Before: [/skills/review/](/skills/review/) verifies the branch and [/skills/pr/](/skills/pr/) shapes the PR body.
- After: once the PR is merged to the default branch, run [/skills/release/](/skills/release/) to tag a release or [/skills/retro/](/skills/retro/) to capture environment improvements.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I built `ship` so one command runs the final checks and gives explicit approval for a single feature-branch push without weakening the general `git push` ask rule.
