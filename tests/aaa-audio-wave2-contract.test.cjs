'use strict';const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');const root=path.join(__dirname,'..'),w={},dir=path.join(root,'assets/audio/gameplay'),load=p=>vm.runInNewContext(fs.readFileSync(p,'utf8'),{window:w});for(const f of fs.readdirSync(dir).filter(x=>/^(pcm|combat-extra|world-extra|enemy-extra)-[0-9]+\.js$/.test(x)))load(path.join(dir,f));load(path.join(root,'aaa-gameplay-sfx.js'));const S=w.TowerboundGameplaySfx;assert.equal(Object.keys(S.manifest).length,130);assert.equal(Object.keys(w.TowerboundExtraSfx).length,101);for(const [id,m] of Object.entries(S.manifest)){const pcm=S.decoded(id);assert(pcm&&pcm.length===2,id);assert.equal(pcm[0].length,Math.round(m.seconds*24000),id);assert(pcm[0].some(v=>Math.abs(v)>.04),id+' valid audible buffer');}const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');// Read each version from the actual shell, not a historical release number.
const scripts=[...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map(m=>({url:m[1],offset:m.index}));
const shell=sw.match(/const\s+SHELL\s*=\s*\[([\s\S]*?)\];/);assert(shell,'service worker precache shell is declared');
const precache=new Set([...shell[1].matchAll(/["'](\.\/[^"'\s]+)["']/g)].map(m=>m[1]));
function shellScript(file){
 const expected='./'+file, matches=scripts.filter(s=>s.url.split('?')[0]===expected);
 assert.equal(matches.length,1,file+' must appear exactly once as a script');
 const script=matches[0];
 assert.match(script.url.slice(expected.length),/^\?v=\d+$/,file+' must carry an explicit version');
 assert(precache.has(script.url),file+' exact version must be in service-worker precache');
 return script;
}
const transport=shellScript('aaa-gameplay-sfx.js'),loader=shellScript('aaa-boss-audio-loader.js');
assert(loader.offset<transport.offset,'late bank manifest must load before unified transport');
const lazyFiles=new Set(['enemy-extra-4.js','enemy-extra-6.js','enemy-extra-7.js','enemy-extra-8.js']);
const loaderSource=fs.readFileSync(path.join(root,'aaa-boss-audio-loader.js'),'utf8');
for(const f of fs.readdirSync(dir).filter(x=>/^(pcm|combat-extra|enemy-extra|world-extra)-[0-9]+\.js$/.test(x))){
 if(lazyFiles.has(f)){const prefix='./assets/audio/gameplay/'+f;assert(!scripts.some(x=>x.url.split('?')[0]===prefix),f+' must not block startup');assert(![...precache].some(x=>x.split('?')[0]===prefix),f+' must not block worker install');assert(loaderSource.includes(prefix+'?v=1754'),f+' exact version must be in late loader');continue;}
 const bank=shellScript('assets/audio/gameplay/'+f);
 assert(bank.offset<transport.offset,f+' must load before unified gameplay transport');
}
const resolver=shellScript('assets/audio/gameplay/enemy-sfx-resolver.js');
assert(resolver.offset<transport.offset,'enemy cue resolver must load before transport');
assert(!sw.includes('assets/audio/ambience/threshold.mp3'));assert.equal(fs.readdirSync(path.join(root,'assets/audio/ambience')).filter(x=>x.endsWith('.mp3')).length,5);console.log('PASS 130 actual Foley cues (29 previous +101 new), five lazy ambience loops, all decoded nonempty; critical banks loaded before transport; four late boss banks load on demand');
