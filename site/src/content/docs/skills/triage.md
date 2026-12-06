---
title: triage
group: Toolbox
runner: main session
provider: both
trigger: user only
upstream: true
---

## What it does

`triage` moves issues and external pull requests through five state roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) and two category roles (`bug`, `enhancement`). It lists unlabeled, `needs-triage`, and updated `needs-info` items, checks the codebase for duplicates or prior rejections, verifies bug claims or PR diffs, optionally grills unclear requests, and posts structured agent briefs for `ready-for-agent` items. Every comment it posts starts with an AI triage disclaimer.

## When to use it

Run `/triage` when new issues or external PRs arrive and need sorting, verification, labels, or agent-ready briefs.

## Where it fits

`triage` is an intake entry point in the Toolbox:

- Requires tracker and label setup from [/skills/setup-matt-pocock-skills/](/skills/setup-matt-pocock-skills/).
- Calls [/skills/grilling/](/skills/grilling/) and [/skills/domain-modeling/](/skills/domain-modeling/) when a request needs clarification.
- Outputs `ready-for-agent` issues that [/skills/implement/](/skills/implement/) or [/skills/implement-spec/](/skills/implement-spec/) can pick up.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I use `triage` to verify incoming issues and external PRs before labeling them `ready-for-agent` so workers only receive checked, well-scoped briefs.

## Source and patch

Upstream skill from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), unpatched.
