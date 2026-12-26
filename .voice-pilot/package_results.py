#!/usr/bin/env python3
import hashlib,json,os,re,shutil,subprocess,sys,unicodedata
from pathlib import Path
from exact_numbers import numeric_words
P=Path('production');dst=Path(sys.argv[1]);shard=sys.argv[2];stage=sys.argv[3];assert re.fullmatch(r's[0-5]',shard) and stage in ('first-pass','retry')
dst.mkdir(exist_ok=True,parents=True);(dst/'audio').mkdir(exist_ok=True)
assert hashlib.sha256(Path('lira-static-v1709.json').read_bytes()).hexdigest()=='f0a446aa1e1f5d371bf918c1660b2b42b1ca60663c3db37e84afb90c78633c45'
assert hashlib.sha256(Path('shards.json').read_bytes()).hexdigest()=='b43766ca6181a6f5040e59f9d7ac5d80abb83936b4cc14c5d03a44be99238287'
rows={r['id']:r for r in json.loads(Path('lira-static-v1709.json').read_text())};plan=json.loads(Path('shards.json').read_text());wanted=set(plan['shards'][shard]['ids']);assert not wanted&set(plan['excluded_accepted'])
def norm(s):
 return [w[:-4]+'тся' if w.endswith('ться') else w for w in re.findall(r'[а-я]+|[0-9]+',unicodedata.normalize('NFC',numeric_words(s)).replace('ё','е').replace('\u0301',''))]
def match(a,b):
 aa,bb=norm(a),norm(b)
 for i in range(len(bb)-1):
  if bb[i:i+2]==['адолеешь','его'] and ['одолеешь','его'] in [aa[j:j+2] for j in range(len(aa)-1)]:bb[i]='одолеешь'
 return aa==bb
manifest=P/'accepted-manifest.json';accepted=json.loads(manifest.read_text()) if manifest.exists() else []
assert set(r['id']for r in accepted)<=wanted and len(set(r['id']for r in accepted))==len(accepted)
for r in accepted:
 id=r['id'];assert rows[id]['text']==r['text'] and r['file']==f'audio/{id}.mp3';q=r['qa'];assert q['status']=='verified' and q['full_mp3_status']=='verified_full_mp3' and 115<=q['median_f0_hz']<=198 and match(r['text'],q['full_mp3_asr']) and match(r['text'],q['asr'])
 assert q['chunks'] and match(r['text'],' '.join(x['text']for x in q['chunks'])) and all(match(x['text'],x['asr']) for x in q['chunks'])
 f=P/r['file'];assert hashlib.sha256(f.read_bytes()).hexdigest()==r['sha256']
 subprocess.run(['ffmpeg','-hide_banner','-v','error','-i',str(f),'-f','null','-'],check=True)
 d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(f)]));assert d>0 and abs(d-r['duration'])<.02
 shutil.copyfile(f,dst/r['file'])
(dst/'accepted-manifest.json').write_text(json.dumps(accepted,ensure_ascii=False,indent=2))
rejected=json.loads((P/'rejected.json').read_text()) if (P/'rejected.json').exists() else []
assert {r['id']for r in rejected}<=wanted
accepted_ids={r['id']for r in accepted};run_info={}
for s in ('first-pass','retry'):
 e=P/f'{s}-exit.txt';t=P/f'{s}-seconds.txt'
 if e.exists() and t.exists():run_info[s]={'exit':int(e.read_text()),'seconds':int(t.read_text())}
info={'source_commit':os.environ.get('GITHUB_SHA'),'run_id':os.environ.get('GITHUB_RUN_ID'),'shard':shard,'stage':stage,'final':stage=='retry','requested':sorted(wanted),'accepted':sorted(accepted_ids),'missing':sorted(wanted-accepted_ids),'rejected':rejected,'runs':run_info,'official_base_revision':'5d83992436eae1d760afd27aff78a71d676296fc','official_asr_revision':'08e178d48790749d25932bbc082711ddcfdfbc4f','runner':'standard ubuntu-latest, CPU only','note':'Missing/uncertain lines are NOT produced or published; results require root quality review.'}
(dst/'batch-result.json').write_text(json.dumps(info,ensure_ascii=False,indent=2));shutil.copyfile(P/'PROVENANCE.md',dst/'PROVENANCE.md')
print('Verified shard',shard,stage,'accepted',len(accepted),'of',len(wanted),'missing',len(info['missing']),'runs',run_info)
