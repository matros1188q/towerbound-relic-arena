import json,os,math
from pathlib import Path
W=Path(__file__).parent.resolve();os.chdir(W);O=W/'results'/'redesign-picked';r=json.load(open(W/'corpus.json'));roles={('duelist','female'),('elemental','female'),('destroyer','male')};expected={x['id']:x for x in r['rows'] if (x['class'],x['gender']) in roles};assert len(expected)==12
new=json.load(open(O/'verified.json'));a={(x['id'],x['sha256']):x for x in json.load(open(O/'stress-audit.json'))};groups={};
for x in new:
 k=x['canonicalId'];canon=expected[k];assert x['text']==canon['text'];z=a.get((x['id'],x['sha256']));
 if z is None:continue
 flags=[(e['word'],e['loss_margin']) for e in z['words'] if e.get('loss_margin',-99)>=2]
 strong=sum(s[1]>=6 for s in flags)
 if strong:continue
 target=[]
 if k=='hero:destroyer:male:selection:greatsword':target=[e['loss_margin'] for e in z['words'] if e['word'].lower()=='раск+олет' and 'loss_margin' in e]
 score=(len(flags),sum(f[1] for f in flags),sum(target),abs(x['median_f0_hz']-x['reference_f0_hz']))
 groups.setdefault(k,[]).append((score,x,flags,z))
out=[];issues=[]
for k,vs in groups.items():
 _,x,flags,z=min(vs,key=lambda t:t[0]);y={**x,**expected[k],'candidateId':x['id'],'candidateSha256':x['sha256'],'caution':flags,'stressExpected':z['expected_marked'],'ref':x['ref'],'canonicalRef':expected[k]['ref'],'selectedSyntheticReference':x['ref'],'selectedReferenceSha256':x['reference_sha256']};out.append(y)
 if flags:issues.append([k,flags])
(O/'selected.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));print('PICKED SELECTED',len(out),'/12','MISSING',[k for k in expected if k not in {x['id'] for x in out}]);print('FLAGS',json.dumps(issues,ensure_ascii=False))
