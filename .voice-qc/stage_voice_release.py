"""Stage exact canonical Lira assets after independent text + acoustic screens.
Writes only requested audio files, manifest, and two version references.
"""
import argparse,hashlib,json,re,shutil,subprocess,unicodedata
from pathlib import Path
from exact_numbers import numeric_words
a=argparse.ArgumentParser();a.add_argument('--current',type=int,required=True);a.add_argument('--next',type=int,required=True);a.add_argument('--sources',nargs='+',required=True);a.add_argument('--audits',nargs='+',required=True);a.add_argument('--replace',nargs='*',default=[]);args=a.parse_args();assert args.next==args.current+1
W=Path(__file__).resolve().parent;root=W.parent/'root'
p=root/'lira-voice-manifest.js';raw=p.read_text();manifest=json.loads(raw.split('Object.freeze(',1)[1].rsplit(');',1)[0])
canon={r['id']:r['text'] for r in json.loads((W.parent/'voice-ci-batch/.voice-pilot/lira-static-v1709.json').read_text())}
def norm(s):
 # ASR sometimes concatenates the same spoken negative particle without a space.
 s=re.sub(r'(?i)\bнебегство\b','не бегство',s)
 # ASR joined spelling 'бесплаты' is the same spoken /бес платы/; never normalize 'бесплатно'.
 s=re.sub(r'(?i)\bбесплаты\b','без платы',s)
 s=re.sub(r'(?i)\bне\s+удивительно\b','неудивительно',s)
 s=re.sub(r'(?i)\bне\s+обычная\b','необычная',s)
 return [w[:-4]+'тся' if w.endswith('ться') else w for w in re.findall('[а-я]+|[0-9]+',unicodedata.normalize('NFC',numeric_words(s)).replace('ё','е').replace('\u0301',''))]
def match(a,b):
 x,y=norm(a),norm(b)
 for i in range(len(y)-1):
  if y[i:i+2]==['адолеешь','его'] and ['одолеешь','его'] in [x[j:j+2] for j in range(len(x)-1)]:y[i]='одолеешь'
 return x==y
audit={}
for f in args.audits:
 for x in json.loads(Path(f).read_text()):audit[(x['id'],x['sha256'])]=x
rows=[]
for f in args.sources:rows+=json.loads(Path(f).read_text())
group={}
for r in rows:
 if r.get('kind')!='lira':continue
 k=r.get('canonicalId',r.get('eventId',r['id']))
 if k not in canon or k in manifest['lines'] and k not in args.replace:continue
 q=audit.get((r['id'],r['sha256']))
 if not q or any(e.get('loss_margin',-99)>=2 for e in q['words']):continue
 if r['text']!=canon[k] or q['text']!=canon[k]:continue
 z=r['qa']
 assert z['status']=='verified' and z['full_mp3_status']=='verified_full_mp3' and match(canon[k],z['full_mp3_asr']) and 115<=z['median_f0_hz']<=198
 if z.get('asr_model')=='independent-decoded-mp3-contiguous-clause-asr':
  evidence=z.get('decoded_segment_evidence')
  assert evidence and evidence[0]['start_sample']==0 and abs(evidence[-1]['end_sample']-round(r['duration']*24000))<=1152
  assert len(evidence)==len(r['parts']) and all(e['model'] in ('asr-medium','asr-small') and match(e['expected'],e['asr']) and e['waveform_correlation']>=.92 and e['end_sample']>e['start_sample'] for e in evidence)
  assert all(b['start_sample']-a['end_sample'] in (3600,6000) for a,b in zip(evidence,evidence[1:]))
  assert match(canon[k],' '.join(e['expected'] for e in evidence)) and match(canon[k],' '.join(e['asr'] for e in evidence))

 if k in manifest['lines'] and manifest['lines'][k]['sha256']==r['sha256']:continue
 group.setdefault(k,[]).append(r)
files=[]
for k,v in sorted(group.items()):
 r=min(v,key=lambda x:abs(x['qa']['median_f0_hz']-155.8));dest=root/'assets/voice/lira'/f'{k}.mp3';src=Path(r['local'])
 assert hashlib.sha256(src.read_bytes()).hexdigest()==r['sha256']
 shutil.copyfile(src,dest)
 manifest['lines'][k]={'text':r['text'],'file':f'{k}.mp3','sha256':r['sha256']}
 files.append({'path':str(dest.relative_to(root)),'sha':subprocess.check_output(['git','hash-object',str(dest)]).decode().strip(),'sha256':r['sha256'],'source':r.get('source','stitch')})
if not files:print('NO new screened lines');exit(0)
old=re.fullmatch(r'lira-qwen-a-v(\d+)',manifest['version']);assert old
manifest['version']='lira-qwen-a-v'+str(int(old.group(1))+1)
p.write_text('/* Original AI-generated speech. Exact text, stable event ID. */\nwindow.TowerboundVoiceManifest=Object.freeze('+json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+');\n')
for name in ['index.html','service-worker.js']:
 p=root/name;s=p.read_text();matches=re.findall(r'lira-voice-manifest\.js\?v=\d+',s);assert len(matches)==1
 s=s.replace(matches[0],f'lira-voice-manifest.js?v={args.next}')
 if name=='service-worker.js':assert f'towerbound-v{args.current}' in s;s=s.replace(f'towerbound-v{args.current}',f'towerbound-v{args.next}')
 p.write_text(s)
for n in ['lira-voice-manifest.js','index.html','service-worker.js']:
 p=root/n;files.append({'path':n,'sha':subprocess.check_output(['git','hash-object',str(p)]).decode().strip(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
(W/f'v{args.next}-files.json').write_text(json.dumps(files,indent=2))
print('LIRA',len(manifest['lines']),'added or revised',len(group),'files',len(files),list(group))
