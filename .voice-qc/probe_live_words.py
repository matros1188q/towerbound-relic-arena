import json,subprocess,re,hashlib
from pathlib import Path
from faster_whisper import WhisperModel
import numpy as np
W=Path(__file__).resolve().parent
M=json.loads((W.parent/'root/lira-voice-manifest.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])['lines']
model=WhisperModel(str(W.parent/'stress-audit/asr-medium'),device='cpu',compute_type='int8',cpu_threads=3,local_files_only=True)
for k in ['name_promise_kept','lira_chapter_140','lira_chapter_180','lira_chapter_050']:
 r=M[k];p=W.parent/'root/assets/voice/lira'/r['file'];assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
 y=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-f','f32le','-ac','1','-ar','16000','-']),dtype='<f4').copy()
 words=[{'word':w.word,'start':w.start,'end':w.end,'prob':w.probability} for s in model.transcribe(y,language='ru',beam_size=5,temperature=0,condition_on_previous_text=False,word_timestamps=True)[0] for w in s.words]
 out=W/(k+'-words.json');out.write_text(json.dumps({'id':k,'sha256':r['sha256'],'words':words},ensure_ascii=False,indent=2))
 for i,w in enumerate(words):
  if re.search(r'печата?х|печатях|печатей|будущее|нашла|нашёл',w['word'],re.I):print(k,words[max(0,i-3):i+3],flush=True)
