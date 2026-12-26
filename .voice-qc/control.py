import os,re,json,hashlib
from pathlib import Path
from tiny_voca_ru import Synthesizer,accentuate
root=Path(__file__).resolve().parent
os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1')
s=Synthesizer.from_pretrained(str(root/'control-model'),backend='onnx')
cases=[('Я повесил замок на дверь.','замок','зам+ок','з+амок'),('Высокий замок виден издалека.','замок','з+амок','зам+ок'),('Мука лежит на столе.','мука','мук+а','м+ука'),('Это настоящая мука.','мука','м+ука','мук+а'),('Время стоит дороже денег.','стоит','ст+оит','сто+ит'),('Страж стоит у двери.','стоит','сто+ит','ст+оит'),('Камень лежит на дороге.','дороге','дор+оге','дорог+е'),('Он покинул город.','покинул','пок+инул','покин+ул')]
rows=[];out=root/'controls';out.mkdir(exist_ok=True)
for i,(txt,word,correct,incorrect) in enumerate(cases):
 base=accentuate(txt)
 for typ,v in [('correct',correct),('wrong',incorrect)]:
  marked=re.sub(r'[а-яё+]+',lambda m:v if m.group(0).replace('+','').lower()==word else m.group(0),base,flags=re.I)
  # preserve exact literal stress and ensure variant really present.
  if v not in marked:
   print('UNMARKED',txt,base,marked);continue
  p=out/f'{i}-{typ}.wav';s.save_wav(marked,str(p),voice='F',stress='none')
  rows.append({'kind':'control','id':f'{i}-{typ}','text':txt,'correct_hint':correct,'synth_marked':marked,'local':str(p),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
(root/'controls.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2));print('controls',len(rows))
