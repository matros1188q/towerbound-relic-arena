import os,json,hashlib,re,subprocess
from pathlib import Path
root=Path(__file__).resolve().parent
rows=json.loads((root/'candidate-index.json').read_text())
assert len(rows)==len(set(r['sha256'] for r in rows))
audio=root/'audio';audio.mkdir(exist_ok=True)
out=[]
for row in rows:
 assert re.fullmatch(r'[0-9a-f]{40}',row['result_commit']) and re.fullmatch(r'audio/[a-z0-9-]+\.mp3',row['file'])
 assert row['reference_sha256']=='1374496e1a4e233ff730b05cdc71cf509a2f75bb363fd104f2c34e445940779b'
 p=audio/(row['sha256']+'.mp3')
 url='https://raw.githubusercontent.com/matros1188q/towerbound-relic-arena/'+row['result_commit']+'/'+row['file']
 subprocess.run(['curl','-fLsS','--retry','3','--max-time','90',url,'-o',str(p)],check=True)
 assert hashlib.sha256(p.read_bytes()).hexdigest()==row['sha256']
 duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)]).strip())
 assert abs(duration-row['duration'])<.2
 text=row['text']
 if row['target_id']=='chat-ed4d0b38fbc97430484f':text=text.replace('250 этажей, 70 уровня и 100 этажа','двухсот пятидесяти этажей, семидесятого уровня и сотого этажа')
 text=text.replace('«Р»','эр').replace('«Л»','эль').replace('«Ь»','мягкий знак')
 out.append({**row,'canonical_text':row['text'],'text':text,'local':str(p),'measured_duration':duration})
(root/'audit-input.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
