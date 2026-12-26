"""Original TowerBound menu suite, rendered using individual CC0 VSCO 2 CE instrument samples.
No existing composition, recording, hook, or score is used. All musical notes below are original.
Samples: https://versilian-studios.com/vsco-community/ pinned 440300901dfe9275fd84e0b7763af1f8443ae62e.
"""
from pathlib import Path
import numpy as np, math, re, json, hashlib, subprocess, warnings
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,fftconvolve
warnings.filterwarnings('ignore',category=wavfile.WavFileWarning)
SR=32000
TOOLS=Path(__file__).resolve().parent
W=TOOLS/'.menu-orchestra';W.mkdir(exist_ok=True)
SAMPLES=W/'samples';OUT=W/'out';OUT.mkdir(exist_ok=True)
R=np.random.default_rng(20261226)
pitch_names={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
S={}
for row in json.loads((TOOLS/'menu-orchestra-samples.json').read_text()):
 p=W/row['path'];kind=row['instrument'];name=p.name
 assert p.exists() and hashlib.sha256(p.read_bytes()).hexdigest()==row['sha256'],row['source']
 if kind=='piano':
  m=re.search(r'dyn(\d)_rr1_(\d+)\.wav',name);root=21+2*int(m[2]);dyn=int(m[1])
 else:
  m=re.search(r'_([A-G]#?)(\d)_',name);assert m,(kind,name)
  root=12*(int(m[2])+2)+pitch_names[m[1]];dyn=1
 sr,a=wavfile.read(p)
 if np.issubdtype(a.dtype,np.integer):a=a.astype(np.float32)/float(max(abs(np.iinfo(a.dtype).min),np.iinfo(a.dtype).max))
 else:a=a.astype(np.float32)
 if a.ndim==1:a=a[:,None]
 # Trim only excess pre-roll, preserving the natural attack.
 rms=np.sqrt(np.mean(a*a,axis=1));peak=float(np.max(np.abs(a)))
 on=np.flatnonzero(rms>max(.0003,peak*.009));start=max(0,(int(on[0]) if len(on) else 0)-int(sr*.018))
 a=a[start:]
 if len(a)>12*sr:a=a[:12*sr]
 # Retain acoustic dynamics; normalize early sustain level to balance sections.
 ref=a[:min(len(a),int(1.7*sr))]
 level=max(.006,float(np.sqrt(np.mean(ref*ref))))
 a=a/level
 S.setdefault(kind,[]).append((root,dyn,sr,a,name))
assert set(S)=={'piano','cello','viola','violin','bass','horn','flute','harp'}
# Original harmonic plan: D minor, open ninths, inversions, a briefly illuminated F major passage.
# Bass and inner voices deliberately move rather than repeat a heavy rhythmic ostinato.
H=[
 (38,[50,57,64,65]),  (34,[53,57,60,65]), (45,[53,57,60,67]), (36,[52,55,62,64]),
 (43,[55,58,62,69]),  (41,[53,57,62,64]), (34,[53,58,60,65]), (45,[52,55,61,64]),
 (38,[50,57,60,64]),  (36,[52,55,60,62]), (34,[53,57,60,65]), (41,[53,57,60,67]),
 (43,[55,58,62,67]),  (40,[52,55,59,64]), (45,[52,55,57,61]), (38,[50,57,62,65]),
 (38,[50,57,64,65]),  (34,[53,57,60,65]), (45,[53,57,60,65]), (36,[52,55,60,67]),
 (43,[55,58,62,69]),  (34,[53,57,60,65]), (45,[52,55,61,64]), (38,[50,57,62,64])
]
# A distinctive original leitmotif appears sparingly; rests are part of the phrase.
# Each tuple is (beat within bar, MIDI note, duration in beats); not derived from any reference track.
A=[
 [(0.55,69,1.05),(1.85,74,1.55),(3.55,72,.32)],
 [(0.20,76,1.30),(1.80,77,1.60)],
 [(0.15,76,.78),(1.15,72,1.15),(2.72,69,.80)],
 [(0.4,67,2.55)],
 [(0.65,70,1.25),(2.2,74,1.45)],
 [(0.15,77,1.3),(1.7,76,.75),(2.7,72,.85)],
 [(0.7,69,1.25),(2.4,70,1.3)],
 [(0.15,73,2.65)]
]
B=[
 [(1.0,65,1.3),(2.6,69,1.1)],
 [(0.4,67,2.2)],
 [(1.0,70,.85),(2.2,74,1.15)],
 [(0.25,76,1.4),(2.05,72,1.1)],
 [(0.65,70,1.35),(2.3,67,1.3)],
 [(0.6,64,1.2),(2.1,67,1.4)],
 [(0.3,69,1.45),(2.0,73,1.65)],
 [(0.25,74,2.7)]
]
C=[
 [(0.5,69,1.2),(1.95,74,1.5)],
 [(0.25,72,.85),(1.35,76,.85),(2.45,77,1.25)],
 [(0.2,76,1.45),(1.95,72,1.5)],
 [(0.6,67,2.6)],
 [(0.45,70,1.2),(1.9,74,1.4)],
 [(0.3,77,1.15),(1.75,76,1.6)],
 [(0.3,73,1.5),(2.15,69,1.3)],
 [(0.35,74,2.8)]
]
SCENES=[
 dict(id='arrival',title='У ворот Башни',bpm=76,lead='piano',trans=0,density=.72,warm=.78),
 dict(id='map',title='Дорога к печатям',bpm=84,lead='flute',trans=0,density=.95,warm=.87),
 dict(id='hero',title='Клятва героя',bpm=79,lead='cello',trans=-12,density=.80,warm=.97),
 dict(id='shop',title='Лавка странника',bpm=89,lead='harp',trans=0,density=.83,warm=.63),
 dict(id='community',title='Зал союзов',bpm=81,lead='horn',trans=-12,density=.82,warm=.86),
 dict(id='progress',title='Летопись печатей',bpm=72,lead='piano',trans=0,density=.61,warm=.69),
]
def note_wave(kind,midi,duration,velocity,seed):
 rng=np.random.default_rng(seed)
 candidates=S[kind]
 desired=2 if kind=='piano' and velocity>.64 else 1
 root,dyn,sr,raw,name=min(candidates,key=lambda r:(abs(r[0]-midi)+(.7 if r[1]!=desired else 0),r[4]))
 # Correct sample transposition, not artificial detuned synth layers.
 ratio=2**((midi-root)/12);step=sr/SR*ratio
 plucked=kind in ('piano','harp')
 release=(1.20 if kind=='piano' else .75 if kind=='harp' else .48)
 length=round((duration+release)*SR)
 t=np.arange(length,dtype=np.float64)/SR
 src=np.arange(length,dtype=np.float64)*step
 # Sample sustain recordings are long enough for orchestral phrases; no artificial loop.
 out=np.stack([np.interp(src,np.arange(len(raw)),raw[:,i],left=0,right=0) for i in range(raw.shape[1])],axis=1).astype(np.float32)
 if out.shape[1]==1:out=np.repeat(out,2,axis=1)
 else:out=out[:,:2]
 # Soft natural attack/legato crossfade; bow breath and phrase dynamics preserved.
 a=.009 if plucked else (.13 if kind=='horn' else .075)
 attack=np.sin(np.clip(t/a,0,1)*np.pi*.5)**2
 tail=np.clip((t-duration)/release,0,1);env=attack*np.cos(tail*np.pi*.5)**2
 if not plucked:
  breath=.77+.23*np.sin(np.pi*np.clip(t/max(duration,.1),0,1))**1.1
  env*=breath
 out*=env[:,None]
 return out
def hall(ir_duration=2.35):
 # Sparse early reflections and diffuse, decaying room, deliberately not a synthetic sustained drone.
 rng=np.random.default_rng(6004)
 n=round(ir_duration*SR);t=np.arange(n)/SR
 kernels=[]
 for ch in range(2):
  noise=rng.normal(0,1,n)
  noise=sosfilt(butter(2,[280,4900],btype='bandpass',fs=SR,output='sos'),noise)
  env=np.exp(-t*3.0)*np.minimum(1,t/.085)
  k=noise*env/(np.sqrt(np.sum((noise*env)**2))+1e-8)*.16
  for delay,g in [(0.024,.09),(.042,.065),(.067,.045),(.093,.025)]:k[min(n-1,round((delay+ch*.005)*SR))]+=g
  kernels.append(k.astype(np.float32))
 return kernels
IR=hall()
def mix_scene(c,idx):
 beat=60/c['bpm'];bars=len(H);N=round(bars*4*beat*SR);mix=np.zeros((N,2),np.float32)
 events=[];rng=np.random.default_rng(1001+idx)
 def add(kind,note,b,d,v,pan=0):
  if v<=0:return
  human=float(rng.uniform(-.015,.016)) if kind in ('piano','harp') else float(rng.uniform(-.025,.025))
  events.append((kind,note,b*beat+human,d*beat,float(v)*float(rng.uniform(.94,1.06)),pan))
 for bar,(root,ch) in enumerate(H):
  t=bar*4;section=bar//8;k=bar%8
  # Arc rises across eight bars, retreats, then returns before an unforced cadence.
  arc=(.68+.26*np.sin(np.pi*(k+.35)/8))*(.9 if section==1 else 1.)
  den=c['density'];warm=c['warm']
  # Upper chord positions with common tones. No bass below 40 Hz.
  add('cello',root+12,t+.05,3.8,.028*warm*arc,-.26)
  if bar%2==0 and c['id'] not in ('shop','progress'):
   add('bass',root,t+.18,3.25,.011*warm*arc,.05)
  # Quiet moving viola and violin pairs, leaving space for the tune.
  if bar not in (0,15,23) or c['id']=='community':
   add('viola',ch[1],t+.07,3.82,.024*warm*arc,-.28)
   add('violin',ch[3]+12,t+.32,3.50,.017*warm*arc,.31)
   if (bar+idx)%3!=0:add('viola',ch[2],t+.13,3.50,.016*warm*arc,.12)
  # Felt-like piano / harp accompaniment, spaced with dynamic breathing and no relentless eighths.
  accomp='harp' if c['id'] in ('shop','map') else 'piano'
  pattern=[(.12,ch[0],.85), (1.42,ch[2],.70),(2.72,ch[1]+12,.96)]
  if (bar+idx)%4==2:pattern=[(.1,ch[0],1.3),(2.02,ch[2]+12,1.1)]
  if c['id']=='progress':pattern=pattern[:2]
  for b,n,d in pattern:
   add(accomp,n,t+b,d,.027*den*arc,-.13 if accomp=='piano' else .25)
  # Soft piano bass on selected downbeats, not continuous drone.
  if (bar%2==0 or c['id']=='shop') and c['id']!='hero':
   add('piano',root+12,t+.14,1.4,.021*den*arc,-.12)
  phrase=(A if section==0 else B if section==1 else C)[k]
  lead=c['lead']
  if c['id']=='map' and section==1:lead='piano'
  if c['id']=='community' and section==1:lead='cello'
  if c['id']=='hero' and section==2:lead='piano'
  if c['id']=='arrival' and section==2:lead='violin'
  if c['id']=='progress' and section==1:lead='flute'
  for b,n,d in phrase:
   # Each scene voices the same memory differently.
   note=n+(-12 if lead in ('cello','horn') else 0)
   if c['id']=='shop' and section==1:note+=0
   v=(.045 if lead=='piano' else .038 if lead=='harp' else .030)*arc
   add(lead,note,t+b,d,v,-.08 if lead=='piano' else .10)
  # Occasional orchestral answer and understated lift, rather than drums or wall-of-sound.
  if bar in (5,13,20) and c['id'] not in ('shop','progress'):
   add('horn',ch[2],t+.65,2.9,.016*warm*arc,.15)
  if bar in (7,15,21):
   add('flute',ch[3]+12,t+2.55,1.10,.010*arc,.31)
  if bar in (3,11,19) and c['id']!='shop':
   add('harp',ch[3]+12,t+2.6,1.05,.011*arc,.27)
 for ei,(kind,n,start,d,v,pan) in enumerate(events):
  y=note_wave(kind,n,d,min(1,v*14),202612+idx*1000+ei)
  # Gentle equal-power panorama; narrow stereo width maintains phone mono clarity.
  if y.shape[1]==2:
   mid=(y[:,0]+y[:,1])*.5;side=(y[:,0]-y[:,1])*.30
   y=np.stack([mid+side,mid-side],axis=1)
  g=np.array([np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)],dtype=np.float32)*v
  ix=(round(start*SR)+np.arange(len(y)))%N
  mix[ix]+=y*g
 # Warm, controlled acoustic tone; remove deep rumble and piercing attacks.
 for ch in range(2):mix[:,ch]=sosfilt(butter(2,[49,10500],btype='bandpass',fs=SR,output='sos'),mix[:,ch])
 dry=mix.copy();mono=dry.mean(axis=1)
 for ch in range(2):
  r=fftconvolve(mono,IR[ch],mode='full').astype(np.float32)
  wet=r[:N].copy();wet[:len(r)-N]+=r[N:]
  mix[:,ch]+=wet*.63
 # Smooth seamless loop seam; circular tails preserve room decay at wrap.
 n=round(.018*SR);w=np.linspace(0,1,n,dtype=np.float32)[:,None]
 common=(mix[0]+mix[-1])*.5
 mix[:n]=mix[:n]*w+common*(1-w)
 mix[-n:]=mix[-n:]*(1-w)+common*w
 wav=OUT/(c['id']+'.wav');wavfile.write(wav,SR,mix)
 proc=subprocess.run(['ffmpeg','-hide_banner','-i',str(wav),'-af','loudnorm=I=-25:TP=-4:LRA=14:print_format=json','-f','null','-'],capture_output=True,text=True,check=True)
 log=proc.stderr;data=json.loads(log[log.rfind('{'):log.rfind('}')+1]);il=float(data['input_i'])
 scale=min(10**((-25.2-il)/20),.60/(float(np.max(np.abs(mix)))+1e-8))
 mix*=scale;wavfile.write(wav,SR,mix)
 mp=OUT/(c['id']+'.mp3')
 subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(wav),'-ar',str(SR),'-ac','2','-c:a','libmp3lame','-b:a','112k','-metadata','artist=TowerBound original score','-metadata','title='+c['title'],str(mp)],check=True)
 b=mp.read_bytes()
 return {'id':c['id'],'title':c['title'],'bpm':c['bpm'],'bars':bars,'duration':round(N/SR,4),'file':mp.name,'sha256':hashlib.sha256(b).hexdigest(),'peak':round(float(np.max(np.abs(mix))),4),'rms':round(float(np.sqrt(np.mean(mix*mix))),4),'events':len(events),'gain':.78,'source':'Original orchestration of CC0 VSCO 2 CE instrument samples','target_lufs':round(il+20*np.log10(scale),2)}
if __name__=='__main__':
 result=[]
 for i,c in enumerate(SCENES):
  r=mix_scene(c,i);result.append(r);print(json.dumps(r,ensure_ascii=False),flush=True)
 (OUT/'menu-manifest.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
