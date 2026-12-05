---
name: fix-review
description: "Fix the findings of a review (built-in Claude Code review or /review) in a fixed, repeatable way: store them on the ticket, sort, group, fix each group test-first, commit, and report."
disable-model-invocation: true
---

Fix the findings of a review that already ran. Do not review again on your own judgment. Fix only what the findings say.

## Input

- **Findings:** the built-in Claude Code review (🔴 Important, 🟣 Pre-existing, 🟡 Nit, each with file:line, cause, fix and failure scenario), or the `## Standards` / `## Spec` output of `/review`.
- **Source:** the current context, a file path the user passes, or a ticket comment. If you cannot find the findings, ask.
- **Issue number:** the argument. If it is missing, find `#<n>` or a number in the branch name, then in `git log --oneline <base>..HEAD`. If that also fails, ask.
- **Fixed point:** the base of the review (for `/review`, its fixed point; else the merge-base with the default branch). Step 6 uses it again.

## Process

### 1. Pin the findings

Run `git branch --show-current`. If the branch is `master` or `main`, stop and ask.

List the findings as a table: number (F1, F2, ...), severity, file:line, one-line cause. Map `/review` output to severities: a hard Standards violation is Important, a smell is Nit. A Spec "wrong implementation" is Important. Spec "missing requirement" and "scope creep" keep their own type.

### 2. Store them on the ticket

Write all findings to `.git/tmp/fix-review-<n>.md` and post them once: `gh issue comment <n> --body-file .git/tmp/fix-review-<n>.md`. Use this body:

```
Review findings (source: <review type>, fixed point <sha>)

| # | Severity | File | Cause | Failure scenario |
|---|---|---|---|---|
| F1 | Important | path:line | ... | ... |

Plan: fix F1, F3 · new issue F2 · ask F5. Fixes follow per group.
```

Agents and handoffs read the findings from this comment.

### 3. Sort them

| Type | Action |
|---|---|
| Important | Fix. |
| Pre-existing | Fix only if it touches the same code or state as an Important finding. Otherwise run `gh issue create --label bug` with the finding and a link to #<n>. Do not fix it here. |
| Nit | Fix directly, without `tdd`. |
| Spec: missing requirement | Do not fix. Hand it back to `/implement`. |
| Spec: scope creep | Ask the user: delete the code or update the spec. |

### 4. Group them

Put findings in one group when they touch the same file, the same state, or the same contract (for example a cache key that client and server use). Order the groups by dependency: a group that changes a contract comes before the groups that use it. Name each group G1, G2, ...

### 5. Fix each group

For each group, name the seam where the test goes. Show all groups with their findings and seams together. Confirm the seams with the user once, for all groups.

Then, per group, in order:

1. Call the Skill tool with `tdd`. Turn each failure scenario into one red test at the confirmed seam. Make it green. Nits need no test.
2. Run the check: the `check` script in `paseo.json`, else the stack check in `AGENTS.md`. It must pass.
3. Make one commit in the `rules/git-workflow.md` format. Put the finding numbers in the body, for example `Fixes F1, F3 from the review on #<n>.`
4. Post one short comment on the ticket: group, findings, commit, next group.

<!-- orchestrator -->
**With Paseo:** when the Paseo tools are available, give the groups to workers.

- Groups that share no files run in parallel, each in its own worker: `create_workspace` (`isolation: worktree`, `mode: branch-off`, base: the current branch), then `create_agent` in it with the `implementer` profile settings. Dependent groups run one after another in the same worker. Run at most 3 workers at the same time.
- Confirm the seams (step 5) before you start any worker.
- Each brief holds: the findings of its groups (text from step 1), the confirmed seams, the base branch, the check command, and the instruction to call the Skill tool with `tdd` and to commit once per group with the finding numbers in the body. The worker does not review, does not start agents and does not comment on the ticket. It ends with the `STATUS / CHANGED / CHECK / COMMITS / NOTES` block.
- Wait for each finish notification. Do not poll.
- For each worker: read its `STATUS:` block, re-run the check in its worktree, read its diff, then merge its branch into the current branch. Archive the workspace and delete its branch.
- You post the progress comments (step 5.4) and do step 6 yourself.

Without Paseo, do all steps in this session.
<!-- /orchestrator -->

### 6. Finish

1. Run `/verify pre-pr`. If it fails, fix the cause and commit, or stop and report.
2. Run the same review again on the same fixed point: the built-in review or the Skill tool with `review`.
3. If the new review finds new Important findings, list them. Do not start a second round without the user.
4. Report this table and post it on the ticket:

```
| # | Severity | Result |
|---|---|---|
| F1 | Important | fixed (abc1234) |
| F2 | Pre-existing | issue #57 |
| F4 | Nit | skipped: <reason> |
```

Do not open a PR. Suggest `/pr`.

## Rules

- Never commit on `master` or `main`. Never push.
- Never fix a finding that is not on the list. If you find a new problem, add it to the report as open.
- If a fix needs a design decision, stop that group and ask.
