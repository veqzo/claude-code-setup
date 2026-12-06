<div align="center">
  <img src="docs/assets/header.svg" alt="signalbox: a railway signal with a green light, and one track that splits into three" width="100%">
  <p><strong>Multi-agent orchestration for Claude Code and the Antigravity CLI with Paseo.</strong><br>A GitHub Issues workflow built on Matt Pocock's skills, guard hooks in every agent, and one config for one provider or both.</p>
  <p>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/veqzo/signalbox?style=flat" alt="License" /></a>
  </p>
  <p>
    <a href="#features">Features</a> ·
    <a href="#supported-setups">Setups</a> ·
    <a href="#install">Install</a> ·
    <a href="#configuration">Configuration</a> ·
    <a href="#usage">Usage</a> ·
    <a href="#how-it-works">How it works</a> ·
    <a href="#license">License</a>
  </p>
</div>

## Features

- 🚦 **Orchestrator and workers:** the main session writes the spec and the tickets. Paseo workers on Claude or agy build one ticket each in their own git worktree, then the main session reviews and merges.
- 🎫 **GitHub Issues workflow:** `/to-spec` writes a spec issue, `/to-tickets` splits it into sub-issues with blocking links, `/implement-spec` builds the frontier in parallel, `/review` checks the result. The state lives in tickets and branches, so any agent can continue the work.
- 🔀 **One provider or both:** presets for Claude only, agy only, or both. With both, the agent-policy plugin moves new agents to the other provider when one reaches its cap.
- 🛡️ **Guard hooks:** block force pushes, root-like deletes, `curl | sh`, database drops and shell reads of real `.env` files. Scan every `git commit` for secrets. Keep subagents to an allowlist.
- 🧩 **Plugin `signalbox`:** 26 skills, a read-only `security-reviewer` subagent, `/verify`, and a status band above the prompt. One command installs it, and it updates itself.
- 🧭 **Install wizard:** paste one prompt into Claude Code or agy. It detects your agents, asks about Paseo, your tracker and your stack, shows a plan, and changes nothing before you approve.
- 🔁 **One source for every agent:** `sync-agents.js` writes the same rules, skills and guards for agy and Codex. Optional machine sync keeps the config in your own private repo.

## Supported setups

| Feature | Claude only | Claude + Paseo | agy + Paseo | Both + Paseo |
| --- | :---: | :---: | :---: | :---: |
| Workflow skills (`/to-spec` … `/ship`) | ✅ | ✅ | ✅ | ✅ |
| Guard hooks | ✅ | ✅ | ✅ | ✅ |
| Claude Code plugin and `/verify` | ✅ | ✅ | — | ✅ |
| Parallel workers | Claude subagents | Paseo profiles | Paseo profiles | Paseo profiles |
| Usage caps (agent-policy) | — | ✅ | ✅ | ✅ |
| Provider fallback at a cap | — | — | — | ✅ |
| Docker host for a VPS | — | ✅ | ✅ | ✅ |

agy without Paseo is best effort: the skills, rules and guards work, but there are no parallel workers. Codex gets the rules, skills and guards through `sync-agents.js`.

## Install

Paste this into a Claude Code or agy session:

```text
Read https://raw.githubusercontent.com/veqzo/signalbox/main/INSTALL.md and follow it to set up my machine.
```

The wizard detects your agent, asks which agents and hosts you use, which issue tracker (GitHub, GitLab or local Markdown), your stack, and whether you want machine sync. Then it shows a plan, backs up your config, and installs. It writes `.signalbox.json`, so a later run offers an update instead of a new install. See [INSTALL.md](INSTALL.md).

To install only the Claude Code plugin:

```sh
claude plugin marketplace add veqzo/signalbox
claude plugin install signalbox@veqzo
```

The hooks need `node` on `PATH`. Restart Claude Code after the install.

> [!NOTE]
> Before this name, the plugin was `veqzo-setup@veqzo` in `veqzo/claude-code-setup`. GitHub redirects the old URL. Install `signalbox@veqzo` and remove `veqzo-setup@veqzo`, or run the wizard again.

> [!NOTE]
> The rules, permissions and auto mode text in `setup/` are written for my stack: Kotlin, Python, React, Docker on a VPS, OpenBao for secrets. The wizard adapts them to your stack. This is a personal project. It is not affiliated with or endorsed by Anthropic, Google or Paseo.

## Configuration

The plugin needs no configuration. The optional scripts in `setup/` read these environment variables:

| Name | Required | Default | Description |
| --- | --- | --- | --- |
| `AGENT_SOURCE_DIR` | No | `~/.claude` | Folder with the rules, skills and guards. agy-only setups use `~/signalbox`. |
| `AGENT_GUARD_CONFIG` | No | `agent-guard.json` next to the hook | Policy file path for `agent-guard.js`. Set to `agent-guard.no-paseo.json` when you do not use Paseo. |
| `CLAUDE_CONFIG_REPO` | For sync | — | `owner/name` of your private config repo. `sync.sh` needs it for the first clone on a new machine. |
| `CLAUDE_CONFIG_BRANCH` | No | `master` | The only branch on which the sync hooks pull and push |
| `CLAUDE_CONFIG_PULL_ONLY` | No | — | `true` makes the machine pull only and never push (the VPS host uses this) |
| `CLAUDE_CONFIG_TOKEN` | No | — | Read-only token for the config repo in Claude Code cloud sessions |
| `AGENT_FORMAT_TRUSTED_ROOTS` | No | — | Folders where `format-on-edit.js` may run a local `prettier` for agents other than Claude |
| `PASEO_CONFIG_HOST` | No | — | Default `--host` for `build-config.js` (`windows-pc`, `macbook`, `vps`) |
| `PASEO_CONFIG_PRESET` | No | `both` | Default `--preset` for `build-config.js`, `apply.js` and VPS `apply.sh` (`both`, `claude-only`, `agy-only`). |
| `PASEO_HEALTH_URL` | No | `http://127.0.0.1:6767/api/health` | Health endpoint that `apply.js` checks before it writes the Paseo config |

The Paseo preset (`both`, `claude-only`, `agy-only`) selects the profiles, the fallback and the CLIs in the VPS image. See [docs/paseo.md](docs/paseo.md). The VPS host has its own variables (GitHub tokens, ntfy, limits). See [`setup/docker/paseo-vps/.env.example`](setup/docker/paseo-vps/.env.example).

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

Run `/setup-matt-pocock-skills` once per repo before the first spec. The wizard does this for you. Other skills: `/triage`, `/diagnosing-bugs`, `/tdd`, `/prototype`, `/research`, `/impeccable`, `/verify`.

<p align="center">
  <img src="docs/assets/guard-demo.svg" alt="Terminal output of bash-guard.js blocking a force push, a recursive delete and a commit that contains a token" width="760">
</p>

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
- [docs/paseo.md](docs/paseo.md): presets, hosts, profiles, the agent-policy plugin, the VPS container
- [docs/reference.md](docs/reference.md): every rule, skill, hook, permission and setting
- [docs/bash-guard.md](docs/bash-guard.md): how the command guard decides

## How it works

<p align="center">
  <img src="docs/assets/track-panel.svg" alt="Track panel: a spec splits into ticket tracks with signals and workers on Claude or agy, the tracks join at review, and the line ends at ship" width="100%">
</p>

The main session is the signal box. It talks to you, writes the spec and the tickets, and sets the signals: a ticket with an open blocker stays red, and a ticket without one turns green. Paseo workers each build one green ticket in their own git worktree, comment their progress on the ticket, and start no other agents. The [agent-policy](setup/paseo/plugins/agent-policy/README.md) Paseo plugin enforces that, applies usage caps, and, with both providers, moves new agents to the other provider at a cap. The tracks join at review, and a push, a PR change and a merge each need your approval. The same guard hooks run in Claude Code, agy and Codex.

> [!WARNING]
> Google's Antigravity terms exclude headless CLI use inside third-party coding agents for consumer plans, and name account suspension as a possible result. Running agy inside Paseo carries that risk. See [docs/paseo.md](docs/paseo.md#accounts-and-cost). The Claude-only setups do not use agy.

This repo is exported every week from my private config by a GitHub Action. The export fails closed on a secret, a private domain, a local user path, a skill without a license, or a hook that calls a missing script.

## License

My own work is released under the [MIT License](LICENSE). It comes with no warranty. Read any hook that runs commands or pushes to git before you turn it on.

The skills keep their own licenses. Most workflow skills come from [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `impeccable` from [pbakaus/impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0), and `apple-design` from [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT). [`plugin/skills/THIRD_PARTY_NOTICES.md`](plugin/skills/THIRD_PARTY_NOTICES.md) lists upstream, commit and license for each. Parts of `plugin/agents/` and `plugin/commands/verify.md` started from [everything-claude-code](https://github.com/affaan-m/ECC) (MIT), see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
