# Recover isolated verified audition audio from published result branches and verify byte/text gates.
import concurrent.futures,hashlib,json,math,os,re,subprocess,unicodedata
from pathlib import Path
W=Path(__file__).parent.resolve()
os.chdir(W)
REPO='matros1188q/towerbound-relic-arena'
SOURCE='1795dbe7b9784a49385234981b831d625e678153'
BRANCH='voice/hero-selection-preview-results-20261226-'
V2_SOURCE='9c874743a71a003dc58ca79707ea0546eb3623bd'
V2_BRANCH='voice/hero-selection-preview-v2-results-20261226-'
V2_SHARDS={2,3,5,6}
O=W/'results';O.mkdir(exist_ok=True)
def pull(ref,p,dst,optional=False):
 dst.parent.mkdir(parents=True,exist_ok=True)
 if dst.exists() and dst.stat().st_size>0:return True
 a=subprocess.run(['curl','-fsSL','--retry','2','--max-time','60',f'https://raw.githubusercontent.com/{REPO}/{ref}/{p}','-o',str(dst)],capture_output=True)
 if a.returncode:
  if optional and b'404' in a.stderr:return False
  raise RuntimeError(f'{ref} {p}: {a.stderr}')
 return True
if not (W/'corpus.json').exists():pull(SOURCE,'.role-voice/corpus.json',W/'corpus.json')
if not (W/'script.md').exists():pull(SOURCE,'.role-voice/selection-script.md',W/'script.md')
d=json.load(open(W/'corpus.json'));expected={r['id']:r for r in d['rows']};assert len(expected)==56
def norm(t):return re.findall(r'[а-я]+',unicodedata.normalize('NFC',t.lower()).replace('ё','е').replace('\u0301',''))
def collect(shard):
 ref=(V2_BRANCH if shard in V2_SHARDS else BRANCH)+str(shard);dst=O/str(shard)
 if not pull(ref,'result.json',dst/'result.json',True):return []
 info=json.load(open(dst/'result.json'));assert info['source_commit']==(V2_SOURCE if shard in V2_SHARDS else SOURCE) and str(info['shard'])==str(shard) and info['expected']==8
 pull(ref,'accepted-manifest.json',dst/'accepted-manifest.json')
 rows=json.load(open(dst/'accepted-manifest.json'));assert len(rows)==len(set(r['id'] for r in rows))==info['accepted']
 out=[]
 for r in rows:
  p=expected[r['id']];assert p['shard']==shard
  assert all(r.get(k)==v for k,v in p.items()) and r['reference_sha256']==d['refs'][p['ref']]['sha256'] and norm(r['asr'])==norm(p['text'])
  assert .72*r['reference_f0_hz']-.2<=r['median_f0_hz']<=1.30*r['reference_f0_hz']+.2
  assert re.fullmatch(r'audio/[a-z0-9_-]+\.mp3',r['file'])
  outpath=dst/r['file'];assert pull(ref,r['file'],outpath)
  assert hashlib.sha256(outpath.read_bytes()).hexdigest()==r['sha256']
  # Independently inspect actual MP3 stream/duration and successful decode with ffmpeg.
  meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_name,sample_rate,channels:format=duration','-of','json',str(outpath)]))
  assert len(meta['streams'])==1 and meta['streams'][0]['codec_name']=='mp3' and int(meta['streams'][0]['sample_rate'])==24000 and meta['streams'][0]['channels']==1
  assert .5<float(meta['format']['duration'])<10.5
  subprocess.check_call(['ffmpeg','-v','error','-i',str(outpath),'-f','null','-'])
  out.append({**r,'kind':'hero-selection','local':str(outpath),'branch':ref})
 print('SHARD',shard,len(out),'/',info['expected'],'verified',flush=True)
 return out
with concurrent.futures.ThreadPoolExecutor(4) as pool:rows=sum(pool.map(collect,range(7)),[])
(O/'verified.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
for shard in range(7):
 print('CLASS',shard,sum(r['shard']==shard for r in rows),'/8')
print('TOTAL',len(rows),'/56')
