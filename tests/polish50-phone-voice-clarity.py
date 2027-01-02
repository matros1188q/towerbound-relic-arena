#!/usr/bin/env python3
"""Read-only mono and band-limited speech stress test. Not an iPhone response model."""
import array, concurrent.futures, hashlib, json, math, re, statistics, subprocess, sys, tempfile
from pathlib import Path
ROOT=Path.cwd(); MANIFESTS=[('lira-voice-manifest.js','lira','assets/voice/lira'),('lira-chat-voice-manifest.js','lira-chat','assets/voice/lira'),('character-voice-manifest.js','characters','assets/voice/characters')]
DB=lambda a:10*math.log10(max(a,1e-14))
def quantile(v,p):
 if not v:return None
 a=sorted(v); k=(len(a)-1)*p;i=int(k);return a[i]+(a[min(i+1,len(a)-1)]-a[i])*(k-i)
def clean(x):return None if x is None or not math.isfinite(x) else round(x,3)
def manifest(file):
 t=(ROOT/file).read_text('utf8');return json.loads(t[t.index('Object.freeze(')+14:t.rindex(')')])
def speaker(kind,key):
 if kind=='lira-chat':return 'lira-chat'
 if kind=='lira':return 'lira-chapter' if key.startswith('lira_chapter_') else 'lira-dialogue'
 a=key.split(':');return ':'.join(a[:3]) if a[0]=='hero' else ':'.join(a[:2]) if len(a)>1 and a[0]!='lira' else 'lira-event' if a[0]=='lira' else a[0]
def readraw(p):
 a=array.array('f');a.frombytes(p.read_bytes())
 if sys.byteorder!='little':a.byteswap()
 assert a and all(math.isfinite(x) for x in a),p
 return a
def energies(a,win=1200):return [sum(x*x for x in a[i:i+win])/len(a[i:i+win]) for i in range(0,len(a),win) if len(a[i:i+win])>=600]
def measure(task):
 kind,key,rec,path=task; source=ROOT/path;sha=hashlib.sha256(source.read_bytes()).hexdigest();assert sha==rec['sha256'],path
 metadata=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=channels,sample_rate,channel_layout','-of','json',str(source)]))['streams'][0];ch=int(metadata['channels']);assert ch>=1
 # Real decoded source → mono, conservative compact-speaker stress and stricter narrow-band stress.
 # No claim these are physical iPhone frequency responses or speech intelligibility MOS.
 filters='[0:a]aresample=24000,aformat=sample_fmts=flt:channel_layouts=mono,asplit=5[ref][phone][narrow][consonant][body];[phone]highpass=f=250:p=2,lowpass=f=5000:p=2[p];[narrow]highpass=f=300:p=2,lowpass=f=3400:p=2[n];[consonant]highpass=f=1500:p=2,lowpass=f=4000:p=2[c];[body]highpass=f=250:p=2,lowpass=f=800:p=2[b]'
 with tempfile.TemporaryDirectory(prefix='voice-metric-') as td:
  d=Path(td); specs=[('[ref]','ref'),('[p]','phone'),('[n]','narrow'),('[c]','consonant'),('[b]','body')]
  cmd=['ffmpeg','-hide_banner','-nostats','-loglevel','error','-i',str(source),'-filter_complex',filters]
  for stream,name in specs:cmd+=['-map',stream,'-f','f32le',str(d/(name+'.raw'))]
  if ch>1:cmd+=['-map','0:a:0','-ar','24000','-f','f32le',str(d/'original.raw')]
  subprocess.run(cmd,check=True,capture_output=True,timeout=60)
  raw={name:readraw(d/(name+'.raw')) for _,name in specs};ref=raw['ref'];assert all(len(a)==len(ref) for a in raw.values())
  E={k:energies(a) for k,a in raw.items()};rms=[DB(x) for x in E['ref']];gate=max(-50,(quantile(rms,.8) or -70)-30);active=[i for i,x in enumerate(rms) if x>=gate];assert active
  mean={k:sum(v[i] for i in active)/len(active) for k,v in E.items()};ratio=lambda k,base='ref':DB(mean[k]/max(mean[base],1e-14));phone=ratio('phone');narrow=ratio('narrow');band=ratio('consonant','phone');body=ratio('body','phone');monoCancel=0
  if ch>1:
   original=readraw(d/'original.raw');assert len(original)==ch*len(ref);originalPower=sum(x*x for x in original)/len(original);monoPower=sum(x*x for x in ref)/len(ref);monoCancel=DB(monoPower/max(originalPower,1e-14))
  # Per-active-frame energy loss exposes consonant/syllable attenuation rather than duration/pause artifacts.
  frameLoss=[DB(E['phone'][i]/max(E['ref'][i],1e-14)) for i in active]
  peaks={k:20*math.log10(max(max(abs(x) for x in a),1e-7)) for k,a in raw.items()};gain=.72 if kind=='characters' else .82
  return dict(kind=kind,id=key,file=str(path),sha256=sha,speaker=speaker(kind,key),duration=clean(len(ref)/24000),channels=ch,originalRate=int(metadata['sample_rate']),monoLoss=clean(monoCancel),phoneRetention=clean(phone),narrowRetention=clean(narrow),phoneActiveRMS=clean(DB(mean['phone'])),phoneLossP10=clean(quantile(frameLoss,.1)),phoneLossP90=clean(quantile(frameLoss,.9)),consonantShare=clean(band),bodyShare=clean(body),refPeak=clean(peaks['ref']),phonePeak=clean(peaks['phone']),narrowPeak=clean(peaks['narrow']),maxRuntimePhonePeak=clean(peaks['phone']+20*math.log10(gain)),maxRuntimeNarrowPeak=clean(peaks['narrow']+20*math.log10(gain)))
def stats(rows,field):
 v=[r[field] for r in rows];return dict(n=len(v),min=clean(min(v)),p10=clean(quantile(v,.1)),median=clean(quantile(v,.5)),p90=clean(quantile(v,.9)),max=clean(max(v)))
def main():
 jobs=[]
 for m,kind,base in MANIFESTS:
  for key,rec in manifest(m)['lines'].items():
   assert re.fullmatch(r'[a-z0-9_-]+\.mp3',rec['file'],re.I);assert rec.get('language','ru')=='ru';jobs.append((kind,key,rec,Path(base)/rec['file']))
 assert len(jobs)==595
 with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:rows=list(pool.map(measure,jobs))
 fields=['monoLoss','phoneRetention','narrowRetention','phoneActiveRMS','phoneLossP10','consonantShare','bodyShare','maxRuntimePhonePeak','maxRuntimeNarrowPeak'];groups={}
 for r in rows:print('PHONE_METRIC '+json.dumps(r,separators=(',',':')));groups.setdefault(r['speaker'],[]).append(r)
 for k,v in sorted(groups.items()):print('PHONE_GROUP '+json.dumps(dict(group=k,**{f:stats(v,f) for f in fields}),separators=(',',':')))
 print('PHONE_SUMMARY '+json.dumps(dict(count=len(rows),channels={str(k):sum(r['channels']==k for r in rows) for k in sorted(set(r['channels'] for r in rows))},rates={str(k):sum(r['originalRate']==k for r in rows) for k in sorted(set(r['originalRate'] for r in rows))},monoWorst=stats(rows,'monoLoss'),phoneClipsAboveZero=sum(r['maxRuntimePhonePeak']>0 for r in rows),narrowClipsAboveZero=sum(r['maxRuntimeNarrowPeak']>0 for r in rows),voices={k:{f:stats([r for r in rows if r['kind']==k],f) for f in fields} for k in ['lira','lira-chat','characters']}),separators=(',',':')))
if __name__=='__main__':main()
