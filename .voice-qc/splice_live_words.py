"""Recover canonical rare phrase from an already published, exact original synthetic voice recording."""
import json,re,hashlib,subprocess
from pathlib import Path
from faster_whisper import WhisperModel
from scipy.signal import resample_poly
import numpy as np
W=Path(__file__).resolve().parent;O=W/'live-word-splice';O.mkdir(exist_ok=True)
manifest=json.loads((W.parent/'root/lira-voice-manifest.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])['lines']
source=manifest['name_promise_kept'];p=W.parent/'root/assets/voice/lira'/source['file']
assert hashlib.sha256(p.read_bytes()).hexdigest()==source['sha256']
data=json.load(open(W/'name_promise_kept-words.json'));assert data['sha256']==source['sha256']
words=data['words'];i=next(i for i,w in enumerate(words) if w['word'].strip().lower()=='печатях')
assert [x['word'].strip().lower() for x in words[i-2:i+2]]==['в','старых','печатях','башни.']
def decode(p,sr=24000):return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-f','f32le','-ac','1','-ar',str(sr),'-']),dtype='<f4').copy()
raw=decode(p)
def crop(a,b):
 y=raw[int(a*24000):int(b*24000)].copy();f=min(len(y)//10,96)
 y[:f]*=np.linspace(0,1,f);y[-f:]*=np.linspace(1,0,f);return y
models=[]
for n,sha in [('asr-medium','9b45e1009dcc4ab601eff815b61d80e60ce3fd8c74c1a14f4a282258286b51ae'),('asr-small','3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671')]:
 p=W.parent/'stress-audit'/n;assert hashlib.sha256((p/'model.bin').read_bytes()).hexdigest()==sha
 models.append((n,WhisperModel(str(p),device='cpu',compute_type='int8',cpu_threads=2,local_files_only=True)))
def norm(t):return re.findall('[а-я]+|[0-9]+',t.lower().replace('ё','е'))
def f0(y,s=24000):
 y=y[::2];s=s/2;n=int(s*.05);h=int(s*.025);lo=int(s/420);hi=int(s/65);ps=[]
 for i in range(0,len(y)-n,h):
  x=y[i:i+n];x=x-x.mean()
  if np.mean(x*x)<.00015:continue
  r=np.correlate(x,x,'full')[n-1:];r=r/r[0];peaks=[j for j in range(lo,hi) if r[j]>=r[j-1] and r[j]>r[j+1] and r[j]>.45]
  if not peaks:continue
  best=max(r[j]for j in peaks);j=next(j for j in peaks if r[j]>=max(.45,best*.85));ps.append(s/j)
 return round(float(np.median(ps)),1) if ps else None
target='в печатях.'
rows=[]
# Small variations around exact independently observed word timestamps 3.34–3.62 and 3.84–4.32.
# No source from any other character; no added syllables or content.
# CTC greedy acoustic phone peaks on the verified live source: f 3.35, s 3.39,
# x of old word 3.71, pʲ 3.81 i 3.85 tʃʲ 3.93 ɑ 4.01 tʲ 4.11 i 4.17 x 4.23, next b 4.33.
variants=[(3.32,3.38,3.76,4.29),(3.33,3.38,3.77,4.29),(3.32,3.37,3.77,4.28),(3.32,3.382,3.78,4.30),(3.335,3.38,3.76,4.28),(3.31,3.37,3.78,4.29),(3.33,3.385,3.76,4.28),(3.31,3.38,3.79,4.29)]
for i,(a,b,c,d) in enumerate(variants):
 y=np.concatenate([crop(a,b),np.zeros(120,np.float32),crop(c,d)])
 p=O/f'live-pechatyah-phoneme-{i}.mp3'
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','112k',str(p)],input=y.astype('<f4').tobytes(),check=True)
 x=decode(p);pitch=f0(x);qa=None
 for name,model in models:
  for beam in (5,10):
   got=' '.join(s.text.strip() for s in model.transcribe(resample_poly(x,2,3),language='ru',beam_size=beam,temperature=0,condition_on_previous_text=False)[0])
   if norm(got)==norm(target):qa=(name,got);break
  if qa:break
 if qa and pitch and 115<=pitch<=198:
  rows.append({'id':f'live-pechatyah-phoneme-{i}','kind':'lira-rare-fragment','canonicalId':'lira_chapter_080','chunkIndex':2,'pieceIndex':1,'partIndex':1,'text':target,'asr':qa[1],'median_f0_hz':pitch,'duration':len(x)/24000,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'local':str(p),'file':p.name,'source_context_text':source['text'],'source_context_sha256':source['sha256'],'source_word_timestamps':[[a,b],[c,d]],'crop_asr_model':qa[0]});print('VERIFIED',i,qa,pitch,flush=True)
 else:print('HELD',i,repr(got),pitch,flush=True);p.unlink()
(O/'verified.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
q=W/'split-rare/verified.json';old={r['id']:r for r in json.load(open(q))};old.update({r['id']:r for r in rows});q.write_text(json.dumps(list(old.values()),ensure_ascii=False,indent=2))
print('VERIFIED',len(rows),'/',len(variants))
