from pathlib import Path
import numpy as np,subprocess,json,hashlib
W=Path(__file__).resolve().parent
result=[]
for r in json.loads((W/'out/combat-manifest.json').read_text()):
 p=W/'out'/r['file'];assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
 a=np.frombuffer(subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(p),'-f','f32le','-acodec','pcm_f32le','-']),dtype=np.float32).reshape(-1,2)
 proc=subprocess.run(['ffmpeg','-hide_banner','-i',str(p),'-af','loudnorm=I=-20:TP=-3:LRA=14:print_format=json','-f','null','-'],capture_output=True,text=True,check=True)
 log=proc.stderr;d=json.loads(log[log.rfind('{'):log.rfind('}')+1]);seam=float(np.max(np.abs(a[0]-a[-1])))
 sr=32000;dur=len(a)/sr
 rms=float(np.sqrt(np.mean(a*a)));corr=float(np.corrcoef(a.T)[0,1])
 seg=np.sqrt(np.mean(a[:(len(a)//sr)*sr].reshape(-1,sr,2)**2,axis=(1,2)))
 data=dict(id=r['id'],size=p.stat().st_size,decoded_duration=round(dur,5),lufs=float(d['input_i']),true_peak_dbtp=float(d['input_tp']),lra=float(d['input_lra']),seam_step=round(seam,6),peak=float(np.max(np.abs(a))),rms=rms,stereo_correlation=corr,one_second_rms_min=float(seg.min()),one_second_rms_max=float(seg.max()),sha256=r['sha256'])
 assert abs(dur-r['duration'])<.002,(data,r)
 assert 40<dur<65
 assert -24<data['lufs']<-17.5
 assert data['true_peak_dbtp']<-2.5
 assert seam<.018
 assert .2<corr<.99
 assert seg.min()>.008
 result.append(data)
 print(json.dumps(data),flush=True)
assert len({r['sha256'] for r in result})==4
(W/'out/qa.json').write_text(json.dumps(result,indent=2))
