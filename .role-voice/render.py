import os,sys,json,hashlib,re,math,zlib,subprocess,unicodedata,time
from pathlib import Path
os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',HF_HUB_DISABLE_TELEMETRY='1',TOKENIZERS_PARALLELISM='false',OMP_NUM_THREADS='4',MKL_NUM_THREADS='4')
import torch,numpy as np,soundfile as sf
from scipy.signal import resample_poly
from qwen_tts import Qwen3TTSModel
from faster_whisper import WhisperModel
from exact_numbers import numeric_words
shard=int(sys.argv[1]); assert 0<=shard<4
root=Path(__file__).resolve().parent
os.chdir(root)
data=json.loads(Path('corpus.json').read_text()); refs=data['refs']; rows=data['rows']
assert len(rows)==len(set(r['id'] for r in rows))==1 and len(refs)==1
assert all(r['ref'] in refs and re.fullmatch(r'[a-z0-9:_-]+',r['id']) for r in rows)
keys=list(refs); selected=keys
output=Path('output'); audio=output/'audio'; audio.mkdir(parents=True,exist_ok=True)
manifest=output/'accepted-manifest.json'; accepted=[]
def commit():
 p=manifest.with_suffix('.tmp');p.write_text(json.dumps(accepted,ensure_ascii=False,indent=2));os.replace(p,manifest)
commit()
def norm(t):
 t=re.sub(r'(?i)\bзаколкостью\b','за колкостью',t)
 t=re.sub(r'(?i)буква\s*[-—]?\s*[«"„]?R[»"“]?(?=\s*[.,;!?])','буква эр',t)
 t=re.sub(r'(?i)буква\s*[-—]?\s*[«"„]?L[»"“]?(?=\s*[.,;!?])','буква эль',t)
 t=re.sub(r'(?i)видишь[?.,!]?\s*[«"„]?L[»"“]?(?=\s+была)','видишь эль',t)
 t=re.sub(r'(?i)«р»','эр',t)
 t=re.sub(r'(?i)«л»','эль',t)
 t=re.sub(r'(?i)«ь»','мягкий знак',t)
 t=re.sub(r'(?i)в\s+полголоса','вполголоса',t)
 t=re.sub(r'(?i)\bне\s+удивительно\b','неудивительно',t)
 t=re.sub(r'(?i)\bне\s+обычная\b','необычная',t)
 return re.findall(r'[а-я]+|[0-9]+',unicodedata.normalize('NFC',numeric_words(t)).replace('ё','е').replace('\u0301',''))
def decode(p,sr):return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-f','f32le','-ac','1','-ar',str(sr),'-']),dtype='<f4').copy()
def f0(y,s):
 y=np.asarray(y)[::2];s=s/2;n=int(s*.06);h=int(s*.03);lo=int(s/420);hi=int(s/50);ps=[]
 for i in range(0,len(y)-n,h):
  x=y[i:i+n];x=x-x.mean()
  if np.mean(x*x)<.00015:continue
  r=np.correlate(x,x,'full')[n-1:];r=r/r[0];peaks=[j for j in range(lo,hi) if r[j]>=r[j-1] and r[j]>r[j+1] and r[j]>.45]
  if not peaks:continue
  best=max(r[j] for j in peaks);j=next(j for j in peaks if r[j]>=max(.45,best*.85));ps.append(s/j)
 return float(np.median(ps)) if ps else None
torch.set_num_threads(4);torch.set_num_interop_threads(1)
dtype=torch.bfloat16 if re.search(r'\b(?:avx512_bf16|amx_bf16)\b',Path('/proc/cpuinfo').read_text()) else torch.float32
model=Qwen3TTSModel.from_pretrained(str(Path('base').resolve()),device_map='cpu',dtype=dtype,attn_implementation='sdpa',local_files_only=True,use_safetensors=True,weights_only=True,trust_remote_code=False,low_cpu_mem_usage=True)
asr=WhisperModel('asr-medium',device='cpu',compute_type='int8',cpu_threads=2,local_files_only=True)
def transcribe(x,beam):
 segments,_=asr.transcribe(x,language='ru',beam_size=beam,temperature=0,condition_on_previous_text=False)
 return ' '.join(s.text.strip() for s in segments)
for ref in selected:
 r=refs[ref]; p=root.parent/'assets/voice/characters'/r['file'];assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
 prompt=model.create_voice_clone_prompt(ref_audio=str(p),ref_text=r['text'],x_vector_only_mode=False)
 pf=f0(decode(p,24000),24000); assert pf and 50<pf<320
 pending=[a for a in rows if a['ref']==ref and a['shard']==shard]
 for attempt in range(4):
  if not pending:break
  print('RENDER',ref,'attempt',attempt,len(pending),'reference F0',round(pf,1),flush=True)
  next_pending=[]
  for i in range(0,len(pending),2):
   group=pending[i:i+2];texts=[a['tts_text'] for a in group]
   seed=16579123+shard*12321+attempt*657+zlib.crc32(ref.encode())%100003+i;torch.manual_seed(seed);np.random.seed(seed)
   try:
    with torch.inference_mode():wavs,sr=model.generate_voice_clone(text=texts,language='Russian',voice_clone_prompt=prompt,non_streaming_mode=True,max_new_tokens=250,temperature=.68 if attempt==0 else .60,top_p=.94,top_k=45,subtalker_temperature=.8,repetition_penalty=1.08)
   except Exception as e:
    print('Generation error',str(e),flush=True);next_pending.extend(group);continue
   for a,y in zip(group,wavs):
    try:
     y=np.asarray(y,dtype=np.float32).reshape(-1);assert np.isfinite(y).all() and len(y)>sr*.3 and np.max(np.abs(y))>.005
     name=a['id'].replace(':','-')+'.mp3';tmpwav=output/'test.wav';tmp=output/'test.mp3';sf.write(tmpwav,y,sr)
     subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(tmpwav),'-af','highpass=f=45,loudnorm=I=-18:LRA=7:TP=-2.0','-ar','24000','-ac','1','-c:a','libmp3lame','-b:a','80k','-metadata','comment=Original synthetic character voice from user-approved synthetic Qwen reference',str(tmp)],check=True)
     dec=decode(tmp,16000);got=transcribe(dec,5)
     if norm(got)!=norm(a['text']):got=transcribe(dec,10)
     pitch=f0(decode(tmp,24000),24000)
     if norm(got)!=norm(a['text']) or not pitch or not 115<=pitch<=198 or not .72*pf<=pitch<=1.30*pf:
      print('HELD',a['id'],repr(got),'pitch',pitch,flush=True);next_pending.append(a);continue
     dur=len(dec)/16000
     assert .5<dur<10
     target=audio/name;os.replace(tmp,target)
     row={**a,'eventId':a['eventId'],'file':'audio/'+name,'language':'ru','sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'reference_sha256':r['sha256'],'duration':round(dur,3),'asr':got,'median_f0_hz':round(pitch,1),'reference_f0_hz':round(pf,1),'qa':'exact decoded Russian speech and reference pitch gate'}
     if r.get('actorName'):row['actorName']=r['actorName']
     accepted.append(row);commit();print('ACCEPTED',a['id'],round(pitch,1),flush=True)
    except Exception as e:
     print('HELD',a['id'],str(e),flush=True);next_pending.append(a)
  pending=next_pending
print('VERIFIED',len(accepted),'of',sum(a['shard']==shard for a in rows),flush=True)
