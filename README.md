<p align="center">
  <img src="docs/assets/banner.svg" alt="claude-code-setup: plan with Claude, build with agents, ship through GitHub Issues" width="100%">
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue?style=flat-square"></a>
  <img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude_Code-plugin-D97757?style=flat-square&logo=anthropic&logoColor=white">
  <img alt="Platforms: Windows, macOS, Linux" src="https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey?style=flat-square">
  <img alt="Hooks written in Node.js" src="https://img.shields.io/badge/hooks-Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="Works with Paseo" src="https://img.shields.io/badge/multi--agent-Paseo-4285F4?style=flat-square">
</p>

<p align="center">
  <a href="#-quick-start">Quick start</a> ·
  <a href="docs/workflow.md">Workflow</a> ·
  <a href="docs/paseo.md">Paseo</a> ·
  <a href="docs/reference.md">Reference</a> ·
  <a href="docs/bash-guard.md">Command guard</a> ·
  <a href="INSTALL.md">Install guide</a>
</p>

The Claude Code setup I use every day, published without the personal parts.

It has three layers. A **plugin** with 26 skills, a security reviewer, `/verify` and guard hooks. A **`~/.claude` template** with rules, permissions and auto mode settings. And an optional **multi-agent workflow**: Claude writes specs and tickets as GitHub Issues, [Paseo](https://paseo.sh) agents build the tickets in their own git worktrees, and every push still needs my approval.

A GitHub Action exports this repo every week from my private config. The export fails closed when it finds a secret, a private domain or a local user path.

## 🚀 Quick start

**Let an agent install it for you.** Paste this into Claude Code:

```text
Read https://raw.githubusercontent.com/veqzo/claude-code-setup/main/INSTALL.md and follow it to set up my machine.
```

The agent reads your machine and projects, asks about your stack, shows a plan and backs up `~/.claude`. Then it installs the plugin and writes `CLAUDE.md`, rules and `settings.json` for **your** stack. It changes nothing before you approve the plan. Codex gets the skills and an `AGENTS.md`.

**Only want the plugin?**

```sh
claude plugin marketplace add veqzo/claude-code-setup
claude plugin install veqzo-setup@veqzo
```

> [!NOTE]
> The rules, permissions and auto mode text in `setup/` are written for my stack (Kotlin, Python, React, MongoDB, Docker on a VPS). Let the install agent adapt them, or read them before you copy them. This is a personal project. It is not affiliated with or endorsed by Anthropic, Google or Paseo.

## 🧭 The workflow

Work lives in GitHub Issues. The ticket body holds the task, the ticket comments hold the progress, and the branch holds the code. So any agent, on any machine and with any provider, can continue a ticket.

```mermaid
flowchart LR
    G["/grill-with-docs<br/>shape the idea"] --> S["/to-spec<br/>spec issue"]
    S --> T["/to-tickets<br/>sub-issues"]
    T --> I["/implement-spec<br/>agents per ticket"]
    I --> R["/review"]
    R --> F["/fix-review"]
    F --> P["/pr · /ship"]
    P --> L["/retro"]
```

| Stage | Skill | Output |
|---|---|---|
| Shape | `grill-with-docs` (with `grilling` and `domain-modeling`) | `GLOSSARY.md`, ADRs |
| Spec | `to-spec` | A spec issue, labeled `ready-for-agent` |
| Slice | `to-tickets` | Sub-issues with blocking links; `ready-for-human` for the ones that need me |
| Build | `implement-spec` (all open tickets) or `implement` (one) | One branch and one worktree per ticket |
| Review | `review`, then `fix-review` | Findings on the ticket, fixes test-first |
| Ship | `pr`, then `/ship` | A PR, one approved push |
| Learn | `retro` | New checks, rules or skill fixes for the next run |

Side entries: `triage` for incoming issues, `diagnosing-bugs`, `prototype`, `improve-codebase-architecture`. The full flow with examples is in [docs/workflow.md](docs/workflow.md).

## 🤝 Who does what

The main session is the **orchestrator**. It talks to me, writes specs and tickets, and makes the final review and merge decision. Paseo agents are **workers**. A worker implements one ticket and starts no other agents.

| Job | Paseo profile | Model |
|---|---|---|
| Orchestrate: grill, spec, tickets, final review | main session, or `orchestrator` | Claude Opus, or Gemini Pro orchestrator |
| Broad search and research, read only | `explorer` | Gemini, low thinking |
| Small ticket (one or two files, clear test) | `implementer-fast` | Gemini |
| Normal ticket | `implementer` | Gemini |
| Multi-step ticket, refactor, hard bug | `implementer-hard` | Gemini Pro orchestrator |
| Review a diff, read only | `reviewer` | Gemini |
| Review security, data or release diffs, read only | `reviewer-claude` | Claude Sonnet |
| Security review of auth, secrets, infra | `security-reviewer` subagent | Claude Opus |

**Why this split.** My Claude subscription is the bottleneck, so Claude does the work that needs judgment, and Gemini through the Antigravity CLI (`agy`) does most of the reading and building. A small change Claude makes itself, because the brief would cost more than the change.

**When a provider is at its cap.** The [quota-guard](setup/paseo/plugins/quota-guard/README.md) Paseo plugin checks usage before each new agent. At the cap it starts the agent on the other provider with a model per role (explorer → Haiku, implementer → Sonnet, reviewer → `reviewer-claude`, orchestrator → Opus). It can also hand a ticket to the other provider when an agent hits a limit in the middle of a turn. The setup works with both providers, with agy only, or with Claude only.

> [!WARNING]
> Google's Antigravity terms exclude headless CLI use inside third-party coding agents for consumer plans, and name account suspension as a possible result. Running agy inside Paseo carries that risk. Read [the details](docs/paseo.md#accounts-and-cost) and decide for your own accounts. The rest of this setup works without agy.

## 🛡️ Guardrails

Agents get a lot of freedom here, so the limits are in code, not only in prompts.

| Guard | What it does |
|---|---|
| [`bash-guard.js`](docs/bash-guard.md) | Blocks force pushes, recursive deletes of root-like paths, `curl \| sh`, database drops and shell reads of real `.env` files. Scans every `git commit` for secrets. |
| `agent-guard.js` | Keeps Claude subagents to an allowlist and pins their models (`Explore` on Haiku, `security-reviewer` on Opus). Other types ask first. |
| `secret-gate.js` | The same secret scan before the optional auto-sync of `~/.claude`. Fails closed. |
| Permissions | Ordered deny → ask → allow, for Bash and PowerShell. 106 deny, 72 ask, 178 allow. |
| Approvals | A push, a PR change and a merge are separate approvals. `/ship` approves exactly one push of the current feature branch, never `main`, never a force push. |
| quota-guard | Blocks workers from starting agents or workspaces. Auto-approves only commands that a strict grammar proves read-only, and only for read-only reviewers. |

This is the guard at work, rendered from a real run:

<p align="center">
  <img src="docs/assets/guard-demo.svg" alt="Terminal output of bash-guard.js blocking a force push, a recursive delete and a commit that contains a token" width="760">
</p>

The message goes back to the agent. It usually picks a safer command or asks me, instead of retrying the same one.

## 📦 What's inside

| Path | Content | How you get it |
|---|---|---|
| [`plugin/`](plugin) | Plugin `veqzo-setup`: 26 skills, the `security-reviewer` subagent, `/verify`, three hooks, a status band above the prompt | `claude plugin install`, updates itself |
| [`setup/CLAUDE.md`](setup/CLAUDE.md) | Short global preferences and the delegation rules | Adapted by the install agent |
| [`setup/rules/`](setup/rules) | 3 always-loaded rules, 8 rules scoped with `paths:` (Python, Kotlin, MongoDB, Docker, frontend, UI design, security, testing) | Copy the ones that fit |
| [`setup/settings.json`](setup/settings.json) | Permissions, auto mode environment, plugins, model settings | Merged by the install agent |
| [`setup/scripts/agents/`](setup/scripts/agents) | `sync-agents.js`: one source in `~/.claude`, written out for Codex and agy, guards included | Optional |
| [`setup/paseo/`](setup/paseo) | Paseo config sources for three hosts, the quota-guard and GitHub repo access plugins | Optional, see [docs/paseo.md](docs/paseo.md) |
| [`setup/docker/paseo-vps/`](setup/docker/paseo-vps) | A Paseo host in Docker for a VPS: pinned, checksum-verified CLIs, no published ports | Optional |
| `setup/settings.sync-hooks.json` | Sync of `~/.claude` with your own private repo, with a whitelist `.gitignore` and the secret gate | Optional |

<details>
<summary><b>Skills in the plugin</b></summary>

| Group | Skills | Source |
|---|---|---|
| Workflow | `to-spec`, `to-tickets`, `implement-spec`, `implement`, `review`, `pr`, `triage`, `retro`, `handoff`, `setup-matt-pocock-skills` | [mattpocock/skills](https://github.com/mattpocock/skills), adapted to Paseo and `gh` |
| Design and quality | `grilling`, `grill-with-docs`, `domain-modeling`, `codebase-design`, `improve-codebase-architecture`, `diagnosing-bugs`, `tdd`, `prototype`, `research`, `writing-for-agents` | [mattpocock/skills](https://github.com/mattpocock/skills) |
| UI | `impeccable`, `apple-design` | [pbakaus/impeccable](https://github.com/pbakaus/impeccable), [emilkowalski/skills](https://github.com/emilkowalski/skills) |
| My own | `fix-review`, `ship`, `release`, `worktree-setup` | this repo |

Every skill folder keeps its license. [`plugin/skills/THIRD_PARTY_NOTICES.md`](plugin/skills/THIRD_PARTY_NOTICES.md) lists the upstream, the pinned commit and the local patches.

</details>

## 💡 Ideas worth borrowing

- **Keep state in tickets, not in sessions.** A spec issue, sub-issues and progress comments survive `/clear`, a provider switch and a machine switch. A Paseo brief is two lines: `Implement #42 in owner/repo. Check: <command>.`
- **Route work by quota.** Write down which model does which job, and enforce the limits in a plugin, not in memory. A fixed `STATUS:` block at the end of each worker turn makes the hand-back cheap to check.
- **Keep the always-loaded part small.** `CLAUDE.md` plus the three general rules are about 2k tokens. Stack rules load only for matching files through `paths:`.
- **One source for every agent.** I edit only `~/.claude`. `sync-agents.js` writes the rules, skills and hooks for Codex and agy, so the same guards protect all of them.
- **Write hooks in Node, without a shell.** The same scripts run on Windows, macOS and Linux. Any internal error exits `0`, so a bug in a guard never locks a session.
- **Make every publish path fail closed.** The auto-sync runs a secret gate, and the public export refuses to write on any finding, missing license or broken hook path.
- **Give UI work a ban list.** `rules/ui-design.md` lists the usual AI tells (gradient text, nested cards, emoji icons) and asks for screenshots at two widths before anything counts as done.

## 🗂️ Layout

```text
.
├── INSTALL.md            prompt for an agent that installs this setup
├── .claude-plugin/       marketplace "veqzo"
├── plugin/               plugin "veqzo-setup"
│   ├── skills/           26 skills with their licenses
│   ├── agents/           security-reviewer
│   ├── commands/         /verify
│   ├── hooks/            hooks.json and the status band
│   └── scripts/          bash-guard, agent-guard, format-on-edit, shared libs with tests
├── setup/                goes into ~/.claude, adapted by the install agent
│   ├── CLAUDE.md, rules/, settings.json
│   ├── scripts/          agent sync, apply scripts, Paseo config builder, sync hooks
│   ├── paseo/            Paseo config sources, schema, plugins
│   └── docker/           the Paseo VPS host
└── docs/                 workflow, Paseo, reference, command guard
```

## 🧪 Try the guard

Run this in a normal terminal, not through Claude with the hook on, because the guard blocks the test string. It prints `2`:

```sh
node -e "
const { spawnSync } = require('child_process');
const command = 'git push --' + 'force';
const r = spawnSync('node', ['plugin/scripts/hooks/bash-guard.js'], { input: JSON.stringify({ tool_input: { command } }), encoding: 'utf8' });
console.log(r.status);"
```

The lib tests: `node --test plugin/scripts/lib/*.test.js`.

## 📄 Credits and license

My own work here is under the [MIT License](LICENSE). It comes with no warranty. Read any hook that runs commands or pushes to git before you turn it on.

Most workflow skills come from [Matt Pocock's skills](https://github.com/mattpocock/skills) (MIT), vendored at a pinned commit with small local patches. `impeccable` is by Paul Bakaus (Apache-2.0), `apple-design` by Emil Kowalski (MIT). Parts of `plugin/agents/` and `plugin/commands/verify.md` started from [everything-claude-code](https://github.com/affaan-m/ECC) by Affaan Mustafa (MIT), see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). [Paseo](https://paseo.sh) and the Antigravity CLI are separate products of their makers.
