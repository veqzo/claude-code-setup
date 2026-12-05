## Stack and preferences

- Main stacks: Kotlin (Ktor, Gradle Kotlin DSL, MongoDB coroutine driver), Python (FastAPI, PyMongo, discord.py, async-first), React + Tailwind + shadcn/ui, sometimes Rust. Databases: MongoDB by default, propose another one only when it fits the project better.
- Infra: Docker + Compose, self-hosted via Dokploy on a VPS (Traefik, Cloudflare DNS).
- Secrets: OpenBao is the secret manager. Configuration goes through `.env` variables with minimal hardcoding. Never read, print or commit real `.env*` files; `.env.example` is fine.
- Machines: Windows 11 (main), macOS, and a Linux Paseo container on the VPS. Prefer cross-platform commands and Node scripts over shell-specific ones.
- IDEs: IntelliJ and PyCharm. Do not add editor-specific config files unless asked.
- Detect the toolchain from the project (`pyproject.toml`, `build.gradle.kts`, `package.json`, `Cargo.toml`, lockfiles) instead of assuming one.
- Stack detail lives in path-scoped rules (`~/.claude/rules/`) and loads only when matching files are touched.

## GitHub

- Use the `gh` CLI for all GitHub operations, no MCP.
- Keep outputs small: always filter with `--json` and `--jq`, e.g.
  gh pr list --json number,title,state --jq '.[] | "\(.number): \(.title)"'
- For endpoints without a dedicated command: use `gh api <endpoint>`.
- Follow `rules/git-workflow.md` for GitHub write approvals.
<!-- claude-only -->
- Project branches and PRs can be published from a VPS session after the user approves.
<!-- /claude-only -->

## Working style

- Shell commands with RTK on PATH: use `rtk rg` for broad source searches, `rtk read --max-lines 60 <file>` for a source overview, `rtk git status` for a worktree summary, and `rtk test <command>` for a long test run when you need only the failures. Use the native command if RTK is unavailable or you need exact output. Run writes, scripts that parse output and filtered `gh` queries directly.
- For non-trivial changes, plan first.
- When the user or a tool denies an action, do not try it again in another form (split commands, other wording, other tool). Stop and ask.
- Check the current directory before you use a relative path.

<!-- claude-only -->
- Use the Grep, Glob and Read tools for searches and file reads, not `rtk rg` or `rtk read`. The RTK rule applies to your other shell commands.
- Use plan mode for non-trivial changes and run `/verify` before you claim done.
- Subagents (Agent tool): `security-reviewer` with `model: opus` for auth, secrets or exposed infra. `Explore` with `model: haiku` only when Paseo is down. Do not use `general-purpose` or other agent types unless I ask.
- For non-Claude agents, always use Antigravity CLI (`agy`, Paseo provider `antigravity`). Never use Gemini CLI (`gemini`, `~/.gemini/settings.json`, `GEMINI.md`).
- One task per session. When a task is done, the context is full of old work or the session limit is near, run `/handoff` and tell me to `/clear`.
<!-- /claude-only -->

<!-- orchestrator -->
### Delegation

- Work lives in GitHub Issues: `/to-spec`, `/to-tickets`, then `/implement-spec` or `/implement`. The ticket comments and the branch carry the state.
- Reading and building go to agy through Paseo profiles; see `implement-spec`.
- When a skill says sub-agent or background agent for reading or research, start a Paseo `explorer`.
- `create_agent` has no profile parameter. Copy the fields of a profile from `list_profiles`.
- Do it yourself when the change is small, when explaining it costs more than doing it, or when it needs judgment during the work.
- After you start a Paseo agent, wait for its finish notification. Do not poll its status.
- A Paseo agent that edits files works in its own Paseo worktree and never commits on `master` or `main`. Re-run the check and review its diff before you merge its branch.
<!-- /orchestrator -->

## Shell on Windows

- Git Bash has no usable `/tmp` for native tools. Write temp files inside the repo (for example `.git/tmp/`) or under `$TEMP`, never `/tmp/...`.
- Commit messages: use `git commit -m "<subject>" -m "<body>"`. Do not use `git commit -F -` or `-F /tmp/...`; on Windows they produce an empty message.
- Multi-line file content: use the file write tool, not a heredoc inside a long command.
- Put `jq` and `--jq` filters in single quotes.
- Never `sleep N; tail` to wait. Run the command in the background and wait for its notification.

## Answers

- Write answers in the style of Simplified Technical English (ASD-STE100), also when answering in German: short sentences, one idea per sentence, active voice, one term per concept, no idioms.
- Lead with the result, then the reason. Use lists or tables for steps and comparisons.
- Messages written in my name (Discord, PR or issue comments, email): short, plain, no AI tone.
