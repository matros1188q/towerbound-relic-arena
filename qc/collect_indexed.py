import json,hashlib,subprocess,re,unicodedata,concurrent.futures,os
from pathlib import Path
from exact_numbers import numeric_words
from collect import CAT,REF_SHA,SOURCES,norm,sha,get
ROOT=Path(__file__).resolve().parent;out=ROOT/'catalog-verified';out.mkdir(exist_ok=True)
index=json.loads((out/'result-index.json').read_text()); rows=[]
for shard in index:
 source=shard['source_commit'];branch=shard['branch'];target=shard['result_commit'];result=shard['result'];assert result['source_commit']==source and result['accepted']==len(shard['manifest'])
 for row in shard['manifest']:
  assert row['text'] in CAT and row['reference_sha256']==REF_SHA and norm(row['text'])==norm(row['asr']);assert 115<=row['median_f0_hz']<=198 and .72*row['reference_f0_hz']-.2<=row['median_f0_hz']<=1.30*row['reference_f0_hz']+.2;assert re.fullmatch(r'audio/[a-z0-9-]+\.mp3',row['file']);rows.append({**row,'source_branch':branch,'source_commit':source,'result_commit':target,'target_id':CAT[row['text']]['id']})
def fetch(row):
 path=out/f'{row["sha256"]}.mp3';
 try:
  if not path.exists():
   b=get(row['result_commit'],row['file']);assert sha(b)==row['sha256'];path.write_bytes(b)
  assert sha(path.read_bytes())==row['sha256'];dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(path)]).strip());assert abs(dur-row['duration'])<.2
  return {**row,'kind':'lira-chat','local':str(path),'measured_duration':dur}
 except Exception as e:print('HELD download or verification',row['id'],repr(e),flush=True);return None
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:accepted=[r for r in pool.map(fetch,rows) if r]
(out/'audit-input.json').write_text(json.dumps(accepted,ensure_ascii=False,indent=2));print('verified files',len(accepted),'of CI exact',len(rows))
