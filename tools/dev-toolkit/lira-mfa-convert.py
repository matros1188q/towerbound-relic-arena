from pathlib import Path
import json,re,argparse,hashlib
p=argparse.ArgumentParser();p.add_argument('--align',required=True);p.add_argument('--out',required=True);p.add_argument('--require-all',action='store_true');p.add_argument('--audio-root',default='assets/voice/lira');a=p.parse_args()
m={}
for f in ['lira-voice-manifest.js','lira-chat-voice-manifest.js']:
 s=Path(f).read_text();m.update(json.loads(s[s.index('{'):s.rindex('}')+1])['lines'])
PAT=r'intervals \[\d+\]:\s*xmin = ([\d.]+)\s*xmax = ([\d.]+)\s*text = "([^"]*)"'
def shape(p):
 if not p or p in ('spn','sil','sp','<unk>'):return 'X'
 if p[0] in 'mbp':return 'A'
 if p[0] in 'fv':return 'G'
 if p in ('a','ɐ','æ'):return 'D'
 if p in ('o','ɵ'):return 'E'
 if p in ('u','ʉ','ʊ'):return 'F'
 if p in ('i','ɪ','ɨ'):return 'I'
 if p in ('e','ɛ','ə'):return 'C'
 if p[0] in 'ɫʎl':return 'H'
 return 'B'
results={};evidence={};errors=[]
for grid in sorted(Path(a.align).rglob('*.TextGrid')):
 id=grid.stem
 if id not in m:continue
 s=grid.read_text();parts=s.split('item [2]:');duration=round(float(re.search(r'xmax = ([\d.]+)',s).group(1))*100)
 words=[(float(x),float(y),v) for x,y,v in re.findall(PAT,parts[0])]
 phones=[(float(x),float(y),v) for x,y,v in re.findall(PAT,parts[1])]
 if not phones or any(v in ('spn','<unk>') for x,y,v in phones):errors.append((id,'unknown phone'))
 cues=[]
 for x,y,v in phones:
  t=min(duration-1,round(x*100));sh=shape(v)
  if cues and cues[-1][0]==t:cues[-1]=[t,sh]
  elif not cues or cues[-1][1]!=sh:cues.append([t,sh])
 if cues and cues[0][0]>0:cues.insert(0,[0,'X'])
 if not cues:errors.append((id,'empty cues'));continue
 src=Path(a.audio_root)/m[id]['file'];assert hashlib.sha256(src.read_bytes()).hexdigest()==m[id]['sha256']
 results[id]=[m[id]['sha256'][:12],cues,duration,'mfa-ru-v2']
 evidence[id]={'words':words,'phones':phones,'duration':duration}
out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
for key in '0123456789abcdef':
 data={i:v for i,v in results.items() if v[0][0]==key}
 (out/('visemes-'+key+'.json')).write_text(json.dumps(data,separators=(',',':'))+'\n')
(out/'alignment-evidence.json').write_text(json.dumps(evidence,ensure_ascii=False,separators=(',',':'))+'\n')
(out/'quality.json').write_text(json.dumps({'count':len(results),'errors':errors},ensure_ascii=False)+'\n')
print('count',len(results),'errors',errors)
if a.require_all:assert len(results)==len(m) and not errors
