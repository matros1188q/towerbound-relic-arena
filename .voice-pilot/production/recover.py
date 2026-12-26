#!/usr/bin/env python
import os,sys,time,json,re,resource,zlib,hashlib,subprocess,unicodedata,math,argparse,traceback
from pathlib import Path
parser=argparse.ArgumentParser();parser.add_argument('--threads',type=int,default=6);parser.add_argument('--batch',type=int,default=4);parser.add_argument('--limit',type=int,default=216);parser.add_argument('--bench',action='store_true');parser.add_argument('--retry-rejected',action='store_true');parser.add_argument('--fast-first',action='store_true');parser.add_argument('--ids',nargs='+');parser.add_argument('--welcome-sentence-repair',action='store_true');parser.add_argument('--dtype',choices=['auto','bf16','fp32'],default='auto');parser.add_argument('--seed-offset',type=int,default=0);parser.add_argument('--window',type=int,default=10);args=parser.parse_args()
os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',HF_HUB_DISABLE_TELEMETRY='1',TOKENIZERS_PARALLELISM='false',OMP_NUM_THREADS=str(args.threads),MKL_NUM_THREADS=str(args.threads))
sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from exact_numbers import numeric_words
import torch,numpy as np,soundfile as sf
from qwen_tts import Qwen3TTSModel
from faster_whisper import WhisperModel
from scipy.signal import resample_poly
P=Path('production');OUT=P/'audio';CACHE=P/'cache';QA=P/'qa';OUT.mkdir(exist_ok=True);CACHE.mkdir(exist_ok=True);QA.mkdir(exist_ok=True)
manifest=P/'accepted-manifest.json';rejects=P/'rejected.json';status=P/'status.json';corpus_path=Path('lira-static-v1709.json');rows=json.loads(corpus_path.read_text())
assert len(rows)==216 and len(set(x['id'] for x in rows))==216
assert all(re.fullmatch(r'[A-Za-z0-9_-]+',r['id']) for r in rows)
REF='Тогда мы похожи больше, чем тебе кажется.'
assert hashlib.sha256((P/'Lira-Qwen-Velvet.mp3').read_bytes()).hexdigest()=='1374496e1a4e233ff730b05cdc71cf509a2f75bb363fd104f2c34e445940779b'
assert hashlib.sha256((P/'approved_comparison.mp3').read_bytes()).hexdigest()=='703a740b3d3873229399b66cdc562a13caa5ad31fbe72b50dbeee505e0748b0f'
CUSTOM={'lira_chapter_180': ['Сто восемьдесят этажей.', 'Корона праха показала мне будущее,', 'в котором я освобождаю сестру, но забываю её лицо.', 'Это не пророчество — это предупреждение о цене разрыва печати.', 'Если разрушить её грубой силой, имя вернётся, а память исчезнет.', 'Значит, нам нужно не сломать печать,', 'а изменить то, что она удерживает.'], 'lira_chapter_120': ['Сто двадцатый этаж.', 'Песнь духов', 'складывается в мелодию, которую я напевала в детстве.', 'В ней есть пропущенная нота —', 'место, где должна звучать моя сестра.', 'Духи говорят, что она не спит и не мертва.', 'Она удерживает дверь закрытой,', 'пока кто-то снаружи не произнесёт правильное имя.'], 'lira_bond_235': ['Я больше не хочу, чтобы ты проходил эти этажи ради моего спасения.', 'Ты уже дал мне больше, чем обещал.', 'Если в конце ты выберешь уйти один — я приму это.', 'Но если выберешь остаться…', 'я буду рада идти рядом,', 'уже без долга', 'и цепей.'], 'lira_bond_065_truth': ['Договорились. Никаких красивых полуправд.', 'Хотя иногда мне будет очень хотеться спрятаться за шуткой.']}
first=['route_portal_protect','welcome','lira_welcome_truth','lira_welcome_strength','lira_welcome_together','floor2','floor5','floor10','floor20','lowhp','battle','victory','defeat','event','treasure','elite','boss','deck','combo','level','rest']
rank={k:i for i,k in enumerate(first)}
def priority(r):
 if r['id'] in rank:return (0,rank[r['id']])
 if r['group']=='classStories':return (1,0)
 if r['group']=='chapterLines':return (2,int(re.search(r'_(\d+)',r['id']).group(1)) if re.search(r'_(\d+)',r['id']) else 999)
 return (3,0)
rows=sorted(rows,key=priority);by_id={r['id']:r for r in rows}
def load_json(p,default):return json.loads(p.read_text()) if p.exists() else default
def atomic_json(p,data):
 t=p.with_suffix(p.suffix+'.tmp');t.write_text(json.dumps(data,ensure_ascii=False,indent=2));os.replace(t,p)
M=load_json(manifest,[]);R=load_json(rejects,[]);done={x['id'] for x in M};failed={x['id'] for x in R}
for row in M:assert by_id[row['id']]['text']==row['text'] and hashlib.sha256((P/row['file']).read_bytes()).hexdigest()==row['sha256']
def norm(s):
 s=unicodedata.normalize('NFC',numeric_words(s)).replace('ё','е').replace('\u0301','');return [w[:-4]+'тся' if w.endswith('ться') else w for w in re.findall(r'[а-я]+|[0-9]+',s)]
def match(text,got):
 a,b=norm(text),norm(got)
 # Narrow Russian orthography alias only: unstressed initial о in canonical
 # «одолеешь его» can be spelled by ASR as «адолеешь его». No other substitutions.
 for i in range(len(b)-1):
  if b[i:i+2]==['адолеешь','его'] and ['одолеешь','его'] in [a[j:j+2] for j in range(len(a)-1)]:b[i]='одолеешь'
 return a==b
def asr(audio,sr,beam=5):
 x=resample_poly(np.asarray(audio,np.float32),16000//math.gcd(sr,16000),sr//math.gcd(sr,16000)) if sr!=16000 else audio
 seg,_=asr_model.transcribe(x,language='ru',beam_size=beam,temperature=0,condition_on_previous_text=False,word_timestamps=False);return ' '.join(s.text.strip() for s in seg)
def qa(audio,sr,text):
 got=asr(audio,sr)
 if match(text,got):return got
 got2=asr(audio,sr,10)
 return got2 if match(text,got2) else got

def chunks(text,hard_limit=55):
 ss=re.split(r'(?<=[.!?…])\s+',text.strip());parts=[]
 for s in ss:
  if len(s)<=hard_limit:parts.append(s);continue
  pp=re.split(r'(?<=[,:;])\s+|(?<=—)\s+',s)
  for p in pp:
   if len(p)<=hard_limit:parts.append(p);continue
   words=p.split();cur=''
   for w in words:
    if cur and len(cur)+1+len(w)>hard_limit:parts.append(cur);cur=w
    else:cur=(cur+' '+w).strip()
   if cur:parts.append(cur)
 group=[];cur=''
 for p in parts:
  if not p:continue
  if cur and len(cur)+1+len(p)>55:group.append(cur);cur=p
  else:cur=(cur+' '+p).strip()
 if cur:group.append(cur)
 assert norm(' '.join(group))==norm(text);return group

def subdivision(text):
 ss=[s.strip() for s in re.split(r'(?<=[.!?…,:;])\s+|(?<=—)\s+',text) if s.strip()]
 if len(ss)<2 and len(text)>45:
  words=text.split();mid=len(words)//2;ss=[' '.join(words[:mid]),' '.join(words[mid:])]
 # Keep meaningful 2-word clauses (especially «Одолеешь его»); merge single isolated words.
 result=[]
 for s in ss:
  if result and len(norm(s))<2:result[-1]+=' '+s
  else:result.append(s)
 if len(result)>1 and len(norm(result[0]))<2:result[1]=result[0]+' '+result[1];result=result[1:]
 assert norm(' '.join(result))==norm(text);return result

def key(text):return hashlib.sha256(('qwen-base-0.6B/A-approved/icl/medium-v1\0'+text).encode()).hexdigest()
def cache_load(text):
 p=CACHE/(key(text)+'.wav');q=CACHE/(key(text)+'.json')
 if p.exists() and q.exists():
  row=json.loads(q.read_text());assert row['text']==text and match(text,row['asr']);audio,sr=sf.read(p,dtype='float32');return audio,sr,row
 return None

def cache_save(text,audio,sr,got,attempt,seconds):
 p=CACHE/(key(text)+'.wav');tmp=p.with_suffix('.tmp.wav');sf.write(tmp,audio,sr);os.replace(tmp,p)
 row={'text':text,'asr':got,'attempt':attempt,'seconds':seconds,'duration':len(audio)/sr,'qa':'ASR exact normalized words'};atomic_json(CACHE/(key(text)+'.json'),row);return audio,sr,row

def clean(y,sr):
 y=np.asarray(y,dtype=np.float32).reshape(-1)
 if not np.isfinite(y).all() or len(y)<sr*.16 or np.max(np.abs(y))<.005:raise ValueError('bad waveform')
 peak=float(np.max(np.abs(y)));mask=np.where(np.abs(y)>max(.001,peak*.003))[0]
 if len(mask):y=y[max(0,int(mask[0]-sr*.14)):min(len(y),int(mask[-1]+sr*.14))]
 return y

def guide(text,attempt):
 # Natural first take; a capitalization-only pronunciation hint is a reversible second take.
 # The canonical script and ASR normalization remain exact. Never insert an accent token.
 x=text.replace(' — ', ', ').replace('…', '...') if attempt else text
 if attempt in (1,3):
  words={'заранее':'зарАнее','колокола':'кОлокола','иногда':'иногдА','временной':'врЕменной','хотеться':'хотЕться','долга':'дОлга','духов':'дУхов'}
  def mark(m):
   w=m.group(0);v=words.get(w.lower());return (v[0].upper()+v[1:] if w[0].isupper() else v) if v else w
  x=re.sub(r'[А-ЯЁа-яё]+',mark,x)
 assert norm(x)==norm(text);return x

def generate(texts,attempt=0):
 if not texts:return []
 seed=4199+args.seed_offset+(zlib.crc32(('\0'.join(texts)+':'+str(attempt)).encode())%100003);torch.manual_seed(seed);np.random.seed(seed);t=time.time();cap=min(256,max(72,int(max(map(len,texts))*1.6)+40))
 print('GENERATE',len(texts),'threads',args.threads,'attempt',attempt,'maxchars',max(map(len,texts)),flush=True)
 with torch.inference_mode():wavs,sr=model.generate_voice_clone(text=[guide(t,attempt) for t in texts],language='Russian',voice_clone_prompt=prompt,non_streaming_mode=True,max_new_tokens=cap,temperature=.72 if attempt==0 else .60,top_k=45,top_p=.94,subtalker_temperature=.8,repetition_penalty=1.08)
 elapsed=time.time()-t;print('GENERATED',len(texts),round(elapsed,2),'audio seconds',sum(len(w)/sr for w in wavs),'rss',resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,flush=True)
 out=[]
 for text,y in zip(texts,wavs):
  try:
   y=clean(y,sr);got=qa(y,sr,text)
   pitch=f0(y,sr)
   if match(text,got) and (pitch is not None and 110<=pitch<=205):out.append(cache_save(text,y,sr,got,attempt,elapsed/len(texts)));print('QA PASS',text[:80],'f0',pitch,flush=True)
   else:out.append(None);print('QA FAIL',repr(text),repr(got),'f0',pitch,flush=True);atomic_json(QA/(key(text)+f'-attempt{attempt}.json'),{'expected':text,'asr':got,'attempt':attempt})
  except Exception as e:out.append(None);print('QA ERROR',repr(text),repr(e),flush=True)
 return out

def combine(items,gap=.20):
 sr=items[0][1];assert all(x[1]==sr for x in items);parts=[]
 for i,(y,_,meta) in enumerate(items):
  if i:parts.append(np.zeros(int(sr*gap),np.float32))
  parts.append(y)
 return np.concatenate(parts),sr

def resolve(text,depth=0):
 found=cache_load(text)
 if found:return found
 # Long failed phrases are cheaper/more intelligible when split at existing boundaries
 # than repeated full-length regeneration. Keep one native retry first for short phrases.
 attempts=(1,) if len(text)>70 and depth==0 else (1,2)
 for attempt in attempts:
  r=generate([text],attempt)[0]
  if r:return r
 if depth>=1:return None
 sub=subdivision(text)
 if len(sub)<2:return None
 items=[resolve(x,depth+1) for x in sub]
 if any(x is None for x in items):return None
 y,sr=combine(items);got=' '.join(x[2]['asr'] for x in items)
 return cache_save(text,y,sr,got,3,sum(x[2]['seconds']for x in items)) if match(text,got) else None

def f0(y,s):
 y=np.asarray(y)[::2];s=s/2;n=int(s*.05);h=int(s*.025);lo=int(s/420);hi=int(s/65);ps=[]
 for i in range(0,len(y)-n,h):
  x=y[i:i+n];x=x-x.mean()
  if np.mean(x*x)<.00015:continue
  r=np.correlate(x,x,'full')[n-1:];r=r/r[0];peaks=[j for j in range(lo,hi) if r[j]>=r[j-1] and r[j]>r[j+1] and r[j]>.45]
  if not peaks:continue
  best=max(r[j]for j in peaks);j=next(j for j in peaks if r[j]>=max(.45,best*.85));ps.append(s/j)
 return round(float(np.median(ps)),1) if ps else None

def export(row,items):
 text=row['text'];got=' '.join(x[2]['asr'] for x in items);assert match(text,got)
 # The full decoded MP3 must independently pass. If a tight join confuses ASR,
 # retry a larger natural phrase gap, not omitted dialogue.
 for gap in (.20,.35,.50):
  y,sr=combine(items,gap);tmpwav=OUT/(row['id']+'.tmp.wav');tmp=OUT/(row['id']+'.tmp.mp3');final=OUT/(row['id']+'.mp3');sf.write(tmpwav,y,sr)
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(tmpwav),'-af','highpass=f=60,loudnorm=I=-18:LRA=7:TP=-2.0','-ar','24000','-ac','1','-c:a','libmp3lame','-b:a','64k','-metadata','comment=Synthetic speech; Qwen3-TTS Base from approved designed Lira voice',str(tmp)],check=True)
  raw=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(tmp),'-f','f32le','-ac','1','-ar','16000','-']),dtype='<f4').copy();full=qa(raw,16000,text)
  tmpwav.unlink()
  if not match(text,full):print('FULL QA FAIL',row['id'],repr(full),flush=True);tmp.unlink();continue
  pitch=f0(y,sr)
  if pitch is None or pitch<115 or pitch>198:print('PITCH REVIEW',row['id'],pitch,flush=True);tmp.unlink();return False
  os.replace(tmp,final);duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(final)]).decode().strip())
  r={'id':row['id'],'text':text,'file':str(final.relative_to(P)),'sha256':hashlib.sha256(final.read_bytes()).hexdigest(),'duration':duration,'qa':{'status':'verified','asr':got,'full_mp3_asr':full,'full_mp3_status':'verified_full_mp3','median_f0_hz':pitch,'chunks':[x[2] for x in items],'method':'Offline Whisper medium exact normalized words (explicit spoken floor numerals expanded) per chunk and independent full decoded MP3; narrow адолеешь его → одолеешь его ASR unstressed-vowel alias only where canonical phrase exists, no а далее'}}
  M.append(r);atomic_json(manifest,M);done.add(row['id']);print('ACCEPTED',row['id'],round(duration,2),'pitch',pitch,'count',len(M),flush=True);return True
 return False

def retry_full_row(r,parts):
 # New native take (different seed/attempt, never altered words) and final full ASR.
 for i in range(0,len(parts),args.batch):
  generate(parts[i:i+args.batch],3)
 fresh=[cache_load(x) for x in parts]
 if all(x is not None for x in fresh) and export(r,fresh):return True
 # Natural existing sentence or clause boundaries provide a second join strategy.
 alt=[]
 for t in parts:alt.extend(subdivision(t))
 if alt==parts or norm(' '.join(alt))!=norm(r['text']):return False
 for i in range(0,len(alt),args.batch):
  missing=[x for x in alt[i:i+args.batch] if not cache_load(x)]
  if missing:generate(missing,1)
 fresh=[cache_load(x) or resolve(x) for x in alt]
 return all(x is not None for x in fresh) and export(r,fresh)

def status_write(current=None):atomic_json(status,{'total':len(rows),'accepted':len(M),'rejected':len(R),'remaining':len(rows)-len(M)-len({x['id']for x in R}),'current':current,'time':time.time(),'elapsed':time.time()-START,'rss_kib':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss})
START=time.time();torch.set_num_threads(args.threads);torch.set_num_interop_threads(1)
cpuinfo=Path('/proc/cpuinfo').read_text() if Path('/proc/cpuinfo').exists() else '';native_bf16=bool(re.search(r'\b(?:avx512_bf16|amx_bf16)\b',cpuinfo));dtype=torch.bfloat16 if args.dtype=='bf16' or (args.dtype=='auto' and native_bf16) else torch.float32
print('LOADING BASE',str(dtype),'CPU capability',torch.backends.cpu.get_cpu_capability(),flush=True);model=Qwen3TTSModel.from_pretrained(str(Path('base').resolve()),device_map='cpu',dtype=dtype,attn_implementation='sdpa',local_files_only=True,use_safetensors=True,weights_only=True,trust_remote_code=False,low_cpu_mem_usage=True)
prompt=model.create_voice_clone_prompt(ref_audio=str((P/'Lira-Qwen-Velvet.mp3').resolve()),ref_text=REF,x_vector_only_mode=False)
print('LOADING ASR',flush=True);asr_model=WhisperModel('asr-medium',device='cpu',compute_type='int8',cpu_threads=2,local_files_only=True)
if args.bench:
 texts=[REF,by_id['route_portal_protect']['text'],'Башня жива.','Честный ответ. Серебро не вспомнит тебя после Башни.','Это ужасно портит статистику.','Союз без договора? Редкость. Договорились.']
 # Benchmark same text set with length bucketing at 4/6 threads and batch3/4/6 in one load.
 # Do not keep duplicates if cache already exact; timing only includes native inference.
 for threads,batch in [(6,4),(6,6)]:
  torch.set_num_threads(threads);t=time.time();aud=0;ok=0
  for i in range(0,len(texts),batch):
   x=generate(texts[i:i+batch],0);ok+=sum(z is not None for z in x);aud+=sum(len(z[0])/z[1] for z in x if z)
  print('BENCHMARK',threads,batch,'wall',round(time.time()-t,2),'acceptedaudio',round(aud,2),'ok',ok,'peakrss',resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,flush=True)
 sys.exit(0)
for i,t in enumerate([REF,by_id['route_portal_protect']['text'],'Слышишь, как камень под ногами шевелится? Башня жива.']):
 p=P/'consistency'/f'comparison-{i}.wav'
 if p.exists() and not cache_load(t):
  y,sr=sf.read(p,dtype='float32');g=qa(y,sr,t);pitch=f0(y,sr)
  if match(t,g) and pitch is not None and 110<=pitch<=205:cache_save(t,clean(y,sr),sr,g,0,0)
# Priority welcome is a single important line: use already verified cache, then
# target only missing segments before starting broad windows. No partial audio.
if (not args.ids or 'welcome' in args.ids) and 'welcome' not in done and ('welcome' not in failed or args.retry_rejected):
 r=by_id['welcome'];status_write('welcome priority repair');parts=chunks(r['text']);ready=[];bad=[]
 if args.welcome_sentence_repair:
  parts=[x.strip() for x in re.split(r'(?<=[.!?…])\s+',r['text']) if x.strip()];assert norm(' '.join(parts))==norm(r['text'])
  for i in range(0,len(parts),args.batch):
   missing=[x for x in parts[i:i+args.batch] if not cache_load(x)]
   if missing:generate(missing,0)
 for t in parts:
  a=cache_load(t)
  if not a:
   # first try canonical prompt once under narrow alias, then safe segmentation retries
   a=generate([t],0)[0] or resolve(t)
  if a:ready.append(a)
  else:bad.append(t)
 if not bad and (export(r,ready) or (args.welcome_sentence_repair and retry_full_row(r,parts))):
  R=[x for x in R if x['id']!='welcome'];atomic_json(rejects,R);status_write('welcome accepted')
 else:
  # Do not silently publish if full ASR still differs. Keep for targeted retry.
  rec={'id':'welcome','text':r['text'],'rejected_chunks':bad,'reason':'exact whole decoded MP3 ASR or chunk QA not confirmed; no partial clip'}
  R=[x for x in R if x['id']!='welcome']+[rec];atomic_json(rejects,R);failed.add('welcome');status_write('welcome held')
if args.ids:
 assert len(set(args.ids))==len(args.ids) and set(args.ids)<=set(by_id)
selected=[r for r in rows if r['id'] not in done and (args.retry_rejected or r['id'] not in failed) and (not args.ids or r['id'] in args.ids)][:args.limit]
if args.fast_first:
 # Produce high-priority dialogue first, then short full canonical lines before expensive chapter scripts.
 # Defer uncertain chunks rather than repeatedly retrying one line and blocking independent verified outputs.
 selected.sort(key=lambda r:(0 if r['id'] in rank else 1,rank.get(r['id'],999) if r['id'] in rank else len(r['text'])))
for i in range(0,len(selected),args.window):
 window=selected[i:i+args.window];status_write([r['id'] for r in window]);plans={r['id']:(subdivision(r['text']) if r['id']=='defeat' and args.retry_rejected else CUSTOM.get(r['id'],chunks(r['text']))) for r in window};new=[]
 for ps in plans.values():
  for text in ps:
   if not cache_load(text) and text not in new:new.append(text)
 new.sort(key=len)
 # Publish complete cached rows immediately; no slow retry blocking a good line.
 ready_failed=set()
 def ready():
  for r in window:
   if r['id'] in done or r['id'] in ready_failed:continue
   items=[cache_load(x) for x in plans[r['id']]]
   if all(x is not None for x in items):
    if export(r,items):status_write(r['id'])
    else:ready_failed.add(r['id'])
 ready()
 for k in range(0,len(new),args.batch):
  group=new[k:k+args.batch]
  try:generate(group,0)
  except Exception as e:print('BATCH ERROR',repr(e),flush=True)
  ready()
 if args.fast_first:
  print('FIRST PASS WINDOW',i,'accepted',len(M),'pending',sum(r['id'] not in done for r in window),flush=True)
  status_write('first pass checkpoint')
  continue
 for r in window:
  if r['id'] in done:continue
  result=[];bad=[]
  for text in plans[r['id']]:
   got=cache_load(text) or resolve(text)
   if got:result.append(got)
   else:bad.append(text)
  if bad or ((r['id'] in ready_failed or not export(r,result)) and not retry_full_row(r,plans[r['id']])):
   rec={'id':r['id'],'text':r['text'],'rejected_chunks':bad,'reason':'exact whole decoded MP3 ASR or chunk QA not confirmed; no partial clip'};R=[x for x in R if x['id']!=r['id']]+[rec];atomic_json(rejects,R);failed.add(r['id']);print('REJECTED',r['id'],flush=True)
  else:R=[x for x in R if x['id']!=r['id']];atomic_json(rejects,R)
  status_write(r['id'])
status_write(None);print('BATCH DONE',len(M),len(R),round(time.time()-START,1),flush=True)
