#!/usr/bin/env bash
set -euo pipefail
shard=${1:?};[[ $shard =~ ^[0-3]$ ]]
test "$GITHUB_REF" = 'refs/heads/voice/lira-chat-exact-orthography-retake-20261226'
test "$GITHUB_REPOSITORY" = 'matros1188q/towerbound-relic-arena'
cd "$(dirname "$0")"
python3 - "$shard" <<'PY'
import os,json,hashlib,re,sys,unicodedata
from pathlib import Path
from exact_numbers import numeric_words
p=Path('output');d=json.loads(Path('corpus.json').read_text());rows={a['id']:a for a in d['rows']};m=json.loads((p/'accepted-manifest.json').read_text());keys=list(d['refs']);selected=set(keys)
def norm(t):
 t=re.sub(r'(?i)\bзаколкостью\b','за колкостью',t)
 t=re.sub(r'(?i)буква\s*[-—]?\s*[«"„]?R[»"“]?(?=\s*[.,;!?])','буква эр',t)
 t=re.sub(r'(?i)буква\s*[-—]?\s*[«"„]?L[»"“]?(?=\s*[.,;!?])','буква эль',t)
 t=re.sub(r'(?i)видишь[?.,!]?\s*[«"„]?L[»"“]?(?=\s+была)','видишь эль',t)
 t=re.sub(r'(?i)«р»','эр',t)
 t=re.sub(r'(?i)«л»','эль',t)
 t=re.sub(r'(?i)«ь»','мягкий знак',t)
 t=re.sub(r'(?i)в\s+полголоса','вполголоса',t)
 t=re.sub(r'(?i)\bне\s+удивительно\b','неудивительно',t)
 t=re.sub(r'(?i)\bне\s+обычная\b','необычная',t)
 return re.findall(r'[а-я]+|[0-9]+',unicodedata.normalize('NFC',numeric_words(t)).replace('ё','е').replace('\u0301',''))
assert len(set(a['id'] for a in m))==len(m)
for a in m:
 r=rows[a['id']];assert r['shard']==int(sys.argv[1]) and a['text']==r['text'] and a['ref']==r['ref'] and a['ref'] in selected and a['reference_sha256']==d['refs'][a['ref']]['sha256'] and norm(a['asr'])==norm(a['text']) and .72*a['reference_f0_hz']-.2<=a['median_f0_hz']<=1.3*a['reference_f0_hz']+.2
 assert re.fullmatch(r'audio/[a-z0-9-]+\.mp3',a['file']) and hashlib.sha256((p/a['file']).read_bytes()).hexdigest()==a['sha256']
assert {str(f.relative_to(p)) for f in (p/'audio').glob('*.mp3')}=={a['file'] for a in m}
(p/'result.json').write_text(json.dumps({'shard':sys.argv[1],'source_commit':os.environ['GITHUB_SHA'],'run_id':os.environ['GITHUB_RUN_ID'],'accepted':len(m),'expected':sum(a['shard']==int(sys.argv[1]) for a in rows.values())},indent=2))
PY
branch="voice/lira-chat-exact-orthography-retake-results-20261226-$shard"
src="$PWD/output"; dest="$RUNNER_TEMP/towerbound-role-result-$shard"
mkdir -p "$dest"; cd "$dest"; git init -b "$branch"; git config user.name 'TowerBound Voice CI';git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git remote add origin "https://github.com/${GITHUB_REPOSITORY}.git";test -z "$(git ls-remote --heads origin "refs/heads/$branch")"
cp "$src/accepted-manifest.json" "$src/result.json" .;mkdir -p audio;cp -a "$src/audio/." audio/;git add -- accepted-manifest.json result.json audio
git commit -m "TowerBound approved character voices: verified shard $shard"
askpass="$RUNNER_TEMP/towerbound-role-askpass-$shard.sh";trap 'rm -f "$askpass"' EXIT
cat > "$askpass" <<'EOF'
#!/bin/sh
case "$1" in
 *Username*) printf '%s\n' x-access-token ;;
 *Password*) printf '%s\n' "$RESULTS_TOKEN" ;;
 *) exit 1 ;;
esac
EOF
chmod 700 "$askpass";GIT_ASKPASS="$askpass" git -c credential.helper= push origin "HEAD:refs/heads/$branch"
