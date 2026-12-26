#!/usr/bin/env bash
set -euo pipefail
test "$GITHUB_REPOSITORY" = 'matros1188q/towerbound-relic-arena'
test "$GITHUB_REF" = 'refs/heads/voice/lira-gameplay-events-qc-20261226'
cd "$(dirname "$0")"
python3 - <<'PY'
import os,json,hashlib
from pathlib import Path
r=json.loads(Path('candidate-index.json').read_text());a=json.loads(Path('audit.json').read_text());i={x['sha256']:x for x in r}
assert all(x['sha256'] in i for x in a)
Path('result.json').write_text(json.dumps({'source_commit':os.environ['GITHUB_SHA'],'run_id':os.environ['GITHUB_RUN_ID'],'expected':len(r),'audited':len(a),'unflagged':sum(not x['suspect'] for x in a)},indent=2))
PY
branch="voice/lira-gameplay-events-qc-results-20261226-${GITHUB_SHA:0:12}"
src="$PWD";dest="$RUNNER_TEMP/lira-chat-retake-qc"
mkdir -p "$dest";cd "$dest";git init -b "$branch";git config user.name 'TowerBound Voice CI';git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git remote add origin "https://github.com/${GITHUB_REPOSITORY}.git";test -z "$(git ls-remote --heads origin "refs/heads/$branch")"
cp "$src/candidate-index.json" "$src/audit.json" "$src/result.json" .;git add -- candidate-index.json audit.json result.json
git commit -m 'TowerBound gameplay events independent stress audit'
askpass="$RUNNER_TEMP/lira-chat-qc-askpass.sh";trap 'rm -f "$askpass"' EXIT
cat > "$askpass" <<'EOF'
#!/bin/sh
case "$1" in
 *Username*) printf '%s\n' x-access-token ;;
 *Password*) printf '%s\n' "$RESULTS_TOKEN" ;;
 *) exit 1 ;;
esac
EOF
chmod 700 "$askpass";GIT_ASKPASS="$askpass" git -c credential.helper= push origin "HEAD:refs/heads/$branch"
