---
title: Install
description: Install signalbox with the agent wizard or as a Claude Code plugin.
---

## Guided install (recommended)

Paste this prompt into **Claude Code** or the **Antigravity CLI (agy)**:

```text
Read https://raw.githubusercontent.com/veqzo/signalbox/main/INSTALL.md and follow it to set up my machine.
```

The wizard looks around first, asks a few rounds of questions with detected defaults, shows a plan, backs up your existing config, and writes only after you approve. Run the same prompt again later to update.

## Claude Code plugin only

If you only want the Claude Code plugin (`signalbox` with 26 skills, `security-reviewer`, `/verify`, guard hooks, and status band):

```sh
claude plugin marketplace add veqzo/signalbox
claude plugin install signalbox@veqzo
```

The hooks require `node` on `PATH`. Restart Claude Code after installing.

## Full instructions

The complete agent install prompt lives in [`INSTALL.md`](https://github.com/veqzo/signalbox/blob/main/INSTALL.md).
