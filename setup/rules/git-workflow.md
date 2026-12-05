# Git Workflow

- Commit format: `<type>: <description>` with types feat, fix, refactor, docs, test, chore, perf, ci. Imperative, under ~72 characters; the body explains why.
- No `Co-Authored-By` or "Generated with" lines.
- One logical change per commit. Never commit secrets, `.env*` files or build output.
- Run local commits and checks in the worktree. Ask before pushing, merging a PR, or creating or changing a PR on GitHub. Show the destination repo, branch or PR and the proposed change. Issue writes (`gh issue create`, `edit`, `comment`, `close`) and `gh label create` need no approval. Use the tool's approval prompt when available.
<!-- claude-only -->
- Exception: when I call `/ship`, that call approves one push of the current feature branch (never master/main, never force).
<!-- /claude-only -->
- For GitHub reads, prefer a dedicated `gh` command such as `gh pr view --json ...` or `gh issue list` when it returns the needed fields. For a filtered REST GET, put the query parameters in the quoted endpoint. Use GraphQL when the data requires it.
- Run each push or GitHub write in a separate tool call from status checks and other reads so the approval dialog identifies the write.
- Use an explicit remote and branch for pushes (`git push -u origin <branch>`). Never force-push shared branches. The user performs production deployments, including GitHub actions that trigger them.
- PRs: summarize the full branch diff (`git diff <base>...HEAD`) and include a test plan with checkboxes.
<!-- claude-only -->
- Review larger changes before committing. Use the Paseo reviewers in `CLAUDE.md`. Use `/code-review low` only when Paseo is not available.
<!-- /claude-only -->
