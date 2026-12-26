#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
shard=${1:?}; stage=${2:?}; [[ $shard =~ ^s[0-5]$ ]]; [[ $stage == first-pass || $stage == retry ]]
# Nine already accepted IDs are excluded by the checked exact shard plan. Welcome/defeat are
# held for the dedicated retry stage in s0, so they cannot delay other first-pass outputs.
mapfile -t ids < <(python3 - "$shard" "$stage" <<'PY'
import json,sys,hashlib
from pathlib import Path
p=Path('shards.json');assert hashlib.sha256(p.read_bytes()).hexdigest()=='b43766ca6181a6f5040e59f9d7ac5d80abb83936b4cc14c5d03a44be99238287'
s=json.loads(p.read_text());ids=s['shards'][sys.argv[1]]['ids'];assert len(set(ids))==len(ids) and not set(ids)&set(s['excluded_accepted'])
if sys.argv[2]=='first-pass':ids=[x for x in ids if x not in ('welcome','defeat')]
print('\n'.join(ids))
PY
)
[[ ${#ids[@]} -gt 0 ]]
args=(--threads 4 --batch 3 --window 10 --dtype auto --limit "${#ids[@]}" --ids "${ids[@]}")
if [[ $stage == first-pass ]]; then args+=(--fast-first --seed-offset 192227); cap=40m; else args+=(--retry-rejected --welcome-sentence-repair --seed-offset 225557); cap=45m; fi
start=$(date +%s)
set +e
timeout --signal=INT --kill-after=20s "$cap" .venv/bin/python production/recover.py "${args[@]}"
rc=$?
set -e
printf '%s\n' "$rc" > "production/${stage}-exit.txt"
printf '%s\n' "$(( $(date +%s) - start ))" > "production/${stage}-seconds.txt"
# Partial progress is intentional and reviewed. Result validator rejects uncertain/missing rows.
echo "$stage finished exit=$rc, elapsed recorded; preserving only verified outputs"
