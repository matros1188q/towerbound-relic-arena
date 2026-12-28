'use strict';
// Native offline rendering exact production PCM, original+candidate mixers,
// identical deterministic clock. No synthesized replacement cues / soundtrack.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),base='ded86da0e8c45ebabd237b9a8f0ccdec1853270c',files=fs.readdirSync(path.join(root,'assets/audio/gameplay')).filter(f=>/^(pcm|combat-extra|enemy-extra|world-extra)-\d\.js$/.test(f)).map(f=>fs.readFileSync(path.join(root,'assets/audio/gameplay',f),'utf8'));
(async()=>{for(const kind of (process.env.BROWSERS||'chromium,webkit').split(',')){const browser=await ({chromium,webkit})[kind].launch({headless:true});try{
 const results={};
 for(const baseline of [true,false]){
  const page=await browser.newPage();await page.setContent('<!doctype html>');for(const code of files)await page.addScriptTag({content:code});
  await page.addScriptTag({content:baseline?execFileSync('git',['show',base+':aaa-gameplay-sfx.js'],{cwd:root,encoding:'utf8'}):fs.readFileSync(path.join(root,'aaa-gameplay-sfx.js'),'utf8')});
  results[baseline?'old':'new']=await page.evaluate(async baseline=>{
   const A=TowerboundGameplaySfx,result={};
   for(const scenario of ['normal','crit','block','area','duck','stress']){
    const native=new OfflineAudioContext(2,24000,24000),scope={},events=[];
    // Use real native AudioBuffer, gain automation, source and OfflineAudioContext
    // renderer with a deterministic scheduler adapter (offline contexts normally
    // report "suspended" until rendering starts).
    const ctx={state:'running',currentTime:0,createGain:()=>native.createGain(),createBuffer:(...a)=>native.createBuffer(...a),createBufferSource(){let s=native.createBufferSource(),start=s.start.bind(s),stop=s.stop.bind(s);s.stop=(at=ctx.currentTime)=>stop(at);s.start=(at,...args)=>{events.push({at,length:s.buffer.length});return start(at,...args)};return s}};
    const cue=(id,role,at=.01)=>{ctx.currentTime=at;A.play(ctx,native.destination,id,{combatScope:scope,role,voiceBusy:scenario==='duck'});};
    cue('attack-assassin');
    if(scenario==='block')cue('block');
    else if(scenario==='crit'||scenario==='duck'){if(baseline)cue('physical','impact');cue('crit','impact');cue('enemy-hurt-armored');}
    else if(scenario==='area'||scenario==='stress'){for(let i=0;i<6;i++){cue(['physical','fire','dark','ice','water','lightning'][i],'impact',.012+i*.004);cue('enemy-hurt-armored',null,.012+i*.004);cue(['bleed','burn','poison','weak','stun','vulnerable'][i],null,.012+i*.004);}if(scenario==='stress'){cue('crit','impact',.04);cue('boss-phase',null,.05);cue('block',null,.06);}}
    else{cue('physical','impact');cue('enemy-hurt-armored');}
    const status=A.status(ctx),out=await native.startRendering();let peak=0,power=0,n=0,clips=0;
    for(let c=0;c<2;c++)for(const x of out.getChannelData(c)){peak=Math.max(peak,Math.abs(x));power+=x*x;n++;if(Math.abs(x)>=.999)clips++;}
    result[scenario]={peak,rms:Math.sqrt(power/n),clips,events:events.length,status};
   }return result;
  },baseline);await page.close();
 }
 for(const s of Object.values(results.new)){assert.equal(s.clips,0);assert.ok(s.peak>0.005&&s.peak<.90);assert.ok(s.status.combatActive<=4);assert.ok(s.status.combatPeakBudget<=.76);}
 assert.ok(results.new.crit.peak>results.new.normal.peak*1.15,'critical distinct foreground');assert.ok(results.new.duck.peak<results.new.crit.peak*.45,'voice foreground sample peak');assert.ok(results.new.area.events<results.old.area.events,'grouped burst collisions');assert.ok(results.new.stress.events<results.old.stress.events);
 console.log('COMBAT_MIX_OFFLINE_NATIVE',JSON.stringify({kind,results}));
 }finally{await browser.close()}}})().catch(e=>{console.error(e);process.exitCode=1;});
