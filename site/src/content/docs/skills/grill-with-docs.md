---
title: grill-with-docs
group: Shape
runner: main session
provider: both
trigger: user only
upstream: true
sidebar:
  order: 1
---

## What it does

`grill-with-docs` runs [grilling](/skills/grilling/) and [domain-modeling](/skills/domain-modeling/) together. It interviews you about a plan or design, one round of open questions at a time. As you agree on terms and decisions, it writes them into `GLOSSARY.md` and into ADRs under `docs/adr/`.

## When to use it

Run `/grill-with-docs` at the start of a new feature or a large change. Use it when you want to settle open design questions and record the shared vocabulary before you write a spec issue.

Skip the docs step and run [grilling](/skills/grilling/) alone when you only want to stress-test an idea or a small decision.

## Where it fits

`grill-with-docs` is the entry point of the Shape stage in the GitHub Issues workflow. It combines [grilling](/skills/grilling/) and [domain-modeling](/skills/domain-modeling/).

- **Before:** run [setup-matt-pocock-skills](/skills/setup-matt-pocock-skills/) once per repo to set where domain docs live.
- **After:** run [to-spec](/skills/to-spec/) to turn the settled decisions into a spec issue.

## Why it is in my setup

My agents read `GLOSSARY.md` and `docs/adr/` before they plan or write code, and that includes the Claude workers and the agy workers. When the interview writes terms and decisions into these files, every worker uses the same names and the same boundaries, on any provider.
