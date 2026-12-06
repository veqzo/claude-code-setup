---
title: implement
group: Build
runner: main session
provider: both
trigger: user only
upstream: true
sidebar:
  order: 2
---

## What it does

`implement` builds a single ticket or spec task on the current branch. If you pass a ticket reference, it fetches the issue from GitHub and states the title before it starts.

It builds test-first with [tdd](/skills/tdd/) at pre-agreed seams, runs typechecking and single test files often, and runs the full `check` script from `paseo.json` (or the stack check in `AGENTS.md`) before each commit. After each step, it commits in `rules/git-workflow.md` format and posts a short progress comment on the ticket with `gh issue comment`.

When run in the main session, it calls [review](/skills/review/) at the end and commits any fixes. When run as a Paseo worker, it skips the review and ends with the `STATUS:` block.

## When to use it

Run `/implement` in the main session when you want to build one ticket or a `ready-for-human` task interactively.

Do not pass `implement` in a Paseo worker brief from `/implement-spec`. `implement` is user-only (`disable-model-invocation: true`), so worker briefs invoke [tdd](/skills/tdd/) directly.

## Where it fits

`implement` is the single-ticket Build step:

- Before: [to-spec](/skills/to-spec/) and [to-tickets](/skills/to-tickets/) define the ticket. If you run in a Paseo worktree, [worktree-setup](/skills/worktree-setup/) provides the `check` script.
- During: uses [tdd](/skills/tdd/) for red-green cycles. For multi-ticket specs, use [implement-spec](/skills/implement-spec/) instead.
- After: runs [review](/skills/review/) in the main session, then [pr](/skills/pr/) and [ship](/skills/ship/).

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I keep `implement` for single tickets and `ready-for-human` slices that need my judgment during the work. Progress comments on the ticket and small commits on the branch ensure another session can pick up the work if context fills up or a provider hits its limit.
