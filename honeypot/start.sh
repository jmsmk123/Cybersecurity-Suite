#!/bin/sh
# Start the Trapman honeypot on loopback only.
set -eu
ROOT=$(CDPATH= cd -- "$(dirname "$0")" && pwd)
cd "$ROOT/trapman"

export TRAP_HOST=127.0.0.1
export DASH_HOST=127.0.0.1
export TRAP_PORT=8088
export DASH_PORT=9091
export TRAP_DOMAIN=tarnwick.localhost
export TRAP_COMPACT=1
export TRAP_CAPTURE=0

if [ "${1:-}" = "--token" ]; then
  exec node src/token.js
fi

echo "Maze:      http://127.0.0.1:${TRAP_PORT}"
echo "Dashboard: http://127.0.0.1:${DASH_PORT}"
exec node src/main.js
