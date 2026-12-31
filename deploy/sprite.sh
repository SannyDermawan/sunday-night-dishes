#!/usr/bin/env bash
# Install or update Sunday Night Dishes inside a Fly.io Sprite. Run it inside the
# Sprite (for example with `sprite exec` or the Sprites MCP exec tool):
#   bash -lc "curl -fsSL https://raw.githubusercontent.com/SannyDermawan/sunday-night-dishes/main/deploy/sprite.sh | bash"
# It never needs an API key: commentary and voices go through Sprites connectors.
set -euo pipefail
REPO="${REPO:-https://github.com/SannyDermawan/sunday-night-dishes}"
APP="${APP:-$HOME/app}"
DATA="${DATA_DIR:-$HOME/data}"
mkdir -p "$DATA"
if [ -d "$APP/.git" ]; then
  git -C "$APP" fetch -q --depth 1 origin main
  git -C "$APP" reset -q --hard origin/main
else
  git clone -q --depth 1 "$REPO" "$APP"
fi
cd "$APP"
npm ci --omit=dev --no-audit --no-fund
echo "node $(node --version), commit $(git rev-parse --short HEAD)"
# The service itself (port 8080, restarts on its own, wakes the Sprite on a request):
#   sprite-env services create web --cmd bash --args "-lc,cd $APP && DATA_DIR=$DATA exec node server.js" --http-port 8080
# or with the Sprites MCP tool service_create (cmd bash, args ["-lc", "cd ~/app && DATA_DIR=~/data exec node server.js"], http_port 8080).
command -v sprite-env >/dev/null && sprite-env connectors list 2>/dev/null | head -20 || true
