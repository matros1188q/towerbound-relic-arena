"""Original nonmusical Foley. No samples, recordings, trained models or external assets."""
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfiltfilt
from scipy.io.wavfile import write
import subprocess, json, hashlib
ROOT=Path(__file__).parent; OUT=ROOT/'candidate/assets/audio/hearth'; OUT.mkdir(parents=True,exist_ok=True); (ROOT/'evidence').mkdir(parents=True,exist_ok=True)
SR=32000; D=18; N=SR*D; rng=np.random.default_rng(814291)
def noise(n,lo,hi):
 return sosfiltfilt(butter(2,[lo,hi],fs=SR,btype='bandpass',output='sos'),rng.normal(0,1,n))
def norm(x,target):return x*target/max(np.max(np.abs(x)),1e-8)
def stereo_bed(lo,hi,amount,side=.14):
 m=noise(N,lo,hi); s=noise(N,lo,hi);return (np.column_stack((m+s*side,m-s*side)))*amount
def add_loop(buf,pos,v,p):
 n=len(v); ix=(pos+np.arange(n))%N
 buf[ix,0]+=v*np.sqrt((1-p)/2);buf[ix,1]+=v*np.sqrt((1+p)/2)
def transient(secs,lo,hi,decay):
 t=np.arange(int(secs*SR))/SR;n=len(t); e=np.minimum(t/.0008,1)*np.exp(-t/decay)*np.minimum((secs-t)/.004,1);return noise(n,lo,hi)*e
# Muffled low-frequency turbulence with sporadic irregular wood snaps; avoid a repeated drum rhythm.
fire=stereo_bed(75,310,.27)+stereo_bed(280,1900,.055)+stereo_bed(1200,4800,.019)
flutter=noise(N,.5,2.4);flutter=norm(flutter,.22)+1;fire*=flutter[:,None]
for t in rng.uniform(0,D,80):
 a=rng.uniform(.09,.31);pan=rng.uniform(-.25,.25);duration=rng.uniform(.025,.075);add_loop(fire,int(t*SR),transient(duration,220,5600,rng.uniform(.003,.011))*a,pan)
 if rng.random()<.30:add_loop(fire,int((t+rng.uniform(.006,.026))*SR),transient(.022,400,7000,.006)*a*.6,pan)
for t in rng.uniform(0,D,7):add_loop(fire,int(t*SR),transient(.12,90,1200,.035)*rng.uniform(.20,.39),rng.uniform(-.18,.18))
fire=norm(np.tanh(fire*1.35),.63)
# Diffuse rain behind glass: dense smooth noise, a scattering of soft window drops.
rain=stereo_bed(140,920,.31,.25)+stereo_bed(700,3000,.18,.23)+stereo_bed(2600,5800,.035,.28)
rain*=((1+norm(noise(N,.25,1.3),.15))[:,None])
for t in rng.uniform(0,D,250):
 add_loop(rain,int(t*SR),transient(rng.uniform(.02,.062),350,3200,rng.uniform(.005,.017))*rng.uniform(.025,.095),rng.uniform(-.75,.75))
rain=norm(np.tanh(rain*1.45),.60)
combo=norm(fire*.68+rain*.66,.63)
# Short soft tactile cloth/fur brush, no invented animal vocal or musical cue.
def brush(play=False):
 sec=.5 if play else .4;n=int(sec*SR);t=np.arange(n)/SR;m=noise(n,300,3300)+.44*noise(n,110,700);s=noise(n,450,2500)
 env=(np.exp(-((t-.11)/.064)**2)+.55*np.exp(-((t-.26)/.061)**2))*np.minimum(t/.025,1)*np.minimum((sec-t)/.04,1)
 if play:env+=.32*np.exp(-((t-.39)/.043)**2)*np.minimum((sec-t)/.04,1)
 return norm(np.column_stack((m+.15*s,m-.15*s))*env[:,None],.54)
tracks={'fire':fire,'rain':rain,'fire-rain':combo,'touch':brush(),'toy':brush(True)}
meta={};guard=int(.5*SR);fade=int(.045*SR)
for name,x in tracks.items():
 if len(x)==N:
  # Match last 45ms to previous-frame guard, cyclic continuity with beginning.
  # Noise beds are not periodic naturally; smooth envelope near boundary without a silence gap.
  end=np.linspace(0,1,fade)[:,None];end=end*end*(3-2*end)
  x=x.copy();x[-fade:]=(1-end)*x[-fade:]+end*x[:fade]
  # Smooth seam to first sample by blend across a shorter 4ms band.
  tiny=int(.004*SR);r=np.linspace(0,1,tiny)[:,None];x[-tiny:]=x[-tiny:]*(1-r)+x[:tiny][::-1]*r
  storage=np.concatenate((x[-guard:],x,x[:guard]))
 else:storage=x
 wav=ROOT/'evidence'/f'{name}.wav';mp3=OUT/f'{name}.mp3';write(wav,SR,np.int16(np.clip(storage,-1,1)*32767));subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-c:a','libmp3lame','-b:a','80k' if len(x)==N else '64k',str(mp3)],check=True)
 meta[name]={'seconds':len(x)/SR,'encodedSeconds':len(storage)/SR,'peak':float(np.max(np.abs(x))),'rms':float(np.sqrt(np.mean(x*x))),'sha256':hashlib.sha256(mp3.read_bytes()).hexdigest(),'bytes':mp3.stat().st_size}
# Actual raw cue audition at representative relative user levels, no music.
preview=np.concatenate((fire[:SR*4]*.12,np.zeros((SR//3,2)),rain[:SR*4]*.10,np.zeros((SR//3,2)),combo[:SR*4]*.12,np.zeros((SR//3,2)),tracks['touch']*.16,np.zeros((SR//3,2)),tracks['toy']*.16))
# Preview is level-matched up by a common factor so tactile detail is audible. Runtime gain remains low.
write(ROOT/'evidence/hearth-foley-audition.wav',SR,np.int16(np.clip(preview*3,-1,1)*32767))
(ROOT/'evidence/asset-metadata.json').write_text(json.dumps(meta,indent=2));print(json.dumps(meta,indent=2))
