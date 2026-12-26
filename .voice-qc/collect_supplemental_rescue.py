"""Read-only exact, canonical-only fragment recovery from approved synthetic Lira references."""
import concurrent.futures,hashlib,json,re,subprocess,unicodedata
from pathlib import Path
from exact_numbers import numeric_words
W=Path(__file__).resolve().parent
O=W/'supplemental-rescue';O.mkdir(exist_ok=True)
REPO='matros1188q/towerbound-relic-arena'
SOURCE='8ed7d752bca1e39c1711a54dd12fd962460acbec'
def download(ref,file,out,missing=False):
 out.parent.mkdir(parents=True,exist_ok=True);t=out.with_suffix(out.suffix+'.tmp')
 p=subprocess.run(['curl','-fsSL','--retry','2','--max-time','50',f'https://raw.githubusercontent.com/{REPO}/{ref}/{file}','-o',str(t)],capture_output=True)
 if p.returncode:
  if missing and b'404' in p.stderr:return False
  raise RuntimeError(p.stderr.decode())
 t.replace(out);return True
def norm(t):
 t=re.sub(r'(?i)\bне\s+удивительно\b','неудивительно',t)
 t=re.sub(r'(?i)\bне\s+обычная\b','необычная',t)
 return re.findall(r'[а-я]+|[0-9]+',unicodedata.normalize('NFC',numeric_words(t)).replace('ё','е').replace('\u0301',''))
download(SOURCE,'.role-voice/corpus.json',O/'corpus.json')
corpus=json.loads((O/'corpus.json').read_text());index={r['id']:r for r in corpus['rows']}
assert len(index)==9
canon={r['id']:r['text'] for r in json.loads((W.parent/'voice-ci-batch/.voice-pilot/lira-static-v1709.json').read_text())}
def gather(i):
 branch=f'voice/lira-supplemental-rescue-results-20261226-{i}';d=O/str(i)
 if not download(branch,'result.json',d/'result.json',missing=True):return []
 info=json.loads((d/'result.json').read_text());assert info['source_commit']==SOURCE and info['shard']==str(i)
 download(branch,'accepted-manifest.json',d/'accepted-manifest.json')
 rows=json.loads((d/'accepted-manifest.json').read_text());assert len(rows)==info['accepted'] and len({r['id']for r in rows})==len(rows)
 ans=[]
 for r in rows:
  x=index[r['id']]
  assert all(r.get(k)==v for k,v in x.items()) and x['shard']==i and r['reference_sha256']==corpus['refs'][r['ref']]['sha256']=='1374496e1a4e233ff730b05cdc71cf509a2f75bb363fd104f2c34e445940779b'
  group='hard-supplemental-segments';target=r['canonicalId'];chunk=r['chunkIndex'];piece=r.get('pieceIndex')
  if group=='hard-supplemental-segments':
   p=next(x for x in json.load(open(W/'hard-supplemental-plan.json')) if x['id']==target);z=p['chunks'][chunk];assert (z['text'] if isinstance(z,dict) else z)==r['text'] and r['sourceSha256']==p['sha256']
  else:
   p=next(x for x in json.load(open(W/group/'plan.json')) if x['id']==target and ('chunkIndex' not in x or x['chunkIndex']==chunk))
   assert (p['chunks'][chunk] if piece is None else p['pieces'][piece])==r['text']
  assert r['text'] in canon[target] and norm(r['asr'])==norm(r['text']) and 115<=r['median_f0_hz']<=198 and re.fullmatch(r'audio/[a-z0-9-]+\.mp3',r['file'])
  out=O/'audio'/(r['sha256']+'.mp3')
  if not out.exists() or hashlib.sha256(out.read_bytes()).hexdigest()!=r['sha256']:download(branch,r['file'],out)
  assert hashlib.sha256(out.read_bytes()).hexdigest()==r['sha256']
  dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(out)]));assert abs(dur-r['duration'])<.2
  ans.append({**r,'retryGroup':group,'kind':'lira-segment' if group=='hard-supplemental-segments' else 'lira-clause' if group=='final-missing-clauses' else 'lira-fragment','branch':branch,'local':str(out)})
 print('SHARD',i,len(ans),'/',info['expected'],'run',info['run_id'],flush=True)
 return ans
with concurrent.futures.ThreadPoolExecutor(4) as pool:rows=sum(pool.map(gather,range(3)),[])
(O/'verified.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
for group in sorted({r['retryGroup'] for r in rows}):
 p=W/group/'verified.json';old=json.loads(p.read_text());new={r['id']:r for r in old};new.update({r['id']:r for r in rows if r['retryGroup']==group});p.write_text(json.dumps(list(new.values()),ensure_ascii=False,indent=2))
 print('MERGED',group,len(new))
# Expand only the matching canonical chunk indices for actual accepted alternatives.
p=W/'hard-supplemental-plan.json';plan=json.loads(p.read_text())
for r in rows:
 x=next(x for x in plan if x['id']==r['canonicalId']); x['indices']=sorted(set(x['indices']+[r['chunkIndex']]))
 word={'lira_chapter_070':'изгн+анников','lira_chapter_190':'исч+ез','lira_chapter_200':'стран+ица'}[r['canonicalId']]
 if not any(f['word']==word for f in x['flags']):x['flags'].append({'word':word,'evidence':'supplemental full-scene flag'})
p.write_text(json.dumps(plan,ensure_ascii=False,indent=2))
print('VERIFIED',len(rows))
