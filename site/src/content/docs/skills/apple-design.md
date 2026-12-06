---
title: apple-design
group: Toolbox
runner: main session
provider: both
trigger: model too
upstream: true
---

## What it does

`apple-design` provides principles and web implementation patterns for fluid, gesture-driven interfaces. It covers instant pointer-down feedback, 1:1 drag tracking with `setPointerCapture`, interruptible animations from the current presentation value, and spring physics parameterized by damping ratio and response time.

## When to use it

Use `apple-design` when building or refining web UI interactions that involve gestures, drags, swipes, sheets, or spring animations.

## Where it fits

`apple-design` is a specialized UI reference in the Toolbox. Pair it with [/skills/impeccable/](/skills/impeccable/) when designing or polishing interactive frontend surfaces.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I include `apple-design` so agents build gesture-driven web UI with interruptible springs and instant feedback instead of fixed CSS transitions.

## Source and patch

Upstream skill from [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT). The local copy shortens the frontmatter `description` and removes the `Initial Response` section.
