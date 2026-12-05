#!/usr/bin/env bash
# SessionEnd hook: commits local config changes in ~/.claude and pushes
# them back to the origin of that checkout (see sync.sh).
# Never blocks, never prompts, no-ops when nothing changed.

set -u
export GIT_TERMINAL_PROMPT=0

DIR="${AGENT_SOURCE_DIR:-$HOME/.claude}"
BRANCH="${CLAUDE_CONFIG_BRANCH:-master}"
LOG="$DIR/sync-hook.log"

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" >> "$LOG" 2>/dev/null || true; }

command -v git >/dev/null 2>&1 || exit 0
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] && exit 0   # cloud session: pull only, never push
[ "${CLAUDE_CONFIG_PULL_ONLY:-}" = "true" ] && exit 0
[ -d "$DIR/.git" ] || exit 0   # repo not adopted on this machine yet

cd "$DIR" 2>/dev/null || exit 0

# Auto-sync only on the sync branch. On a review/feature branch, commits are
# made by hand; auto-committing there (and rebasing it onto master) mixes
# unrelated changes into that branch.
current="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo '?')"
if [ "$current" != "$BRANCH" ]; then
  log "push skipped: on branch $current, not $BRANCH"
  exit 0
fi

# Another git process (sync.sh, config-watch fetch, a second session) holds the lock.
if [ -e "$DIR/.git/index.lock" ]; then
  log "push skipped: index.lock present"
  exit 0
fi

# Paseo owns these skills. Leave their local changes out of the automatic commit.
paseo_paths=(':(glob,icase)skills/paseo*' ':(glob,icase)skills/paseo*/**')
paseo_excludes=(':(exclude,glob,icase)skills/paseo*' ':(exclude,glob,icase)skills/paseo*/**')
if ! git diff --cached --quiet -- "${paseo_paths[@]}" 2>>"$LOG"; then
  log "push skipped: staged Paseo changes or index check failed"
  exit 0
fi

# The .gitignore whitelist keeps credentials and other local state out.
if ! git add -A -- . "${paseo_excludes[@]}" 2>>"$LOG"; then
  log "push skipped: staging failed"
  exit 0
fi

# Nothing staged -> nothing to do
if git diff --cached --quiet 2>/dev/null; then
  exit 0
fi

# Secret gate: this commit bypasses bash-guard.js, so scan it here. Fails closed
# (also when node is missing). Unstage and skip the sync instead of committing.
if ! command -v node >/dev/null 2>&1 || ! node "$DIR/scripts/hooks/secret-gate.js" 2>>"$LOG"; then
  git reset --quiet 2>>"$LOG" || true
  log "sync skipped: secret gate blocked the commit (see above)"
  exit 0
fi

host="$(hostname 2>/dev/null || echo unknown)"
git commit --quiet -m "auto-sync from $host ($(date '+%Y-%m-%d %H:%M'))" 2>>"$LOG" || exit 0

if ! git push --quiet origin "$BRANCH" 2>>"$LOG"; then
  # Another machine pushed in the meantime -> rebase once, retry once
  git pull --rebase --autostash --quiet origin "$BRANCH" 2>>"$LOG" || { log "push: rebase failed"; exit 0; }
  git push --quiet origin "$BRANCH" 2>>"$LOG" || { log "push: failed after rebase"; exit 0; }
fi

log "pushed to origin/$BRANCH"
exit 0
