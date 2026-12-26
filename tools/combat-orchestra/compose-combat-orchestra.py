"""Original TowerBound battle suite: no preexisting melody, hook, score or
recording is used. Individual instrument notes: CC0 VSCO 2 CE, pinned
440300901dfe9275fd84e0b7763af1f8443ae62e.
Reproduce: put this script in combat-score beside menu-score; run
fetch-samples.py, then OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=2 python compose-combat-orchestra.py
"""
from pathlib import Path
import numpy as np, math, re, json, hashlib, subprocess, warnings
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,fftconvolve
from functools import lru_cache
warnings.filterwarnings('ignore',category=wavfile.WavFileWarning)
SR=32000
W=Path(__file__).resolve().parent
OUT=W/'out';OUT.mkdir(exist_ok=True)
PC={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
S={}
drums={'bd','sn','tom','timp','cy','anvil','swell','gong'}
short={'csp','asp','vsp','hst'}
for row in json.loads((W/'samples.json').read_text()):
 p=W/row['path'];kind=row['instrument'];name=p.name
 if kind=='piano':
  m=re.search(r'dyn(\d)_rr1_(\d+)\.wav',name);root=21+2*int(m[2]);dyn=int(m[1])
 elif kind in drums:root=0;dyn=1
 else:
  m=re.search(r'_([A-G]#?)(\d)_',name);assert m,(kind,name)
  root=12*(int(m[2])+2)+PC[m[1]];dyn=1
 sr,a=wavfile.read(p)
 if np.issubdtype(a.dtype,np.integer):a=a.astype(np.float32)/float(max(abs(np.iinfo(a.dtype).min),np.iinfo(a.dtype).max))
 else:a=a.astype(np.float32)
 if a.ndim==1:a=a[:,None]
 peak=float(np.max(np.abs(a)));rms=np.sqrt(np.mean(a*a,axis=1))
 on=np.flatnonzero(rms>max(.0003,peak*.012));start=max(0,(int(on[0]) if len(on) else 0)-int(sr*.014))
 a=a[start:start+sr*9]
 ref=a[:min(len(a),int((.5 if kind in drums|short else 1.2)*sr))]
 level=max(.006,float(np.sqrt(np.mean(ref*ref))))
 a=a/level
 S.setdefault(kind,[]).append((root,dyn,sr,a,name))
print('Loaded instrument samples', {k:len(v) for k,v in S.items()},flush=True)
# Chords: scalar offsets from tonic. Distinct progression for each scene.
# A major dominant or chromatic submediant adds directional voice leading.
CH={'i':(0,[0,3,7,10]),'iv':(5,[0,3,7,10]),'VI':(8,[0,4,7,11]),'VII':(10,[0,4,7,9]),'v':(7,[0,3,7,10]),'V':(7,[0,4,7,10]),'III':(3,[0,4,7,11]),'II':(1,[0,4,7,11]),'biv':(4,[0,3,7,10]),'iiø':(2,[0,3,6,10])}
SCENES=[
 dict(id='mob-a',title='Сталь и пепел',key=52,bpm=132,meter=4,rows=[
 'i VI iv V i III VII V','i i VII iv VI III iiø V','iv VI i VII III iv II V','i VI iv V III VII V i'],kind=0,lufs=-20.8),
 dict(id='mob-b',title='Тени бросаются в бой',key=48,bpm=138,meter=4,rows=[
 'i VII VI iv i II iv V','III VII i iv VI VII iiø V','iv i II i VI III iv V','i VII VI iv i II V i'],kind=1,lufs=-20.8),
 dict(id='elite',title='Клинок хранителя',key=43,bpm=144,meter=4,rows=[
 'i i II V i iv VI V','i VI III VII iv II iiø V','iv VI II V i VII VI V','i II iv V VI iiø V i'],kind=2,lufs=-20.2),
 dict(id='boss',title='Обряд последней печати',key=50,bpm=150,meter=4,rows=[
 'i i II V i VI iv V','III VII iv i VI II iv V','i II i V iv II VI V','i VI II V iv VI V i'],kind=3,lufs=-19.6)
]
# Motif cells are original rhythmic phrases, using an index into current chord
# (octave adjusted), with optional diatonic passing tones. Different for each cue.
MOTIFS=[
 [[(.0,0,0,.7),(.85,1,0,.35),(1.5,2,0,.72),(2.65,1,2,.75)],[(.3,1,0,.85),(1.55,3,0,.8),(2.7,2,0,.95)],[(.15,2,0,.6),(1.03,1,0,.65),(2.1,0,0,1.3)],[(.4,1,0,.85),(1.6,2,0,.85),(3.1,1,0,.6)]],
 [[(.2,2,0,.35),(.85,1,0,.35),(1.3,0,0,.9),(2.65,1,0,.7)],[(.12,3,0,.75),(1.25,2,0,.4),(1.85,1,-1,.3),(2.4,0,0,1.1)],[(.5,1,0,.65),(1.45,0,0,.4),(2.0,2,0,1.1)],[(.0,2,0,.8),(1.15,1,0,.7),(2.3,1,0,1.25)]],
 [[(.05,0,0,1.1),(1.5,2,0,.65),(2.5,3,0,.55),(3.25,2,0,.5)],[(.0,1,0,1.0),(1.4,0,0,.6),(2.35,2,0,1.35)],[(.12,2,0,.8),(1.25,1,0,.65),(2.05,0,0,.9),(3.2,1,0,.5)],[(.18,1,0,1.3),(2.0,2,0,1.6)]],
 [[(.05,0,0,1.4),(1.65,2,0,.65),(2.6,1,0,1.12)],[(.12,3,0,.9),(1.38,2,0,.55),(2.15,1,0,1.4)],[(.05,0,0,.6),(.85,1,0,.5),(1.6,2,0,1.6)],[(.2,1,0,1.2),(1.9,0,0,.55),(2.65,2,0,1.1)]]
]
def octave(n,lo,hi):
 while n<lo:n+=12
 while n>hi:n-=12
 return n
@lru_cache(maxsize=240)
def wave(kind,note,dur,rr):
 cand=S[kind]
 if kind in drums:
  root,dyn,sr,a,name=cand[rr%len(cand)]
  ratio=2**((rr%5-2)*.12/12)
 else:
  d=min(abs(x[0]-note) for x in cand);sel=[x for x in cand if abs(x[0]-note)==d]
  root,dyn,sr,a,name=sel[rr%len(sel)];ratio=2**((note-root)/12)
 if kind in drums:
  rel=.20; length=min(int(len(a)/(sr/SR*ratio)),int((dur+rel)*SR))
 elif kind in short:
  rel=.11;length=min(int(len(a)/(sr/SR*ratio)),int((dur+rel)*SR))
 else:
  rel=.36 if kind not in ('piano','harp') else .65
  length=min(int(len(a)/(sr/SR*ratio)),int((dur+rel)*SR))
 length=max(1,length)
 t=np.arange(length)/SR;src=t*sr*ratio
 y=np.stack([np.interp(src,np.arange(len(a)),a[:,i],left=0,right=0) for i in range(a.shape[1])],axis=1).astype(np.float32)
 if y.shape[1]==1:y=np.repeat(y,2,axis=1)
 else:y=y[:,:2]
 attack=.005 if kind in drums|short|{'piano','harp'} else (.025 if kind in ('tbn','trp','horn') else .035)
 tail=np.clip((t-dur)/rel,0,1);en=np.sin(np.clip(t/attack,0,1)*np.pi*.5)**2*np.cos(tail*np.pi*.5)**2
 fade=min(len(y),max(1,int(.03*SR)))
 en[-fade:]*=np.linspace(1.,0.,fade)
 if kind not in drums|short|{'piano','harp'}:en*=.85+.15*np.sin(np.pi*np.clip(t/max(.05,dur),0,1))
 y*=en[:,None]
 mid=y.mean(axis=1);side=(y[:,0]-y[:,1])*.26
 return np.stack((mid+side,mid-side),axis=1)
def room():
 rng=np.random.default_rng(6928);t=np.arange(round(SR*1.72))/SR;I=[]
 for c in range(2):
  raw=sosfilt(butter(2,[160,6800],btype='bandpass',fs=SR,output='sos'),rng.normal(size=len(t)))
  raw*=np.exp(-t*4)*np.minimum(1,t/.045)
  raw*=.13/np.sqrt(np.sum(raw*raw))
  for d,g in [('0.021',.08),('0.035',.055),('0.056',.043),('0.079',.026)]:raw[round((float(d)+c*.003)*SR)]+=g
  I.append(raw.astype(np.float32))
 return I
IR=room()
def render(c):
 beat=60/c['bpm']; meter=c['meter']; roots=' '.join(c['rows']).split();N=round(len(roots)*meter*beat*SR)
 mix=np.zeros((N,2),np.float32);rng=np.random.default_rng(2521+c['kind']);events=[]
 K=c['kind'];key=c['key']
 def add(k,n,b,d,v,p=0):
  if v<=0:return
  human=float(rng.uniform(-.009,.009)) if k in short|drums else float(rng.uniform(-.013,.013))
  events.append((k,n,b*beat+human,round(d*beat,3),v*float(rng.uniform(.91,1.08)),p,int(rng.integers(0,6))))
 for bar,name in enumerate(roots):
  r,intervals=CH[name];root=key+r;ch=[root+i for i in intervals]
  section=bar//8;k=bar%8;t=bar*4
  # The middle episode breathes; the last section builds to a turnaround.
  arc=(.79+.18*np.sin(np.pi*(k+.5)/8))*[.95,.80,1.,1.09][section]
  full=section in (0,2,3) and bar%8!=7
  # Broken accented cello line, changing accents by cue and phrase.
  if K==0:pat=[0,.5,1.5,2.,2.5,3.5]
  elif K==1:pat=[0,.75,1.5,2.25,3.,3.5]
  elif K==2:pat=[0,.5,1.,1.75,2.5,3.,3.5]
  else:pat=[0,.5,1.,1.5,2.5,3.,3.5]
  if k in (3,7):pat=pat[:-2]+[3.,3.25,3.5,3.75]
  if section==1 and k%2==0:pat=pat[::2]
  notes=[0,2,0,1,0,2,1,0,2]
  for i,b in enumerate(pat):
   q=ch[notes[(i+k%3)%len(notes)]]
   n=octave(q,42,61)
   add('csp',n,t+b,.28 if k in (3,7) else .34,.026*arc*(1.22 if i in (0,3) else .85),-.32)
   if (i%2==0 or K>=2) and full:add('asp',octave(q,53,70),t+b+.015,.25,.015*arc,.05)
  # Double bass reinforces accents, not a sustained wall.
  for b in ([0,2.5] if K in (0,1) else [0,1.5,3.]):
   add('bass',octave(root,34,48),t+b,.78,.024*arc,-.12)
  # Contrasting upper rhythmic counterline and broad string voicings.
  if full:
   hp=[.25,1.25,2.25,3.25] if K!=1 else [.5,1.75,2.75]
   for i,b in enumerate(hp):
    add('vsp',octave(ch[(i+1+k)%3],65,83),t+b,.17,.017*arc,.31)
  if section==1 or K>=2 or k in (2,4,6):
   add('viola',octave(ch[1],54,70),t+.04,3.65,.016*arc,-.15)
   add('violin',octave(ch[2],65,83),t+.24,3.35,.012*arc,.33)
  # Distinct heroic/dark motifs. Refrain orchestrated broadly, episode in woodwind or strings.
  phrase=MOTIFS[K][k%4]
  if section==1:
   lead='flute' if K<=1 else 'cello'
  elif K==0:lead='horn' if section==3 else 'violin'
  elif K==1:lead='cello' if section==0 else 'violin'
  elif K==2:lead='horn'
  else:lead='horn' if section!=2 else 'trp'
  if k in (7,) and section!=1:phrase=[(.15,1,0,.7),(1.2,2,0,.5),(2.1,0,0,1.5)]
  for b,idx,passing,d in phrase:
   lo,hi=(53,67) if lead=='cello' else (58,74) if lead=='horn' else (68,84)
   n=octave(ch[idx]+passing,lo,hi)
   add(lead,n,t+b,d,.044*arc*(.8 if lead=='flute' else 1),.11 if lead in ('horn','trp','flute') else -.04)
   # Heroic bass counterpoint in brass on elite/boss, quieter string doubles on final refrain.
   if K>=2 and section!=1:
    add('tbn',octave(n,45,58),t+b+.025,d*.82,.023*arc,-.05)
    if K==3 and section in (2,3):add('violin',octave(n,70,83),t+b+.018,d*.92,.026*arc,.22)
   if section==3 and K<2:add('viola',octave(n-12,53,68),t+b+.035,d*.86,.019*arc,-.18)
  # Brass accents on hand-crafted offbeats.
  if full and (K>=2 or k%2==0):
   for j,b in enumerate([0,2.5] if K<=1 else [.0,1.5,3.0]):
    add('hst',octave(ch[0 if j%2==0 else 2],48,67),t+b,.38,.024*arc*(1.13 if j==0 else .7),.12)
    if K==3 and j==0:add('hst',octave(ch[1],52,68),t+b+.035,.4,.017*arc,-.1)
  # Actual drum samples provide momentum; each section changes the orchestration,
  # with tom/snare subdivisions emerging into boss phrases and fills.
  pulse=[0,2.5] if K==0 else [0,1.75,3.] if K==1 else [0,1.5,2.75] if K==2 else [0,1.5,2.5,3.5]
  if section==1:pulse=pulse[::2]
  for j,b in enumerate(pulse):
   add('bd',0,t+b,1.0,.030*arc*(1.35 if j==0 else .8),.02)
   if K>=1 and (j>0 or K==3):add('tom',0,t+b+.035,.42,.015*arc,-.23 if j%2 else .21)
  sna=[1,3] if K<2 else [1,2.5,3.25]
  if section==1:sna=[3.]
  for j,b in enumerate(sna):
   add('sn',0,t+b,.34,.017*arc*(1 if j==0 else .8),.12)
  if k in (3,7):
   for j,b in enumerate([2.75,3,3.25,3.5,3.75] if K>=2 else [3,3.33,3.67]):
    add('tom' if j%2 else 'sn',0,t+b,.28,.009*arc*(1+j*.14),(-1)**j*.24)
  if k in (0,4) and section!=1:
   add('cy',0,t+.04,2.2,.018*arc,.19)
   if K==3 or (K==2 and k==0):add('gong' if K==3 else 'timp',0,t,2.0,.022*arc,-.08)
  if K>=2 and full and k%2==0:add('anvil',0,t+2.05,.8,.008*arc,.27)
  if bar in (7,15,23):add('swell',0,t+1.5,1.9,.012*arc,.15)
 for kind,n,start,d,v,pan,rr in events:
  y=wave(kind,n,d,rr);g=np.array([np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)],dtype=np.float32)*v
  ix=(round(start*SR)+np.arange(len(y)))%N
  mix[ix]+=y*g
 # Warm acoustic mix, small concert-stage reflections, no excessive bass.
 for ch in range(2):mix[:,ch]=sosfilt(butter(2,[34,11900],btype='bandpass',fs=SR,output='sos'),mix[:,ch])
 mono=mix.mean(axis=1)
 for ch in range(2):
  r=fftconvolve(mono,IR[ch],mode='full').astype(np.float32);wet=r[:N].copy();wet[:len(r)-N]+=r[N:];mix[:,ch]+=wet*.6
 # Small symmetric overlap at seam preserves circular tails. Soft-knee headroom.
 f=round(.018*SR);w=np.linspace(0,1,f,dtype=np.float32)[:,None];common=(mix[0]+mix[-1])*.5
 mix[:f]=mix[:f]*w+common*(1-w);mix[-f:]=mix[-f:]*(1-w)+common*w
 wav=OUT/(c['id']+'.wav')
 def loudness():
  wavfile.write(wav,SR,mix)
  p=subprocess.run(['ffmpeg','-hide_banner','-i',str(wav),'-af','loudnorm=I=-20:TP=-3:LRA=14:print_format=json','-f','null','-'],capture_output=True,text=True,check=True)
  return json.loads(p.stderr[p.stderr.rfind('{'):p.stderr.rfind('}')+1])
 l=loudness();factor=10**((c['lufs']-float(l['input_i']))/20);mix*=factor
 # Transparent peak protection for brief drum transients only (smooth saturation above -6).
 a=np.abs(mix);z=a>.49;mix[z]=np.sign(mix[z])*(.49+.12*np.tanh((a[z]-.49)/.12))
 peak=float(np.max(np.abs(mix)));mix*=min(1,.63/peak);l=loudness()
 mp=OUT/(c['id']+'.mp3')
 subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(wav),'-ar',str(SR),'-ac','2','-c:a','libmp3lame','-b:a','128k','-metadata','artist=TowerBound original score','-metadata','title='+c['title'],str(mp)],check=True)
 return dict(id=c['id'],title=c['title'],bpm=c['bpm'],bars=len(roots),duration=round(N/SR,4),file=mp.name,sha256=hashlib.sha256(mp.read_bytes()).hexdigest(),peak=round(float(np.max(np.abs(mix))),4),rms=round(float(np.sqrt(np.mean(mix*mix))),4),events=len(events),gain=1,source='Original orchestration of CC0 VSCO 2 CE instrument samples',target_lufs=float(l['input_i']))
if __name__=='__main__':
 result=[]
 for c in SCENES:
  r=render(c);result.append(r);print(json.dumps(r,ensure_ascii=False),flush=True)
  (OUT/'combat-manifest.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
