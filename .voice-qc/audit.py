"""Screen phonetic stress variants against a decoded waveform, not a proof of pronunciation.
Comparisons use same-length full-utterance CTC sequences to limit length bias.
Unknown/identical IPA alternatives remain unresolved rather than "passed".
"""
import argparse,json,hashlib,os,re,subprocess,time
from pathlib import Path
import numpy as np
import torch
import onnxruntime
onnxruntime.disable_telemetry_events()
from transformers import Wav2Vec2ForCTC
from tiny_voca_ru import accentuate
from tiny_voca_ru.frontend.stress import FullStress
from tiny_voca_ru.frontend.tokenize import phonemize
from tiny_voca_ru.frontend.symbols import PHONE_SET
# Label map from tiny-voca-ru 0.2.3 train/align.py (Apache-2.0), egnch/yilbegan.
ALIGNER_LABEL_FALLBACK={"<unk>":"<unk>","a":"ɑ","ɐ":"a","ə":"ʌ","ɨ":"y","l":"ɭ","lʲ":"ɭʲ","ʂ":"ʃ","ʐ":"ʒ","tɕ":"tʃʲ","zʲ":"z","fʲ":"f","xʲ":"x","ɡʲ":"ɡ"}
ROOT=Path(__file__).resolve().parent
os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',TOKENIZERS_PARALLELISM='false')
parser=argparse.ArgumentParser();parser.add_argument('--limit',type=int,default=0);parser.add_argument('--source',default=str(ROOT.parent/'voice-release/verified.json'));parser.add_argument('--output',default=str(ROOT/'audit.json'));args=parser.parse_args()
VOWELS='аеёиоуыэюя'
WORD=re.compile(r'[А-ЯЁа-яё+]+')
MANUAL={'лира':'л+ира','мирель':'мир+ель','элиан':'эли+ан','аурея':'аур+ея','ассасин':'ассас+ин','бишоп':'б+ишоп','шевелится':'шев+елится','стихии':'стих+ии','стихий':'стих+ий','одолеешь':'одол+еешь','поняла':'понял+а'}
CONTEXT=json.loads((ROOT/'context-overrides.json').read_text()) if (ROOT/'context-overrides.json').exists() else {}
vocab=json.loads((ROOT/'model/vocab.json').read_text())
assert hashlib.sha256((ROOT/'model/pytorch_model.bin').read_bytes()).hexdigest()=='3173bde9e9ce490fa0f989e413c42f25bc1820c020adc1e6b9b87025b3cfcc5e'
assert hashlib.sha256((ROOT/'model/omograph.onnx').read_bytes()).hexdigest()=='420bb1c83a5c3b5de01692fc7f73be333c6ffb181c30fe32b42294ebaa205b7d'
torch.set_num_threads(6);torch.set_num_interop_threads(1)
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
 s=expected(r['text'],r.get('canonicalId',r.get('eventId',r['id'])));a=phones(s);variants=[a];data=[];letter_tests=[]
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
 if r.get('requires_letter_acoustic'):
  for m in WORD.finditer(s):
   w=m.group(0);bare=w.replace('+','').lower()
   if bare not in ('эр','эль'):continue
   alt='+ар' if bare=='эр' else '+эл'
   if w[0].isupper():alt=alt.upper()
   ids=phones(s[:m.start()]+alt+s[m.end():])
   if not ids or ids==a or len(ids)!=len(a):
    letter_tests.append((w,alt,None))
   else:
    if ids not in variants:variants.append(ids)
    letter_tests.append((w,alt,variants.index(ids)))
 lp=logits(r['local']);scores=losses(lp,variants)
 letter_ev=[]
 for word,alt,j in letter_tests:
  if j is None:letter_ev.append({'word':word,'alternative':alt,'loss_margin':None,'evidence':'letter-unresolved'})
  else:
   margin=scores[0]-scores[j]
   letter_ev.append({'word':word,'alternative':alt,'loss_margin':round(margin,2),'evidence':'letter-expected-supported' if margin<=-3 else 'letter-unresolved' if margin<3 else 'letter-suspect'})
 wanted=int(r.get('letter_required_count', 2 if r.get('target_id')=='chat-dc8382f4620d1f9e3fbc' else 1 if r.get('target_id')=='chat-c48163c54dcfdceae129' else 0))
 if r.get('requires_letter_acoustic') and len(letter_ev)!=wanted:letter_ev.append({'word':'required letters','evidence':'letter-unresolved','count':len(letter_ev),'expected':wanted})
 ev=[]
 for w,v in data:
  if not v:ev.append({'word':w,'evidence':'indistinguishable'});continue
  alt,i=min(v,key=lambda item:scores[item[1]])
  margin=scores[0]-scores[i]
  ev.append({'word':w,'alternative':alt,'loss_margin':round(margin,2),'evidence':'suspect' if margin>=6 else 'supports_expected' if margin<=-6 else 'uncertain'})
 return {'kind':r['kind'],'id':r['id'],'text':r['text'],'expected_marked':s,'sha256':r['sha256'],'suspect':[e for e in ev if e['evidence']=='suspect']+[e for e in letter_ev if e['evidence']!='letter-expected-supported'],'letter_checks':letter_ev,'supports':sum(e['evidence']=='supports_expected' for e in ev),'uncertain':sum(e['evidence'] in ('uncertain','indistinguishable') for e in ev),'words':ev}
rows=json.loads(Path(args.source).read_text());rows.sort(key=lambda r:(r.get('duration',0),r['id']))
out=Path(args.output);existing=json.loads(out.read_text()) if out.exists() else [];done={(x['kind'],x['id'],x['sha256']) for x in existing}
pending=[r for r in rows if (r['kind'],r['id'],r['sha256']) not in done]
if args.limit:pending=pending[:args.limit]
for r in pending:
 t=time.time()
 try:
  e=analyze(r);existing.append(e);print('AUDIT',r['id'],'suspect',e['suspect'],'support',e['supports'],'uncertain',e['uncertain'],'sec',round(time.time()-t,1),flush=True)
 except Exception as exc:
  print('UNRESOLVED',r['id'],repr(exc),flush=True);continue
 temp=out.with_suffix('.tmp');temp.write_text(json.dumps(existing,ensure_ascii=False,indent=2));temp.replace(out)
