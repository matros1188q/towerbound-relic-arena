import json,os,math
from pathlib import Path
W=Path(__file__).parent.resolve();os.chdir(W);O=W/'results'/'bishop-stress';r=json.load(open(W/'corpus.json'));expected={x['id']:x for x in r['rows'] if x['class']=='bishop'}
new=json.load(open(O/'verified.json'));a={(x['id'],x['sha256']):x for x in json.load(open(O/'stress-audit.json'))};m={(x['id'],x['sha256']):x for x in json.load(open(O/'alignment.json'))};group={}
keys={'скв+ерне','дар+ует','исцел+ю','расст+упится','мол+итва','сильн+ее','люб+ой','подним+айся','мо+им','мо+ей','пут+и','м+еста','теб+е','н+овые','с+илы','р+аны','тво+и'}
for x in new:
 k=x['canonicalId'];canon=expected[k];assert x['text']==canon['text'] and x['ref'].split(':shard-')[0].split(':plain-')[0]==canon['ref']
 z=a.get((x['id'],x['sha256']));alignment=m.get((x['id'],x['sha256']));
 if z is None or alignment is None:continue
 flags=[(e['word'],e['loss_margin']) for e in z['words'] if e.get('loss_margin',-99)>=2]
 strong=sum(s[1]>=6 for s in flags)
 if strong:continue
 target=[e['loss_margin'] for e in z['words'] if e['word'].lower() in keys and 'loss_margin' in e]
 # Secondary acoustic evidence: a stressed vowel often has a longer/salient center, though vowel identity controls durations too.
 # Only a minor tiebreaker; never infer definitive stress from vowel duration alone.
 salience=[]
 for w in alignment['words']:
  sv=[v for v in w['vowels'] if v['expected_stressed']];uv=[v for v in w['vowels'] if not v['expected_stressed']]
  if len(sv)!=1 or not uv:continue
  q=sv[0];salience.append(max(-1,min(1,math.log(max(1,q['duration_ms'])/max(1,sum(v['duration_ms'] for v in uv)/len(uv))))))
 score=(len(flags),sum(f[1] for f in flags),sum(max(-15,v) for v in target),-sum(salience),abs(x['median_f0_hz']-x['reference_f0_hz']))
 group.setdefault(k,[]).append((score,x,flags,z,alignment))
out=[];issues=[]
for k,vs in group.items():
 _,x,flags,z,m=min(vs,key=lambda t:t[0]);out.append({**x,**expected[k],'candidateId':x['id'],'candidateSha256':x['sha256'],'caution':flags,'stressExpected':z['expected_marked'],'acousticEvidence':m['words']})
 if flags:issues.append([k,flags])
(O/'selected.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));print('BISHOP SELECTED',len(out),'/8','MISSING',[k for k in expected if k not in {x['id'] for x in out}]);print('FLAGS',json.dumps(issues,ensure_ascii=False))
