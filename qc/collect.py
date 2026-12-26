# Collect only exact accepted results from pinned rendering sources, then verify every actual MP3.
import hashlib,json,os,re,sys,subprocess,tempfile,urllib.request,unicodedata
from pathlib import Path
from exact_numbers import numeric_words
ROOT=Path(__file__).resolve().parent
REPO='matros1188q/towerbound-relic-arena'
REF_SHA='1374496e1a4e233ff730b05cdc71cf509a2f75bb363fd104f2c34e445940779b'
SOURCES=[('voice/lira-chat-first-results-20261226',4,'bcbe48761bc0f3b8499c6b35fc5a84ef1cf00903'),('voice/lira-chat-catalogue-results-20261226',8,'c06aecf868602a9c854abd79af408c403999ca9a'),('voice/lira-chat-extra-results-20261226',4,'565cdb4b166a4c7e1addbd866301970d1faf9acb')]
CAT={r['text']:r for name in ('catalog.json','catalog-extra.json') for r in json.loads((ROOT/name).read_text())}
def norm(t):
 t=re.sub(r'(?i)\bне\s+удивительно\b','неудивительно',t)
 t=re.sub(r'(?i)\bне\s+обычная\b','необычная',t)
 return re.findall(r'[а-я]+|[0-9]+',unicodedata.normalize('NFC',numeric_words(t)).replace('ё','е').replace('\u0301',''))
def sha(b):return hashlib.sha256(b).hexdigest()
def get(ref,p):
 url=f'https://raw.githubusercontent.com/{REPO}/{ref}/{p}'
 return subprocess.check_output(['curl','-fsSL','--connect-timeout','6','--max-time','35','--retry','1',url],stderr=subprocess.DEVNULL)
def collect():
 output=ROOT/('catalog-verified' if '--remaining' in sys.argv else 'verified');output.mkdir(exist_ok=True);audio=output/'audio';audio.mkdir(exist_ok=True)
 all_rows=[];state=[]
 for prefix,n,source in SOURCES[:1] if '--first' in sys.argv else SOURCES[1:] if '--remaining' in sys.argv else SOURCES:
  for i in range(n):
   branch=f'{prefix}-{i}'
   if '--shard' in sys.argv and i!=int(sys.argv[sys.argv.index('--shard')+1]):continue
   try:
    report=json.loads(get(branch,'result.json'))
    assert report['source_commit']==source and int(report['shard'])==i
    manifest=json.loads(get(branch,'accepted-manifest.json'));assert report['accepted']==len(manifest)
   except Exception as e:
    state.append(dict(branch=branch,status='pending_or_unavailable'));continue
   state.append(dict(branch=branch,status='published',accepted=len(manifest),expected=report['expected']))
   for row in manifest:
    assert row['text'] in CAT and row['reference_sha256']==REF_SHA and norm(row['text'])==norm(row['asr'])
    assert re.fullmatch(r'audio/[a-z0-9-]+\.mp3',row['file'])
    pitch=row['median_f0_hz'];refp=row['reference_f0_hz'];assert 115<=pitch<=198 and .72*refp-.2<=pitch<=1.30*refp+.2
    target_id=CAT[row['text']]['id'];cache=output/f'{row["sha256"]}.mp3'
    if not cache.exists():
     b=get(branch,row['file']);assert sha(b)==row['sha256'];cache.write_bytes(b)
    b=cache.read_bytes();assert sha(b)==row['sha256']; dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(cache)]).strip());assert abs(dur-row['duration'])<.2
    all_rows.append(dict(**row,source_branch=branch,source_commit=source,source_path=row['file'],target_id=target_id,measured_duration=dur))
 chosen={}
 for row in all_rows:
  id=row['target_id'];score=abs(row['median_f0_hz']-row['reference_f0_hz']);prior=chosen.get(id)
  if prior is None or score<abs(prior['median_f0_hz']-prior['reference_f0_hz']):chosen[id]=row
 manifest={}
 for id,row in chosen.items():
  b=(output/f'{row["sha256"]}.mp3').read_bytes();assert sha(b)==row['sha256'];(audio/f'{id}.mp3').write_bytes(b)
  manifest[id]={**CAT[row['text']],**row,'file':f'{id}.mp3','bytes':len(b)}
 (output/'candidates.json').write_text(json.dumps(all_rows,ensure_ascii=False,indent=2));(output/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2));(output/'state.json').write_text(json.dumps(state,ensure_ascii=False,indent=2));print(json.dumps({'accepted_unique':len(manifest),'target':len(CAT),'state':state},ensure_ascii=False))
if __name__=='__main__':collect()
