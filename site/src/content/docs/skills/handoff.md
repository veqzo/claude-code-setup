---
title: handoff
group: Toolbox
runner: main session
provider: both
trigger: user only
upstream: true
---

## What it does

`handoff` compacts the current conversation into a short handoff document so a fresh agent can continue unfinished work. It saves the document to the OS temporary directory (`$TMPDIR`, `/tmp`, or `%TEMP%` on Windows) rather than the workspace, lists suggested skills for the next agent, links to existing issues, specs, ADRs, and commits instead of duplicating them, and redacts sensitive values.

## When to use it

Run `/handoff` when a context window is nearly full or a usage limit is near in the middle of an unfinished task. When a task is done, clear the session instead.

## Where it fits

`handoff` is a session-continuity tool in the Toolbox. Because the workflow stores state in GitHub Issues and branches (see [implement](/skills/implement/) and [implement-spec](/skills/implement-spec/)), the handoff note stays brief and points to those artifacts.

## Why it is in my setup

I use `handoff` when I must stop in the middle of a task: I move to another machine, or I reach a session limit before the ticket is done. A fresh agent then continues from a short document, not from the full chat.
