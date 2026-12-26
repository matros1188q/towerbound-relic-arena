import os,json,subprocess,re
from pathlib import Path
import torch,numpy as np,onnxruntime
onnxruntime.disable_telemetry_events()
from transformers import Wav2Vec2ForCTC
from tiny_voca_ru.frontend.tokenize import phonemize
from tiny_voca_ru.frontend.symbols import PHONE_SET
W=Path(__file__).resolve().parent;ROOT=W.parent/'stress-audit'
vocab=json.loads((ROOT/'model/vocab.json').read_text());inv={v:k for k,v in vocab.items()}
m=Wav2Vec2ForCTC.from_pretrained(str(ROOT/'model'),local_files_only=True,trust_remote_code=False,weights_only=True,use_safetensors=False,low_cpu_mem_usage=True).eval()
p=W.parent/'root/assets/voice/lira/name_promise_kept.mp3'
y=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(p),'-f','f32le','-ac','1','-ar','16000','-']),dtype='<f4').copy()[int(2.85*16000):int(4.95*16000)]
y=(y-y.mean())/np.sqrt(y.var()+1e-7)
with torch.inference_mode():lp=m(torch.from_numpy(y)[None]).logits[0].float().log_softmax(-1)
print('blank',m.config.pad_token_id)
prev=None
for i,k in enumerate(lp.argmax(-1).tolist()):
 if k!=prev and k!=m.config.pad_token_id:print(round(2.85+i*.02,3),inv[k],round(float(lp[i,k]),2))
 prev=k
print('expected:',phonemize('им+ени в ст+арых печ+атях б+ашни',stressed=True).symbols)
