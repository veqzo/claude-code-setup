---
title: setup-matt-pocock-skills
group: Toolbox
runner: main session
provider: both
trigger: user only
upstream: true
---

## What it does

`setup-matt-pocock-skills` scaffolds the per-repo configuration expected by the workflow skills. It detects the git remote, existing `AGENTS.md` or `CLAUDE.md`, `GLOSSARY.md`, `docs/adr/`, and `paseo.json`, then confirms choices for the issue tracker, triage label vocabulary, and domain doc layout.

It writes `docs/agents/issue-tracker.md`, `docs/agents/domain.md`, and `docs/agents/triage-labels.md`, updates `AGENTS.md` with an `## Agent skills` block (pointing `CLAUDE.md` to `@AGENTS.md`), creates missing GitHub triage labels, and calls [/skills/worktree-setup/](/skills/worktree-setup/) if `paseo.json` or its `check` script is missing.

## When to use it

Run `/setup-matt-pocock-skills` once in each repository before using the workflow skills for the first time, or when switching issue trackers.

## Where it fits

`setup-matt-pocock-skills` is a one-time repo setup prerequisite in the Toolbox:

- Required before [/skills/to-spec/](/skills/to-spec/), [/skills/to-tickets/](/skills/to-tickets/), [/skills/implement-spec/](/skills/implement-spec/), [/skills/review/](/skills/review/), and [/skills/triage/](/skills/triage/).
- Pairs with [/skills/worktree-setup/](/skills/worktree-setup/) to configure `paseo.json`.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I use `setup-matt-pocock-skills` so every repo shares the same `AGENTS.md` pointer, GitHub triage labels, and `paseo.json` check setup in one pass.

## Source and patch

Upstream skill from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT). The local patch always writes project config into `AGENTS.md` (with `CLAUDE.md` pointing to `@AGENTS.md`) so Claude and agy read the same file, uses `scripts/github/labels.js` and `~/.claude/templates/project/` when present, and calls `worktree-setup` if `paseo.json` lacks a `check` script.
