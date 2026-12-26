"""Source-bound, parallel collection of actor-like revised previews, with approved text fixed."""
import concurrent.futures,hashlib,json,math,os,re,subprocess,unicodedata
from pathlib import Path
W=Path(__file__).parent.resolve();os.chdir(W);REPO='matros1188q/towerbound-relic-arena'
SOURCE='5eacd9220f5ac1f5f189db496c48508286c1ec04';O=W/'results'/'acting';O.mkdir(parents=True,exist_ok=True)
original=json.load(open(W/'corpus.json'));expected={r['id']:r for r in original['rows']}
def pull(ref,p,dst,optional=False,sha=None):
 dst.parent.mkdir(parents=True,exist_ok=True)
 if dst.exists() and dst.stat().st_size>0:
  if sha is not None and hashlib.sha256(dst.read_bytes()).hexdigest()==sha:return True
  if sha is None:
   try:json.loads(dst.read_text());return True
   except Exception:pass
  dst.unlink()
 tmp=dst.with_suffix(dst.suffix+'.partial')
 a=subprocess.run(['curl','-fsSL','--retry','2','--max-time','60',f'https://raw.githubusercontent.com/{REPO}/{ref}/{p}','-o',str(tmp)],capture_output=True)
 if a.returncode:
  tmp.unlink(missing_ok=True)
  if optional and b'404' in a.stderr:return False
  raise RuntimeError(f'{ref} {p}: {a.stderr}')
 if sha is not None:assert hashlib.sha256(tmp.read_bytes()).hexdigest()==sha
 else:json.loads(tmp.read_text())
 tmp.replace(dst);return True
def norm(t):return re.findall(r'[а-я]+',unicodedata.normalize('NFC',t.lower()).replace('ё','е').replace('\u0301',''))
folder=O/'acting';pull(SOURCE,'.role-voice/corpus.json',folder/'corpus.json')
d=json.load(open(folder/'corpus.json'));by={r['id']:r for r in d['rows']};assert len(by)==32
def collect(shard):
 ref=f'voice/hero-selection-acting-results-20261226-{shard}';dst=folder/str(shard)
 if not pull(ref,'result.json',dst/'result.json',True):return []
 info=json.load(open(dst/'result.json'));assert info['source_commit']==SOURCE and str(info['shard'])==str(shard)
 pull(ref,'accepted-manifest.json',dst/'accepted-manifest.json')
 rows=json.load(open(dst/'accepted-manifest.json'));assert len(rows)==len(set(r['id'] for r in rows))==info['accepted']
 def check(r):
  p=by[r['id']];canon=expected[p['canonicalId']]
  assert all(r.get(k)==v for k,v in p.items()) and p['shard']==shard and p['text']==canon['text'] and p['ref']==canon['ref'] and r['reference_sha256']==original['refs'][p['ref']]['sha256'] and norm(r['asr'])==norm(p['text'])
  assert .72*r['reference_f0_hz']-.2<=r['median_f0_hz']<=1.30*r['reference_f0_hz']+.2
  assert re.fullmatch(r'audio/[a-z0-9_-]+\.mp3',r['file'])
  outpath=dst/r['file'];assert pull(ref,r['file'],outpath,sha=r['sha256'])
  subprocess.check_call(['ffmpeg','-v','error','-i',str(outpath),'-f','null','-'])
  return {**r,'kind':'hero-selection-acting','local':str(outpath),'branch':ref}
 with concurrent.futures.ThreadPoolExecutor(3) as pool:out=list(pool.map(check,rows))
 print('ACTING',shard,len(out),'/',info['expected'],flush=True)
 return out
with concurrent.futures.ThreadPoolExecutor(4) as pool:rows=sum(pool.map(collect,range(4)),[])
(O/'verified.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
print('ACCEPTED ACTING TAKES',len(rows))
