'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const root=process.env.TB_ROOT||process.cwd();
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),needle=' boot();';
 assert.ok(s.includes(needle));
 return s.replace(needle,` window.__v210ReceiptLog=[];const receiptVisual=visualStatusPulse;visualStatusPulse=function(kind,amount,card){const result=receiptVisual(kind,amount,card);if(Number(amount)>0)window.__v210ReceiptLog.push({kind,amount,card:card?.id,state:window.__v210StatusQA.snapshot()});return result;};window.__v210StatusQA={battle:()=>battle,hero:()=>live(),render,newHero(name,id,branch){window.TowerboundReworkUI.showMap();const c=engine.createCharacter(name,id);selectedId=c.id;engine.state.activeCharacterId=c.id;const actual=live();if(!actual||actual.id!==c.id)throw Error("Native live hero identity mismatch");ensureCardDeck(actual);window.TowerboundBalanceQA.prepareSpecialization(branch,10);this.deck(actual);return actual.id;},deck(c){const cards=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];c.cardDecks={active:'v210-status-fixture',equipped:'',list:[{id:'v210-status-fixture',name:'Проверочная колода',icon:0,cards}]};engine.selectSavedDeck(c.id,'v210-status-fixture');},stage(count){const c=live();window.TowerboundReworkUI.showMap();c.progress.highestEver=2;c.progress.currentStage=3;c.run.stage=null;c.run.active=true;c.run.playerHp=engine.maxHp(c);engine.beginStage(c.id,3);const actual=c.run.stage.mobs.slice();if(!actual.length)throw Error('No native generated foes');c.run.stage.mobs=Array.from({length:count},(_,i)=>({...actual[i%actual.length],index:i,type:'normal',role:'normal',mechanic:null,tactic:null,weakness:null,resistance:null}));c.run.stage.count=count;window.TowerboundBalanceQA.startStage(3);for(const e of battle.enemies){e.hp=e.maxHp=Math.max(500,Number(e.maxHp)||0);e.shield=0;e.weakness=null;e.resistance=null;}battle.enemyHp=battle.enemy.hp;battle.enemyMax=battle.enemy.maxHp;render();},hand(ids){const c=live();c.currentEnergy=3;c.hand=ids.map((id,index)=>({...JSON.parse(JSON.stringify(CARD_DATABASE[id])),instanceId:'v210-native-'+id+'-'+index}));render();},branch(id){window.TowerboundReworkUI.showMap();const c=live();engine.chooseBranch(c.id,id,0);grantSpecializationCards(c,id);this.deck(c);},snapshot(){const c=live(),b=battle;return {hp:c?.run?.playerHp,maxHp:c?engine.maxHp(c):0,resource:c?.resource,hand:c?.hand?.map(x=>x.id)||[],energy:c?.currentEnergy,round:b?.round,actor:b?.actor?.type,cards:b?.cardsPlayedThisTurn,block:b?.cardBlock,primed:b?.counterPrimed,consumed:b?.counterConsumed,target:b?.targetIndex,enemies:b?.enemies?.map(e=>({index:e.index,hp:e.hp,poison:e.poison,bleed:e.bleed,alive:e.alive}))||[]};}};boot();`);
};
const runScene=scene=>runNative({domain:'combat-status'+(scene==='all'?'':'-'+scene),root,intercept,ready:page=>page.waitForFunction(()=>window.__v210StatusQA&&window.TowerboundVisual210CombatStatus),fixture:async({page,viewport,motion,browserName,hero,tap,clip,screenshot,phase,evidence,dismiss})=>{
 const count=viewport.height===770?3:5,normal=motion==='no-preference',primary=evidence;
 const state=()=>page.evaluate(()=>window.__v210StatusQA.snapshot());
 const stage=async()=>{await page.evaluate(count=>window.__v210StatusQA.stage(count),count);await page.locator('.new-battle-wrap').waitFor();await dismiss();const b=await state();assert.equal(b.enemies.length,count,JSON.stringify(b));assert.equal(b.actor,'player');};
 const hand=ids=>page.evaluate(ids=>window.__v210StatusQA.hand(ids),ids);
 const newHero=async(name,id,branch)=>{await page.evaluate(({name,id,branch,count})=>{window.__v210StatusQA.newHero(name,id,branch);window.__v210StatusQA.stage(count)},{name,id,branch,count});await page.locator('.new-battle-wrap').waitFor();await dismiss();assert.equal((await state()).enemies.length,count);};
 // The active perspective cinema supersedes the old SVG pulse layer. Observe
 // the genuine transient DOM and the actual accepted resolver call; no mock
 // effect is painted. Reduced motion must suppress motion, retain gameplay.
 const colors={blessing:'#83bbef',block:'#83bbef',heal:'#85e2a5',evade:'#cee3fa',physical:'#f3d09a',fire:'#ff9d54',ice:'#91dfff',water:'#65cee9',earth:'#c8ae77',dark:'#a68be9'};
 const armPulse=async(kind)=>page.evaluate(({kind,color})=>{
  window.__v210PulseProbe?.observer.disconnect();const record={proof:null,start:window.__v210ReceiptLog.length,observer:null},previous=new Set(document.querySelectorAll('.tb-cine-fx'));
  const scan=()=>{for(const e of document.querySelectorAll(kind==='evade'?'.tb-cine-evade':'.tb-cine-ring')){if(previous.has(e))continue;const r=e.getBoundingClientRect(),s=getComputedStyle(e);if(e.style.getPropertyValue('--cine-color')===color&&r.width>0&&r.height>0){record.proof={color,anim:s.animationName,w:r.width,h:r.height};record.observer.disconnect();break;}}};
  record.observer=new MutationObserver(records=>{if(records.some(r=>r.addedNodes.length))scan()});record.observer.observe(document.body,{childList:true,subtree:true});window.__v210PulseProbe=record;
 },{kind,color:colors[kind]});
 const showPulse=async(kind,asset,label)=>{
  const handle=await page.waitForFunction(kind=>{const p=window.__v210PulseProbe;return window.__v210ReceiptLog.slice(p.start).find(r=>r.kind===kind&&r.amount>0)||false;},kind,{timeout:5000,polling:50});const receipt=await handle.jsonValue();await handle.dispose();
  if(normal){const h=await page.waitForFunction(()=>window.__v210PulseProbe?.proof,null,{timeout:5000,polling:50});const d=await h.jsonValue();await h.dispose();assert.equal(d.color,colors[kind]);assert.match(d.anim,/tbCine/);assert.ok(d.w>0&&d.h>0);}
  else assert.equal(await page.locator(kind==='evade'?'.tb-cine-evade':'.tb-cine-ring').count(),0,'reduced motion suppresses transient reaction');
  await screenshot(label);return receipt;
 };
 const armFx=async fx=>page.evaluate(({art,color})=>{
  window.__v210FxProbe?.observer.disconnect();const record={proof:null,observer:null},previous=new Set(document.querySelectorAll('.tb-cine-fx'));
  const scan=()=>{for(const e of document.querySelectorAll('.tb-cine-ring,.tb-cine-slash,.tb-cine-critical')){if(previous.has(e))continue;const s=getComputedStyle(e),rect=e.getBoundingClientRect().toJSON();if(e.style.getPropertyValue('--cine-color')===color&&rect.width>0&&rect.height>0&&s.animationName.startsWith('tbCine')){record.proof={color,rect,anim:s.animationName};record.observer.disconnect();break;}}};
  record.observer=new MutationObserver(records=>{if(records.some(r=>r.addedNodes.length))scan()});record.observer.observe(document.body,{childList:true,subtree:true});window.__v210FxProbe=record;
 },{art:fx.art,color:colors[fx.art==='contact-sparks'?'physical':fx.art]});
 const readFx=async fx=>{const h=await page.waitForFunction(()=>window.__v210FxProbe?.proof,null,{timeout:5000,polling:50});const d=await h.jsonValue();await h.dispose();return d;};
 const play=async(id,{label,fx,pulse,after}={})=>{
  const before=await state(),index=before.hand.indexOf(id);assert.ok(index>=0,JSON.stringify({id,before}));
  const finish=label?await clip(label,{tail:550}):async()=>{};
  const sel='#cardHand [data-card-play="'+index+'"]';if(pulse)await armPulse(pulse,pulse);if(fx&&normal)await armFx(fx);await tap(sel);if(pulse)await showPulse(pulse,pulse,label);
  if(fx&&normal){const d=await readFx(fx);assert.equal(d.color,colors[fx.art==='contact-sparks'?'physical':fx.art]);assert.ok(d.rect.width>0&&d.rect.height>0);if(label)await screenshot(label);}
  await page.waitForFunction(n=>{const b=window.__v210StatusQA.battle();return b&&b.cardsPlayedThisTurn>n&&!b.isCardAnimating;},before.cards,{timeout:4500,polling:100}).catch(async error=>{const lock=await page.evaluate(()=>({animating:window.__v210StatusQA.battle()?.isCardAnimating,busy:window.__v210StatusQA.battle()?.busy}));console.error('CARD_RECEIPT_MISSING',id,JSON.stringify({before,after:await state(),lock}));throw error;});
  const post=await state();if(after)await after(before,post);
  if(fx&&!normal)assert.equal(await page.locator('.tb-cine-ring,.tb-cine-slash,.tb-cine-critical').count(),0,'reduced motion native effect suppressed');
  await finish();return {before,post};
 };
 const turn=async(label,pulse,verify)=>{const before=await state(),finish=await clip(label,{tail:650});await armPulse(pulse,pulse==='block'?'shield':pulse);await tap('#endturn',{scroll:false});const mark=await showPulse(pulse,pulse==='block'?'shield':pulse,label);const during=mark.state;if(verify)verify(before,during);await finish();await page.waitForFunction(r=>{const b=window.__v210StatusQA.battle();return b?.actor?.type==='player'&&b.round>r;},before.round,{timeout:20000,polling:100});return {before,during,mark};};
 if(scene==='all'||scene==='bishop'){
 phase('bishop-blessing-heal-block');await hero({classId:'bishop',branch:'buffs',level:10,name:'Страж QA'});await stage();
 await page.evaluate(()=>{const h=window.__v210StatusQA,c=h.hero();c.run.playerHp=Math.max(1,h.snapshot().maxHp-35);h.render();});
 await hand(['buffs_x_blockdraw','bishop_prayer','defend']);
 phase('bishop-blessing');await play('buffs_x_blockdraw',{label:'143-blessing',pulse:'blessing',after:(a,b)=>assert.ok(b.block>a.block,JSON.stringify({a,b}))});
 phase('bishop-heal');await play('bishop_prayer',{label:'149-heal',pulse:'heal',after:(a,b)=>assert.ok(b.hp>a.hp,JSON.stringify({a,b}))});
 }
 if(scene==='all'||scene==='block'){
 if(scene==='block'){await hero({classId:'bishop',branch:'buffs',level:10,name:'Страж QA'});await stage();await hand(['defend']);}
 phase('bishop-block');await play('defend');const block=await turn('141-block','block',(a,b)=>{assert.ok(a.block>0);assert.ok(b.block<a.block,JSON.stringify({a,b}));});console.log('ACTUAL_BLOCK',JSON.stringify(block));
 }
 if(scene==='all'||scene==='assassin'){
 phase('assassin-rapid-stack-select-evade');if(scene==='all')await newHero('Тень QA','assassin','poison');else{await hero({classId:'assassin',branch:'poison',level:10,name:'Тень QA'});await stage();}
 await page.evaluate(()=>{const h=window.__v210StatusQA,c=h.hero();c.resource=Math.max(30,Number(c.resource)||0);h.render()});await hand(['strike','assassin_poison_blade','assassin_bleed']);
 // Genuine target changed through native hit-tested mobile target control.
 await tap('.new-enemy-item[data-target="1"]',{scroll:false});await page.waitForFunction(()=>window.__v210StatusQA.battle()?.targetIndex===1);
 const target=await page.locator('.new-enemy-item.selected[aria-pressed="true"]').evaluate(e=>({ring:getComputedStyle(e,'::after').borderTopColor,style:getComputedStyle(e,'::after').display,width:getComputedStyle(e,'::after').borderTopWidth}));assert.ok(target.style!=='none'&&parseFloat(target.width)>=1&&target.ring==='rgb(255, 221, 107)',JSON.stringify(target));await screenshot('144-selected');
 await play('strike',{label:'142-contact',fx:{selector:'#tbAnimLayer .fx-slash-art',art:'contact-sparks'},after:(a,b)=>assert.ok(b.enemies[1].hp<a.enemies[1].hp)});
 await play('assassin_poison_blade',{after:async(a,b)=>{assert.ok(b.enemies[1].poison>a.enemies[1].poison);const e=page.locator('.new-enemy-item[data-target="1"].tb-status-poison');await e.waitFor();const bg=await e.evaluate(n=>getComputedStyle(n).backgroundImage);assert.match(bg,/radial-gradient/);await screenshot('146-poison');}});
 await play('assassin_bleed',{after:async(a,b)=>{assert.ok(b.enemies[1].bleed>a.enemies[1].bleed);const e=page.locator('.new-enemy-item[data-target="1"].tb-status-bleed');await e.waitFor();const bg=await e.evaluate(n=>getComputedStyle(n).backgroundImage);assert.match(bg,/bleed-streaks\.svg/);assert.ok(b.enemies[1].poison>0,'both actual stacks remain');assert.match(bg,/radial-gradient/,'combined status retains both treatments');await screenshot('147-bleed');}});
 // The existing native public QA counter calls the actual accepted resource
 // consuming counter ability. It is not exposed as a battle button.
 const primed=await page.evaluate(()=>{const q=window.TowerboundBalanceQA,a=window.__v210StatusQA.snapshot();const ok=q.useCounter();return{ok,a,b:window.__v210StatusQA.snapshot()};});assert.ok(primed.ok&&primed.b.primed&&primed.b.resource<primed.a.resource,JSON.stringify(primed));
 const evade=await turn('148-evade','evade',(a,b)=>{assert.ok(a.primed&&b.consumed&&!b.primed,JSON.stringify({a,b}));});console.log('ACTUAL_EVADE',JSON.stringify(evade));
 // Actual five distinct catalog elements in class-eligible native cards. Full
 // element gallery on primary Chromium; Safari still tests real ice/fire
 // along with two complete rapid multi-enemy turns above.
 }
 if(scene==='all'||scene==='elements'){
 phase('actual-ice-fire');if(scene==='all')await newHero('Дракон QA','dragonkin','ice_dragon');else{await hero({classId:'dragonkin',branch:'ice_dragon',level:10,name:'Дракон QA'});await stage();}await hand(['dragonkin_flame','ice_dragon_x_atk1']);
 for(const [id,el] of [['dragonkin_flame','fire'],['ice_dragon_x_atk1','ice']]){
  await play(id,{label:'150-'+el,fx:{selector:'#tbAnimLayer .fx-element-'+el,art:el},after:(a,b)=>assert.ok(b.enemies[b.target].hp<a.enemies[a.target].hp)});
  if(el==='ice'&&primary){/* actual ice clip serves frost crust evidence; separate screenshot is captured during next real ice hit */await hand(['ice_dragon_x_atk1']);await play('ice_dragon_x_atk1',{label:'145-ice',fx:{selector:'#tbAnimLayer .fx-element-ice',art:'ice'},after:(a,b)=>assert.ok(b.enemies[b.target].hp<a.enemies[a.target].hp)});}
 }
 }
 if((scene==='all'||scene==='elements')&&(primary||process.env.TB_COMBAT_ALL_ELEMENTS==='1')){
  phase('actual-water-earth-dark');await newHero('Стихия QA','elemental','water');
  for(const [i,branch,id,el] of [[0,'water','water_x_atk1','water'],[1,'earth','earth_x_atk1','earth'],[2,'darkness','darkness_x_atk1','dark']]){
   if(i>0){await page.evaluate(({branch,count})=>{window.__v210StatusQA.branch(branch);window.__v210StatusQA.stage(count)},{branch,count});await dismiss();}
   await hand([id]);await play(id,{label:'150-'+el,fx:{selector:'#tbAnimLayer .fx-element-'+el,art:el},after:(a,b)=>assert.ok(b.enemies[b.target].hp<a.enemies[a.target].hp)});
  }
 }
 phase('battle-leave-cleanup');await page.evaluate(()=>window.TowerboundReworkUI.showMap());await page.waitForFunction(()=>!document.querySelector('.new-battle-wrap'));assert.equal(await page.locator('.v210-arena-canvas').count(),0,'status extension has no new raster');
 console.log('COMBAT_STATUS_NATIVE',browserName,viewport,motion,scene,'real receipt and cleanup checks');
}});
(async()=>{
 // Fresh process for independent native WebKit scenes avoids accumulated
 // remount/compositor pressure; each scene still runs every viewport/motion.
 // Chromium keeps its established uninterrupted full journey and captures.
 const scenes=process.env.TB_COMBAT_SCENE?[process.env.TB_COMBAT_SCENE]:(process.env.TB_BROWSER==='webkit'?['bishop','block','assassin','elements']:['all']);
 const failures=[];
 for(const scene of scenes){assert.ok(['all','bishop','block','assassin','elements'].includes(scene));try{await runScene(scene);}catch(e){failures.push({scene,error:String(e)});console.error(e);}}
 assert.deepEqual(failures,[],'all independent combat status journeys must pass');
})().catch(e=>{console.error(e);process.exitCode=1;});
