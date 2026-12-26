# Prefer complete exact candidate with minimal acoustic uncertainty, never substitute text.
import hashlib,json,os
from pathlib import Path
W=Path(__file__).parent.resolve();os.chdir(W);O=W/'results'
base=json.load(open(O/'verified.json'));extra=json.load(open(O/'retakes'/'verified.json')) if (O/'retakes'/'verified.json').exists() else []
a=json.load(open(O/'stress-audit.json')) if (O/'stress-audit.json').exists() else []
b=json.load(open(O/'retakes'/'stress-audit.json')) if (O/'retakes'/'stress-audit.json').exists() else []
audit={(r['id'],r['sha256']):r for r in a+b}
d=json.load(open(W/'corpus.json'));expected={r['id']:r for r in d['rows']}
by={}
for r in base+extra:
 k=r.get('canonicalId',r['id'])
 assert r['text']==expected[k]['text'] and r['ref']==expected[k]['ref']
 z=audit.get((r['id'],r['sha256']))
 if z is None:continue
 flags=[(e['word'],e['loss_margin']) for e in z['words'] if e.get('loss_margin',-99)>=2]
 # Prioritize no strong flags, then no weak flags, then minimal total evidence margin, then closest reference pitch.
 target_margin=next((e.get('loss_margin',0) for e in z['words'] if e['word']=='раск+олет'),0) if k=='hero:destroyer:male:selection:greatsword' else 0
 score=(sum(x[1]>=6 for x in flags),len(flags),sum(x[1] for x in flags),target_margin,abs(r['median_f0_hz']-r['reference_f0_hz']))
 by.setdefault(k,[]).append((score,r,flags))
out=[];issues=[]
for k,vs in by.items():
 score,r,flags=min(vs,key=lambda x:x[0])
 if score[0]>0:issues.append((k,'strong-stress-caution',flags));continue
 if flags:issues.append((k,'weak-stress-caution',flags))
 canonical=expected[k]
 out.append({**r,**canonical,'candidateId':r['id'],'candidateSha256':r['sha256'],'caution':flags})
assert len(out)==len(set(r['id'] for r in out))
(O/'selected.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
(O/'issues.json').write_text(json.dumps(issues,ensure_ascii=False,indent=2))
print('SELECTED',len(out),'/56','MISSING',[r['id'] for r in expected.values() if r['id'] not in {a['id'] for a in out}])
print('ISSUES',json.dumps(issues,ensure_ascii=False))
