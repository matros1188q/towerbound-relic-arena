"""Repair exactly two clauses of the canonical greeting, preserving all other verified speech."""
import hashlib,json,math,re,subprocess,unicodedata
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel
from scipy.signal import resample_poly
W=Path(__file__).resolve().parent
O=W/'welcome-stitch';O.mkdir(exist_ok=True)
original=next(r for r in json.loads((W/'incremental/all-candidates.json').read_text()) if r['id']=='welcome' and r['sha256']=='3b9e30db472910bde607c804a560a9faf26fdd3c9af031350e3c2718a4fe33e0')
row=json.loads((W/'welcome-segments/verified.json').read_text())
segments={r['id']:r for r in row}
def norm(s):return [w[:-4]+'тся' if w.endswith('ться') else w for w in re.findall('[а-я]+',unicodedata.normalize('NFC',s.lower()).replace('ё','е').replace('\u0301',''))]
def match(a,b):
 x,y=norm(a),norm(b)
 for i in range(len(y)-1):
  if y[i:i+2]==['адолеешь','его'] and ['одолеешь','его'] in [x[j:j+2] for j in range(len(x)-1)]:y[i]='одолеешь'
 return x==y
def decode(r):
 p=Path(r['local']);assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
 return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-f','f32le','-ac','1','-ar','24000','-']),dtype='<f4').copy()
orig=decode(original);meta=original['qa']['chunks'];assert len(meta)==10
parts=[];i=0
for k,t in enumerate(meta):
 n=round(t['duration']*24000);p=orig[i:i+n];assert len(p)==n;parts.append(p);i+=n
 if k<9:
  gap=orig[i:i+8400];assert np.sqrt(np.mean(gap[200:-200]**2))<.003,(k,np.sqrt(np.mean(gap[200:-200]**2)))
  i+=8400
assert abs(len(orig)-i)<2400,(len(orig),i)
print('Verified original chunk gaps',len(orig),'known sample count',i,flush=True)
ASR=WhisperModel(str(W.parent/'stress-audit/asr-small'),device='cpu',compute_type='int8',cpu_threads=2,local_files_only=True)
def asr(x,beam):
 z=resample_poly(x,2,3);s,_=ASR.transcribe(z,language='ru',beam_size=beam,temperature=0,condition_on_previous_text=False,word_timestamps=False)
 return ' '.join(t.text.strip() for t in s)
def f0(y,s=24000):
 y=y[::2];s=s/2;n=int(s*.05);h=int(s*.025);lo=int(s/420);hi=int(s/65);ps=[]
 for i in range(0,len(y)-n,h):
  x=y[i:i+n];x=x-x.mean()
  if np.mean(x*x)<.00015:continue
  r=np.correlate(x,x,'full')[n-1:];r=r/r[0];peaks=[j for j in range(lo,hi) if r[j]>=r[j-1] and r[j]>r[j+1] and r[j]>.45]
  if not peaks:continue
  best=max(r[j]for j in peaks);j=next(j for j in peaks if r[j]>=max(.45,best*.85));ps.append(s/j)
 return round(float(np.median(ps)),1) if ps else None
accepted=[]
for a,b in [(1,3),(3,3),(1,1),(3,1),(2,2)]:
 alive=segments[f'welcome:alive:take-{a}'];stage=segments[f'welcome:stage:take-{b}']
 assert match(alive['text'],meta[1]['text']) and match(stage['text'],meta[4]['text']+' '+meta[5]['text'])
 ps=[parts[0],decode(alive),parts[2],parts[3],decode(stage),*parts[6:]]
 for gap in (.35,.25):
  key=f'welcome:a{a}-s{b}-g{gap}';f=O/(key.replace(':','-')+'.mp3')
  y=np.concatenate([q for j,p in enumerate(ps) for q in ([np.zeros(round(24000*gap),np.float32),p] if j else [p])])
  subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k','-metadata','comment=Original synthetic Lira voice; two exact pronunciation repair clauses',str(f)],input=y.astype('<f4').tobytes(),check=True)
  x=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(f),'-f','f32le','-ac','1','-ar','24000','-']),dtype='<f4').copy()
  got=asr(x,5)
  if not match(original['text'],got):got=asr(x,10)
  pitch=f0(x)
  if not match(original['text'],got) or pitch is None or not 115<=pitch<=198:
   print('HELD',key,got,'pitch',pitch,flush=True);continue
  accepted.append({'id':key,'eventId':'welcome','text':original['text'],'kind':'lira','sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'local':str(f),'duration':len(x)/24000,'qa':{'status':'verified','full_mp3_status':'verified_full_mp3','full_mp3_asr':got,'median_f0_hz':pitch},'parts':[original['sha256'],alive['sha256'],stage['sha256']]})
  (O/'verified.json').write_text(json.dumps(accepted,ensure_ascii=False,indent=2));print('VERIFIED',key,pitch,flush=True)
  break
print('DONE',len(accepted),flush=True)
