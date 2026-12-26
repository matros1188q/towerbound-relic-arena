"""Read-only, exact source and speech verification for isolated pronunciation-clause jobs."""
import concurrent.futures,hashlib,json,re,subprocess,unicodedata
from pathlib import Path
from exact_numbers import numeric_words
W=Path(__file__).resolve().parent
O=W/'supplemental-segments';O.mkdir(exist_ok=True)
REPO='matros1188q/towerbound-relic-arena'
SOURCE='e4504d85afac018315eae7e92c36740c925f50b7'
def download(ref,file,out,missing=False):
 out.parent.mkdir(parents=True,exist_ok=True)
 t=out.with_suffix(out.suffix+'.tmp')
 p=subprocess.run(['curl','-fsSL','--retry','2','--max-time','50',f'https://raw.githubusercontent.com/{REPO}/{ref}/{file}','-o',str(t)],capture_output=True)
 if p.returncode:
  if missing and b'404' in p.stderr:return False
  raise RuntimeError(p.stderr.decode())
 t.replace(out);return True
def norm(t):return re.findall(r'[а-я]+|[0-9]+',unicodedata.normalize('NFC',numeric_words(t)).replace('ё','е').replace('\u0301',''))
download(SOURCE,'.role-voice/corpus.json',O/'corpus.json')
download(SOURCE,'.role-voice/segment-repair-plan.json',W/'supplemental-repair-plan.json')
corpus=json.loads((O/'corpus.json').read_text());index={r['id']:r for r in corpus['rows']}
plan={r['id']:r for r in json.loads((W/'supplemental-repair-plan.json').read_text())}
assert len(index)==33
def collect(i):
 branch=f'voice/lira-supplemental-stress-results-20261226-{i}';d=O/str(i)
 if not download(branch,'result.json',d/'result.json',missing=True):return []
 info=json.loads((d/'result.json').read_text());assert info['source_commit']==SOURCE and info['run_id']=='51970652294' and info['shard']==str(i)
 download(branch,'accepted-manifest.json',d/'accepted-manifest.json')
 rows=json.loads((d/'accepted-manifest.json').read_text());assert len(rows)==info['accepted'] and len({r['id'] for r in rows})==len(rows)
 ans=[]
 for r in rows:
  x=index[r['id']];assert x['shard']==i and x['text']==r['text'] and x['canonicalId']==r['canonicalId'] and x['chunkIndex']==r['chunkIndex'] and x['sourceSha256']==r['sourceSha256'] and x['ref']==r['ref']
  p=plan[x['canonicalId']];assert p['sha256']==r['sourceSha256'] and p['chunks'][r['chunkIndex']]['text']==r['text'] and r['chunkIndex'] in p['indices']
  assert r['reference_sha256']==corpus['refs'][r['ref']]['sha256']=='1374496e1a4e233ff730b05cdc71cf509a2f75bb363fd104f2c34e445940779b'
  assert norm(r['asr'])==norm(r['text']) and 115<=r['median_f0_hz']<=198 and re.fullmatch(r'audio/[a-z0-9-]+\.mp3',r['file'])
  out=O/'audio'/(r['sha256']+'.mp3')
  if not out.exists() or hashlib.sha256(out.read_bytes()).hexdigest()!=r['sha256']:download(branch,r['file'],out)
  assert hashlib.sha256(out.read_bytes()).hexdigest()==r['sha256']
  dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(out)]));assert abs(dur-r['duration'])<.2
  ans.append({**r,'kind':'lira-segment','branch':branch,'local':str(out)})
 print('SHARD',i,len(ans),'/',info['expected'],flush=True)
 return ans
with concurrent.futures.ThreadPoolExecutor(6) as pool:rows=sum(pool.map(collect,range(4)),[])
(O/'verified.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2));print('VERIFIED',len(rows),flush=True)
