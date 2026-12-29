#!/usr/bin/env python3
"""Prepare exact original Lira Russian corpus and a small MFA pronunciation dictionary.
Run from repository root. No original assets are edited."""
from pathlib import Path
import argparse,json,hashlib,concurrent.futures,subprocess,re
p=argparse.ArgumentParser();p.add_argument('--corpus',required=True);p.add_argument('--dictionary',required=True);p.add_argument('--missing-out',required=True);p.add_argument('--g2p-dictionary');p.add_argument('--subset-out');a=p.parse_args()
manifest={}
for f in ['lira-voice-manifest.js','lira-chat-voice-manifest.js']:
 s=Path(f).read_text();manifest.update(json.loads(s[s.index('{'):s.rindex('}')+1])['lines'])
C=Path(a.corpus);C.mkdir(parents=True,exist_ok=True)
# Spoken expansions cross-checked offline by Russian Vosk 0.22 against the
# unchanged originals. These affect the aligner transcript only, not UI text.
EXPANSIONS={'chat-ca9757e3c40238fc734e':'Последняя буква — мягкий знак.',
'chat-ed4d0b38fbc97430484f':'Кстати, оставшиеся буквы — только после двухсот пятидесяти этажей, семидесятого уровня и сотого этажа Бесконечной башни.'}
def one(item):
 id,v=item;src=Path('assets/voice/lira')/v['file'];assert hashlib.sha256(src.read_bytes()).hexdigest()==v['sha256'],id
 (C/(id+'.lab')).write_text(EXPANSIONS.get(id,v['text'])+'\n')
 dest=C/(id+'.wav')
 if not dest.exists():subprocess.run(['ffmpeg','-v','error','-y','-i',str(src),'-ar','16000','-ac','1',str(dest)],check=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:list(ex.map(one,manifest.items()))
words=set()
for f in C.glob('*.lab'):
 t=f.read_text().lower();words.update(re.findall('[а-яё]+',t));words.update(re.findall('[а-яё]+(?:-[а-яё]+)*',t))
words|={'<unk>','[bracketed]','[laughter]','<sil>'}
rows=[];known=set();phones=set()
for line in Path(a.dictionary).open():
 parts=line.rstrip().split('\t')
 if len(parts)>=6:
  phones.update(parts[-1].split())
  if parts[0] in words:rows.append(line);known.add(parts[0])
missing=sorted(w for w in words-known if re.fullmatch('[а-яё]+',w))
Path(a.missing_out).write_text('\n'.join(missing)+'\n')
if a.g2p_dictionary and a.subset_out:
 for line in Path(a.g2p_dictionary).open():
  parts=line.strip().split('\t')
  if len(parts)==2 and parts[0] in words and parts[1]:
   if any(q not in phones for q in parts[1].split()):continue
   rows.append(parts[0]+'\t1\t0.3\t1.0\t1.0\t'+parts[1]+'\n');known.add(parts[0])
 if 'сотого' not in known:rows.append('сотого\t1\t0.3\t1.0\t1.0\ts̪ o t̪ ə v ə\n');known.add('сотого')
 Path(a.subset_out).write_text(''.join(rows))
 print('Remaining lexical tokens (MFA splits hyphens):',sorted(words-known))
print('Exact original recordings:',len(manifest),'dictionary missing words:',len(missing))
