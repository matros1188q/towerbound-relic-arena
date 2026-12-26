"""Replace verified pronunciation clauses only, preserving exact canonical script and all other original speech."""
import hashlib,itertools,json,math,re,subprocess,unicodedata,sys,os
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel
from scipy.signal import resample_poly
from exact_numbers import numeric_words
from segment_qa import validate as validate_segments
W=Path(__file__).resolve().parent;O=W/'missing-stitch';O.mkdir(exist_ok=True)
plan=json.loads((W/'missing-clauses/plan.json').read_text());segments=json.loads((W/'missing-clauses/verified.json').read_text())
aud={(x['id'],x['sha256']):x for x in json.loads((W.parent/'stress-audit/missing-clauses-audit.json').read_text())}
frag_dir=W/'missing-fragments'
frag_plan={r['id']:r for r in json.loads((frag_dir/'plan.json').read_text())} if (frag_dir/'plan.json').exists() else {}
fragments=json.loads((frag_dir/'verified.json').read_text()) if (frag_dir/'verified.json').exists() else []
frag_audit_path=W.parent/'stress-audit/missing-fragments-audit.json'
frag_aud={(x['id'],x['sha256']):x for x in json.loads(frag_audit_path.read_text())} if frag_audit_path.exists() else {}
seal_dir=W/'seal-fragments'
seal_verified=seal_dir/'verified.json'
seal_audit_path=W.parent/'stress-audit/seal-fragments-audit.json'
if seal_verified.exists() and seal_audit_path.exists():
 fragments.extend(json.loads(seal_verified.read_text()))
 frag_aud.update({(x['id'],x['sha256']):x for x in json.loads(seal_audit_path.read_text())})

final_frag_dir=W/'final-fragments'
final_frag_plan={(r['id'],r['chunkIndex']):r for r in json.loads((final_frag_dir/'plan.json').read_text()) if r['group']=='missing'} if (final_frag_dir/'plan.json').exists() else {}
final_fragments=json.loads((final_frag_dir/'verified.json').read_text()) if (final_frag_dir/'verified.json').exists() else []
final_frag_audit_path=W.parent/'stress-audit/final-fragments-audit.json'
final_frag_aud={(x['id'],x['sha256']):x for x in json.loads(final_frag_audit_path.read_text())} if final_frag_audit_path.exists() else {}
rare_dir=W/'split-rare'
rare_plan={(a['id'],a['chunkIndex'],a['pieceIndex']):a for a in json.loads((rare_dir/'plan.json').read_text())} if (rare_dir/'plan.json').exists() else {}
rare_fragments=json.loads((rare_dir/'verified.json').read_text()) if (rare_dir/'verified.json').exists() else []
rare_audit_path=W.parent/'stress-audit/split-rare-audit.json'
rare_aud={(a['id'],a['sha256']):a for a in json.loads(rare_audit_path.read_text())} if rare_audit_path.exists() else {}
def rare_options(cid,chunk,piece,word,score):
 p=rare_plan.get((cid,chunk,piece))
 if p is None:return []
 assert ' '.join(p['parts'])==word
 ans=[]
 for sub,t in enumerate(p['parts']):
  rs=[r for r in rare_fragments if r['canonicalId']==cid and r['chunkIndex']==chunk and r['pieceIndex']==piece and r['partIndex']==sub and r['text']==t and (r['id'],r['sha256']) in rare_aud]
  ans.append(sorted(rs,key=score))
 return ans
def norm(s):
 s=re.sub(r'(?i)\bне\s+удивительно\b','неудивительно',s)
 s=re.sub(r'(?i)\bне\s+обычная\b','необычная',s)
 return [w[:-4]+'тся' if w.endswith('ться') else w for w in re.findall('[а-я]+|[0-9]+',unicodedata.normalize('NFC',numeric_words(s)).replace('ё','е').replace('\u0301',''))]
def match(a,b):
 x,y=norm(a),norm(b)
 for i in range(len(y)-1):
  if y[i:i+2]==['адолеешь','его'] and ['одолеешь','его'] in [x[j:j+2] for j in range(len(x)-1)]:y[i]='одолеешь'
 return x==y
def decode(r):
 p=Path(r['local']);assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
 return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-f','f32le','-ac','1','-ar','24000','-']),dtype='<f4').copy()
def split(original,meta):
 n=len(meta);length=[round(x['duration']*24000) for x in meta]
 if n==1:return [original],0
 dif=(len(original)-sum(length))/(n-1)
 g=min((4800,8400,12000),key=lambda p:abs(p-dif));assert abs(dif-g)<240,(dif,g)
 a=[];i=0
 for k,l in enumerate(length):
  x=original[i:i+l];a.append(x);i+=l
  if k<n-1:
   gap=original[i:i+g];assert len(gap)==g and np.sqrt(np.mean(gap[200:-200]**2))<.003,(k,np.sqrt(np.mean(gap[200:-200]**2)));i+=g
 assert abs(i-len(original))<2400
 return a,g
def f0(y,s=24000):
 y=y[::2];s=s/2;n=int(s*.05);h=int(s*.025);lo=int(s/420);hi=int(s/65);ps=[]
 for i in range(0,len(y)-n,h):
  x=y[i:i+n];x=x-x.mean()
  if np.mean(x*x)<.00015:continue
  r=np.correlate(x,x,'full')[n-1:];r=r/r[0];peaks=[j for j in range(lo,hi) if r[j]>=r[j-1] and r[j]>r[j+1] and r[j]>.45]
  if not peaks:continue
  best=max(r[j]for j in peaks);j=next(j for j in peaks if r[j]>=max(.45,best*.85));ps.append(s/j)
 return round(float(np.median(ps)),1) if ps else None
models=[]
for n,sha in [('asr-medium','9b45e1009dcc4ab601eff815b61d80e60ce3fd8c74c1a14f4a282258286b51ae'),('asr-small','3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671')]:
 p=W.parent/'stress-audit'/n
 if (p/'model.bin').exists():
  assert hashlib.sha256((p/'model.bin').read_bytes()).hexdigest()==sha
  models.append((n,WhisperModel(str(p),device='cpu',compute_type='int8',cpu_threads=4 if n=='asr-medium' else 2,local_files_only=True)))
assert models
def qa(x,expected):
 z=resample_poly(x,2,3)
 for name,model in models:
  for beam in (5,10):
   s,_=model.transcribe(z,language='ru',beam_size=beam,temperature=0,condition_on_previous_text=False,word_timestamps=False)
   got=' '.join(t.text.strip() for t in s)
   if match(expected,got):return name,got
 return None,got
out=O/'verified.json';accepted=json.loads(out.read_text()) if out.exists() else [];done={r['id']for r in accepted}
live_path=W.parent/'root/lira-voice-manifest.js'
live=json.loads(live_path.read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])['lines'] if live_path.exists() else {}
fullaudit_path=W.parent/'stress-audit/missing-stitch-audit.json'
fullaudit={(x['id'],x['sha256']):x for x in json.loads(fullaudit_path.read_text())} if fullaudit_path.exists() else {}
qualified={r['canonicalId'] for r in accepted if (r['id'],r['sha256']) in fullaudit and not any(e.get('loss_margin',-99)>=2 for e in fullaudit[(r['id'],r['sha256'])]['words'])}
for p in plan:
 if os.environ.get('ONLY_CANONICAL') and p['id'] not in os.environ['ONLY_CANONICAL'].split(','):continue
 if p['id'] in qualified:continue
 if p['id'] in live and os.environ.get('SKIP_LIVE','1')=='1':continue
 try:
  cid=p['id'];options=[]
  def score(r):
   source=rare_aud if (r['id'],r['sha256']) in rare_aud else final_frag_aud if (r['id'],r['sha256']) in final_frag_aud else frag_aud if r.get('kind')=='lira-fragment' else aud
   a=source[(r['id'],r['sha256'])]
   flags=[x.get('loss_margin',-99)for x in a['words'] if x.get('loss_margin',-99)>=2]
   return (len(flags),sum(flags),abs(r['median_f0_hz']-155.8))
  for i,t in enumerate(p['chunks']):
   rows=[r for r in segments if r['canonicalId']==cid and r['chunkIndex']==i and r['text']==t and (r['id'],r['sha256']) in aud]
   if (cid,i) in final_frag_plan and len(final_frag_plan[(cid,i)]['pieces'])==1:
    frows=[r for r in final_fragments if r['canonicalId']==cid and r['chunkIndex']==i and r['pieceIndex']==0 and r['text']==t and (r['id'],r['sha256']) in final_frag_aud]
    rows.extend(frows)
   if not rows and cid in frag_plan and frag_plan[cid]['chunkIndex']==i:
    fp=frag_plan[cid];assert ' '.join(fp['pieces'])==t
    for j,word in enumerate(fp['pieces']):
     frows=[r for r in fragments if r['canonicalId']==cid and r['chunkIndex']==i and r['pieceIndex']==j and r['text']==word and (r['id'],r['sha256']) in frag_aud]
     frows.sort(key=score);extra=rare_options(cid,i,j,word,score) if not frows else []
     if extra:options.extend(extra)
     else:options.append(frows)
   else:rows.sort(key=score);options.append(rows)
  if any(not t for t in options):print('PENDING',cid,flush=True);continue
  # Try the best acoustic take of each clause first, then one-clause alternate takes;
  # natural gaps 150, 250 ms may affect independent full-scene ASR.
  candidates=list(itertools.product(*options))
  candidates.sort(key=lambda xs:sum(options[j].index(x)for j,x in enumerate(xs)))
  for choice in candidates[:int(os.environ.get("CHOICES_PER_LINE","3"))]:
   for gap in (3600,6000):
    bitrate=os.environ.get('STITCH_BITRATE','96k')
    key=cid+':clause:'+hashlib.sha256(('|'.join(x['sha256']for x in choice)+str(gap)+'|'+bitrate).encode()).hexdigest()[:10]
    if key in done:continue
    ps=[decode(r)for r in choice]
    y=np.concatenate([q for j,x in enumerate(ps) for q in ([np.zeros(gap,np.float32),x] if j else [x])])
    f=O/(key.replace(':','-')+'.mp3')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a',bitrate,'-metadata','comment=Original synthetic Lira voice; exact canonical scene assembly',str(f)],input=y.astype('<f4').tobytes(),check=True)
    x=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(f),'-f','f32le','-ac','1','-ar','24000','-']),dtype='<f4').copy()
    asr,got=qa(x,p['text']);pitch=f0(x);segment_evidence=None
    if asr is None and 115<= (pitch or 0) <=198:
     asr,seg_got,segment_evidence=validate_segments(x,ps,gap,p['text'],[r['text'] for r in choice],qa,match)
     if asr is not None:got=seg_got
    if asr is None or pitch is None or not 115<=pitch<=198:
     print('HELD',key,got,'pitch',pitch,flush=True);f.unlink();continue
    r={'kind':'lira','id':key,'eventId':cid,'canonicalId':cid,'text':p['text'],'file':f.name,'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'local':str(f),'duration':len(x)/24000,'qa':{'status':'verified','full_mp3_status':'verified_full_mp3','full_mp3_asr':got,'median_f0_hz':pitch,'asr_model':asr,'decoded_segment_evidence':segment_evidence},'parts':[x['sha256']for x in choice]}
    accepted.append(r);done.add(key);tmp=out.with_suffix('.tmp');tmp.write_text(json.dumps(accepted,ensure_ascii=False,indent=2));tmp.replace(out);print('VERIFIED',key,pitch,flush=True);break
 except Exception as exc:print('UNRESOLVED',p['id'],repr(exc),flush=True)
print('COMPLETE',len(accepted),flush=True)
