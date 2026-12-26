"""Choose exact revised candidates per requested role, prioritizing stress and pacing.
No fallback to old recordings: missing revised lines stay explicitly missing."""
import json,os,math
from pathlib import Path
W=Path(__file__).parent.resolve();os.chdir(W);O=W/'results'
old=json.load(open(O/'selected.json'));oldby={r['id']:r for r in old};new=json.load(open(O/'acting'/'verified.json'))
audit={(r['id'],r['sha256']):r for r in json.load(open(O/'acting'/'stress-audit.json'))}
m={(r['id'],r['sha256']):r for r in json.load(open(O/'acting'/'prosody.json'))}
d=json.load(open(W/'corpus.json'));expected={r['id']:r for r in d['rows']};roles={('dragonkin','male'),('assassin','male'),('duelist','male'),('duelist','female')}
wanted={k:r for k,r in expected.items() if (r['class'],r['gender']) in roles};assert len(wanted)==16
group={}
for r in new:
 k=r['canonicalId'];canon=wanted[k];assert r['text']==canon['text'] and r['ref']==canon['ref']
 a=audit.get((r['id'],r['sha256']));z=m.get((r['id'],r['sha256']))
 if a is None or z is None:continue
 flags=[(e['word'],e['loss_margin']) for e in a['words'] if e.get('loss_margin',-99)>=2]
 if any(x[1]>=6 for x in flags):continue
 original=oldby[k];oldm=m.get((original['id'],original['sha256']))
 if oldm is None:continue
 ratio=z['duration']/oldm['duration']
 cls=canon['class'];p=z['pause_seconds']
 # Natural pacing favored; reject extremely long unnatural holds if better alternative exists.
 if cls=='assassin':
  prosody=abs(ratio-1.20)+abs(p-.35)*.35+max(0,z['f0_range_semitones']-oldm['f0_range_semitones']-5)*.05
 elif cls=='dragonkin':
  prosody=abs(p-.30)*.4+abs(ratio-1.10)+max(0,oldm['f0_range_semitones']-z['f0_range_semitones'])*.055
 else:
  prosody=abs(ratio-1.05)*.4-max(-2,min(5,z['f0_range_semitones']-oldm['f0_range_semitones']))*.10+max(0,p-.8)*.2
 # Never select a candidate with a stronger caution merely for timing.
 score=(len(flags),sum(x[1] for x in flags),prosody,abs(r['median_f0_hz']-r['reference_f0_hz']))
 group.setdefault(k,[]).append((score,r,flags,z,oldm))
out=[];issues=[];comp=[]
for k,vs in group.items():
 score,r,flags,newm,oldm=min(vs,key=lambda x:x[0]);canon=wanted[k]
 out.append({**r,**canon,'candidateId':r['id'],'candidateSha256':r['sha256'],'caution':flags})
 comp.append({'id':k,'take':r['id'],'old':oldm,'new':newm,'flags':flags})
 if flags:issues.append((k,flags))
(O/'acting'/'selected.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
(O/'acting'/'comparison.json').write_text(json.dumps(comp,ensure_ascii=False,indent=2))
print('SELECTED ACTING',len(out),'/16','MISSING',[k for k in wanted if k not in {r['id'] for r in out}]);print('ISSUES',json.dumps(issues,ensure_ascii=False))
