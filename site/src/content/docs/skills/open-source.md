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

`open-source` is a standalone launch-readiness tool in the Toolbox. It uses the same `explorer` Paseo pattern as [implement-spec](/skills/implement-spec/) and complements [release](/skills/release/) when preparing public repos.

## Why it is in my setup

I built `open-source` for the day a repo goes public. It writes a README that is easy to scan, and every fact in it comes from the code. It also scans the full git history for secrets, and it stops before any commit or push when it finds one.
