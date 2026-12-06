---
name: review
description: "Review the changes since a fixed point (commit, branch, tag, or merge-base) across Bugs, Standards, and Spec, with a three-round stop rule. Uses Paseo reviewers when available and `/code-review low` only without Paseo. Runs reviewers in parallel and reports one combined list of findings. Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to \"review since X\"."
---

Review the changes since a fixed point the user supplies, using a **three-round stop rule**:

- **Bugs**: logic errors, races, edge cases, regressions (Paseo reviewer when Paseo is available; `/code-review low` only without Paseo).
- **Standards**: does the code conform to this repo's documented coding standards?
- **Spec**: does the code faithfully implement the originating issue / spec?

All reviewers run in **parallel** with a fresh context window, then this skill aggregates their findings into one combined list.

The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`.

## Review rounds and stop rule

A **review round** is one review run and the fixes that follow it. A review has at most **3 review rounds**:

- **Round 1**: run the Bugs, Standards, and Spec reviewer passes on the **whole branch** (`git diff --merge-base <fixed-point>` plus untracked files). With Paseo, use the Paseo reviewer passes; use `/code-review low` only when Paseo is not available. Show one combined list of findings.
- **Rounds 2 and 3**: run the reviewer passes (Paseo reviewers when available; `/code-review low` only without Paseo) **only on the fix commits** from the previous round, with a focus on bugs that a fix caused. Pass in any **rejected and deferred findings** from earlier rounds so they are not raised again.
- **Stop rule**:
  - Only an **important finding** (a bug or a hard break of a documented standard, or a wrong spec implementation) starts a new review round.
  - A **nit** (a matter of taste or a judgment call, including all code smells) is listed once for the user to choose which to fix. A nit never starts a new review round.
  - If a round has no important findings, stop—the review is done.
  - After **3 review rounds**, if important findings remain, stop and ask the user how to proceed.

## Process

### 1. Pin the scope

- **Round 1**: whatever the user said is the fixed point (a commit SHA, branch name, tag, `main`, `HEAD~5`, etc.). If they didn't specify one, ask for it. The diff is `git diff --merge-base <fixed-point>` plus the untracked files (`git ls-files --others --exclude-standard`). List the commits with `git log <fixed-point>..HEAD --oneline`.
- **Rounds 2 and 3**: the scope is **only the fix commits** made since the previous review round (`git diff <prev-round-head>..HEAD` and `git log <prev-round-head>..HEAD --oneline`).

Before going further, confirm the ref resolves (`git rev-parse <ref>`) and the diff is non-empty. A bad ref or empty diff should fail here, not inside parallel reviewers.

### 2. Identify the spec source

Look for the originating spec, in this order:

1. Issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`, etc.), fetched via the workflow in the tracker doc.
2. A path the user passed as an argument.
3. A spec file under `docs/`, `specs/`, or `.scratch/` matching the branch name or feature.
4. If nothing is found, ask the user where the spec is. If they say there isn't one, the **Spec** sub-agent will skip and report "no spec available".

### 3. Identify the standards sources

Search the repo for every file that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list.

On top of whatever the repo documents, the Standards axis always carries the **smell baseline** below: a fixed set of Fowler code smells (_Refactoring_, ch.3) that applies even when a repo documents nothing. Two rules bind it:

- **The repo overrides.** A documented repo standard always wins; where it endorses something the baseline would flag, suppress the smell.
- **Always a judgement call.** Each smell is a labelled heuristic ("possible Feature Envy"), never a hard violation. Like any standard here, skip anything tooling already enforces.

Each smell reads *what it is* → *how to fix*; match it against the diff:

- **Mysterious Name**: a function, variable, or type whose name doesn't reveal what it does or holds. → rename it; if no honest name comes, the design's murky.
- **Duplicated Code**: the same logic shape appears in more than one hunk or file in the change. → extract the shared shape, call it from both.
- **Feature Envy**: a method that reaches into another object's data more than its own. → move the method onto the data it envies.
- **Data Clumps**: the same few fields or params keep travelling together (a type wanting to be born). → bundle them into one type, pass that.
- **Primitive Obsession**: a primitive or string standing in for a domain concept that deserves its own type. → give the concept its own small type.
- **Repeated Switches**: the same `switch`/`if`-cascade on the same type recurs across the change. → replace with polymorphism, or one map both sites share.
- **Shotgun Surgery**: one logical change forces scattered edits across many files in the diff. → gather what changes together into one module.
- **Divergent Change**: one file or module is edited for several unrelated reasons. → split so each module changes for one reason.
- **Speculative Generality**: abstraction, parameters, or hooks added for needs the spec doesn't have. → delete it; inline back until a real need shows.
- **Message Chains**: long `a.b().c().d()` navigation the caller shouldn't depend on. → hide the walk behind one method on the first object.
- **Middle Man**: a class or function that mostly just delegates onward. → cut it, call the real target direct.
- **Refused Bequest**: a subclass or implementer that ignores or overrides most of what it inherits. → drop the inheritance, use composition.

### 4. Run all reviewers in parallel

Run the Bugs, Standards, and Spec reviewer passes in parallel with a fresh context window, and aggregate their reports. Every reviewer prompt must state that **"No findings" is a valid answer**.

For **rounds 2 and 3**, every reviewer prompt must also include:

- The fix-commit diff and commit list only (not the whole branch).
- An instruction to focus on bugs that a fix caused.
- The list of **rejected and deferred findings** from earlier rounds, with an instruction not to raise them again.

**Bugs reviewer**:

- **With Paseo**: run a Paseo reviewer pass (`reviewer`, or `reviewer-claude` for security, data, or release diffs) on the same scope (whole branch in round 1; fix commits only in rounds 2 and 3, with rejected/deferred findings passed in), looking for logic errors, races, edge cases, and regressions. Do not run `/code-review` when Paseo is available.
- **Without Paseo**: run `/code-review low` on the same scope. "No findings" is a valid answer.

**Standards sub-agent prompt** should include:

- Both diff commands and the commit list (whole branch in round 1; fix commits only in rounds 2 and 3).
- The list of standards-source files you found in step 3, **plus the smell baseline from step 3** pasted in full (the sub-agent has no other access to it).
- For rounds 2 and 3: the rejected and deferred findings from earlier rounds.
- The brief: "Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk. Distinguish important findings (hard breaks of a documented standard) from nits (judgment calls, including all baseline smells). A documented repo standard overrides the baseline. Skip anything tooling enforces. 'No findings' is a valid answer. Under 400 words."

**Spec sub-agent prompt** should include:

- Both diff commands and the commit list (whole branch in round 1; fix commits only in rounds 2 and 3).
- The path or fetched contents of the spec.
- For rounds 2 and 3: the rejected and deferred findings from earlier rounds.
- The brief: "Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding. 'No findings' is a valid answer. Under 400 words."

If the spec is missing, skip the Spec sub-agent and note this in the final report.

<!-- orchestrator -->
**With Paseo:** when the Paseo tools are available, run the Bugs and Standards passes with Paseo agents using the `reviewer` profile settings (read-only), and the same prompts. Use `reviewer-claude` instead for security, data or release diffs. Keep the Spec pass as a sub-agent. Wait for the finish notifications of the Paseo agents. Do not poll them. Without Paseo, run `/code-review low` for Bugs and run Standards and Spec as sub-agents as written above.
<!-- /orchestrator -->

### 5. Aggregate and apply the stop rule

Combine all findings from Bugs, Standards, and Spec into **one combined list**, labeled by source (`Bugs`, `Standards`, `Spec`) and severity:

- **Important findings**: bugs, hard breaks of a documented standard, or wrong spec implementations. Only important findings start a new review round.
- **Nits**: judgment calls (including all code smells) and matters of taste. List them once for the user to choose which to fix; nits never start a new review round.

End with:
- Total important findings and total nits.
- If there are no important findings: state that the review is done.
- If there are important findings in round 1 or 2: fix them, then run the next review round on the fix commits.
- If there are important findings after **round 3**: stop and ask the user how to proceed.
