---
title: worktree-setup
group: Toolbox
runner: main session
provider: both
trigger: model too
upstream: false
---

## What it does

`worktree-setup` writes `paseo.json` at the repo root so every new Paseo worktree installs its dependencies and exposes a named `check` script. It detects the stack from lockfiles (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `bun.lock`, `uv.lock`, `build.gradle.kts`, `Cargo.toml`), sets frozen install commands in `worktree.setup`, configures `scripts.check` using the project's existing linters and test runners, commits `paseo.json` on a feature branch, and verifies it in a test Paseo worktree before archiving that workspace.

## When to use it

Run `worktree-setup` once per project when setting up Paseo worktrees, or whenever worker checks fail because dependencies are missing.

## Where it fits

`worktree-setup` is a project-setup prerequisite in the Toolbox:

- Called by [/skills/setup-matt-pocock-skills/](/skills/setup-matt-pocock-skills/) when `paseo.json` is missing.
- Required before [/skills/implement-spec/](/skills/implement-spec/), [/skills/implement/](/skills/implement/), and [/skills/ship/](/skills/ship/), which all run the `check` script from `paseo.json`.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I built `worktree-setup` because fresh git worktrees have no `node_modules` or virtual environments, and every worker needs one consistent `check` script to run before committing.
