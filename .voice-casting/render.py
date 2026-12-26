#!/usr/bin/env python3
import os,time,json,resource,subprocess,re,argparse,math,hashlib,signal
os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',HF_HUB_DISABLE_TELEMETRY='1',TOKENIZERS_PARALLELISM='false',OMP_NUM_THREADS='4',MKL_NUM_THREADS='4')
import torch,numpy as np,soundfile as sf
from qwen_tts import Qwen3TTSModel
from faster_whisper import WhisperModel
from scipy.signal import resample_poly
from pathlib import Path
P=Path('output');A=P/'audio';Q=P/'qa';A.mkdir(parents=True,exist_ok=True);Q.mkdir(exist_ok=True)
ROLES=json.loads(Path('casting-lines.json').read_text())[int(os.environ['SHARD'])];START=time.monotonic();LIMIT=24*60-80
p=argparse.ArgumentParser();p.add_argument('--threads',type=int,default=4);p.add_argument('--batch',type=int,choices=[2],default=2);p.add_argument('--cap',type=int,default=LIMIT);args=p.parse_args()
# Standard public runner has no assumed native BF16 acceleration.
cpuinfo=Path('/proc/cpuinfo').read_text() if Path('/proc/cpuinfo').exists() else ''
native_bf16=bool(re.search(r'\b(?:avx512_bf16|amx_bf16)\b',cpuinfo))
dtype=torch.bfloat16 if native_bf16 else torch.float32
def memories_kib():
 values={}
 try:
  for line in Path('/proc/meminfo').read_text().splitlines():
   k,v=line.split(':',1);values[k]=int(v.strip().split()[0])
 except (OSError,ValueError,IndexError):pass
 total=values.get('MemTotal',16*1024*1024);available=values.get('MemAvailable',total)
 try:
  m=Path('/sys/fs/cgroup/memory.max').read_text().strip()
  if m.isdecimal():
   total=min(total,int(m)//1024);current=int(Path('/sys/fs/cgroup/memory.current').read_text().strip())//1024;available=min(available,max(0,total-current))
 except (OSError,ValueError):pass
 return total,available
MEM_TOTAL_KIB,_=memories_kib();RSS_CAP_KIB=min(12*1024*1024,int(MEM_TOTAL_KIB*.80))
def resource_ok():
 _,available=memories_kib();peak=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
 ok=peak<=RSS_CAP_KIB and available>=1024*1024
 if not ok:print('RESOURCE_CAP before next batch: peak_rss_kib',peak,'rss_cap_kib',RSS_CAP_KIB,'available_kib',available,flush=True)
 return ok
common=' Native Russian mother-tongue cinematic dialogue, not announcer voice or TTS cadence. One spontaneous spoken thought, emotionally motivated; natural shifts in tempo and melody, connected words, tiny breath where it belongs. Correct Russian stress. Close clean studio dialogue, no music, no effects, no singing, no real-person or existing copyrighted-character imitation.'
def norm(s):return re.findall(r'[а-я]+',s.lower().replace('ё','е').replace('\u0301',''))
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def atomic(path,data):
 tmp=path.with_suffix('.tmp');tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2));os.replace(tmp,path)
def f0(y,s):
 y=np.asarray(y,dtype=np.float32)[::2];s=s/2;n=int(s*.06);h=int(s*.025);lo=int(s/420);hi=int(s/50);ps=[]
 for i in range(0,len(y)-n,h):
  x=y[i:i+n];x=x-x.mean()
  if np.mean(x*x)<.00015:continue
  r=np.correlate(x,x,'full')[n-1:];r=r/r[0];peaks=[j for j in range(lo,hi) if r[j]>=r[j-1] and r[j]>r[j+1] and r[j]>.45]
  if not peaks:continue
  best=max(r[j]for j in peaks);j=next(j for j in peaks if r[j]>=max(.45,best*.85));ps.append(s/j)
 return round(float(np.median(ps)),1) if len(ps)>=4 else None
def clean(y,sr):
 y=np.asarray(y,np.float32).reshape(-1);peak=np.max(np.abs(y));assert np.isfinite(y).all() and peak>.005
 m=np.where(np.abs(y)>max(.001,peak*.003))[0];y=y[max(0,int(m[0]-sr*.14)):min(len(y),int(m[-1]+sr*.14))];assert sr*.4<len(y)<sr*12;return y
def asr(y,sr):
 g=math.gcd(sr,16000);x=resample_poly(y,16000//g,sr//g);seg,_=ASR.transcribe(x,language='ru',beam_size=5,temperature=0,condition_on_previous_text=False);return ' '.join(s.text.strip()for s in seg)
def commit(row,y,sr,attempt,seed,elapsed):
 role=row['id'];line=row['lines'][attempt];meta={'id':role,'role':row['role'],'text':line,'attempt':attempt,'seed':seed,'elapsed':elapsed,'pitch_gate':row['gate'],'style':row['style'] if attempt%2==0 else row['alternate']}
 try:
  y=clean(y,sr);got=asr(y,sr);pitch=f0(y,sr);meta.update(raw_asr=got,raw_pitch=pitch)
  if norm(got)!=norm(line) or pitch is None or not(row['gate'][0]<=pitch<=row['gate'][1]):raise ValueError('raw ASR or mature pitch gate')
  wav=Q/(role+'.wav');mp3=Q/(role+'.mp3');sf.write(wav,y,sr)
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-ac','1','-ar','24000','-af','loudnorm=I=-18:LRA=7:TP=-2','-b:a','96k',str(mp3)],check=True);wav.unlink()
  data=subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(mp3),'-f','f32le','-ac','1','-ar','16000','-']);decoded=np.frombuffer(data,dtype=np.float32);got2=asr(decoded,16000);pitch2=f0(decoded,16000);duration=len(decoded)/16000;meta.update(asr=got2,pitch=pitch2,duration=duration)
  if norm(got2)!=norm(line) or pitch2 is None or not(row['gate'][0]<=pitch2<=row['gate'][1]) or not(.4<duration<12):raise ValueError('decoded MP3 fails exact ASR / pitch / duration')
  final=A/(role+'.mp3');os.replace(mp3,final);meta.update(file=final.name,sha256=digest(final),qa='exact decoded Russian ASR and measured pitch gate; human timbre approval still required')
  accepted[role]=meta;atomic(P/'accepted-manifest.json',accepted);atomic(Q/(role+f'-{attempt}.json'),dict(meta,result='pass'));print('QA PASS',json.dumps(meta,ensure_ascii=False),flush=True);return True
 except Exception as e:
  meta.update(error=str(e),result='fail');atomic(Q/(role+f'-{attempt}.json'),meta);print('QA FAIL',json.dumps(meta,ensure_ascii=False),flush=True)
  for ext in ['.wav','.mp3']:(Q/(role+ext)).unlink(missing_ok=True)
  return False
if __name__=='__main__':
 accepted={};atomic(P/'accepted-manifest.json',accepted)
 torch.set_num_threads(args.threads);torch.set_num_interop_threads(1)
 print('LOAD VoiceDesign official local model BF16',flush=True)
 print('LOADING DESIGN',str(dtype),'CPU capability',torch.backends.cpu.get_cpu_capability(),flush=True)
 model=Qwen3TTSModel.from_pretrained(str(Path('design').resolve()),device_map='cpu',dtype=dtype,attn_implementation='sdpa',local_files_only=True,use_safetensors=True,weights_only=True,trust_remote_code=False,low_cpu_mem_usage=True)
 ASR=WhisperModel('asr-small',device='cpu',compute_type='int8',cpu_threads=2,local_files_only=True)
 for attempt in range(4):
  todo=[r for r in ROLES if r['id'] not in accepted]
  if not todo:break
  for j in range(0,len(todo),args.batch):
   if time.monotonic()-START>args.cap-45 or not resource_ok():break
   batch=todo[j:j+args.batch];seed=53682+attempt*787+j*17;torch.manual_seed(seed);np.random.seed(seed);t=time.monotonic()
   print('GENERATE', [r['id'] for r in batch],attempt,flush=True)
   texts=[r['lines'][attempt] for r in batch];ins=[(r['style'] if attempt%2==0 else r['alternate'])+common for r in batch]
   with torch.inference_mode():wavs,sr=model.generate_voice_design(text=texts,instruct=ins,language=['Russian']*len(batch),non_streaming_mode=True,max_new_tokens=96,temperature=.80 if attempt==0 else .72,top_k=45,top_p=.94,subtalker_temperature=.8,repetition_penalty=1.08)
   elapsed=round(time.monotonic()-t,2);print('BENCHMARK',str(dtype),'threads',args.threads,'batch',len(batch),'wall_seconds',elapsed,'audio_seconds',round(sum(len(x)/sr for x in wavs),2),'peak_rss_kib',resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,'rss_cap_kib',RSS_CAP_KIB,flush=True)
   # Preserve all previously accepted clips; do not begin further heavy QA under memory pressure.
   if not resource_ok():
    del wavs;break
   for row,y in zip(batch,wavs):commit(row,y,sr,attempt,seed,elapsed)
   del wavs
  if time.monotonic()-START>args.cap-45 or not resource_ok():break
 print('DONE unresolved',[r['id'] for r in ROLES if r['id'] not in accepted],flush=True)
