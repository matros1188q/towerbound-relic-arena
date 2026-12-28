'use strict';
// Optional offline build tool, not a game dependency.
// NODE_PATH=<directory containing free-tex-packer-core@0.5.0> node scripts/build-combat-status-atlas.cjs
// Requires Python + Pillow >= 10 with lossless WebP support. Never uses Tinify/network.
const {packAsync}=require('free-tex-packer-core'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),os=require('node:os');
const root=path.resolve(__dirname,'..');
const files=['status-bleed.png','status-poison.png'];
(async()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'tb-status-packer-'));
 try{
  const images=files.map(name=>({path:name,contents:fs.readFileSync(path.join(root,'art/assets',name))}));
  const packed=await packAsync(images,{textureName:'combat-status',width:256,height:131,fixedSize:false,padding:2,extrude:2,allowRotation:false,detectIdentical:false,allowTrim:false,exporter:'Pixi',textureFormat:'png',tinify:false});
  assert.equal(packed.length,2,'one texture page required');
  for(const item of packed)fs.writeFileSync(path.join(temp,item.name),item.buffer);
  const out=spawnSync('python3',[path.join(__dirname,'build-combat-status-atlas.py'),temp,root],{encoding:'utf8'});
  if(out.status!==0)throw new Error(out.stderr||out.stdout||'pixel verifier failed');
  process.stdout.write(out.stdout);
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});
