"""Recover exact contextual speech, crop only canonical target phrase, and independently verify decoded MP3."""
import concurrent.futures,hashlib,json,re,subprocess,unicodedata,os
from pathlib import Path
import numpy as np
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from exact_numbers import numeric_words
W=Path(__file__).resolve().parent;O=W/'context-rare';O.mkdir(exist_ok=True)
REPO='matros1188q/towerbound-relic-arena';SOURCE='28ec51cb65d15cd2c54ba4c72debe15e8bfd6b5a';REF='1374496e1a4e233ff730b05cdc71cf509a2f75bb363fd104f2c34e445940779b'
def dl(ref,file,out,missing=False):
 out.parent.mkdir(exist_ok=True,parents=True);t=out.with_suffix(out.suffix+'.tmp')
 p=subprocess.run(['curl','-fsSL','--retry','2','--max-time','60',f'https://raw.githubusercontent.com/{REPO}/{ref}/{file}','-o',str(t)],capture_output=True)
 if p.returncode:
  if missing and b'404' in p.stderr:return False
  raise RuntimeError(p.stderr.decode())
 t.replace(out);return True
def norm(t):return re.findall(r'[а-я]+|[0-9]+',unicodedata.normalize('NFC',numeric_words(t)).replace('ё','е').replace('\u0301',''))
def decode(p,sr=24000):return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-f','f32le','-ac','1','-ar',str(sr),'-']),dtype='<f4').copy()
def f0(y,s=24000):
 y=y[::2];s=s/2;n=int(s*.05);h=int(s*.025);lo=int(s/420);hi=int(s/65);ps=[]
 for i in range(0,len(y)-n,h):
  x=y[i:i+n];x=x-x.mean()
  if np.mean(x*x)<.00015:continue
  r=np.correlate(x,x,'full')[n-1:];r=r/r[0];peaks=[j for j in range(lo,hi) if r[j]>=r[j-1] and r[j]>r[j+1] and r[j]>.45]
  if not peaks:continue
  best=max(r[j]for j in peaks);j=next(j for j in peaks if r[j]>=max(.45,best*.85));ps.append(s/j)
 return round(float(np.median(ps)),1) if ps else None
dl(SOURCE,'.role-voice/corpus.json',O/'corpus.json')
index={r['id']:r for r in json.load(open(O/'corpus.json'))['rows']};assert len(index)==8
plan=json.load(open(W/'split-rare/plan.json'));target=next(x for x in plan if x['id']=='lira_chapter_080')['parts'][1];assert target=='в печатях.'
def gather(i):
 branch=f'voice/lira-context-rare-results-20261226-{i}';d=O/str(i)
 if not dl(branch,'result.json',d/'result.json',True):return []
 info=json.load(open(d/'result.json'));assert info['source_commit']==SOURCE and info['shard']==str(i)
 dl(branch,'accepted-manifest.json',d/'accepted-manifest.json');rows=json.load(open(d/'accepted-manifest.json'));assert len(rows)==info['accepted']
 result=[]
 for r in rows:
  x=index[r['id']];assert all(r.get(k)==v for k,v in x.items()) and r['reference_sha256']==REF and norm(r['asr'])==norm(r['text'])
  p=d/(r['id']+'.mp3')
  if not p.exists() or hashlib.sha256(p.read_bytes()).hexdigest()!=r['sha256']:dl(branch,r['file'],p)
  assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
  result.append({**r,'local':str(p),'branch':branch})
 print('SOURCE',i,len(result),'/',info['expected'],'run',info['run_id'],flush=True)
 return result
with concurrent.futures.ThreadPoolExecutor(4) as pool:rows=sum(pool.map(gather,range(4)),[])
models=[]
for n,sha in [('asr-medium','9b45e1009dcc4ab601eff815b61d80e60ce3fd8c74c1a14f4a282258286b51ae'),('asr-small','3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671')]:
 p=W.parent/'stress-audit'/n
 if (p/'model.bin').exists():
  assert hashlib.sha256((p/'model.bin').read_bytes()).hexdigest()==sha
  models.append((n,WhisperModel(str(p),device='cpu',compute_type='int8',cpu_threads=4 if n=='asr-medium' else 2,local_files_only=True)))
accepted=[]
for r in rows:
 y=decode(r['local']);z=resample_poly(y,2,3);matched=False
 for name,model in models:
  words=[w for s in model.transcribe(z,language='ru',beam_size=5,temperature=0,condition_on_previous_text=False,word_timestamps=True)[0] for w in s.words]
  if norm(' '.join(w.word for w in words))!=norm(r['text']):continue
  for i in range(len(words)-1):
   if norm(words[i].word+' '+words[i+1].word)!=norm(target):continue
   start=max(0,words[i].start-.07,words[i-1].end-.02 if i else 0)
   stop=min(len(y)/24000,words[i+1].end+.10,words[i+2].start+.015 if i+2<len(words) else len(y)/24000)
   a=int(start*24000);b=int(stop*24000)
   x=y[a:b].copy();fade=min(len(x)//10,round(.008*24000));x[:fade]*=np.linspace(0,1,fade);x[-fade:]*=np.linspace(1,0,fade)
   p=O/(r['id']+'-crop.mp3')
   subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','112k',str(p)],input=x.astype('<f4').tobytes(),check=True)
   q=decode(p);pitch=f0(q);qa=None
   for mod,md in models:
    for beam in (5,10):
     got=' '.join(s.text.strip() for s in md.transcribe(resample_poly(q,2,3),language='ru',beam_size=beam,temperature=0,condition_on_previous_text=False)[0])
     if norm(got)==norm(target):qa=(mod,got);break
    if qa:break
   if qa and pitch and 115<=pitch<=198:
    accepted.append({**r,'id':r['id']+'-crop','kind':'lira-rare-fragment','text':target,'asr':qa[1],'median_f0_hz':pitch,'duration':len(q)/24000,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'local':str(p),'source_context_text':r['text'],'source_context_sha256':r['sha256'],'crop_start_sample':a,'crop_end_sample':b,'crop_asr_model':qa[0]});matched=True;print('VERIFIED',r['id'],qa,pitch,flush=True);break
   print('HELD CROP',r['id'],repr(got),pitch,flush=True);p.unlink()
  if matched:break
out=O/'verified.json';out.write_text(json.dumps(accepted,ensure_ascii=False,indent=2))
p=W/'split-rare/verified.json';old={r['id']:r for r in json.load(open(p))};old.update({r['id']:r for r in accepted});p.write_text(json.dumps(list(old.values()),ensure_ascii=False,indent=2))
print('VERIFIED',len(accepted),'of',len(rows))
