import json,subprocess,re,unicodedata,hashlib,math,os
from pathlib import Path
import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel
W=Path(__file__).parent.resolve();os.chdir(W);O=W/'results'/'daruyet-smooth';O.mkdir(exist_ok=True,parents=True)
old=next(x for x in json.load(open('results/bishop-stress/selected.json')) if x['id']=='hero:bishop:male:selection:healing');al=next(x for x in json.load(open('results/daruyet-alignment.json')) if x['id']==old['candidateId']);j=al['phones'][18];assert j['phone']=='j' and al['phones'][17]['phone']=='u' and al['phones'][19]['phone']=='i'
def decode(p,sr):return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-ac','1','-ar',str(sr),'-']),dtype='<f4').copy()
def f0(y,s):
 y=np.asarray(y)[::2];s=s/2;n=int(s*.06);h=int(s*.03);lo=int(s/420);hi=int(s/50);ps=[]
 for i in range(0,len(y)-n,h):
  x=y[i:i+n];x=x-x.mean()
  if np.mean(x*x)<.00015:continue
  r=np.correlate(x,x,'full')[n-1:];r=r/r[0];peaks=[i for i in range(lo,hi) if r[i]>=r[i-1] and r[i]>r[i+1] and r[i]>.45]
  if not peaks:continue
  best=max(r[i] for i in peaks);k=next(i for i in peaks if r[i]>=max(.45,best*.85));ps.append(s/k)
 return float(np.median(ps)) if ps else None
def norm(t):return re.findall(r'[а-я]+',unicodedata.normalize('NFC',t.lower()).replace('ё','е').replace('\u0301',''))
sr=24000;y=decode(old['local'],sr);L=int(j['left']*sr);R=int(j['right']*sr);Wn=round(.018*sr);span=R-L
asr=WhisperModel('../stress-audit/asr-small',device='cpu',compute_type='int8',cpu_threads=2,local_files_only=True)
medium=WhisperModel('../stress-audit/asr-medium',device='cpu',compute_type='int8',cpu_threads=2,local_files_only=True)
def transcribe(y,beam,model):seg,_=model.transcribe(y,language='ru',beam_size=beam,temperature=0,condition_on_previous_text=False);return ' '.join(s.text.strip() for s in seg)
rows=[]
# Choose phase-compatible join positions near center of the conspicuously extended glide. Keep the two original vowel transitions.
for name,remove in [('A',.075),('B',.100),('C',.115)]:
 n=round(remove*sr);center=(L+R)//2;a0=center-(n+Wn)//2;b0=a0+n-Wn; # y[:a] and y[b:] overlap Wn => total removed b-a+Wn
 cand=[]
 for a in range(a0-90,a0+91,12):
  for b in range(b0-90,b0+91,12):
   if a<L or b+Wn>R:continue
   x=y[a:a+Wn];z=y[b:b+Wn];x=x-x.mean();z=z-z.mean();corr=float(np.dot(x,z)/(np.linalg.norm(x)*np.linalg.norm(z)+1e-10));amp=abs(math.log((np.sqrt(np.mean(x*x))+1e-6)/(np.sqrt(np.mean(z*z))+1e-6)));score=corr-.15*amp-.002*abs((b-a+Wn-n)/24);cand.append((score,a,b,corr))
 if not cand:continue
 _,a,b,corr=max(cand);w=np.linspace(0,1,Wn,dtype=np.float32);fade=.5-.5*np.cos(np.pi*w);joined=(1-fade)*y[a:a+Wn]+fade*y[b:b+Wn];sig=np.concatenate([y[:a],joined,y[b+Wn:]]).astype('<f4');assert np.max(np.abs(sig))<=1.01
 p=O/f'bishop-daruyet-smooth-{name}.mp3';subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar',str(sr),'-i','-','-ac','1','-ar',str(sr),'-c:a','libmp3lame','-b:a','96k','-metadata','comment=Original synthetic Bishop voice, local glide duration edit (no new words)',str(p)],input=sig.tobytes(),check=True)
 dec=decode(p,16000);got=transcribe(dec,5,asr)
 if norm(got)!=norm(old['text']):got=transcribe(dec,10,asr)
 if norm(got)!=norm(old['text']):got=transcribe(dec,5,medium)
 pitch=f0(decode(p,24000),sr);d=len(dec)/16000;ok=norm(got)==norm(old['text']) and pitch and .72*old['reference_f0_hz']<=pitch<=1.30*old['reference_f0_hz']
 row={**old,'id':old['id']+f':smooth-{name}','canonicalId':old['id'],'candidateId':old['id']+f':smooth-{name}','kind':'hero-bishop-local-smooth','local':str(p),'file':p.name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'asr':got,'median_f0_hz':pitch,'duration':d,'original_sha256':old['sha256'],'edit':{'glide_original_ms':round(span/sr*1000,1),'removed_ms':round((b-a+Wn)/sr*1000,1),'crossfade_ms':Wn/sr*1000,'correlation':round(corr,3),'start':a/sr,'end':(b+Wn)/sr},'pass':bool(ok)}
 print(name,got,pitch,row['edit'],ok,flush=True)
 if ok:rows.append(row)
(O/'verified.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
