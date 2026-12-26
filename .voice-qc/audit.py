import json,subprocess,re,hashlib,unicodedata
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel
root=Path(__file__).resolve().parent
rows=json.loads((root/'candidate-index.json').read_text())
asr=WhisperModel(str(root/'asr-small'),device='cpu',compute_type='int8',cpu_threads=4,local_files_only=True)
def norm(t):return re.findall(r'[а-я]+',unicodedata.normalize('NFC',t.lower()).replace('ё','е').replace('\u0301',''))
out=[]
for row in rows:
 p=root/'audio'/f"{row['sha256']}.mp3";p.parent.mkdir(exist_ok=True)
 subprocess.run(['curl','-fLsS','--retry','3','--max-time','90','https://raw.githubusercontent.com/matros1188q/towerbound-relic-arena/'+row['result_commit']+'/'+row['file'],'-o',str(p)],check=True)
 assert hashlib.sha256(p.read_bytes()).hexdigest()==row['sha256']
 y=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-f','f32le','-ac','1','-ar','16000','-']),dtype='<f4').copy()
 expected=row['text'].replace('«Р»','эр').replace('«Л»','эль').replace('«Ь»','мягкий знак')
 takes=[]
 for beam in [5,10]:
  segments,_=asr.transcribe(y,language='ru',beam_size=beam,temperature=0,condition_on_previous_text=False,word_timestamps=True)
  ss=list(segments);t=' '.join(s.text.strip() for s in ss);words=[{'word':x.word,'begin':x.start,'end':x.end,'prob':x.probability} for s in ss for x in s.words or []];takes.append({'beam':beam,'asr':t,'exact_verbal':norm(t)==norm(expected),'words':words})
 out.append({'id':row['id'],'sha256':row['sha256'],'expected_verbal':expected,'takes':takes,'exact_verbal':any(x['exact_verbal'] for x in takes)})
(root/'asr-small.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
