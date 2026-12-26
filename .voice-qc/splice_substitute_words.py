"""Repair lexical accent using exact, already approved synthetic recordings of the same words.
No new text or different voice is introduced; final complete MP3 is independently decoded and verified."""
import hashlib,json,re,subprocess
from pathlib import Path
import numpy as np
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from exact_numbers import numeric_words
W=Path(__file__).resolve().parent;O=W/'substitute-splices';O.mkdir(exist_ok=True)
def decode(p,sr=24000):return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-f','f32le','-ac','1','-ar',str(sr),'-']),dtype='<f4').copy()
def norm(s):return [w[:-4]+'тся' if w.endswith('ться') else w for w in re.findall('[а-я]+|[0-9]+',numeric_words(s).lower().replace('ё','е'))]
models=[]
for n,sha in [('asr-medium','9b45e1009dcc4ab601eff815b61d80e60ce3fd8c74c1a14f4a282258286b51ae'),('asr-small','3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671')]:
 p=W.parent/'stress-audit'/n;assert hashlib.sha256((p/'model.bin').read_bytes()).hexdigest()==sha
 models.append((n,WhisperModel(str(p),device='cpu',compute_type='int8',cpu_threads=2,local_files_only=True)))
def qa(x,expected):
 z=resample_poly(x,2,3)
 for name,model in models:
  for beam in (5,10):
   got=' '.join(s.text.strip() for s in model.transcribe(z,language='ru',beam_size=beam,temperature=0,condition_on_previous_text=False)[0])
   if norm(got)==norm(expected):return name,got
 return None,got
def f0(y,s=24000):
 y=y[::2];s=s/2;n=int(s*.05);h=int(s*.025);lo=int(s/420);hi=int(s/65);ps=[]
 for i in range(0,len(y)-n,h):
  x=y[i:i+n];x=x-x.mean()
  if np.mean(x*x)<.00015:continue
  r=np.correlate(x,x,'full')[n-1:];r=r/r[0];peaks=[j for j in range(lo,hi) if r[j]>=r[j-1] and r[j]>r[j+1] and r[j]>.45]
  if not peaks:continue
  best=max(r[j]for j in peaks);j=next(j for j in peaks if r[j]>=max(.45,best*.85));ps.append(s/j)
 return round(float(np.median(ps)),1) if ps else None
probes=json.load(open(W/'substitute-word-probes.json'))
# Boundaries follow measured CTC phones, not only approximate ASR timestamps.
variants={
 'lira_chapter_050_choice':[(3.035,3.50,4.26,4.79),(3.04,3.50,4.25,4.77),(3.045,3.51,4.27,4.76),(3.03,3.51,4.25,4.80)],
 'lira_chapter_070':[(3.80,4.14,1.98,2.32),(3.81,4.14,1.99,2.32),(3.80,4.15,1.98,2.33),(3.81,4.15,1.99,2.31)]
}
rows=[]
for pr in probes:
 cid=pr['canonicalId'];group=pr['group'];r=next(r for r in json.load(open(W/group/'verified.json')) if r['id']==pr['candidate_id'])
 p=Path(pr['target']['file']);sp=Path(pr['source']['file']);assert hashlib.sha256(p.read_bytes()).hexdigest()==pr['target_sha256']==r['sha256'];assert hashlib.sha256(sp.read_bytes()).hexdigest()==pr['source_sha256']
 x=decode(p);y=decode(sp)
 for i,(a,b,c,d) in enumerate(variants[cid]):
  a,b,c,d=(round(t*24000) for t in (a,b,c,d));word=y[c:d].copy()
  target=x[a:b];tr=np.sqrt(np.mean(target*target));sr=np.sqrt(np.mean(word*word))
  word*=np.clip(tr/(sr+1e-8),.75,1.33)
  # Crossfade only at silence/consonant boundaries, with no synthetic added voice.
  f=96;fade=np.linspace(0,1,f,dtype='float32')
  out=np.concatenate([x[:a-f],x[a-f:a]*(1-fade)+word[:f]*fade,word[f:-f],word[-f:]*(1-fade)+x[b:b+f]*fade,x[b+f:]])
  key=cid+':word-splice:'+str(i);dest=O/(key.replace(':','-')+'.mp3')
  subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','112k',str(dest)],input=out.astype('<f4').tobytes(),check=True)
  z=decode(dest);model,got=qa(z,r['text']);pitch=f0(z)
  if not model or not pitch or not 115<=pitch<=198:print('HELD',key,got,pitch,flush=True);dest.unlink();continue
  row={'kind':'lira','id':key,'eventId':cid,'canonicalId':cid,'text':r['text'],'file':dest.name,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'local':str(dest),'duration':len(z)/24000,'qa':{'status':'verified','full_mp3_status':'verified_full_mp3','full_mp3_asr':got,'median_f0_hz':pitch,'asr_model':model},'parts':[r['sha256'],pr['source_sha256']],'source_word':pr['source']['word'],'source_word_timestamps':[c/24000,d/24000],'target_word_timestamps':[a/24000,b/24000]}
  rows.append(row);print('VERIFIED',key,pitch,flush=True)
  (O/'verified.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
if not (O/'verified.json').exists():(O/'verified.json').write_text('[]')
print('COMPLETE',len(rows))
