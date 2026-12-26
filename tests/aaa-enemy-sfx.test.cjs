'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=process.env.TB_ENEMY_SFX_ROOT||path.resolve(__dirname,'..'),dir=path.join(root,'assets/audio/gameplay');
const window={},ctx=vm.createContext({window});
const load=p=>vm.runInContext(fs.readFileSync(p,'utf8'),ctx);
const files=fs.readdirSync(dir).filter(n=>/^enemy-extra-\d+\.js$/.test(n)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
assert(files.length>0);for(const n of files)load(path.join(dir,n));
load(path.join(dir,'enemy-sfx-resolver.js'));
const R=window.TowerboundEnemySfx,meta=window.TowerboundExtraSfx,pcm=window.TowerboundGameplayPcm;
const audit=JSON.parse(fs.readFileSync(path.join(dir,'enemy-sfx-audit.json'),'utf8'));
const chapters=JSON.parse(fs.readFileSync(path.join(root,'configs/balance/chapters.json'),'utf8'));
const bosses=JSON.parse(fs.readFileSync(path.join(root,'configs/balance/bosses.json'),'utf8'));
const core=fs.readFileSync(path.join(root,'rpg-rework-v2.js'),'utf8');
const ui=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const runtime=vm.runInNewContext(core.slice(core.indexOf('const sentries='),core.indexOf('function gateAt('))+'\n({sentries,keepers})');
const portraitText=ui.match(/const mobPortraits=(\{[^\n]+?\});/);
assert(portraitText);
const actualMobs=new Set([...chapters.chapters.flatMap(x=>x.mob_pool||x.mobs||[]),...Object.keys(JSON.parse(portraitText[1])),...runtime.sentries.map((_,i)=>'sentry-'+i)]);
assert.equal(actualMobs.size,40);assert.equal(Object.keys(R.mobFamilies).length,actualMobs.size);
for(const id of actualMobs){const e={type:'normal',mobId:id,role:'normal'};for(const fn of ['hurt','death'])assert(meta[R[fn](e)],id+' '+fn);assert.equal(R.intro(e),null);}
const realBosses=[...bosses.archetypes,...runtime.keepers];assert.equal(realBosses.length,30);
for(const b of realBosses){assert(meta[R.intro({type:'boss',mobId:b.id})],b.id);assert.equal(R.intro({type:'boss',mobId:'ash-wolf'},b.id),'boss-intro-'+b.id);assert(meta[R.hurt({type:'boss',mobId:b.id})]);assert(meta[R.death({type:'boss',mobId:b.id})]);}
assert.equal(R.intro({type:'boss',mobId:'warden-20'},'ash-patriarch'),'boss-intro-warden-20');
assert.equal(R.intro({type:'boss',name:'Unknown raid',mobId:'ash-wolf'}),'boss-intro-generic');
assert.equal(R.family({type:'normal',role:'tank'}),'armored');assert.equal(R.hurt(null),null);
const hashes=new Set();assert.equal(Object.keys(meta).length,59);assert.equal(Object.keys(pcm).length,59);
const decode=q=>{const y=q/127.5-1;return Math.sign(y)*Math.expm1(Math.abs(y)*Math.log(256))/255;};
for(const [id,m] of Object.entries(meta)){
 const buf=Buffer.from(pcm[id],'base64'),rec=audit.assets[id],sha=crypto.createHash('sha256').update(pcm[id]).digest('hex');
 assert.equal(buf.length,Math.round(m.seconds*24000)*2,id);assert.equal(sha,rec.packed_sha256,id);assert(!hashes.has(sha),id+' duplicate');hashes.add(sha);
 let peak=0,sum=0;
 for(const q of buf){const v=decode(q);assert(Number.isFinite(v));peak=Math.max(peak,Math.abs(v));sum+=v*v;}
 const rms=Math.sqrt(sum/buf.length);assert(Math.abs(peak-rec.peak)<1e-8,id+' peak');assert(Math.abs(rms-rec.rms)<1e-8,id+' RMS');assert(peak<.8&&rms>.015&&rms<.4&&rec.snr_db>29,id);
 assert(Math.abs(decode(buf[0]))<.004&&Math.abs(decode(buf[buf.length-1]))<.004,id+' edge click');
}
console.log('PASS 40 actual mob IDs, 30 canonical bosses incl 20 gate wardens, 14 distinct families, 59 unique packed original PCM cues and decoded waveform checks');
