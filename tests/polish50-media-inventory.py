import pathlib, subprocess, re, json, hashlib, struct, zlib, collections, time
root=pathlib.Path('.')
out=root/'qa-artifacts'/'media-inventory';out.mkdir(parents=True,exist_ok=True)
manifest=json.loads((root/'media-hashes.js').read_text().split('self.TB_MEDIA_HASHES = ',1)[1].rstrip().rstrip(';'))
tracked=subprocess.check_output(['git','ls-files','-z']).decode().split('\0')
runtime=[p for p in manifest if pathlib.Path(p).is_file()]
image_ext=('.png','.jpg','.jpeg','.webp','.avif','.gif','.svg','.ico','.jfif')
model_ext=('.glb','.gltf','.obj','.fbx','.bin')
# Index references from shipped runtime source only. Unmatched paths are NOT unused:
# identifiers/templates/aliases, implicit class/rarity directories, and runtime manifests can resolve them.
source=[]
for p in tracked:
 if p and pathlib.Path(p).suffix.lower() in ('.js','.css','.html','.json') and not p.startswith(('tests/','docs/','art-inbox/','tools/','.github/')) and p!='media-hashes.js' and pathlib.Path(p).is_file():
  source.append((p,pathlib.Path(p).read_text(errors='replace')))
refs='\n'.join(s for _,s in source)
# Build distinct quoted literal media basenames, allowing safe report only.
literal=set(re.findall(r"[^\s'\x22()<>?=/]+\.(?:png|jpe?g|webp|avif|gif|svg|ico|glb|gltf)",refs,re.I))
groups=collections.defaultdict(list); totals=collections.defaultdict(lambda:[0,0]); sizes=[]
for p in runtime:
 f=pathlib.Path(p);size=f.stat().st_size
 ext=f.suffix.lower();totals[ext][0]+=1;totals[ext][1]+=size
 groups[manifest[p]].append(p)
 sizes.append((size,p))
models=[]
for p in tracked:
 f=pathlib.Path(p)
 if f.suffix.lower() not in model_ext or not p.startswith(('assets/','art/assets/')) or not f.is_file():continue
 rec={'path':p,'bytes':f.stat().st_size}
 if f.suffix.lower()=='.glb':
  with f.open('rb') as i:
   header=i.read(12); chunk=i.read(8)
   if len(header)==12 and header[:4]==b'glTF' and len(chunk)==8:
    clen,ct=struct.unpack('<II',chunk)
    if ct==0x4e4f534a and clen<=16*1024*1024:
     model=json.loads(i.read(clen).decode().rstrip(' \0'));rec.update(meshes=len(model.get('meshes',[])),textures=len(model.get('textures',[])),animations=len(model.get('animations',[])),extensions=model.get('extensionsUsed',[]))
 models.append(rec)
def read_png(data):
 if not data.startswith(b'\x89PNG\r\n\x1a\n'):raise ValueError('not PNG')
 pos=8;chunks=[]
 while pos<len(data):
  length=struct.unpack('>I',data[pos:pos+4])[0];tag=data[pos+4:pos+8];payload=data[pos+8:pos+8+length];crc=struct.unpack('>I',data[pos+8+length:pos+12+length])[0];assert crc==(zlib.crc32(tag+payload)&0xffffffff)
  chunks.append((tag,payload));pos+=length+12
 assert pos==len(data) and chunks[-1][0]==b'IEND'
 return chunks
def serialize(chunks):
 return b'\x89PNG\r\n\x1a\n'+b''.join(struct.pack('>I',len(x))+t+x+struct.pack('>I',zlib.crc32(t+x)&0xffffffff) for t,x in chunks)
candidates=[]
large=sorted([(s,p) for s,p in sizes if p.lower().endswith('.png') and s>=256*1024],reverse=True)[:42]
for size,p in large:
 try:
  f=pathlib.Path(p);old=f.read_bytes();chunks=read_png(old);ihdr=chunks[0][1];w,h,depth,ctype,*_=struct.unpack('>IIBBBBB',ihdr)
  if w*h>20_000_000:continue
  # APNG has additional frame data; don't repack animation.
  if any(t in (b'acTL',b'fcTL',b'fdAT') for t,_ in chunks):continue
  raw=zlib.decompress(b''.join(x for t,x in chunks if t==b'IDAT'))
  best=None
  for strategy in (zlib.Z_DEFAULT_STRATEGY,zlib.Z_FILTERED,zlib.Z_RLE):
   c=zlib.compressobj(9,zlib.DEFLATED,15,9,strategy);x=c.compress(raw)+c.flush()
   if best is None or len(x)<len(best):best=x
  changed=[];seen=False
  for t,x in chunks:
   if t==b'IDAT':
    if not seen:changed.append((t,best));seen=True
   else:changed.append((t,x))
  candidate=serialize(changed);newchunks=read_png(candidate)
  assert zlib.decompress(b''.join(x for t,x in newchunks if t==b'IDAT'))==raw
  assert [(t,x) for t,x in chunks if t!=b'IDAT']==[(t,x) for t,x in newchunks if t!=b'IDAT']
  saved=size-len(candidate)
  info={'path':p,'width':w,'height':h,'bytes':size,'candidateBytes':len(candidate),'saved':saved,'scanlineSha256':hashlib.sha256(raw).hexdigest(),'unchangedChunks':True,'exactLiteral':p in refs,'basenameLiteral':f.name in literal}
  candidates.append(info)
  if saved>=max(32768,size*.06):
   d=out/'candidates'/p;d.parent.mkdir(parents=True,exist_ok=True);d.write_bytes(candidate);info['candidateSha256']=hashlib.sha256(candidate).hexdigest()
 except Exception as e:print('PNG skips',p,str(e))
report={'manifestCount':len(manifest),'presentCount':len(runtime),'byFormat':totals,'models':models,'sourceFiles':len(source),'duplicatedGroups':sum(len(v)>1 for v in groups.values()),'duplicateExamples':[v for v in groups.values() if len(v)>1][:15],'largest':[{'bytes':s,'path':p,'literalPath':p in refs,'literalBasename':pathlib.Path(p).name in literal} for s,p in sorted(sizes,reverse=True)[:40]],'pngRecompression':candidates,'explicitlyUnmatchedBasenames':sum(pathlib.Path(p).name not in literal for p in runtime),'caution':'No literal reference is NOT evidence of unused; dynamic asset resolution, deduplicated hashes and aliases are valid. No deletion.'}
(out/'report.json').write_text(json.dumps(report,indent=2))
print('MEDIA_SUMMARY '+json.dumps({k:v for k,v in report.items() if k not in ('largest','pngRecompression','duplicateExamples')}))
print('MEDIA_LARGEST '+json.dumps(report['largest']))
print('MEDIA_REPACK '+json.dumps(candidates))
