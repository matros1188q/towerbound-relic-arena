'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const cwd=process.env.TB_ROOT||path.resolve(__dirname,'..'),local=path.join(__dirname,'visual210-combat-status.js'),source=fs.readFileSync(fs.existsSync(local)?local:path.join(cwd,'visual210-combat-status.js'),'utf8'),win={};vm.runInNewContext(source,{window:win});const api=win.TowerboundVisual210CombatStatus;
test('only positive actual receipts, no fake full-HP heal, block or unsupported status',()=>{
 for(const kind of ['block','heal','blessing','evade']){assert.equal(api.receipt(kind,0),null);assert.equal(api.receipt(kind,-1),null);assert.equal(api.receipt(kind,NaN),null);assert.equal(api.receipt(kind,3),'v210-'+kind);}
 assert.equal(api.receipt('freeze',10),null);assert.equal(api.receipt('__proto__',10),null);
 assert.equal(api.blessing({id:'buffs_x_blockdraw',classId:'bishop',branchId:'buffs'},5),true);
 assert.equal(api.blessing({id:'buffs_x_blockdraw',classId:'bishop',branchId:'buffs'},0),false);
 assert.equal(api.blessing({id:'strike',classId:'common'},5),false);
});
test('native pulse reused on actual connected hero once while active; no nodes/canvas/observer/timers',()=>{
 const active=new Set(),calls=[],actor={isConnected:true,matches:s=>s==='.new-hero-stage',classList:{contains:s=>active.has(s)}},pulse=k=>{calls.push(k);active.add('tb-combat-pulse-'+k)};
 assert.equal(api.heroReceipt(actor,'block',5,pulse),true);assert.equal(api.heroReceipt(actor,'block',7,pulse),false);
 assert.equal(api.heroReceipt(actor,'heal',0,pulse),false);assert.equal(api.heroReceipt(actor,'heal',2,pulse),true);
 assert.equal(api.heroReceipt({...actor,isConnected:false},'evade',1,pulse),false);assert.deepEqual(calls,['v210-block','v210-heal']);
 active.delete('tb-combat-pulse-v210-block');assert.equal(api.heroReceipt(actor,'block',8,pulse),true);
 assert.doesNotMatch(source,/createElement|setTimeout|requestAnimationFrame|MutationObserver|ResizeObserver|localStorage|TowerboundArena/);
});
test('11 original local SVG assets, native existing effect and status classes only',()=>{
 const d=fs.existsSync(path.join(__dirname,'assets/ui/visual210/combat'))?path.join(__dirname,'assets/ui/visual210/combat'):path.join(cwd,'assets/ui/visual210/combat'),files=fs.readdirSync(d).filter(n=>n.endsWith('.svg'));assert.equal(files.length,11);
 for(const n of files){const s=fs.readFileSync(path.join(d,n),'utf8');assert.match(s,/^<svg xmlns=/);assert.ok(Buffer.byteLength(s)<4096);assert.doesNotMatch(s,/<script|<image/);}
});
test('exact restored native animator routes actual typed shape and retains original lifecycle/cap',()=>{
 const adjacent=path.join(__dirname,'combat-animations.js'),file=fs.existsSync(adjacent)?adjacent:path.join(cwd,'combat-animations.js'),s=fs.readFileSync(file,'utf8'),a=s.indexOf('function impact('),b=s.indexOf('function blockFx(',a);assert.ok(a>=0&&b>a);
 const body=s.slice(a,b);
 for(const type of ['fire','ice','frost','water','earth','dark'])for(const crit of [false,true]){
  const out=[],context={fxBlocked:()=>false,center:r=>({x:50,y:60}),speed:()=>1,PALETTE:{physical:['#fff','#ccc'],[type]:['#ddd','#aaa']},spawn:(name)=>out.push(name),burst:(_p,_c,count)=>{for(let i=0;i<count;i++)out.push('fx-dot')}};
  vm.createContext(context);vm.runInContext(body+';impact({width:100,height:100},"'+type+'",'+crit+',false,"")',context);
  assert.ok(out.includes('fx-flash'));assert.ok(out.includes('fx-element-'+(type==='frost'?'ice':type)));assert.ok(out.length<=72);if(crit)assert.equal(out.at(-1),'fx-ring');
 }
 assert.match(s,/liveFx\.size>=72/);assert.match(s,/function clearFx\(/);assert.doesNotMatch(s,/v210Compact/);
 assert.match(s,/function blockFx[^\n]+spawn\("fx-ring v210-native-block"/);
});
