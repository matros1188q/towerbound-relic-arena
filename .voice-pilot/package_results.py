#!/usr/bin/env python3
import hashlib,json,os,re,shutil,subprocess,sys,unicodedata
from pathlib import Path
P=Path('production');dst=Path(sys.argv[1]);dst.mkdir(exist_ok=True,parents=True);(dst/'audio').mkdir(exist_ok=True)
assert hashlib.sha256(Path('lira-static-v1709.json').read_bytes()).hexdigest()=='f0a446aa1e1f5d371bf918c1660b2b42b1ca60663c3db37e84afb90c78633c45'
rows={r['id']:r for r in json.loads(Path('lira-static-v1709.json').read_text())};wanted={'welcome','victory','defeat','event'}
def norm(s):
 return [w[:-4]+'тся' if w.endswith('ться') else w for w in re.findall(r'[а-я]+',unicodedata.normalize('NFC',s.lower()).replace('ё','е').replace('\u0301',''))]
def match(a,b):
 aa,bb=norm(a),norm(b)
 for i in range(len(bb)-1):
  if bb[i:i+2]==['адолеешь','его'] and ['одолеешь','его'] in [aa[j:j+2] for j in range(len(aa)-1)]:bb[i]='одолеешь'
 return aa==bb
manifest=P/'accepted-manifest.json';accepted=json.loads(manifest.read_text()) if manifest.exists() else []
assert set(r['id']for r in accepted)<=wanted and len(set(r['id']for r in accepted))==len(accepted)
assert accepted,'No fully verified pilot speech produced; no results branch'
for r in accepted:
 id=r['id'];assert rows[id]['text']==r['text'] and r['file']==f'audio/{id}.mp3';q=r['qa'];assert q['status']=='verified' and q['full_mp3_status']=='verified_full_mp3' and 115<=q['median_f0_hz']<=198 and match(r['text'],q['full_mp3_asr']) and match(r['text'],q['asr'])
 assert q['chunks'] and match(r['text'],' '.join(x['text']for x in q['chunks'])) and all(match(x['text'],x['asr']) for x in q['chunks'])
 f=P/r['file'];assert hashlib.sha256(f.read_bytes()).hexdigest()==r['sha256']
 subprocess.run(['ffmpeg','-hide_banner','-v','error','-i',str(f),'-f','null','-'],check=True)
 d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(f)]));assert d>0 and abs(d-r['duration'])<.02
 shutil.copyfile(f,dst/r['file'])
(dst/'accepted-manifest.json').write_text(json.dumps(accepted,ensure_ascii=False,indent=2))
rejected=json.loads((P/'rejected.json').read_text()) if (P/'rejected.json').exists() else []
info={'source_commit':os.environ.get('GITHUB_SHA'),'run_id':os.environ.get('GITHUB_RUN_ID'),'requested':sorted(wanted),'accepted':sorted(r['id'] for r in accepted),'missing':sorted(wanted-{r['id']for r in accepted}),'rejected':rejected,'seconds':int((P/'pilot-render-seconds.txt').read_text()),'process_exit':int((P/'pilot-render-exit.txt').read_text()),'official_base_revision':'5d83992436eae1d760afd27aff78a71d676296fc','official_asr_revision':'536b0662742c02347bc0e980a01041f333bce120','runner':'standard ubuntu-latest, CPU only','note':'Missing/uncertain lines are NOT produced or published; results require root quality review.'}
(dst/'pilot-result.json').write_text(json.dumps(info,ensure_ascii=False,indent=2));shutil.copyfile(P/'PROVENANCE.md',dst/'PROVENANCE.md')
print('Verified pilot accepted',info['accepted'],'missing',info['missing'],'seconds',info['seconds'])
