---
title: research
group: Toolbox
runner: main session
provider: both
trigger: model too
upstream: true
---

## What it does

`research` delegates topic investigation to a background agent with a fresh context window. The agent checks primary sources (official docs, source code, specs, first-party APIs) rather than secondary summaries and writes the cited findings into a single Markdown file in the repo.

## When to use it

Use `research` when you need verified facts from external docs or source code before making a design decision, without filling the main session's context window.

## Where it fits

`research` is a supporting Toolbox skill used before or during planning. Its saved Markdown notes serve as context pointers for [/skills/to-spec/](/skills/to-spec/), [/skills/to-tickets/](/skills/to-tickets/), and [/skills/implement-spec/](/skills/implement-spec/).

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

I use `research` to keep primary-source reading out of the main session and store cited findings in the repo where later workers can read them.

## Source and patch

Upstream skill from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), unpatched.
