import json,os,subprocess,hashlib,unicodedata,re,concurrent.futures,sys
from pathlib import Path
W=Path(__file__).parent.resolve();os.chdir(W);O=W/'results'/'destroyer-fast';O.mkdir(exist_ok=True,parents=True)
SOURCE='d8e6963ee5df1e0cb1f7921b0a4c378c53ed6d59';REPO='matros1188q/towerbound-relic-arena';BRANCH='voice/hero-selection-destroyer-fast-results-20261226'
corpus=json.loads((W/'destroyer-fast'/'corpus.json').read_text()); by={r['id']:r for r in corpus['rows']};original=json.loads((W/'corpus.json').read_text());expected={r['id']:r for r in original['rows']}
def norm(t):return re.findall(r'[а-я]+',unicodedata.normalize('NFC',t.lower()).replace('ё','е').replace('\u0301',''))
def pull(ref,p,dst,optional=False,sha=None):
 dst.parent.mkdir(exist_ok=True,parents=True)
 if dst.exists() and dst.stat().st_size>0:
  if sha and hashlib.sha256(dst.read_bytes()).hexdigest()!=sha:dst.unlink()
  else:return True
 tmp=dst.with_suffix(dst.suffix+'.partial');a=subprocess.run(['curl','-fsSL','--retry','2','--max-time','60',f'https://raw.githubusercontent.com/{REPO}/{ref}/{p}','-o',str(tmp)],capture_output=True)
 if a.returncode:
  tmp.unlink(missing_ok=True)
  if optional and b'404' in a.stderr:return False
  raise RuntimeError(f'{ref} {p}: {a.stderr}')
 tmp.replace(dst);return True
def collect(shard):
 ref=f'{BRANCH}-{shard}';rdir=O/str(shard)
 if not pull(ref,'result.json',rdir/'result.json',True):return []
 result=json.loads((rdir/'result.json').read_text());assert result['source_commit']==SOURCE and result['shard']==str(shard)
 pull(ref,'accepted-manifest.json',rdir/'accepted-manifest.json');rows=json.loads((rdir/'accepted-manifest.json').read_text());assert result['accepted']==len(rows)==len(set(x['id'] for x in rows))
 def check(x):
  row=by[x['id']];canon=expected[row['canonicalId']];assert all(x.get(k)==v for k,v in row.items()) and row['shard']==shard and x['text']==canon['text'] and x['reference_sha256']==corpus['refs'][row['ref']]['sha256'] and norm(x['asr'])==norm(canon['text'])
  file=x['file'];assert re.fullmatch(r'audio/[a-z0-9_-]+\.mp3',file) and .72*x['reference_f0_hz']-.2<=x['median_f0_hz']<=1.30*x['reference_f0_hz']+.2
  local=rdir/file;pull(ref,file,local,sha=x['sha256']);assert hashlib.sha256(local.read_bytes()).hexdigest()==x['sha256'];subprocess.run(['ffmpeg','-v','error','-i',str(local),'-f','null','-'],check=True)
  return {**x,'local':str(local),'branch':ref,'kind':'hero-picked-destroyer-fast'}
 with concurrent.futures.ThreadPoolExecutor(4) as ex:out=list(ex.map(check,rows))
 print('PICKED',shard,len(out),flush=True);return out
with concurrent.futures.ThreadPoolExecutor(3) as ex:out=sum(ex.map(collect,range(3)),[])
(O/'verified.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));print('TOTAL',len(out))
