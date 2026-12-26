import os,json,subprocess,re,hashlib
from pathlib import Path
import numpy as np,torch,onnxruntime
onnxruntime.disable_telemetry_events()
from transformers import Wav2Vec2ForCTC
from faster_whisper import WhisperModel
W=Path(__file__).resolve().parent;ROOT=W.parent/'stress-audit'
vocab=json.load(open(ROOT/'model/vocab.json'));inv={v:k for k,v in vocab.items()}
m=Wav2Vec2ForCTC.from_pretrained(str(ROOT/'model'),local_files_only=True,trust_remote_code=False,weights_only=True,use_safetensors=False,low_cpu_mem_usage=True).eval()
asr=WhisperModel(str(ROOT/'asr-medium'),device='cpu',compute_type='int8',cpu_threads=2,local_files_only=True)
M=json.loads((W.parent/'root/lira-voice-manifest.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])['lines']
def dec(p):return np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-f','f32le','-ac','1','-ar','16000','-']),dtype='<f4').copy()
def extract_word(label,p,w,time=None):
 y=dec(p)
 if time is None:
  words=[{'word':x.word,'start':x.start,'end':x.end,'prob':x.probability} for s in asr.transcribe(y,language='ru',beam_size=5,temperature=0,condition_on_previous_text=False,word_timestamps=True)[0] for x in s.words]
  match=next(x for x in words if re.sub('[^а-я]','',x['word'].lower())==w)
  time=[match['start'],match['end']]
 start=max(0,time[0]-.25);end=min(len(y)/16000,time[1]+.25)
 x=y[int(start*16000):int(end*16000)];x=(x-x.mean())/np.sqrt(x.var()+1e-7)
 with torch.inference_mode():lp=m(torch.from_numpy(x)[None]).logits[0].float().log_softmax(-1)
 peaks=[];prev=None
 for i,k in enumerate(lp.argmax(-1).tolist()):
  if k!=prev and k!=m.config.pad_token_id:peaks.append([round(start+i*.02,3),inv[k],round(float(lp[i,k]),2)])
  prev=k
 print(label,p,w,time,peaks,flush=True)
 return {'label':label,'file':str(p),'word':w,'word_time':time,'peaks':peaks}
targets=[('lira_chapter_050_choice','hard-stitch','lira_chapter_050_choice:repair:8284e74084','будущее','lira_chapter_180',[4.3,4.84]),('lira_chapter_070','hard-supplemental-stitch','lira_chapter_070:repair:56e0bc9a41','нашла','name_promise_kept',[2.04,2.42])]
out=[]
for cid,group,id,word,source,ss in targets:
 r=next(r for r in json.load(open(W/group/'verified.json')) if r['id']==id);p=Path(r['local']);assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
 s=M[source];sp=W.parent/'root/assets/voice/lira'/s['file'];assert hashlib.sha256(sp.read_bytes()).hexdigest()==s['sha256']
 out.append({'canonicalId':cid,'group':group,'target':extract_word('target',p,word),'source':extract_word('source',sp,word,ss),'source_sha256':s['sha256'],'target_sha256':r['sha256'],'candidate_id':id})
(W/'substitute-word-probes.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
