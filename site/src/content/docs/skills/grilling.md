---
title: grilling
group: Shape
runner: main session
provider: both
trigger: model too
upstream: true
sidebar:
  order: 2
---

## What it does

`grilling` interviews you until you and the agent reach a shared understanding. It maps decisions as a design tree and asks questions in rounds. Each round asks only the frontier questions whose prerequisites are already settled, with a recommended answer for each question.

The agent looks up facts from the codebase or environment itself instead of asking you. It stops when no open decisions remain, and it does not act until you confirm.

## When to use it

Use `grilling` when you want to stress-test a plan, design, or idea without creating glossary or ADR files. Invoke it directly with `/grilling`, or let the model start it when you ask to grill a decision.

Use [grill-with-docs](/skills/grill-with-docs/) instead when you want the interview to write `GLOSSARY.md` and `docs/adr/`.

## Where it fits

`grilling` sits in the Shape stage of the workflow, alongside [grill-with-docs](/skills/grill-with-docs/).

- **Before:** start from a rough idea or an existing repo configured with [setup-matt-pocock-skills](/skills/setup-matt-pocock-skills/).
- **After:** run [to-spec](/skills/to-spec/) when you are ready to turn the agreed plan into a spec issue.

## Why it is in my setup

:::caution[Draft]
This text is a draft for the owner to review.
:::

Asking one round of frontier questions with recommended answers prevents the agent from guessing hidden requirements. It also keeps the user from answering questions that depend on earlier unsettled choices.
