#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
CHROME_PATH="$(cd extras; node --input-type=module -e "import chromium from '@sparticuz/chromium';console.log(await chromium.executablePath())")"
python3 smoke-axe-browser.py "$CHROME_PATH"
cd extras
node smoke-extras.mjs
mkdir -p fixture
printf "import {b} from './b.mjs'; export const a=()=>b;\n" > fixture/a.mjs
printf "import {a} from './a.mjs'; export const b=()=>a;\n" > fixture/b.mjs
printf '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TowerBound Dev Fixture</title></head><body><h1>TowerBound</h1><button>В бой</button></body></html>' > fixture/index.html
./node_modules/.bin/depcruise --no-config --output-type json fixture > depcruise-result.json
python3 - <<'PY'
import json
x=json.load(open('depcruise-result.json'));assert any(d.get('circular') for m in x['modules'] for d in m.get('dependencies',[]));print('PASS dependency-cruiser catches circular imports')
PY
PORT="$(python3 - <<'PY'
import socket
s=socket.socket();s.bind(('127.0.0.1',0));print(s.getsockname()[1]);s.close()
PY
)"
python3 -m http.server "$PORT" --bind 127.0.0.1 --directory fixture > fixture-server.log 2>&1 & PID=$!
trap 'kill "$PID" 2>/dev/null || true' EXIT
CHROME_PATH="$CHROME_PATH" ./node_modules/.bin/lighthouse "http://127.0.0.1:$PORT" --chrome-flags='--headless --no-sandbox --disable-gpu --disable-dev-shm-usage' --only-categories=performance,accessibility --output=json --output-path=lighthouse-result.json --quiet
python3 - <<'PY'
import json
x=json.load(open('lighthouse-result.json'));assert 'performance' in x['categories'];print('PASS Lighthouse local fixture', {k:v.get('score') for k,v in x['categories'].items()})
PY
