---
title: implement-spec
group: Build
runner: main session
provider: both
trigger: user only
upstream: true
sidebar:
  order: 1
---

## What it does

`implement-spec` builds a complete spec issue and its sub-issue tickets onto one integration branch. It reads the ticket dependency graph and finds the frontier of open tickets with no open blockers.

With Paseo, it creates a worktree from the integration branch for each frontier ticket and starts up to three worker agents in parallel (`implementer-fast`, `implementer`, or `implementer-hard`). Each worker builds its ticket with [/skills/tdd/](/skills/tdd/), runs the `check` script from `paseo.json`, posts progress comments on the ticket, and ends with a `STATUS:` block. After each worker finishes, the orchestrator checks the worktree, reviews the diff, merges the branch into the integration branch, archives the workspace, and starts newly unblocked tickets.

Without Paseo, it follows the upstream steps using subagents for exploration, implementation, and merging.

## When to use it

Run `/implement-spec` when a spec has `ready-for-agent` tickets and you want an orchestrator to build all of them in parallel.

Do not run it inside a worker session. Workers build one ticket and never start other agents. Use [/skills/implement/](/skills/implement/) instead when you want to build one ticket in the main session.

## Where it fits

`implement-spec` is the main Build step after planning:

- Before: [/skills/to-spec/](/skills/to-spec/) writes the spec issue, and [/skills/to-tickets/](/skills/to-tickets/) splits it into sub-issues with blocking links. Ensure `paseo.json` exists via [/skills/worktree-setup/](/skills/worktree-setup/).
- During: workers follow [/skills/tdd/](/skills/tdd/) for each ticket.
- After: once all tickets are merged into the integration branch, run [/skills/review/](/skills/review/) before [/skills/pr/](/skills/pr/) and [/skills/ship/](/skills/ship/).

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I use `implement-spec` so multi-ticket features run in parallel across Paseo worktrees without manual branch juggling. Keeping the state in GitHub Issues and the integration branch lets me switch between the main session and Paseo workers when a provider hits a usage cap.

## Source and patch

Upstream skill from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT). The local patch adds the `<!-- orchestrator -->` Paseo section (up to three concurrent workers, `explorer` and `implementer*` profiles, `tdd` instead of `implement` in worker briefs, `paseo.json` checks, local merges, and `rules/git-workflow.md` approval rules) and replaces `code-review` with `review` in step 7.
