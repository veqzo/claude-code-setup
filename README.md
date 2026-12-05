<div align="center">
  <h1>claude-code-setup</h1>
  <p>My daily Claude Code setup: a plugin with 26 skills and guard hooks, a <code>~/.claude</code> template, and a GitHub Issues workflow for Paseo agents.</p>
  <p>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/veqzo/claude-code-setup?style=flat" alt="License" /></a>
  </p>
  <p>
    <a href="#features">Features</a> ·
    <a href="#install">Install</a> ·
    <a href="#configuration">Configuration</a> ·
    <a href="#usage">Usage</a> ·
    <a href="#how-it-works">How it works</a> ·
    <a href="#license">License</a>
  </p>
</div>

<p align="center">
  <img src="docs/assets/guard-demo.svg" alt="Terminal output of bash-guard.js blocking a force push, a recursive delete and a commit that contains a token" width="760">
</p>

## Features

- 🧩 **Plugin `veqzo-setup`:** 26 skills, a read-only `security-reviewer` subagent, `/verify`, and a status band above the prompt. One command installs it, and it updates itself.
- 🎫 **GitHub Issues workflow:** `/to-spec` writes a spec issue, `/to-tickets` splits it into sub-issues, `/implement-spec` builds them in parallel worktrees, `/review` checks the result. The state lives in tickets and branches, so any agent can continue the work.
- 🛡️ **Guard hooks:** block force pushes, root-like deletes, `curl | sh`, database drops and shell reads of real `.env` files. Scan every `git commit` for secrets. Keep Claude subagents to an allowlist.
- 📏 **`~/.claude` template:** a short `CLAUDE.md`, 11 rules (8 load only for matching files), and `settings.json` with 106 deny, 72 ask and 178 allow rules for Bash and PowerShell.
- 🤖 **Multi-agent with Paseo (optional):** nine agent profiles for Claude and the Antigravity CLI, a Paseo plugin for caps and provider fallback, and a Docker host for a VPS.
- 🔁 **One source for every agent:** `sync-agents.js` writes the same rules, skills and guards for Codex and agy.
- 🔄 **Machine sync (optional):** keep `~/.claude` in your own private repo, with a whitelist `.gitignore` and a secret gate before each auto-commit.

## Install

Let Claude Code install it for you. Paste this into a session:

```text
Read https://raw.githubusercontent.com/veqzo/claude-code-setup/main/INSTALL.md and follow it to set up my machine.
```

The agent reads your machine and projects, asks about your stack, shows a plan and backs up `~/.claude`. Then it installs the plugin and writes `CLAUDE.md`, rules and `settings.json` for your stack. It changes nothing before you approve the plan. See [INSTALL.md](INSTALL.md).

To install only the plugin:

```sh
claude plugin marketplace add veqzo/claude-code-setup
claude plugin install veqzo-setup@veqzo
```

The hooks need `node` on `PATH`. Restart Claude Code after the install.

> [!NOTE]
> The rules, permissions and auto mode text in `setup/` are written for my stack: Kotlin, Python, React, Docker on a VPS, OpenBao for secrets. Let the install agent adapt them, or read them before you copy them. This is a personal project. It is not affiliated with or endorsed by Anthropic, Google or Paseo.

## Configuration

The plugin needs no configuration. The optional scripts in `setup/` read these environment variables:

| Name | Required | Default | Description |
| --- | --- | --- | --- |
| `CLAUDE_CONFIG_REPO` | For sync | — | `owner/name` of your private config repo. `sync.sh` needs it for the first clone on a new machine. |
| `CLAUDE_CONFIG_BRANCH` | No | `master` | The only branch on which the sync hooks pull and push |
| `CLAUDE_CONFIG_PULL_ONLY` | No | — | `true` makes the machine pull only and never push (the VPS host uses this) |
| `CLAUDE_CONFIG_TOKEN` | No | — | Read-only token for the config repo in Claude Code cloud sessions |
| `AGENT_FORMAT_TRUSTED_ROOTS` | No | — | Folders where `format-on-edit.js` may run a local `prettier` for agents other than Claude |
| `PASEO_CONFIG_HOST` | No | — | Default `--host` for `build-config.js` (`windows-pc`, `macbook`, `vps`) |
| `PASEO_HEALTH_URL` | No | `http://127.0.0.1:6767/api/health` | Health endpoint that `apply.js` checks before it writes the Paseo config |

The VPS host has its own variables (GitHub tokens, ntfy, limits). See [`setup/docker/paseo-vps/.env.example`](setup/docker/paseo-vps/.env.example).

## Usage

The issue workflow, from idea to merged PR:

| Step | Command | Result |
| --- | --- | --- |
| Shape | `/grill-with-docs` | Questions about the plan; terms in `GLOSSARY.md`, decisions as ADRs |
| Spec | `/to-spec` | One spec issue, labeled `ready-for-agent` |
| Slice | `/to-tickets` | Sub-issues with blocking links |
| Build | `/implement-spec` or `/implement #<n>` | One branch and one worktree per ticket, built test-first |
| Review | `/review` | Bugs, Standards and Spec passes, at most three rounds |
| Ship | `/pr`, then `/ship` | A PR body, and one approved push of the feature branch |
| Learn | `/retro` | New checks or rules for the next run |

Run `/setup-matt-pocock-skills` once per repo before the first spec. Other skills: `/triage`, `/diagnosing-bugs`, `/tdd`, `/prototype`, `/research`, `/impeccable`, `/verify`.

Try the command guard in a normal terminal. It prints `2` (blocked):

```sh
node -e "
const { spawnSync } = require('child_process');
const command = 'git push --' + 'force';
const r = spawnSync('node', ['plugin/scripts/hooks/bash-guard.js'], { input: JSON.stringify({ tool_input: { command } }), encoding: 'utf8' });
console.log(r.status);"
```

More detail:

- [docs/workflow.md](docs/workflow.md): the workflow step by step, with the worker brief and the `STATUS:` block
- [docs/paseo.md](docs/paseo.md): hosts, profiles, the agent-policy plugin, the VPS container
- [docs/reference.md](docs/reference.md): every rule, skill, hook, permission and setting
- [docs/bash-guard.md](docs/bash-guard.md): how the command guard decides

## How it works

```mermaid
flowchart LR
    U["Main session<br/>(orchestrator)"] -->|"/to-spec, /to-tickets"| GH[("GitHub Issues")]
    U -->|"one brief per ticket"| W["Paseo workers<br/>own worktree each"]
    W -->|"progress comments"| GH
    W -->|"STATUS block, branch"| U
    U -->|"/review, merge, /ship"| R[("Repo")]
    H["Guard hooks"] -.->|"check every command"| U
    H -.-> W
```

The main session talks to me, writes the spec and the tickets, and makes the final review and merge decision. Paseo workers each build one ticket in their own git worktree, comment their progress on the ticket, and start no other agents. The [agent-policy](setup/paseo/plugins/agent-policy/README.md) Paseo plugin enforces that, applies usage caps, and moves new agents to the other provider at a cap. The same guard hooks run in Claude Code, agy and Codex, and a push, a PR change and a merge each need my approval.

> [!WARNING]
> Google's Antigravity terms exclude headless CLI use inside third-party coding agents for consumer plans, and name account suspension as a possible result. Running agy inside Paseo carries that risk. See [docs/paseo.md](docs/paseo.md#accounts-and-cost). Everything else works without agy.

This repo is exported every week from my private config by a GitHub Action. The export fails closed on a secret, a private domain, a local user path, a skill without a license, or a hook that calls a missing script.

## License

My own work is released under the [MIT License](LICENSE). It comes with no warranty. Read any hook that runs commands or pushes to git before you turn it on.

The skills keep their own licenses. Most workflow skills come from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `impeccable` from [pbakaus/impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0), and `apple-design` from [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT). [`plugin/skills/THIRD_PARTY_NOTICES.md`](plugin/skills/THIRD_PARTY_NOTICES.md) lists upstream, commit and license for each. Parts of `plugin/agents/` and `plugin/commands/verify.md` started from [everything-claude-code](https://github.com/affaan-m/ECC) (MIT), see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
