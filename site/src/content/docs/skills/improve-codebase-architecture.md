---
title: improve-codebase-architecture
group: Toolbox
runner: main session
provider: both
trigger: user only
upstream: true
---

## What it does

`improve-codebase-architecture` scans recent hot spots in a codebase for shallow modules and tightening opportunities. It reads `GLOSSARY.md` and `docs/adr/`, spawns an explorer subagent to find friction, writes a self-contained HTML report with before-and-after diagrams to the OS temp directory, and grills through whichever candidate you pick to design a deeper module.

## When to use it

Run `/improve-codebase-architecture` when a subsystem feels fragmented, hard to test, or full of pass-through wrappers and you want concrete refactoring candidates.

## Where it fits

`improve-codebase-architecture` is a standalone refactoring tool in the Toolbox:

- Uses [codebase-design](/skills/codebase-design/) for module, interface, depth, and seam terminology.
- Uses [grilling](/skills/grilling/) and [domain-modeling](/skills/domain-modeling/) once you pick a candidate to explore.
- Feeds into [to-spec](/skills/to-spec/) or [to-tickets](/skills/to-tickets/) if you decide to schedule the refactor.

## Why it is in my setup

I use `improve-codebase-architecture` to find shallow wrappers in the parts of the code that change often. I compare the options to make them deeper in a visual form, before anyone writes code.
