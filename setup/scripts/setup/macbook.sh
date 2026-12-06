#!/bin/bash
set -eu

usage() {
  echo "Usage: bash macbook.sh {preview|apply|login|start}" >&2
  exit 2
}

[ "$#" -eq 1 ] || usage
setup_dir=$(cd "$(dirname "$0")" && pwd)
case "$1" in
  preview) exec node "$setup_dir/apply.js" --host macbook --dry-run ;;
  apply) exec node "$setup_dir/apply.js" --host macbook ;;
  login|start) ;;
  *) usage ;;
esac

agy=$(type -P agy) || { echo "Install the Antigravity CLI and add agy to PATH." >&2; exit 1; }
case "$1" in
  start)
    # Pass this terminal's tool paths to the new Desktop process.
    exec /usr/bin/open --env "AGY_COMMAND=$agy" --env "PATH=$PATH" -a Paseo
    ;;
esac
# Same token store as the Paseo provider. Switch accounts with /logout, then /login.
export AGY_CLI_FORCE_FILE_TOKEN_STORAGE=1
exec "$agy"
