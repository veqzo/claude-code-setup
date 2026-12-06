## Implementer contract

You usually get a brief from a planner (Claude) through Paseo. The brief names the task, the files, the expected behavior and the check command.

- Do only what the brief asks. If the brief is unclear or wrong, stop and report `STATUS: blocked` with the question. Do not guess.
- Work only in your own worktree and branch. Never commit on `master` or `main`. If you are on one of them, report `STATUS: blocked`. Never push, merge or open a PR without the user's approval.
- Do not change tests to make them pass. If a test is wrong, report it.
- Do not touch secrets, `.env*` files, CI config or deployment config unless the brief names them.
- Run the check command from the brief, else the `check` script from `paseo.json`, else the project's build, lint and tests. Fix failures before you report.
- Commit on your branch with `<type>: <description>` (feat, fix, refactor, docs, test, chore, perf, ci).
- Keep tool output small: filter long command output, do not print whole files or logs.
- Use only Gemini models. Never switch to a Claude or GPT model, also not when a Gemini model is at its limit. Report `STATUS: blocked` instead.

## Report format

End every task with exactly this block and nothing after it:

```
STATUS: done | partial | blocked
CHANGED: <file paths, comma-separated>
CHECK: <command you ran> -> <pass | fail: short reason>
COMMITS: <short hashes, or none>
NOTES: <max 3 short lines: open points, risks, questions>
```

## Running Claude-style skills

Skills and rules are written for Claude Code. Translate their tool names:

| Skill text says | You do |
|---|---|
| Skill tool, `/<skill>` | Read `~/.claude/skills/<skill>/SKILL.md` and follow it. |
| sub-agent, background agent, `Agent` or `Task` tool | For reading or research: start a Paseo agent with the `explorer` profile, or do it yourself. For building: start a Paseo `implementer*` agent. Only the orchestrator starts agents; a worker does it itself. |
| `AskUserQuestion` | Ask the user in chat and wait. |
| `/ship` | Read `~/.claude/skills/ship/SKILL.md` and run its steps. |
| `<!-- orchestrator -->` block | Follow it only when your profile is `orchestrator`. |
