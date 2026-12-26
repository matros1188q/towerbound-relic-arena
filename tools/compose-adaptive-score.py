"""Original TowerBound score, composed and synthesized here. No music excerpts or external samples."""
from pathlib import Path
import math, json, hashlib, subprocess
import numpy as np
from scipy.signal import butter,sosfilt
import wave
SR=32000
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'assets/music';OUT.mkdir(parents=True,exist_ok=True)
# Original motifs and chord paths. All modes share a restrained dark-fantasy language,
# but instrumentation, pulse, tempo, register and authored melodies differ.
SCENES=[
 dict(id='arrival',title='У ворот Башни',bpm=92,key=62,prog=[0,-5,3,-2,0,5,-2,0],motif=[0,3,7,5,10,7,3,2,0,5,7,10,8,7,5,3],style='arrival'),
 dict(id='map',title='Дорога к печатям',bpm=108,key=57,prog=[0,5,3,-2,0,8,5,-2],motif=[7,10,12,10,5,8,7,3,0,3,5,7,12,10,8,7],style='map'),
 dict(id='hero',title='Клятва героя',bpm=102,key=60,prog=[0,3,-2,5,0,-2,8,0],motif=[0,7,10,12,10,7,5,3,0,5,8,7,3,5,7,0],style='hero'),
 dict(id='shop',title='Лавка странника',bpm=116,key=55,prog=[0,5,7,0,3,5,-2,0],motif=[0,4,7,9,7,4,2,5,7,9,12,9,7,5,2,0],style='shop'),
 dict(id='community',title='Зал союзов',bpm=104,key=58,prog=[0,3,5,-2,0,7,5,0],motif=[7,5,3,0,3,5,7,10,12,10,7,5,3,2,0,3],style='community'),
 dict(id='progress',title='Летопись печатей',bpm=91,key=65,prog=[0,-5,3,5,0,3,-2,0],motif=[0,5,9,7,5,3,0,2,3,7,10,9,7,5,3,0],style='progress'),
 dict(id='mob-a',title='Сталь и искры',bpm=136,key=50,prog=[0,-2,3,5,0,8,-2,0],motif=[0,7,3,10,5,7,12,10,8,5,3,7,0,3,5,7],style='mob-a'),
 dict(id='mob-b',title='Пламя на клинках',bpm=144,key=53,prog=[0,3,-2,5,0,7,3,-2],motif=[7,7,10,8,3,5,7,12,10,8,5,3,2,5,7,0],style='mob-b'),
 dict(id='elite',title='Испытание стража',bpm=148,key=47,prog=[0,5,3,-2,0,6,5,-2],motif=[0,7,6,3,10,12,7,5,3,6,10,7,0,5,8,7],style='elite'),
 dict(id='boss',title='Трон Разлома',bpm=154,key=50,prog=[0,3,8,-2,5,0,6,0],motif=[0,7,12,10,8,5,3,7,10,12,15,12,7,5,3,0],style='boss')
]
rng=np.random.default_rng(349188)
def hz(n):return 440*2**((n-69)/12)
def taper(t,d,a,r):
 return np.minimum(1,t/max(.001,a))*np.minimum(1,np.maximum(0,(d-t)/max(.001,r)))
def voice(kind,note,d,seed):
 r=np.random.default_rng(seed);tail={'pluck':.16,'piano':.23,'strings':.15,'brass':.12,'flute':.14,'bass':.12,'timp':.28,'kick':.22,'snare':.15,'hat':.10}[kind]
 dur=max(.035,d)+tail;t=np.arange(max(1,round(dur*SR)),dtype=np.float64)/SR;f=hz(note);p=2*np.pi*f*t
 if kind=='pluck':
  y=sum((1/k**1.25)*np.sin(k*p+r.uniform(0,.15))*np.exp(-t*(3.3+k*1.6)) for k in range(1,7))
  y+=.13*np.sin(2*np.pi*1.007*f*t)*np.exp(-t*7);y*=taper(t,dur,.006,.10)
 elif kind=='piano':
  y=sum((1/k**1.5)*np.sin(k*p*(1+.00035*k*k))*np.exp(-t*(1.9+k*.95)) for k in range(1,8))
  y+=.11*np.sin(p*1.0021)*np.exp(-t*2.7);y*=taper(t,dur,.005,.17)
 elif kind=='strings':
  vib=.035*np.sin(2*np.pi*5.2*t+r.random()*2*np.pi)*(1-np.exp(-t*4))
  y=sum(np.sin(k*(p+vib)+r.uniform(0,.45))*(1/k**1.45) for k in range(1,8))
  y=.72*y+.26*sum(np.sin(k*(p*1.003+vib*.6)+r.uniform(0,.3))*(1/k**1.65) for k in range(1,5))
  y*=taper(t,dur,.065,.13)*(0.85+.11*np.sin(2*np.pi*1.5*t))
 elif kind=='brass':
  y=sum(np.sin(k*p+(.03*k)*np.sin(2*np.pi*4.3*t))*(1/k**1.1)*np.exp(-k*.17/(1+.6*np.exp(-t*3))) for k in range(1,7))
  y*=taper(t,dur,.045,.11)*(.86+.14*np.exp(-t*4))
 elif kind=='flute':
  y=np.sin(p+.065*np.sin(2*np.pi*4.7*t))+.22*np.sin(2*p)+.09*np.sin(3*p)
  y+=.035*r.normal(0,1,len(t));y*=taper(t,dur,.035,.13)
 elif kind=='bass':
  y=np.sin(p)*np.exp(-t*2.2)+.32*np.sin(p*2)*np.exp(-t*3.1)+.14*np.sin(p*3)*np.exp(-t*4.4);y*=taper(t,dur,.012,.09)
 elif kind in ('kick','timp'):
  f0=56 if kind=='kick' else max(70,min(130,f))
  phase=2*np.pi*(f0*t+65*(1-np.exp(-t*22))/22)
  y=(np.sin(phase)+(.18 if kind=='kick' else .34)*np.sin(phase*1.52))*np.exp(-t*(12 if kind=='kick' else 5.2))
  y+=.055*r.normal(0,1,len(t))*np.exp(-t*65);y*=taper(t,dur,.004,.12)
 elif kind=='snare':
  z=r.normal(0,1,len(t));z=sosfilt(butter(2,[900,7000],btype='bandpass',fs=SR,output='sos'),z)
  y=(.78*z+.22*np.sin(2*np.pi*174*t))*np.exp(-t*17)*taper(t,dur,.003,.08)
 else:
  z=r.normal(0,1,len(t));z=sosfilt(butter(2,4500,btype='highpass',fs=SR,output='sos'),z)
  y=z*np.exp(-t*25)*taper(t,dur,.003,.04)
 return y.astype(np.float32)
def compose(c,idx):
 beats=4;barcount=16;beat=60/c['bpm'];length=barcount*beats*beat;N=round(length*SR)
 out=np.zeros((N,2),np.float32);events=[]
 style=c['style'];combat=style in ['mob-a','mob-b','elite','boss'];shop=style=='shop';epic=style in ['elite','boss']
 def add(kind,note,b,d,v,pan=0):events.append((kind,note,b*beat,d*beat,v,pan))
 for bar in range(barcount):
  t=bar*4;i=bar%8;root=c['key']+c['prog'][i];minor=not shop
  # The roots are original and harmonies intentionally avoid constant dissonant low drones.
  third=3 if minor and c['prog'][i] not in [3,8] else 4
  ch=[root,root+third,root+7,root+12]
  if combat:
   pattern=([0,.5,1,1.5,2,2.5,3,3.5] if style in ('mob-a','boss') else [0,.5,1.25,1.75,2.5,3,3.5])
   for j,b in enumerate(pattern):
    add('strings',ch[[0,2,1,2,0,2,3,2][j%8]]+12,t+b,.28,.19 if j%2==0 else .13,-.30)
    if epic:add('strings',ch[[2,1,2,0][j%4]]+12,t+b,.24,.085,.38)
   for b in [0,1.5,2,3.25]:add('bass',root-12 if b!=3.25 else root-5,t+b,.33,.23,0)
   for b in ([0,1.5,2,3.5] if epic else [0,2.5]):add('kick',36,t+b,.18,.26,0)
   for b in [1,3]:add('snare',38,t+b,.10,.18 if epic else .12,.07)
   for j in range(8):add('hat',42,t+j*.5,.06,.055 if j%2 else .075,-.12)
   if epic and (bar%2==0 or bar%4==3):add('timp',root-6,t,.60,.21,0)
   # Two different eight-bar phrases, with an original melodic rise on stronger encounters.
   for j in range(2 if style!='boss' else 3):
    off=[.15,2.05,3.15][j];n=c['key']+12+c['motif'][(bar*2+j)%16]
    add('brass' if epic else 'flute',n,t+off,[.64,.72,.36][j],.17 if epic else .15,.23)
   if bar%4==3:add('brass',root+7,t+2.8,.65,.14,-.38)
  else:
   if shop:
    for j,b in enumerate([0,.66,1.33,2,2.66,3.33]):
     add('pluck',ch[[0,2,1,3,2,1][j]]+12,t+b,.30,.15,-.28)
    add('bass',root-12,t,.65,.15);add('bass',root-5,t+2,.65,.12)
    for b in [1,3]:add('snare',38,t+b,.09,.045,.2)
   else:
    # Gentle articulated arpeggios, not a held oppressive pad.
    for j,b in enumerate([0,.5,1.25,2,2.5,3.25]):
     add('pluck' if style in ['map','arrival'] else 'piano',ch[[0,2,1,3,2,1][j]]+12,t+b,.40,.115 if j%2 else .145,-.31)
    add('bass',root-12,t,1.3,.14);add('bass',root-5,t+2,.9,.09)
    if style in ['hero','community','progress']:
     for j in [1,2]:add('strings',ch[j]+7,t+.35,1.4,.046,.33)
    if style in ['map','hero'] and bar%2==0:add('timp',root-4,t,.48,.085,0)
   for j,b in enumerate([.55,2.45]):
    n=c['key']+12+c['motif'][(bar*2+j)%16]
    add('flute' if style in ['arrival','map','community'] else 'piano',n,t+b,.76,.14,.27)
   if bar%4==3:add('piano',root+12,t+3.1,.5,.08,.15)
 # Mix, all tails wrap into the next loop. Deterministic isolated instruments.
 for i,(kind,n,when,d,v,pan)in enumerate(events):
  y=voice(kind,n,d,idx*100000+i+33)*v;start=round(when*SR)%N
  l,r=math.sqrt((1-pan)/2),math.sqrt((1+pan)/2)
  k=min(len(y),N-start);out[start:start+k,0]+=y[:k]*l;out[start:start+k,1]+=y[:k]*r
  if len(y)>k:out[:len(y)-k,0]+=y[k:]*l;out[:len(y)-k,1]+=y[k:]*r
 # Small stereo room via circular delay taps, no deep booming low-frequency tail.
 z=out.copy()
 for delay,gain,swap in [(.043,.13,True),(.079,.075,False),(.123,.045,True),(.181,.025,False)]:
  z+=np.roll(out[:,::-1] if swap else out,round(delay*SR),axis=0)*gain
 z=sosfilt(butter(2,55,btype='highpass',fs=SR,output='sos'),z,axis=0).astype(np.float32)
 z=np.tanh(z*1.1);z*=min(.80/max(.0001,np.max(np.abs(z))),.19/max(.0001,np.sqrt(np.mean(z**2))))
 # Remove any residual sample-edge step without a perceptible silence.
 fade=128;blend=(z[:fade].copy()+z[-fade:].copy())*.5
 t=np.linspace(0,1,fade,dtype=np.float32)[:,None]
 z[:fade]=blend*(1-t)+z[:fade]*t;z[-fade:]=z[-fade:]*(1-t)+blend*t
 wav=OUT/(c['id']+'.wav');mp3=OUT/(c['id']+'.mp3')
 with wave.open(str(wav),'wb')as f:f.setnchannels(2);f.setsampwidth(2);f.setframerate(SR);f.writeframes(np.clip(z*32767,-32768,32767).astype('<i2').tobytes())
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-af','loudnorm=I=-19:LRA=8:TP=-2.0','-ar',str(SR),'-ac','2','-c:a','libmp3lame','-b:a','112k','-metadata','title='+c['title'],'-metadata','comment=Original procedurally synthesized TowerBound score, no external samples',str(mp3)],check=True)
 wav.unlink()
 data=np.frombuffer(subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(mp3),'-f','f32le','-ac','2','-ar',str(SR),'-']),dtype='<f4').reshape(-1,2)
 assert abs(len(data)/SR-length)<.12 and np.isfinite(data).all() and np.max(np.abs(data))<1
 return {'id':c['id'],'title':c['title'],'bpm':c['bpm'],'bars':barcount,'duration':round(len(data)/SR,4),'file':mp3.name,'sha256':hashlib.sha256(mp3.read_bytes()).hexdigest(),'peak':round(float(np.max(np.abs(data))),4),'rms':round(float(np.sqrt(np.mean(data**2))),4),'events':len(events)}
if __name__=='__main__':
 result=[]
 for i,c in enumerate(SCENES):
  r=compose(c,i);result.append(r);print(r,flush=True)
 (OUT/'score-manifest.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
