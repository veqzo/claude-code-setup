---
title: open-source
group: Toolbox
runner: main session
provider: both
trigger: user only
upstream: false
---

## What it does

`open-source` prepares a repository for public release without changing its visibility. It delegates fact gathering to a read-only Paseo `explorer` agent (or local read-only tools), writes or updates `README.md` from `README-TEMPLATE.md`, scans the full git history for secrets (`gitleaks` or `secret-scan-log.js`), offers missing community files (`LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, `.env.example`), and proposes GitHub description, topics, and homepage updates via `gh repo edit`.

## When to use it

Run `/open-source` before making a private repository public, or when an existing public repository needs a README rewrite and history secret check.

## Where it fits

`open-source` is a standalone launch-readiness tool in the Toolbox. It uses the same `explorer` Paseo pattern as [/skills/implement-spec/](/skills/implement-spec/) and complements [/skills/release/](/skills/release/) when preparing public repos.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I built `open-source` so public launches always run a full-history secret scan and produce a scannable README backed by verified code facts.
