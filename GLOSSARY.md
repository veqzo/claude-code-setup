# Glossary

The words used in signalbox and on its **Docs site**.

## Docs site

**Docs site**
The public website that explains signalbox: its workflow, its skills, its agents and how to install it. It is the readable source of truth for the owner, and for other developers.
_Avoid_: website, documentation (when you mean the site)

**Skill page**
The page on the **Docs site** for one shipped skill: what it does, when to use it, where it fits in the workflow, and why it is part of signalbox.
_Avoid_: skill doc, skill card

**Upstream skill**
A skill taken from another repo and pinned to a commit, with or without a local patch. Its **Skill page** credits the source and says what the patch changes.
_Avoid_: Matt's skill, third-party skill (when you mean a pinned one)

## Setup

**Guard**
A hook that runs before an agent acts and blocks unsafe actions: force pushes, destructive deletes, commits with secrets, and subagents that are not on the allowlist. The same guards run in Claude Code, agy and Codex.
_Avoid_: safety hook, protection
