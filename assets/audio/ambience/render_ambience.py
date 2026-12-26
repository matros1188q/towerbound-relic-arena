#!/usr/bin/env python3
"""Original deterministic environmental Foley. No samples, speech, or music.
Circular spectral noise, inharmonic impact resonators, breath-like filtered air,
and short natural event envelopes. No harmonic progression, notes or rhythm.
Generates five 18s periodic stereo loops with .5s guards on either end.
"""
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io.wavfile import write
import json, hashlib, subprocess, tempfile
SR=24000
T=18
N=SR*T
G=SR//2
F=np.fft.rfftfreq(N,1/SR)
TAU=2*np.pi
OUT=Path(__file__).resolve().parent
def normalized(x):
    return x/(np.sqrt(np.mean(x*x))+1e-12)
def band(r,low,high,slope=3,tilt=0):
    # Circular, smooth spectrum. No phase jump across the loop boundary.
    spec=np.fft.rfft(r.standard_normal(N))
    ff=np.maximum(F,1)
    mag=(1+(low/ff)**(2*slope))**(-.5)*(1+(ff/high)**(2*slope))**(-.5)*(ff/max(low,10))**tilt
    mag[0]=0
    return normalized(np.fft.irfft(spec*mag,N))
def drift(r,rate=.35):
    # No periodic beat: irregular long air swells with a natural circular seam.
    x=band(r,.10,rate,2)
    return 0.72+0.28*np.tanh(x)
def stereo_bed(r,low,high,amp,tilt=0,rate=.35,spread=.40):
    center=band(r,low,high,3,tilt)
    a=band(r,low,high,3,tilt)
    b=band(r,low,high,3,tilt)
    motion=drift(r,rate)
    return amp*motion[:,None]*np.column_stack((center*(1-spread)+a*spread,center*(1-spread)+b*spread))
def pan_pair(w,p):
    return np.column_stack((w*np.sqrt(.5*(1-p)),w*np.sqrt(.5*(1+p))))
def add_at(out,w,start,pan):
    ids=(int(start*SR)+np.arange(len(w)))%N
    out[ids]+=pan_pair(w,pan)
def noise_event(r,d,lo,hi,decay=3):
    m=max(16,int(SR*d)); t=np.arange(m)/SR
    s=r.standard_normal(m)
    sos=signal.butter(2,[max(15,lo),min(11000,hi)],fs=SR,btype='bandpass',output='sos')
    z=signal.sosfilt(sos,s)
    env=(1-np.exp(-t/.008))*np.exp(-decay*t/max(d,.01))*np.minimum(1,(d-t)/.03)
    return normalized(z)*np.maximum(0,env)
def metallic(r,d=.25,weight=1):
    m=int(SR*d);t=np.arange(m)/SR
    # Inharmonic short, noisy contact resonances: not discrete musical notes.
    f0=r.uniform(210,390)*weight
    p=np.zeros(m)
    for k in range(7):
        f=f0*r.uniform(1,1.3)*(1+1.45*k+.205*k*k)
        if f>10500: continue
        p+=r.uniform(.35,.8)/(1+k*.35)*np.sin(TAU*f*t+r.uniform(0,TAU))*np.exp(-t*r.uniform(13,36)*(1+.25*k))
    p+=.35*noise_event(r,d,450,7000,9)
    p*=np.minimum(1,t/.002)*np.minimum(1,np.maximum(0,d-t)/.02)
    return p/(np.max(np.abs(p))+1e-9)
def crackles(r,out,rate,amp,lo=1200,hi=8000):
    # Irregular small sharp embers; occasional larger crack.
    for _ in range(int(rate*T)):
        d=r.uniform(.013,.085)
        w=noise_event(r,d,lo,hi,8)
        add_at(out,w*amp*r.uniform(.18,1),r.uniform(0,T),r.uniform(-.75,.75))
def chains(r,out,groups,amp,weight=1):
    for _ in range(groups):
        start=r.uniform(0,T);pan=r.uniform(-.65,.65)
        for k in range(int(r.integers(3,8))):
            start+=r.uniform(.025,.12)
            w=metallic(r,r.uniform(.11,.28),weight)
            add_at(out,w*amp*r.uniform(.30,.9),start,np.clip(pan+r.uniform(-.15,.15),-.8,.8))
def droplets(r,out,count,amp):
    for _ in range(count):
        d=r.uniform(.12,.25);t=np.arange(int(SR*d))/SR
        f=r.uniform(740,1800); phase=TAU*(f*t+f*.08*(1-np.exp(-t/.06)))
        w=(np.sin(phase)+.23*np.sin(phase*1.77))*np.exp(-t/r.uniform(.045,.075))
        w*=np.minimum(1,t/.003)*np.minimum(1,np.maximum(0,d-t)/.023)
        w+=.15*noise_event(r,d,300,3400,7)
        add_at(out,w*amp*r.uniform(.35,.85),r.uniform(0,T),r.uniform(-.85,.85))
def air_gust(r,out,count,amp,lo=110,hi=2300,dur=(.7,2.4)):
    for _ in range(count):
        d=r.uniform(*dur); t=np.arange(int(SR*d))/SR
        w=noise_event(r,d,lo,hi,1.25)
        # Breathy swelling without phonemes or vocal pitch.
        w*=np.sin(np.pi*t/d)**1.4
        add_at(out,w*amp*r.uniform(.5,1.0),r.uniform(0,T),r.uniform(-.8,.8))
def room(out,taps):
    result=out.copy()
    # Diffuse short reflections, circular, asymmetric in stereo.
    for lag,gain,cross in taps:
        delayed=np.roll(out,int(lag*SR),axis=0)
        if cross: delayed=delayed[:,::-1]
        result+=gain*delayed
    return result
def render(ch):
    r=np.random.default_rng(20261227+ch*173)
    e=np.zeros((N,2))
    if ch==1:
        # Threshold: cavernous stone air, distant swaying old iron, sparse masonry grit.
        bed=stereo_bed(r,55,520,.095,tilt=-.25,rate=.25)+stereo_bed(r,310,1700,.042,tilt=-.25)
        chains(r,e,8,.29,.80)
        air_gust(r,e,10,.065,85,1500,(.8,2.4))
        for _ in range(15): add_at(e,noise_event(r,r.uniform(.06,.15),350,4500,5)*.045,r.uniform(0,T),r.uniform(-.7,.7))
        mixed=bed+room(e,[(.073,.28,True),(.137,.20,False),(.221,.13,True),(.361,.09,False),(.48,.07,True)])
    elif ch==2:
        # Ash: hot dry wind across rubble, crackling embers/sand, no pitched fire drone.
        bed=stereo_bed(r,95,1150,.085,tilt=-.1,rate=.70,spread=.42)+stereo_bed(r,950,4700,.036,tilt=-.55,rate=.85)
        air_gust(r,e,18,.095,240,2900,(.7,2.3))
        crackles(r,e,13,.29,1700,9200)
        mixed=bed+room(e,[(.051,.15,True),(.119,.09,False)])
    elif ch==3:
        # Drowned cathedral: broad filtered water currents, irregular drips and stone reflections.
        bed=stereo_bed(r,48,400,.080,tilt=-.25,rate=.23,spread=.36)+stereo_bed(r,350,2400,.037,tilt=-.15,rate=.38)
        droplets(r,e,36,.27)
        air_gust(r,e,8,.04,90,600,(1,2.7))
        for _ in range(10):
            d=r.uniform(.20,.42)
            add_at(e,noise_event(r,d,130,720,5)*.055,r.uniform(0,T),r.uniform(-.6,.6))
        mixed=bed+room(e,[(.057,.30,True),(.123,.22,False),(.199,.17,True),(.311,.12,False),(.47,.08,True)])
    elif ch==4:
        # Forge: irregular bellows, hot embers, muffled clanks/iron collisions from other rooms.
        bed=stereo_bed(r,45,330,.090,tilt=-.15,rate=.55)+stereo_bed(r,460,2200,.039,tilt=-.2,rate=.75)
        air_gust(r,e,12,.075,100,1500,(.55,1.8))
        chains(r,e,9,.35,1.35)
        crackles(r,e,8,.22,1300,6800)
        for _ in range(12):
            w=metallic(r,.32,1.1)*.38
            add_at(e,w,r.uniform(0,T),r.uniform(-.7,.7))
        mixed=bed+room(e,[(.065,.23,True),(.142,.15,False),(.277,.09,True)])
    else:
        # Void: distant irregular breath-like air swells, sub-sweep and very sparse debris; no words/actor.
        bed=stereo_bed(r,44,260,.090,tilt=-.2,rate=.22,spread=.28)+stereo_bed(r,230,1500,.034,tilt=-.22,rate=.42)
        air_gust(r,e,20,.055,360,2600,(.55,1.8))
        air_gust(r,e,8,.064,75,400,(1.2,3))
        for _ in range(5): add_at(e,metallic(r,.23,.62)*.075,r.uniform(0,T),r.uniform(-.8,.8))
        mixed=bed+room(e,[(.087,.34,True),(.165,.23,False),(.346,.17,True),(.572,.12,False),(.741,.08,True)])
    # Gentle soft saturation and high-pass: keep smartphone playback and dialogue clear.
    mixed-=mixed.mean(axis=0)
    # Normalize constant average level, preserving dynamic transient contrast.
    mixed*=.090/np.sqrt(np.mean(mixed*mixed))
    mixed=.54*np.tanh(mixed/.54)
    return mixed.astype(np.float32)
names={1:'threshold',2:'ash',3:'drowned',4:'forge',5:'void'}
records=[]
for ch,name in names.items():
    data=render(ch)
    guard=np.concatenate((data[-G:],data,data[:G]),axis=0)
    wav=(np.clip(guard,-1,1)*32767).astype('<i2')
    file=OUT/(name+'.mp3')
    with tempfile.TemporaryDirectory() as tmp:
        f=Path(tmp)/'source.wav';write(f,SR,wav)
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(f),'-c:a','libmp3lame','-b:a','64k','-write_xing','1','-id3v2_version','3',str(file)],check=True)
    decoded=np.frombuffer(subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(file),'-f','f32le','-ac','2','-ar',str(SR),'-']),dtype='<f4').reshape(-1,2)
    seam=np.max(np.abs(decoded[G+N-1]-decoded[G]))
    segment=decoded[G:G+N]
    levels=np.sqrt(np.mean(segment.reshape(36,SR//2,2)**2,axis=(1,2)))
    records.append(dict(chapter=ch,file=file.name,sha256=hashlib.sha256(file.read_bytes()).hexdigest(),bytes=file.stat().st_size,sampleRate=SR,loopStart=.5,loopEnd=18.5,duration=19.0,rms=float(np.sqrt(np.mean(segment**2))),peak=float(np.max(np.abs(segment))),seamJump=float(seam),segmentFloor=float(levels.min()),segmentCeiling=float(levels.max()),stereoCorrelation=float(np.corrcoef(segment.T)[0,1])))
print(json.dumps(records,indent=2))
(OUT/'render-metrics.json').write_text(json.dumps(records,indent=2)+'\n')
