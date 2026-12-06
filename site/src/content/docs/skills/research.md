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

`research` is a supporting Toolbox skill used before or during planning. Its saved Markdown notes serve as context pointers for [to-spec](/skills/to-spec/), [to-tickets](/skills/to-tickets/), and [implement-spec](/skills/implement-spec/).

## Why it is in my setup

I use `research` so that the reading of primary sources happens outside the main session. The findings go into the repo with their sources, so later workers can read them too.
