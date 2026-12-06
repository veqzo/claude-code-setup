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

- Feeds decisions into [grill-with-docs](/skills/grill-with-docs/), [to-spec](/skills/to-spec/), or [to-tickets](/skills/to-tickets/).
- For UI polish on real production code, use [impeccable](/skills/impeccable/) instead.

## Why it is in my setup

I use `prototype` to test a risky UI or state-model idea in throwaway code. The prototype goes to its own branch, so experimental code never gets onto `main`. Only the decision that it proves goes into the real code.
