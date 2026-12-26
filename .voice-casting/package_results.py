import json,re,hashlib,shutil,sys,subprocess,pathlib
root=pathlib.Path('.');out=pathlib.Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=False)
roles={r['id']:r for r in json.loads((root/'casting-lines.json').read_text())};src=root/'output';mf=src/'accepted-manifest.json';accepted=json.loads(mf.read_text()) if mf.is_file() else {}
def norm(s):return re.findall(r'[а-я]+',s.lower().replace('ё','е').replace('\u0301',''))
for id,row in accepted.items():
 assert id in roles and row['id']==id and row['file']==id+'.mp3';r=roles[id];assert row['text'] in r['lines'] and norm(row['text'])==norm(row['asr'])==norm(row['raw_asr']);assert row['pitch_gate']==r['gate'] and r['gate'][0]<=row['pitch']<=r['gate'][1] and r['gate'][0]<=row['raw_pitch']<=r['gate'][1];assert .4<row['duration']<12
 a=src/'audio'/row['file'];assert a.is_file() and a.stat().st_size>1000 and a.stat().st_size<250000 and hashlib.sha256(a.read_bytes()).hexdigest()==row['sha256'];probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=codec_name,channels,sample_rate','-show_entries','format=duration','-of','json',str(a)]));s=probe['streams'][0];assert s['codec_name']=='mp3' and s['channels']==1 and s['sample_rate']=='24000' and abs(float(probe['format']['duration'])-row['duration'])<.2
 (out/'audio').mkdir(exist_ok=True);shutil.copy2(a,out/'audio'/a.name)
(out/'accepted-manifest.json').write_text(json.dumps(accepted,ensure_ascii=False,indent=2))
(out/'pilot-result.json').write_text(json.dumps({'requested':list(roles),'accepted':list(accepted),'unresolved':[r for r in roles if r not in accepted],'render_exit':(src/'render-exit.txt').read_text().strip() if (src/'render-exit.txt').exists() else None,'render_seconds':(src/'render-seconds.txt').read_text().strip() if (src/'render-seconds.txt').exists() else None,'note':'ASR and measured pitch gates only. Review actual timbre before production integration.'},ensure_ascii=False,indent=2))
(out/'PROVENANCE.md').write_text('''TowerBound six original fictional casting voices. Official Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign revision 5ecdb67327fd37bb2e042aab12ff7391903235d3, Apache-2.0, model and speech tokenizer SHA256 verified; official Systran/faster-whisper-small revision 536b0662742c02347bc0e980a01041f333bce120, weight SHA and tokenizer blob IDs verified. Qwen SDK 0.1.1 CPU PyTorch 2.8.0 local-only safetensors, no remote model code. Exact decoded Russian ASR (ё/е and punctuation normalization only), pitch range as a filter, no automated claim about perceived adult timbre or pronunciation stress. No real-person imitation. Generated AI speech must be disclosed in game credits. Human review before integration. Only exact accepted MP3s copied to isolated result branch; no model weights, references, private data, account info or artifact storage.\n''')
qa=src/'qa'
if qa.is_dir():
 (out/'qa').mkdir(exist_ok=True)
 for p in qa.glob('*.json'):
  if re.fullmatch(r'[a-z-]+-\d+\.json',p.name):shutil.copy2(p,out/'qa'/p.name)
print('Packaged',len(accepted),'of',len(roles),'verified candidates')
