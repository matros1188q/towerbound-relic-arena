"""Source-bound collector for exact alternate takes; approved text never changes."""
import concurrent.futures,hashlib,json,math,os,re,subprocess,unicodedata
from pathlib import Path
W=Path(__file__).parent.resolve();os.chdir(W);REPO='matros1188q/towerbound-relic-arena'
sources=[
 ('a','26177e5fca2ee449c386a749bce29d9d87018d7e',1),
 ('b','03371bfdd890b326f31422f7829c87d93bd215d2',1),
 ('c','d3968aade743d3e123fcaf6f51ab841ab03ad492',3),
 ('d','92f1d505a45af54242024b602fd320d6e7956ce9',1),
 ('e','1f3049efa595cdbb6d21c81b9819eedb1c6dce78',1)
]
O=W/'results'/'retakes';O.mkdir(parents=True,exist_ok=True)
original=json.load(open(W/'corpus.json'));expected={r['id']:r for r in original['rows']}
def pull(ref,p,dst,optional=False):
 dst.parent.mkdir(parents=True,exist_ok=True)
 if dst.exists() and dst.stat().st_size>0:return True
 a=subprocess.run(['curl','-fsSL','--retry','2','--max-time','60',f'https://raw.githubusercontent.com/{REPO}/{ref}/{p}','-o',str(dst)],capture_output=True)
 if a.returncode:
  if optional and b'404' in a.stderr:return False
  raise RuntimeError(f'{ref} {p}: {a.stderr}')
 return True
def norm(t):return re.findall(r'[а-я]+',unicodedata.normalize('NFC',t.lower()).replace('ё','е').replace('\u0301',''))
def collect(group):
 name,src,num=group;folder=O/name
 pull(src,'.role-voice/corpus.json',folder/'corpus.json');d=json.load(open(folder/'corpus.json'));by={r['id']:r for r in d['rows']};out=[]
 for shard in range(num):
  ref=('e138692e2bfab7ffa6da010bdb8984e9643cc89d' if name=='e' else f'voice/hero-selection-rescue-{name}-results-20261226-{shard}');dst=folder/str(shard)
  if not pull(ref,'result.json',dst/'result.json',True):continue
  info=json.load(open(dst/'result.json'));assert info['source_commit']==src and str(info['shard'])==str(shard)
  pull(ref,'accepted-manifest.json',dst/'accepted-manifest.json')
  rows=json.load(open(dst/'accepted-manifest.json'));assert len(rows)==len(set(r['id'] for r in rows))==info['accepted']
  for r in rows:
   p=by[r['id']];canon=expected[p['canonicalId']]
   assert all(r.get(k)==v for k,v in p.items()) and p['text']==canon['text'] and p['ref']==canon['ref'] and r['reference_sha256']==original['refs'][p['ref']]['sha256'] and norm(r['asr'])==norm(p['text'])
   assert .72*r['reference_f0_hz']-.2<=r['median_f0_hz']<=1.30*r['reference_f0_hz']+.2
   assert re.fullmatch(r'audio/[a-z0-9_-]+\.mp3',r['file'])
   outpath=dst/r['file'];assert pull(ref,r['file'],outpath)
   assert hashlib.sha256(outpath.read_bytes()).hexdigest()==r['sha256']
   subprocess.check_call(['ffmpeg','-v','error','-i',str(outpath),'-f','null','-'])
   out.append({**r,'kind':'hero-selection-retake','local':str(outpath),'branch':ref})
  print('RETAKE',name,shard,len(rows),'/',info['expected'],flush=True)
 return out
with concurrent.futures.ThreadPoolExecutor(4) as pool:rows=sum(pool.map(collect,sources),[])
(O/'verified.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
print('ACCEPTED RETAKES',len(rows))
