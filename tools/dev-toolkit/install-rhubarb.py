"""Install only the verified official Linux release into this development folder."""
import pathlib, hashlib, json, urllib.request, zipfile, stat, subprocess, platform
root=pathlib.Path(__file__).resolve().parent/'extras/rhubarb'; root.mkdir(parents=True,exist_ok=True)
metadata=json.loads((root/'metadata.json').read_text()); assert platform.system()=='Linux' and platform.machine() in ('x86_64','AMD64'), 'Rhubarb recipe is Linux x86_64 only'
p=root/'release.zip'
if not p.exists():
 with urllib.request.urlopen(metadata['url'], timeout=60) as src, p.open('wb') as out:
  while chunk:=src.read(1024*1024):out.write(chunk)
assert p.stat().st_size==metadata['bytes'];assert hashlib.sha256(p.read_bytes()).hexdigest()==metadata['sha256_local'], 'Rhubarb archive digest mismatch'
with zipfile.ZipFile(p) as z:
 for i in z.infolist():
  name=pathlib.PurePosixPath(i.filename);assert not name.is_absolute() and '..' not in name.parts and not stat.S_ISLNK(i.external_attr>>16)
 assert sum(i.file_size for i in z.infolist())<600000000;z.extractall(root/'unpacked')
exe=next((root/'unpacked').rglob('rhubarb'));exe.chmod(0o755);subprocess.run([str(exe),'--version'],check=True)
