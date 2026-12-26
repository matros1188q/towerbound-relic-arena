import json,os,subprocess,hashlib,unicodedata,re,concurrent.futures,sys
from pathlib import Path
W=Path(__file__).parent.resolve();os.chdir(W);O=W/'results'/'redesign-picked';O.mkdir(exist_ok=True,parents=True)
SOURCE='57d9f5ab97a9130ebafa3c3ae9ddd62c278e85f7';REPO='matros1188q/towerbound-relic-arena';BRANCH='voice/hero-selection-picked-duelist-female-b-elemental-female-a-destroyer-male-b-results-20261226'
corpus=json.loads((W/'redesign-picked'/'corpus.json').read_text()); by={r['id']:r for r in corpus['rows']};original=json.loads((W/'corpus.json').read_text());expected={r['id']:r for r in original['rows']}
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
  return {**x,'local':str(local),'branch':ref,'kind':'hero-picked-redesign'}
 with concurrent.futures.ThreadPoolExecutor(4) as ex:out=list(ex.map(check,rows))
 print('PICKED',shard,len(out),flush=True);return out
with concurrent.futures.ThreadPoolExecutor(3) as ex:out=sum(ex.map(collect,range(3)),[])
refs=json.loads((W/'results'/'redesign'/'verified.json').read_text());refby={x['id']:x for x in refs}
for a in corpus['referenceCanon']:
 x=refby[a['candidateId']];assert x['sha256']==a['sha256'] and x['text']==a['text']==expected[a['canonicalId']]['text'];assert hashlib.sha256(Path(x['local']).read_bytes()).hexdigest()==x['sha256'];out.append({**x,'canonicalId':a['canonicalId'],'reference_sha256':x['sha256'],'reference_f0_hz':x['pitch'],'median_f0_hz':x['pitch'],'kind':'hero-picked-reference','ref':'redesign:'+x['id'],'variant':x['id']})
(O/'verified.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));print('TOTAL',len(out))
