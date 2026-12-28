'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../aaa-perspective-motion.js');
const source='https://localhost/assets/characters/rear/male-assassin.webp';
const stage={heroClass:'assassin',heroGender:'male',heroBranch:'',heroRear:'true'};
const receipt={className:'tb-attack-assassin',eventId:38,impactId:19,elapsed:0};
test('only accepted base male rear attack enters the approved source atlas',()=>{
 assert.equal(S.approvedAssassinSource(source,stage,receipt),true);
 for(const [src,st,detail] of [
  [source,{...stage,heroGender:'female'},receipt],
  [source,{...stage,heroClass:'bishop'},receipt],
  [source,{...stage,heroBranch:'bleed'},receipt],
  [source,{...stage,heroRear:'false'},receipt],
  ['https://localhost/assets/characters/rear/specializations/male-assassin-bleed.webp',stage,receipt],
  ['https://localhost/assets/characters/male-assassin.webp',stage,receipt],
  [source,stage,{...receipt,eventId:undefined}], [source,stage,{...receipt,impactId:undefined}],
  [source,stage,{...receipt,className:'tb-hero-hit-react'}],
  [source,stage,{...receipt,elapsed:120}]
 ])assert.equal(S.approvedAssassinSource(src,st,detail),false,JSON.stringify([src,st,detail]));
});
test('fixed source registration retains uniform pixel ratio and ground anchor independently of crop',()=>{
 const box={x:12,y:18,width:136,height:174.4};
 const m={crop:[90,98,386,418],source:{width:680,height:872,pivot:[344,843]},renderPivot:[263.548645,412.0362167],sourceToRenderScale:.38519};
 const r=S.assassinAtlasBox(box,m);
 const factor=.2/.38519;
 assert.ok(Math.abs(r.width-296*factor)<.00001);
 assert.ok(Math.abs(r.height-320*factor)<.00001);
 assert.ok(Math.abs(r.x+(263.548645-90)*factor-(12+344*.2))<.00001);
 assert.ok(Math.abs(r.y+(412.0362167-98)*factor-(18+843*.2))<.00001);
 assert.equal(S.assassinAtlasBox({...box,width:0},m),null);
});
test('approved active source frames play at original frame cadence with bounded end',()=>{
 const m={frameRate:30,active:[20,66]};
 assert.equal(S.assassinAtlasFrame(m,0),20);
 assert.equal(S.assassinAtlasFrame(m,33),20);
 assert.equal(S.assassinAtlasFrame(m,34),21);
 assert.equal(S.assassinAtlasFrame(m,1534),66);
 assert.equal(S.assassinAtlasFrame(m,1567),null);
 assert.equal(S.assassinAtlasFrame(m,-1),null);
});
test('approved asset manifest references exact bounded pages and valid source tiles',()=>{
 const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
 const root=path.join(__dirname,'..','assets/characters/rear/motion/male-assassin-v1');
 const m=require(path.join(root,'manifest.json'));
 assert.equal(S.validAssassinAtlas(m),true);
 assert.equal(S.validAssassinAtlas({...m,source:{...m.source,sha256:'changed'}}),false);
 assert.equal(S.validAssassinAtlas({...m,frames:m.frames.map((f,i)=>i===20?{...f,x:900}:f)}),false);
 const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
 assert.equal(sha(fs.readFileSync(path.join(__dirname,'..',m.source.path))),m.source.sha256);
 for(const p of m.pages){const bytes=fs.readFileSync(path.join(root,p.file));assert.equal(bytes.length,p.bytes);assert.equal(sha(bytes),p.sha256);}
 assert.equal(m.frames.length,120);assert.equal(m.uniqueTileCount,51);
});
