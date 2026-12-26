import json,shutil,hashlib,subprocess
from pathlib import Path
from collect import CAT,norm,sha
ROOT=Path(__file__).resolve().parent;out=ROOT/'catalog-verified';audio=out/'audio';audio.mkdir(exist_ok=True)
r=json.loads((out/'audit-input.json').read_text());aud={a['sha256']:a for a in json.loads((out/'stress-audit.json').read_text())};chosen={};held=[]
for row in r:
 a=aud.get(row['sha256']);id=row['target_id']
 if not a or a['suspect']:
  held.append({'id':id,'source_id':row['id'],'text':row['text'],'sha256':row['sha256'],'suspect':a['suspect'] if a else None});continue
 old=chosen.get(id);score=abs(row['median_f0_hz']-row['reference_f0_hz'])
 if old is None or score<abs(old['median_f0_hz']-old['reference_f0_hz']):chosen[id]=row
manifest={}
for id,row in chosen.items():
 p=Path(row['local']);b=p.read_bytes();assert sha(b)==row['sha256'];f=audio/(id+'.mp3');f.write_bytes(b);a=aud[row['sha256']];manifest[id]={**CAT[row['text']],**{k:row[k] for k in ('sha256','text','asr','duration','median_f0_hz','reference_f0_hz','reference_sha256','source_branch','source_commit','result_commit')},'source_path':row['file'],'file':f.name,'bytes':len(b),'stress_audit':{k:a[k] for k in ('suspect','supports','uncertain')}}
(out/'selected.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2));(out/'held.json').write_text(json.dumps(held,ensure_ascii=False,indent=2));print('accepted',len(manifest),'held',len(held))
