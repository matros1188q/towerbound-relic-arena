"""Fetch verified project speech from known isolated result branches; no writes to GitHub."""
import concurrent.futures,hashlib,json,re,subprocess,unicodedata
from pathlib import Path
from exact_numbers import numeric_words
w=Path(__file__).resolve().parent.parent;out=w/'voice-release/incremental';out.mkdir(parents=True,exist_ok=True)
root=w/'root';repo='matros1188q/towerbound-relic-arena'
refs=subprocess.check_output(['git','ls-remote','--heads',f'https://github.com/{repo}.git','refs/heads/voice/*results*'],text=True,timeout=45)
heads={r.split('\t')[1].removeprefix('refs/heads/'):r.split('\t')[0] for r in refs.splitlines() if '\t' in r}
lira={r['id']:r for r in json.loads((w/'voice-ci-batch/.voice-pilot/lira-static-v1709.json').read_text())}
sources=[
 ('lira-original','lira','5fca116f1718ed8fe19b352e3564e011829dbe75','voice/production-batch-results-20261226-s{}',8,None),
 ('lira-repair','lira','635dcd4fa79b804f7492fc7982fce43ebafcfcc2','voice/lira-repair-results-20261226-s{}',4,None),
 ('role-original','role','58cae1b0d40b0802baeb635330a7007a91ec4259','voice/role-production-results-20261226-{}',5,w/'role-voice/.role-voice/corpus.json'),
 ('role-retry','role','231c4e91daea518c0dfca215f431a29bc93cc2e4','voice/role-retry-results-20261226-{}',3,w/'role-retry/.role-voice/corpus.json'),
 ('role-stress','role','f33613f64a2d79c673704e6b8b3231bdcd5b219f','voice/role-stress-results-20261226-{}',4,w/'role-stress/.role-voice/corpus.json'),
 ('role-fallback','role','508ac635d3dbaac74c57952656432e54ac44a561','voice/role-fallback-results-20261226-{}',4,w/'role-fallback/.role-voice/corpus.json'),
 ('lira-short','lira','b248fd122c5749d9100d8bc8154b9aae390fa169','voice/lira-short-results-20261226-s{}',3,None),
 ('lira-focused','lira','c8372d20929fb3c3c3b985d33fe6c66173140c27','voice/lira-focused-results-20261226-s{}',3,None),
 ('lira-four','lira','42e732d4dde79b188cb97ed71c96afdeeb84f067','voice/lira-four-results-20261226-s{}',2,None),
 ('lira-medium','lira','827931e065045601cab899c21ef02edee8abce55','voice/lira-medium-results-20261226-s{}',6,None),
 ('lira-next','lira','61aa5a74924c2f5ea938f3a96e8c5372d682230c','voice/lira-next-results-20261226-s{}',4,None)
]
def get(branch,p,dest,allow_missing=False):
 if branch not in heads:
  if allow_missing:return False
  raise RuntimeError(f'missing result branch {branch}')
 dest.parent.mkdir(parents=True,exist_ok=True);tmp=dest.with_suffix(dest.suffix+'.tmp')
 result=subprocess.run(['curl','-fsSL','--retry','1','--max-time','35',f'https://raw.githubusercontent.com/{repo}/{heads[branch]}/{p}','-o',str(tmp)],capture_output=True)
 if result.returncode:
  if allow_missing and b'404' in result.stderr:return False
  raise RuntimeError(f'{branch}/{p}: {result.stderr.decode()[-150:]}')
 tmp.replace(dest);return True
def norm(s):return re.findall('[а-я]+',unicodedata.normalize('NFC',s.lower()).replace('ё','е').replace('\u0301',''))
def asrmatch(a,b,numeric=False):
 def tokens(s):
  if numeric:return re.findall('[а-я]+|[0-9]+',unicodedata.normalize('NFC',numeric_words(s)).replace('ё','е').replace('\u0301',''))
  return norm(s)
 x,y=([w[:-4]+'тся' if w.endswith('ться') else w for w in tokens(s)] for s in (a,b))
 for i in range(len(y)-1):
  if y[i:i+2]==['адолеешь','его'] and ['одолеешь','его'] in [x[j:j+2] for j in range(len(x)-1)]:y[i]='одолеешь'
 return x==y
tasks=[]
for source,kind,commit,branch_fmt,n,corp in sources:
 if kind!='lira':continue
 d=json.loads(corp.read_text()) if corp else None
 for i in range(n):tasks.append((source,kind,commit,branch_fmt.format(i),i,d))
def metadata(t):
 source,kind,commit,branch,i,d=t;sub=out/source/str(i);name='batch-result.json' if kind=='lira' else 'result.json'
 if not get(branch,name,sub/name,allow_missing=True):return []
 info=json.loads((sub/name).read_text());assert info['source_commit']==commit,(source,i,info['source_commit'])
 get(branch,'accepted-manifest.json',sub/'accepted-manifest.json');rows=json.loads((sub/'accepted-manifest.json').read_text())
 assert len({r['id']for r in rows})==len(rows)
 if kind=='lira':assert set(info['accepted'])<=set(r['id']for r in rows)
 else:assert info['accepted']==len(rows)
 idx=lira if kind=='lira' else {r['id']:r for r in d['rows']};res=[]
 for r in rows:
  x=idx[r['id']];assert x['text']==r['text'] and re.fullmatch(r'audio/[A-Za-z0-9_-]+\.mp3',r['file'])
  if kind=='lira':
   q=r['qa'];assert q['status']=='verified' and q['full_mp3_status']=='verified_full_mp3' and asrmatch(r['text'],q['full_mp3_asr'],source in ('lira-medium','lira-four')) and 115<=q['median_f0_hz']<=198
  else:
   assert r['ref']==x['ref'] and r['reference_sha256']==d['refs'][r['ref']]['sha256'] and norm(r['asr'])==norm(x['text']) and .72*r['reference_f0_hz']-.2<=r['median_f0_hz']<=1.30*r['reference_f0_hz']+.2
   assert r['eventId']==x.get('eventId',x['id'])
  res.append({**r,'kind':kind,'source':source,'branch':branch,'result_commit':heads[branch],'local':str(out/'audio'/(r['sha256']+'.mp3'))})
 print('SOURCE',source,i,len(rows),flush=True);return res
with concurrent.futures.ThreadPoolExecutor(max_workers=7) as pool:
 candidates=sum(pool.map(metadata,tasks),[])
# Reuse any exact downloaded blob locally, including from earlier releases.
existing={}
for p in (w/'voice-release').rglob('*.mp3'):
 if p.is_file():existing[hashlib.sha256(p.read_bytes()).hexdigest()]=p
for p in (w/'role-retry-results').rglob('*.mp3'):
 if p.is_file():existing[hashlib.sha256(p.read_bytes()).hexdigest()]=p
for p in (root/'assets/voice').rglob('*.mp3'):
 if p.is_file():existing[hashlib.sha256(p.read_bytes()).hexdigest()]=p
unique={r['sha256']:r for r in candidates}
def verify(item):
 h,r=item;dest=Path(r['local'])
 if h in existing:return h,str(existing[h])
 get(r['branch'],r['file'],dest)
 assert hashlib.sha256(dest.read_bytes()).hexdigest()==h
 dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(dest)]));assert abs(dur-r['duration'])<.2
 return h,str(dest)
with concurrent.futures.ThreadPoolExecutor(max_workers=9) as pool:
 paths=dict(pool.map(verify,unique.items()))
for r in candidates:r['local']=paths[r['sha256']]
p=out/'all-candidates.json';tmp=p.with_suffix('.tmp');tmp.write_text(json.dumps(candidates,ensure_ascii=False,indent=2));tmp.replace(p)
print('CANDIDATES',len(candidates),'unique asset hashes',len(unique),flush=True)
