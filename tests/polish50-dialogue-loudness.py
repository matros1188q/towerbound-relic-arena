#!/usr/bin/env python3
"""Read-only measurements of authorized original speech assets only; no music."""
import array, concurrent.futures, hashlib, json, math, os, re, statistics, subprocess, sys
from pathlib import Path
ROOT=Path.cwd()
MANIFESTS=[('lira-voice-manifest.js','lira','assets/voice/lira'),('lira-chat-voice-manifest.js','lira-chat','assets/voice/lira'),('character-voice-manifest.js','characters','assets/voice/characters')]
DB=lambda a: 10*math.log10(max(a,1e-14))
def quantile(v,p):
    if not v:return None
    a=sorted(v); k=(len(a)-1)*p; i=int(k);return a[i]+(a[min(i+1,len(a)-1)]-a[i])*(k-i)
def clean(x):return None if x is None or not math.isfinite(x) else round(x,3)
def manifest(file):
    t=(ROOT/file).read_text('utf8');return json.loads(t[t.index('Object.freeze(')+14:t.rindex(')')])
def speaker(kind,key):
    if kind=='lira-chat':return 'lira-chat'
    if kind=='lira':return 'lira-chapter' if key.startswith('lira_chapter_') else 'lira-dialogue'
    a=key.split(':');return ':'.join(a[:3]) if a[0]=='hero' else ':'.join(a[:2]) if len(a)>1 and a[0]!='lira' else 'lira-event' if a[0]=='lira' else a[0]
def measure(task):
    kind,key,rec,path=task; source=ROOT/path
    if not source.is_file():raise RuntimeError('missing speech '+str(path))
    sha=hashlib.sha256(source.read_bytes()).hexdigest()
    if sha!=rec['sha256']:raise RuntimeError('speech hash mismatch '+str(path))
    command=['ffmpeg','-hide_banner','-nostats','-loglevel','info','-i',str(source),'-vn','-sn','-dn','-af','ebur128=peak=sample+true:framelog=info','-ar','24000','-ac','1','-f','f32le','pipe:1']
    p=subprocess.run(command,capture_output=True,check=True,timeout=60);log=p.stderr.decode('utf8','replace')
    if 'Summary:' not in log:raise RuntimeError('No EBU R128 summary for '+str(path))
    summary=log.rsplit('Summary:',1)[1]
    def metric(pattern,required=True):
        x=re.search(pattern,summary,re.S|re.I)
        if not x:
            if required:raise RuntimeError('No measurement '+pattern+' '+str(path)+' '+summary[-800:])
            return None
        return float(x[1])
    I=metric(r'Integrated loudness:\s*I:\s*([+-]?[\d.]+)\s*LUFS')
    LRA=metric(r'Loudness range:\s*LRA:\s*([+-]?[\d.]+)\s*LU')
    SP=metric(r'Sample peak:\s*Peak:\s*([+-]?[\d.]+)\s*dBFS')
    TP=metric(r'True peak:\s*Peak:\s*([+-]?[\d.]+)\s*dBFS')
    samples=array.array('f');samples.frombytes(p.stdout)
    if sys.byteorder!='little':samples.byteswap()
    if not samples or any(not math.isfinite(x) for x in samples):raise RuntimeError('Invalid decoded waveform '+str(path))
    dur=len(samples)/24000;win=1200
    powers=[]
    for i in range(0,len(samples),win):
        w=samples[i:i+win]
        if len(w)>=600:powers.append(sum(x*x for x in w)/len(w))
    rms=[DB(x) for x in powers];level=quantile(rms,.8);threshold=max(-50,(level or -70)-30)
    active=[i for i,x in enumerate(rms) if x>=threshold]
    voice=[rms[i] for i in active];energy=[powers[i] for i in active]
    frames=[(float(t),float(m),float(s)) for t,m,s in re.findall(r'\bt:\s*([\d.]+).*?\bM:\s*([+-]?[\d.]+)\s+S:\s*([+-]?[\d.]+)',log)]
    mom=[m for t,m,s in frames if t>=.4 and m>-120];short=[s for t,m,s in frames if t>=3 and s>-120]
    gain=.72 if kind=='characters' else .82;default=20*math.log10(gain*.8);maximum=20*math.log10(gain)
    return dict(kind=kind,id=key,file=str(path),sha256=sha,speaker=speaker(kind,key),chars=len(rec.get('text','')),duration=clean(dur),integrated=clean(I if dur>=.4 and I>-70 else None),lra=clean(LRA if dur>=3 else None),samplePeak=clean(SP),truePeak=clean(TP),momentaryMax=clean(max(mom) if mom else None),shortMax=clean(max(short) if short else None),activeRMS=clean(DB(sum(energy)/len(energy)) if energy else None),activeMedian=clean(quantile(voice,.5)),activeP10=clean(quantile(voice,.1)),activeP90=clean(quantile(voice,.9)),activeSeconds=clean(len(active)*.05),leading=clean(active[0]*.05 if active else dur),trailing=clean(max(0,dur-(active[-1]+1)*.05) if active else dur),silenceRatio=clean(1-len(active)/len(rms) if rms else 1),defaultProjectedLUFS=clean(I+default if dur>=.4 and I>-70 else None),maxProjectedPeak=clean(TP+maximum),defaultProjectedPeak=clean(TP+default))
def stats(rows,field):
    v=[r[field] for r in rows if r[field] is not None];return dict(n=len(v),min=clean(min(v)) if v else None,p10=clean(quantile(v,.1)),median=clean(quantile(v,.5)),p90=clean(quantile(v,.9)),max=clean(max(v)) if v else None)
def main():
    jobs=[];versions={}
    for f,kind,base in MANIFESTS:
        m=manifest(f);versions[kind]=[m['version'],len(m['lines'])]
        for key,rec in m['lines'].items():
            filename=rec['file'];assert re.fullmatch(r'[a-z0-9_-]+\.mp3',filename,re.I),filename
            assert rec.get('language','ru')=='ru',key
            jobs.append((kind,key,rec,Path(base)/filename))
    assert len(jobs)==595,versions
    print('DIALOGUE_MANIFESTS '+json.dumps(versions,ensure_ascii=False),flush=True)
    # Standard public runner: 2 workers so decoder CPU is not overcommitted.
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        rows=list(pool.map(measure,jobs))
    for r in rows:print('VOICE_METRIC '+json.dumps(r,ensure_ascii=False,separators=(',',':')))
    groups={}
    for r in rows:groups.setdefault(r['speaker'],[]).append(r)
    for g,v in sorted(groups.items()):print('VOICE_GROUP '+json.dumps(dict(group=g,**{f:stats(v,f) for f in ['integrated','momentaryMax','shortMax','activeRMS','truePeak','leading','trailing','duration','lra','defaultProjectedLUFS','maxProjectedPeak']}),separators=(',',':')))
    print('VOICE_SUMMARY '+json.dumps(dict(count=len(rows),unique=len(set(r['file'] for r in rows)),sourceClipsAboveZero=sum(r['truePeak']>0 for r in rows),runtimeMaxPeakAboveZero=sum(r['maxProjectedPeak']>0 for r in rows),invalidIntegrated=sum(r['integrated'] is None for r in rows),durationShort=sum(r['duration']<3 for r in rows),voices={k:{f:stats([r for r in rows if r['kind']==k],f) for f in ['integrated','activeRMS','truePeak','leading','trailing','duration','defaultProjectedLUFS','maxProjectedPeak']} for k in versions}),separators=(',',':')))
if __name__=='__main__':main()
