# Playable audio montages by class and gender, plus exact separate source MP3s and time index.
import os,json,subprocess,hashlib,zipfile,math
from pathlib import Path
import numpy as np
W=Path(__file__).parent.resolve();os.chdir(W);O=W/'results';out=W/'delivery';out.mkdir(exist_ok=True)
d=json.load(open('corpus.json'));expected={r['id']:r for r in d['rows']};rows=json.load(open(O/'selected.json' if (O/'selected.json').exists() else O/'verified.json'))
by={r['id']:r for r in rows}
assert all(r['id'] in expected for r in rows)
names={'assassin':'Убийца','bishop':'Епископ','dragonkin':'Драконит','destroyer':'Разрушитель','elemental':'Владыка_стихий','duelist':'Дуэлянт','shaman':'Шаман'}
titles={'assassin':['Общий образ','Кровотечение','Яды','Уничтожение'],'bishop':['Общий образ','Изгнание','Лечение','Усиления'],'dragonkin':['Общий образ','Огненный дракон','Ледяной дракон','Чёрный дракон'],'destroyer':['Общий образ','Кастеты','Двуручный меч','Жезл и щит'],'elemental':['Общий образ','Тьма','Вода','Земля'],'duelist':['Общий образ','Парные мечи','Меч и щит','Шпага'],'shaman':['Общий образ','Сила духов','Тёмные боги','Сила природы']}
index=['# TowerBound: голоса выбора героя','Четыре реплики в каждом файле: общий образ, затем три специализации.']
complete=[];groups=[]
def decode(p):
 return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar','24000','-']),dtype='<f4').copy()
def mark(sec):
 n=round(sec*10);return f'{n//600:02d}:{(n//10)%60:02d}.{n%10}'
for k in names:
 for gender in ['male','female']:
  planned=sorted((r for r in expected.values() if r['class']==k and r['gender']==gender),key=lambda r:r['order'])
  assert len(planned)==4
  if any(r['id'] not in by for r in planned):continue
  current=[by[r['id']] for r in planned]
  name=f"{names[k]}_{'мужской' if gender=='male' else 'женский'}.mp3"
  pieces=[];segments=[];start=0;gap=round(.85*24000)
  for j,r in enumerate(current):
   y=decode(r['local']);d=len(y)/24000
   segments.append({'index':j+1,'start':start/24000,'duration':d,'title':titles[k][j],'text':r['text']})
   pieces.append(y);start+=len(y)
   if j<3:pieces.append(np.zeros(gap,dtype=np.float32));start+=gap
   complete.append(r)
  signal=np.concatenate(pieces).astype('<f4')
  path=out/name
  subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','1','-ar','24000','-i','-','-c:a','libmp3lame','-b:a','96k','-metadata','title='+name[:-4],str(path)],input=signal.tobytes(),check=True)
  meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','json',str(path)]));assert abs(float(meta['format']['duration'])-len(signal)/24000)<.2
  decoded=decode(str(path));assert abs(len(decoded)-len(signal))<=1152
  # The preview has no extra speech or music; each section is derived from exactly the matched original.
  corr=float(np.dot(signal[:len(decoded)],decoded[:len(signal)])/(np.linalg.norm(signal[:len(decoded)])*np.linalg.norm(decoded[:len(signal)])+1e-10));assert corr>.92,(name,corr)
  index.append('\n## '+name[:-4].replace('_',' '))
  index.extend(f"{mark(s['start'])} — {s['title']}: «{s['text']}»" for s in segments)
  groups.append({'class':k,'gender':gender,'file':str(path),'duration':len(decoded)/24000,'segments':segments,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
(out/'Время_реплик.md').write_text('\n\n'.join(index))
(out/'groups.json').write_text(json.dumps(groups,ensure_ascii=False,indent=2))
if len(complete)==56:
 with zipfile.ZipFile(out/'TowerBound_56_реплик.zip','w',zipfile.ZIP_DEFLATED) as z:
  for r in complete:z.write(r['local'],f"{names[r['class']]}/{r['gender']}/{r['order']+1:02d}-{r['branch']}.mp3")
  z.write(out/'Время_реплик.md','Тексты_и_время.md')
  z.write(W/'script.md','Все_реплики.md')
 print('ALL 56 archived')
print('COMPLETE GROUPS',len(groups),'/',14,flush=True)
