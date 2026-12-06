---
title: release
group: Review and ship
runner: main session
provider: Claude
trigger: user only
upstream: false
sidebar:
  order: 4
---

## What it does

`release` prepares a tagged release on the default branch (`master` or `main`). It accepts a version number or bump level (`patch`, `minor`, `major`), or proposes one from the commits since the last tag.

It checks that the working tree is clean, the branch is up to date with `origin`, and project checks pass. Then it bumps the version file (`Cargo.toml`, `package.json`, `pyproject.toml`, `build.gradle.kts`, or `gradle.properties`), updates the lockfile, updates `CHANGELOG.md` if present, commits `chore: release v<version>`, and creates an annotated tag `v<version>`. It checks `.github/workflows/` and asks about Dokploy auto-deploys before pushing. If a push triggers a production deploy, it prints the commands for you to run instead of pushing. Finally, it offers to delete merged local branches.

## When to use it

Run `/release` on `master` or `main` when you are ready to cut a new version tag.

## Where it fits

`release` runs after feature branches are merged:

- Before: [/skills/ship/](/skills/ship/) pushes feature branches and opens PRs for review and merge.
- After: [/skills/retro/](/skills/retro/) reviews the session for agent-environment improvements.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I built `release` to standardize version bumps, changelog entries, and tags while keeping production pushes manual.
