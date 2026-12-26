#!/usr/bin/env bash
set -euo pipefail
shard=${1:?};stage=${2:?};[[ $shard =~ ^s[0-7]$ ]];[[ $stage == first-pass || $stage == retry ]]
test "$GITHUB_REF" = 'refs/heads/voice/production-batch-20261226'
test "$GITHUB_REPOSITORY" = 'matros1188q/towerbound-relic-arena'
branch="voice/production-batch-results-20261226-$shard"
src="$RUNNER_TEMP/towerbound-voice-results-$shard-$stage"
repo="$RUNNER_TEMP/towerbound-voice-publish-$shard"
cd "$(dirname "$0")"; python3 package_results.py "$src" "$shard" "$stage"
mkdir -p "$repo";cd "$repo";git init -b "$branch";git config user.name 'TowerBound Voice CI';git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
if ! git remote get-url origin >/dev/null 2>&1;then git remote add origin "https://github.com/${GITHUB_REPOSITORY}.git";fi
existing=$(git ls-remote --heads origin "refs/heads/$branch")
if [[ -n "$existing" ]];then
 # Only extend this exact run's previous checkpoint, never overwrite another run or accepted audio.
 git fetch --depth=1 origin "refs/heads/$branch";git checkout -B "$branch" FETCH_HEAD
 python3 - "$src" "$shard" <<'PY'
import hashlib,json,os,sys
from pathlib import Path
p=Path(sys.argv[1]);old=json.loads(Path('batch-result.json').read_text());new=json.loads((p/'batch-result.json').read_text());assert old['run_id']==new['run_id']==os.environ['GITHUB_RUN_ID'] and old['source_commit']==new['source_commit']==os.environ['GITHUB_SHA'] and old['shard']==new['shard']==sys.argv[2];assert old['stage']=='first-pass' and new['stage']=='retry'
a={x['id']:x for x in json.loads(Path('accepted-manifest.json').read_text())};b={x['id']:x for x in json.loads((p/'accepted-manifest.json').read_text())};assert set(a)<=set(b)
for k,v in a.items():assert v==b[k] and hashlib.sha256(Path(v['file']).read_bytes()).hexdigest()==v['sha256'] and hashlib.sha256((p/v['file']).read_bytes()).hexdigest()==v['sha256']
PY
else
 [[ $stage == first-pass || $stage == retry ]]
fi
cp "$src/accepted-manifest.json" "$src/batch-result.json" "$src/PROVENANCE.md" .
mkdir -p audio;cp -a "$src/audio/." audio/
git add -- accepted-manifest.json batch-result.json PROVENANCE.md
if find audio -maxdepth 1 -type f -name '*.mp3' | grep -q .;then git add -- audio;fi
git commit -m "TowerBound Lira $shard $stage: verified speech checkpoint"
askpass="$RUNNER_TEMP/towerbound-voice-askpass-$shard.sh";trap 'rm -f "$askpass"' EXIT
cat > "$askpass" <<'EOF'
#!/bin/sh
case "$1" in
 *Username*) printf '%s\n' x-access-token ;;
 *Password*) printf '%s\n' "$RESULTS_TOKEN" ;;
 *) exit 1 ;;
esac
EOF
chmod 700 "$askpass"
GIT_ASKPASS="$askpass" git -c credential.helper= push origin "HEAD:refs/heads/$branch"
