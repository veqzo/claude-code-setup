---
title: review
group: Review and ship
runner: main session
provider: both
trigger: model too
upstream: true
sidebar:
  order: 1
---

## What it does

`review` checks all changes since a fixed point (a commit, branch, tag, or merge-base) across three parallel passes:

- **Bugs**: logic errors, race conditions, edge cases, and regressions.
- **Standards**: violations of the repo's documented coding standards plus a baseline of 12 code smells.
- **Spec**: missing requirements, scope creep, or wrong behavior compared to the originating issue or spec.

With Paseo, Bugs and Standards run in read-only `reviewer` agents (`reviewer-claude` for security, data, or release diffs), and Spec runs in a subagent. Without Paseo, Bugs uses `/code-review low`, and Standards and Spec run as subagents.

The review follows a three-round stop rule. Round 1 checks the whole branch. Rounds 2 and 3 check only the fix commits from the previous round, with rejected and deferred findings excluded. Only important findings (bugs, hard standard breaks, or wrong spec behavior) start a new round. Nits are listed once for you to choose. After three rounds with open important findings, it stops and asks you.

## When to use it

Run `review` after building a feature or ticket, before you open a pull request or push.

Do not run it inside a Paseo worker session. Workers build one ticket and skip review; the orchestrator runs `review` on the integration branch after merging worker branches.

## Where it fits

`review` is the first step in Review and ship:

- Before: [/skills/implement-spec/](/skills/implement-spec/) merges all worker branches into the integration branch, or [/skills/implement/](/skills/implement/) builds one ticket with [/skills/tdd/](/skills/tdd/). Requires tracker configuration from [/skills/setup-matt-pocock-skills/](/skills/setup-matt-pocock-skills/).
- After: [/skills/pr/](/skills/pr/) writes the pull request body and [/skills/ship/](/skills/ship/) commits, checks, and pushes the branch.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I use `review` so every branch gets separate Bugs, Standards, and Spec passes instead of one unfocused review. The three-round stop rule prevents infinite fix loops while catching regressions introduced by fixes.

## Source and patch

Upstream skill from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT). The local patch renames `code-review` to `review` and adds the `<!-- orchestrator -->` Paseo section to route the Bugs and Standards passes to read-only `reviewer` or `reviewer-claude` Paseo agents.
