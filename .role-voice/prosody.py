"""Measure utterance pacing and contour from audio, used only to choose auditions.
These metrics don't establish human-sounding acting; the user's listening decides."""
import json,subprocess,math,os
from pathlib import Path
import numpy as np
W=Path(__file__).parent.resolve();os.chdir(W);O=W/'results'
def decode(p):
 return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar','24000','-']),dtype='<f4').copy()
def metrics(r):
 y=decode(r['local']);s=24000;win=round(.02*s);hop=round(.01*s)
 frame=np.lib.stride_tricks.sliding_window_view(y,win)[::hop]
 rms=np.sqrt(np.mean(frame*frame,axis=1));gate=max(.0004,min(.008,float(np.percentile(rms,90))*.07))
 active=rms>=gate
 ix=np.flatnonzero(active)
 if not len(ix):raise ValueError(r['id'])
 start,end=int(ix[0]),int(ix[-1]);pauses=[];a=None
 for i in range(start,end+1):
  if not active[i] and a is None:a=i
  elif active[i] and a is not None:
   if i-a>=10:pauses.append((a*.01,(i-a)*.01))
   a=None
 # F0 robust range on voiced frames, not an intonation ground truth.
 y=y[::2];sf=12000;n=round(.06*sf);h=round(.03*sf);lo=int(sf/420);hi=int(sf/50);p=[]
 for i in range(0,len(y)-n,h):
  x=y[i:i+n];x=x-x.mean()
  if np.mean(x*x)<.00015:continue
  ac=np.correlate(x,x,'full')[n-1:];ac/=ac[0]
  peaks=[j for j in range(lo,hi) if ac[j]>=ac[j-1] and ac[j]>ac[j+1] and ac[j]>.45]
  if not peaks:continue
  best=max(ac[j] for j in peaks);j=next(j for j in peaks if ac[j]>=max(.45,best*.85));p.append(sf/j)
 f10,f50,f90=np.percentile(p,[10,50,90]) if p else (0,0,0)
 return {'id':r['id'],'sha256':r['sha256'],'duration':len(y)/sf,'voiced_span':(end-start)*.01,'pause_count':len(pauses),'pauses':pauses,'pause_seconds':sum(t for _,t in pauses),'f0_median':round(float(f50),2),'f0_range_semitones':round(float(12*np.log2(f90/f10)),2) if f10 else 0}
rows=json.load(open(O/'selected.json'))+json.load(open(O/'acting'/'verified.json'))
ans=[]
for r in rows:
 try:ans.append(metrics(r))
 except Exception as x:print('UNRESOLVED',r['id'],repr(x))
(O/'acting'/'prosody.json').write_text(json.dumps(ans,ensure_ascii=False,indent=2))
