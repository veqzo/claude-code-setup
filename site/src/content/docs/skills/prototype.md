---
title: prototype
group: Toolbox
runner: main session
provider: both
trigger: model too
upstream: true
---

## What it does

`prototype` builds throwaway code to answer one design question fast. It branches by question type:

- **Logic or state model**: builds a single shareable HTML file with interactive buttons and guided tabs.
- **UI look and layout**: generates several distinct UI variants on one route, switchable via a URL parameter and a floating bar.

Both branches skip tests, persistence, and polish, surface full state after every action, and commit the finished prototype to a throwaway branch as a primary source.

## When to use it

Use `prototype` when a state machine is hard to reason about on paper or when you want to compare UI directions before committing to a spec.

## Where it fits

`prototype` runs before or alongside Shape and Plan:

- Feeds decisions into [/skills/grill-with-docs/](/skills/grill-with-docs/), [/skills/to-spec/](/skills/to-spec/), or [/skills/to-tickets/](/skills/to-tickets/).
- For UI polish on real production code, use [/skills/impeccable/](/skills/impeccable/) instead.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I use `prototype` to test risky UI or state-model ideas in throwaway code so experimental code never leaks onto `main`.

## Source and patch

Upstream skill from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), unpatched.
