"""Screen phonetic stress variants against a decoded waveform, not a proof of pronunciation.
Comparisons use same-length full-utterance CTC sequences to limit length bias.
Unknown/identical IPA alternatives remain unresolved rather than "passed".
"""
import argparse,json,hashlib,os,re,subprocess,time
from pathlib import Path
import numpy as np
import torch
from transformers import Wav2Vec2ForCTC
from tiny_voca_ru import accentuate
from tiny_voca_ru.frontend.stress import FullStress
from tiny_voca_ru.frontend.tokenize import phonemize
from tiny_voca_ru.frontend.symbols import PHONE_SET
# Label map from tiny-voca-ru 0.2.3 train/align.py (Apache-2.0), egnch/yilbegan.
ALIGNER_LABEL_FALLBACK={"<unk>":"<unk>","a":"ɑ","ɐ":"a","ə":"ʌ","ɨ":"y","l":"ɭ","lʲ":"ɭʲ","ʂ":"ʃ","ʐ":"ʒ","tɕ":"tʃʲ","zʲ":"z","fʲ":"f","xʲ":"x","ɡʲ":"ɡ"}
ROOT=Path(__file__).resolve().parent.parent/'stress-audit'
os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',TOKENIZERS_PARALLELISM='false')
parser=argparse.ArgumentParser();parser.add_argument('--limit',type=int,default=0);parser.add_argument('--source',default=str(ROOT.parent/'voice-release/verified.json'));parser.add_argument('--output',default=str(ROOT/'audit.json'));args=parser.parse_args()
VOWELS='аеёиоуыэюя'
WORD=re.compile(r'[А-ЯЁа-яё+]+')
MANUAL={'лира':'л+ира','мирель':'мир+ель','элиан':'эли+ан','аурея':'аур+ея','ассасин':'ассас+ин','бишоп':'б+ишоп','шевелится':'шев+елится','стихии':'стих+ии','стихий':'стих+ий','одолеешь':'одол+еешь','поняла':'понял+а'}
CONTEXT=json.loads((ROOT/'context-overrides.json').read_text()) if (ROOT/'context-overrides.json').exists() else {}
# Accusative plural 'горы' after 'подниму' has stress го́ры, not genitive singular горы́.
CONTEXT.setdefault('hero:elemental:female:selection:earth',{})['горы']='г+оры'
CONTEXT.setdefault('hero:bishop:male:selection:exorcism',{})['скверне']='скв+ерне' # Standard stress скве́рна / скве́рне.
vocab=json.loads((ROOT/'model/vocab.json').read_text())
assert hashlib.sha256((ROOT/'model/pytorch_model.bin').read_bytes()).hexdigest()=='3173bde9e9ce490fa0f989e413c42f25bc1820c020adc1e6b9b87025b3cfcc5e'
assert hashlib.sha256((ROOT/'model/omograph.onnx').read_bytes()).hexdigest()=='420bb1c83a5c3b5de01692fc7f73be333c6ffb181c30fe32b42294ebaa205b7d'
torch.set_num_threads(2);torch.set_num_interop_threads(1)
provider=FullStress(model_path=str(ROOT/'model/omograph.onnx'),local_files_only=True)
model=Wav2Vec2ForCTC.from_pretrained(str(ROOT/'model'),local_files_only=True,trust_remote_code=False,weights_only=True,use_safetensors=False,low_cpu_mem_usage=True).eval()
blank=model.config.pad_token_id
def phones(s):
 q=phonemize(s,stressed=True);return tuple(vocab[ALIGNER_LABEL_FALLBACK.get(p,p)] for p in q.symbols if p in PHONE_SET)
def norm(s):return re.findall(r'[а-я]+',s.lower().replace('ё','е').replace('+',''))
def expected(t,id=None):
 x=accentuate(t,stress=provider)
 def mark(m):
  w=m.group(0);bare=w.replace('+','').lower();s=CONTEXT.get(id,{}).get(bare,MANUAL.get(bare))
  if s is None:return w
  return s[0].upper()+s[1:] if w[0].isupper() else s
 x=WORD.sub(mark,x)
 # Context-specific pronoun here means "you yourself", not "to the very ...".
 x=re.sub(r'(?i)(теб\+?е\s+)с\+?ам\+?ом\+?у',lambda m:m.group(1)+'самом+у',x)
 assert norm(t)==norm(x),(t,x)
 return x
def logits(path):
 y=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(path),'-f','f32le','-ac','1','-ar','16000','-']),dtype='<f4').copy()
 y=(y-y.mean())/np.sqrt(y.var()+1e-7)
 with torch.inference_mode():return model(torch.from_numpy(y)[None]).logits[0].float().log_softmax(-1)
def losses(lp,seqs):
 out=[]
 for i in range(0,len(seqs),12):
  g=seqs[i:i+12];lens=torch.tensor([len(s) for s in g],dtype=torch.long)
  targets=torch.tensor([n for s in g for n in s],dtype=torch.long)
  with torch.inference_mode():
   loss=torch.nn.functional.ctc_loss(lp[:,None,:].expand(-1,len(g),-1).contiguous(),targets,torch.full((len(g),),len(lp),dtype=torch.long),lens,blank=blank,reduction='none',zero_infinity=False)
  out+=loss.tolist()
 return out
def analyze(r):
 s=expected(r['text'],r.get('canonicalId',r.get('eventId',r['id'])));a=phones(s);variants=[a];data=[]
 for m in WORD.finditer(s):
  w=m.group(0);bare=w.replace('+','');positions=[i for i,c in enumerate(bare) if c.lower() in VOWELS]
  if len(positions)<2 or 'ё' in bare.lower() or w.count('+')!=1:continue
  p=w.index('+')
  if p not in positions:continue
  alts=[]
  for j in positions:
   if j==p:continue
   alt=bare[:j]+'+'+bare[j:];t=s[:m.start()]+alt+s[m.end():];ids=phones(t)
   if len(ids)!=len(a) or ids==a:continue
   if ids not in variants:variants.append(ids)
   alts.append((alt,variants.index(ids)))
  data.append((w,alts))
 lp=logits(r['local']);scores=losses(lp,variants)
 ev=[]
 for w,v in data:
  if not v:ev.append({'word':w,'evidence':'indistinguishable'});continue
  alt,i=min(v,key=lambda item:scores[item[1]])
  margin=scores[0]-scores[i]
  ev.append({'word':w,'alternative':alt,'loss_margin':round(margin,2),'evidence':'suspect' if margin>=6 else 'supports_expected' if margin<=-6 else 'uncertain'})
 return {'kind':r['kind'],'id':r['id'],'text':r['text'],'expected_marked':s,'sha256':r['sha256'],'suspect':[e for e in ev if e['evidence']=='suspect'],'supports':sum(e['evidence']=='supports_expected' for e in ev),'uncertain':sum(e['evidence'] in ('uncertain','indistinguishable') for e in ev),'words':ev}

# CTC Viterbi forced alignment and raw segment acoustic metrics, a secondary stress check.
VOWEL_PHONES=set(['a','ɑ','ɐ','ə','ʌ','ɨ','o','u','i','e','ɛ','y'])
KEYS={'скверне','дарует','исцелю','расступится','молитва','сильнее','любой','поднимайся','слабых','сильными','моим','моей','пути','места','тебе','новые','силы','раны','твои','бойся','вместе','станем','нашем','меня','ведёт','пойдём'}
def raw_phones(t):return [p for p in phonemize(t,stressed=True).symbols if p in PHONE_SET]
def align(lp,target):
 v=lp.numpy();n=len(target);s=np.full(2*n+1,blank,dtype=int);s[1::2]=target;m=len(s);T=len(v);back=np.zeros((T,m),dtype=int);prev=np.full(m,-np.inf);prev[0]=0
 for t in range(T):
  a=prev;b=np.r_[-np.inf,prev[:-1]];c=np.r_[-np.inf,-np.inf,prev[:-2]];mask=(s==blank)|np.r_[True,True,s[2:]==s[:-2]];c[mask]=-np.inf
  z=np.vstack([a,b,c]);k=np.argmax(z,axis=0);prev=z[k,np.arange(m)]+v[t,s];back[t]=k
 q=m-1 if prev[-1]>=prev[-2] else m-2;path=[]
 for t in range(T-1,-1,-1):path.append(q);q-=back[t,q]
 path=np.array(path[::-1]);return [(np.where(path==2*i+1)[0].min(),np.where(path==2*i+1)[0].max()+1) for i in range(n)]
def features(y,start,end):
 a=y[max(0,round(start*16000)):min(len(y),round(end*16000))];peak=np.sqrt(np.mean(a*a)+1e-10);ps=[]
 for k in range(0,len(a)-640+1,160):
  x=a[k:k+640];x=x-x.mean();ac=np.correlate(x,x,'full')[639:];
  if ac[0]<1e-8:continue
  ac/=ac[0];peaks=[j for j in range(40,300) if ac[j]>=ac[j-1] and ac[j]>ac[j+1] and ac[j]>.45]
  if peaks:
   mx=max(ac[j] for j in peaks);j=next(j for j in peaks if ac[j]>=mx*.85);ps.append(16000/j)
 return {'duration_ms':round((end-start)*1000),'rms_db':round(float(20*np.log10(peak)),1),'median_f0_hz':round(float(np.median(ps)),1) if ps else None}
rows=json.loads(Path(args.source).read_text());out=[]
for r in rows:
 try:
  text=expected(r['text'],r.get('canonicalId',r['id']));raw=raw_phones(text);target=phones(text);lp=logits(r['local']);spans=align(lp,target);y=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',r['local'],'-f','f32le','-ac','1','-ar','16000','-']),dtype='<f4');step=len(y)/16000/len(lp);words=[]
  for w in WORD.finditer(text):
   bare=w.group().replace('+','').lower()
   if bare not in KEYS:continue
   offset=len(raw_phones(text[:w.start()])) if text[:w.start()].strip() else 0;wp=raw_phones(w.group());p=raw[offset:offset+len(wp)];
   if len(p)!=len(wp):continue
   vi=[i for i,x in enumerate(p) if x in VOWEL_PHONES]
   if len(vi)<2:continue
   stress=w.group().index('+') if '+' in w.group() else w.group().index('ё') if 'ё' in w.group() else -1
   ordinal=sum(c.lower() in VOWELS for c in w.group()[:stress]) if stress>=0 else None
   feats=[]
   for idx,i in enumerate(vi):
    a,b=spans[offset+i]; center=(a+b)/2; before=sum(spans[offset+i-1])/2 if offset+i>0 else center-2; after=sum(spans[offset+i+1])/2 if offset+i+1<len(spans) else center+2; af=(before+center)/2; bf=(center+after)/2;feats.append({'phone':p[i],'expected_stressed':idx==ordinal,**features(y,af*step,bf*step)})
   words.append({'word':w.group(),'vowels':feats,'note':'Expected-sequence posterior spike midpoint estimate; approximate vowel neighborhood durations/RMS/F0 evidence, not subjective listening.'})
  out.append({'id':r['id'],'sha256':r['sha256'],'words':words});print('ALIGN',r['id'],len(words),flush=True)
 except Exception as e:print('ALIGN FAIL',r['id'],repr(e),flush=True)
Path(args.output).write_text(json.dumps(out,ensure_ascii=False,indent=2))
