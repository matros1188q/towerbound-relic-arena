#!/usr/bin/env bash
# Run in an isolated writable development directory. Never change game runtime.
set -euo pipefail
SRC="$(cd "$(dirname "$0")" && pwd)"
TARGET="${1:?Usage: bash bootstrap.sh /absolute/writable/toolkit-directory}"
mkdir -p "$TARGET/extras/rhubarb"
TARGET="$(cd "$TARGET" && pwd)"
[[ "$SRC" != "$TARGET" ]] || { echo 'Use a different writable target'; exit 1; }
for file in package.json package-lock.json requirements.in requirements.lock smoke-node.mjs smoke-python.py smoke-axe-browser.py smoke-extra-browser.sh install-rhubarb.py; do install -m 644 "$SRC/$file" "$TARGET/$file"; done
for file in package.json package-lock.json smoke-extras.mjs; do install -m 644 "$SRC/extras/$file" "$TARGET/extras/$file"; done
install -m 644 "$SRC/extras/rhubarb/metadata.json" "$TARGET/extras/rhubarb/metadata.json"
cd "$TARGET"
export npm_config_cache="$TARGET/.npm-cache" UV_CACHE_DIR="$TARGET/.uv-cache"
npm ci --ignore-scripts --no-audit --no-fund
(cd extras; npm ci --ignore-scripts --no-audit --no-fund)
uv venv .venv --python "$(command -v python3)"
uv pip sync --python .venv/bin/python --require-hashes --only-binary :all: requirements.lock
npm audit --audit-level=moderate
(cd extras; npm audit --audit-level=moderate)
node smoke-node.mjs
.venv/bin/python smoke-python.py
uv pip check --python .venv/bin/python
python3 install-rhubarb.py
bash smoke-extra-browser.sh
