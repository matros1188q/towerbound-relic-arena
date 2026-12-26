import json,os,subprocess,hashlib,unicodedata,re,concurrent.futures,sys
from pathlib import Path
W=Path(__file__).parent.resolve();os.chdir(W);O=W/'results'/'redesign-extra';O.mkdir(exist_ok=True,parents=True)
SOURCE='7b06b5b4f9dd4675f22b244ee2206cee55b5730c';REPO='matros1188q/towerbound-relic-arena'
roles=json.loads((W/'redesign-extra'/'casting-lines.json').read_text()); by={r['id']:r for x in roles for r in x}
def norm(t):return re.findall(r'[а-я]+',unicodedata.normalize('NFC',t.lower()).replace('ё','е').replace('\u0301',''))
def pull(ref,p,dst,optional=False):
 dst.parent.mkdir(exist_ok=True,parents=True)
 if dst.exists() and dst.stat().st_size>0:return True
 tmp=dst.with_suffix(dst.suffix+'.partial'); a=subprocess.run(['curl','-fsSL','--retry','2','--max-time','60',f'https://raw.githubusercontent.com/{REPO}/{ref}/{p}','-o',str(tmp)],capture_output=True)
 if a.returncode:
  tmp.unlink(missing_ok=True)
  if optional and b'404' in a.stderr:return False
  raise RuntimeError(f'{ref} {p}: {a.stderr}')
 tmp.replace(dst);return True
def collect(shard):
 ref=f'voice/hero-selection-redesign-extra-results-20261226-{shard}';rdir=O/str(shard)
 if not pull(ref,'result.json',rdir/'result.json',True):return []
 result=json.loads((rdir/'result.json').read_text());assert result['source_commit']==SOURCE and result['shard']==str(shard)
 pull(ref,'accepted-manifest.json',rdir/'accepted-manifest.json');rows=json.loads((rdir/'accepted-manifest.json').read_text()); out=[]
 for id,x in rows.items():
  row=by[id];assert row in roles[shard] and norm(row['line'])==norm(x['text'])==norm(x['asr'])
  file=x['file'];assert file==id+'.mp3'; assert row['gate'][0]<=x['pitch']<=row['gate'][1]
  local=rdir/'audio'/file;pull(ref,'audio/'+file,local);assert hashlib.sha256(local.read_bytes()).hexdigest()==x['sha256'];subprocess.run(['ffmpeg','-v','error','-i',str(local),'-f','null','-'],check=True)
  out.append({**x,'local':str(local),'branch':ref,'kind':'hero-new-design'})
 print('REDESIGN',shard,len(out),flush=True);return out
with concurrent.futures.ThreadPoolExecutor(3) as ex:out=sum(ex.map(collect,range(2)),[])
(O/'verified.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));print('TOTAL',len(out))
