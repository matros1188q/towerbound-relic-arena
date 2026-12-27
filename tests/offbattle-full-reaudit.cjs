'use strict';
// Local native mobile audit. Exact production runtime + disposable hero and
// isolated synthetic network response. Never logs into or writes live saves.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {serverFor,setupPage,realTouch,realDock,localHero,dismissOrdinary}=require('./visual210-p2-native.cjs');
const root=process.cwd(),out=process.env.TB_REAUDIT_DIR||'/tmp/tb-reaudit';
fs.mkdirSync(out,{recursive:true});
const src=fs.readFileSync(path.join(root,'tests/community-native-audit.cjs'),'utf8');
let cloud=src.slice(src.indexOf('function fakeCloud(){'),src.indexOf('\n(async()=>')).trim();
cloud=cloud.replace('const data=({','const data=({tb_guild_rank_status:{verification:"guild_week_receipts_not_anticheat",weekStart:"2026-12-21",total:2,rows:[{rank:1,name:"Стражи Алого Дозора",tag:"TWR",members:3,progressBps:1640,completedTasks:3,isMine:true},{rank:2,name:"Лунный дозор",tag:"LUNA",members:2,progressBps:950,completedTasks:1,isMine:false}],mine:{rank:1,name:"Стражи Алого Дозора",tag:"TWR",members:3,progressBps:1640,completedTasks:3,isMine:true}},');
const cloudBody='('+cloud+')();';
const cases=[{width:440,height:956},{width:375,height:812}].filter(v=>!process.env.TB_AUDIT_VIEWPORT||v.width+'x'+v.height===process.env.TB_AUDIT_VIEWPORT);
async function run(browser,url,viewport){
 const tag=viewport.width+'x'+viewport.height,page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),rows=[],errors=[],bad=[];
 page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))bad.push([r.status(),r.url().slice(url.length)])});
 const tap=async(sel,opts)=>{await realTouch(page,sel,{timeout:3500,...opts});await page.waitForTimeout(100)};
 const quiet=()=>dismissOrdinary(page).catch(()=>{});
 const nav=async s=>{await quiet();await realDock(page,s);await page.waitForTimeout(120)};
 const prof=async s=>{await quiet();await tap('.tb-sheet-tabs [data-tab="'+s+'"]')};
 const sub=async s=>{if(['collection','relics','stash','merchant'].includes(s))await tap('.tb-forge-subnav-more>summary');await tap('.tb-forge-subnav [data-tab="'+s+'"],.tb-dev-tabs [data-tab="'+s+'"]')};
 const pclose=()=>tap('#tbProgressionOverlay button[data-tbp=close]');
 const shot=async label=>{
  await page.waitForTimeout(200);
  await page.evaluate(async()=>{let images=[...document.images].filter(i=>{let r=i.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight});await Promise.race([Promise.allSettled(images.map(i=>i.decode())),new Promise(r=>setTimeout(r,1500))]);});
  const data=await page.evaluate(()=>{
   const shown=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&!e.closest('[hidden],[aria-hidden=true]')};
   const visible=e=>{const r=e.getBoundingClientRect();return shown(e)&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth};
   const rect=e=>{const r=e.getBoundingClientRect();return ['x','y','width','height'].map(k=>Math.round(r[k]))};
   const controls=[...document.querySelectorAll('button,a[href],summary,select,[role=button],input')].filter(visible).map(e=>{const r=e.getBoundingClientRect();const hit=[[.5,.5],[.5,.25],[.5,.75],[.25,.5],[.75,.5]].some(([x,y])=>e.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y)));return {text:(e.getAttribute('aria-label')||e.innerText||'').trim().replace(/\s+/g,' ').slice(0,100),data:{...e.dataset},rect:rect(e),disabled:!!e.disabled,hit}});
   return {screen:document.querySelector('#tbRpg .tb-v2')?.dataset.screen,profile:document.querySelector('.tb-sheet-tabs .is-active')?.dataset.tab,docWidth:document.documentElement.scrollWidth,innerWidth,controls,overflow:[...document.querySelectorAll('main,section,nav,[role=dialog]')].filter(visible).filter(e=>e.scrollWidth>e.clientWidth+4).slice(0,15).map(e=>({class:e.className,sw:e.scrollWidth,cw:e.clientWidth})),images:[...document.images].filter(visible).filter(i=>i.complete&&!i.naturalWidth).map(i=>i.getAttribute('src')),body:document.body.innerText.trim().slice(-6000)};
  });
  const file=tag+'-'+label+'.png';await page.screenshot({path:path.join(out,file),animations:'disabled',timeout:15000});
  rows.push({label,file,...data});console.log('SCREEN',tag,label,'overflow',data.docWidth-data.innerWidth,'broken',data.images.length);
  fs.writeFileSync(path.join(out,tag+'-results.json'),JSON.stringify({viewport,rows,errors,bad},null,2));
 };
 const attempt=async(label,fn)=>{try{await fn();await shot(label)}catch(e){console.error('FAIL',tag,label,String(e).slice(0,500));rows.push({label,error:String(e)});await shot(label+'-FAILED').catch(()=>{});}};
 const state=()=>page.evaluate(()=>{const E=TowerboundRework,c=E.state.characters[0];return {silver:c.silver,gear:c.gear[0]?.id,core:c.bag.filter(x=>x.type==='craft_material').reduce((n,x)=>n+(x.quantity||0),0),stones:c.bag.filter(x=>x.type==='enhancement_stone').map(x=>[x.level,x.quantity||1]),calendar:c.progression?.calendar,sound:E.state.account.settings?.sound_enabled}});
 const receipt=async(label,action)=>{const a=await state();await attempt(label,action);const b=await state();console.log('RECEIPT',tag,label,JSON.stringify({before:a,after:b}));return [a,b]};
 try{
  await setupPage(page,{url,cloudBody,seed:2712});await shot('roster-empty');
  await attempt('hero-creation',()=>tap('.tb-character-select-shell [data-action=new]'));
  await attempt('female-creation',()=>tap('.tb-forge-dialog [data-creation-gender=female]'));
  await tap('.tb-forge-actions [data-action=close]');
  await localHero(page,{classId:'assassin',branch:'poison',level:35,name:'Тестовый герой',deck:true});await quiet();await shot('map');
  for(const [name,open,close] of [['all-floors','tower-map-focus','tower-map-close'],['rewards','open-rewards','close-activity'],['daily-boss','open-daily-boss','close-activity'],['season-modifiers','open-season-modifiers',null]]){await attempt(name,()=>tap('[data-action='+open+']'));if(close)await tap('[data-action='+close+']');else await tap('[data-season-modifiers-close]');}
  await attempt('lira-dialog',()=>tap('.tb-lira-orb'));await quiet();
  await page.evaluate(()=>{const E=TowerboundRework,c=E.state.characters[0],item=(id,name,rarity,attack)=>({id,name,slot:'weapon',type:'equipment',rarity,classId:'assassin',branchId:'poison',stats:{attack,health:25,defense:10},itemLevel:25,refine:0,socketsAvailable:1,installedGems:[]});c.gear[0]=item('qa-sword-a','Теневой клинок','Обычная',10);c.bag.push(item('qa-sword-b','Клинок испытания','Эпическая',80),{id:'qa-core',type:'craft_material',quantity:200},{id:'qa-refine',type:'refine_stone',quantity:5},{id:'qa-chisel',type:'chisel',quantity:2});c.silver=10000;});
  await attempt('living-tower',()=>tap('#tbRpg .tb-v2[data-screen=map] [data-action=start]'));
  await attempt('living-reflection',()=>tap('button[data-living-world=reflection]'));
  await attempt('living-factions',()=>tap('[data-living-panel=factions]'));
  await tap('button[data-living-panel=route]');await tap('button[data-action=expedition-back]');
  await attempt('arena-menu',()=>tap('[data-action=open-pvp]'));await tap('[data-action=close-activity]');
  await attempt('profile-stats',()=>nav('profile'));
  await attempt('talents',()=>prof('talents'));
  await attempt('talent-learn',()=>tap('.tb-tn-buy:not([disabled]),[data-tree-node]:not([disabled])'));
  await attempt('talent-search',()=>page.locator('input[placeholder*="талант"]').fill('Ядовитая'));
  await attempt('gear',()=>prof('gear'));
  await tap('[data-action=forge-slot-open][data-slot-index="0"]');
  await attempt('gear-comparison',()=>tap('[data-forge-item=qa-sword-b]'));
  const [beforeEquip,afterEquip]=await receipt('gear-equip',()=>tap('[data-equip="qa-sword-b"]'));assert.equal(beforeEquip.gear,'qa-sword-a');assert.equal(afterEquip.gear,'qa-sword-b');
  await tap('[data-action=forge-slot-close]');
  for(const s of ['bag','collection','presets','relics','stash','merchant'])await attempt('gear-'+s,async()=>{await prof('gear');await sub(s)});
  await attempt('development',()=>prof('craft'));
  for(let i=0;i<5;i++){const [a,b]=await receipt('create-stone-'+(i+1),()=>tap('[data-craft-stone]:not([disabled])'));assert.equal(a.core-b.core,20)}
  await attempt('development-merge',()=>tap('[data-action=development-mode][data-mode=merge]'));
  const [a,b]=await receipt('stone-merge',()=>tap('[data-merge]:not([disabled])'));assert.equal(a.stones.length,5);assert.deepEqual(b.stones,[[2,1]]);
  for(const s of ['speedrun','paragon'])await attempt('development-'+s,async()=>{await prof('craft');await sub(s)});
  await attempt('deck',()=>prof('skills'));
  await attempt('deck-card',()=>tap('[data-deck-card]'));await tap('.tb-dkx-close');
  await attempt('deck-collection',()=>tap('[data-deck-view=all]'));
  await attempt('hall',()=>prof('extra'));
  for(const s of ['hall-familiars','hall-nemesis','hall-trophies','hall-paragon']){await attempt(s,async()=>{await prof('extra');await tap('.tb-hall-tile[data-tab="'+s+'"]')});if(s==='hall-familiars'){for(const id of ['owl','raven','bat','golem','wolf'])await attempt('familiar-'+id,()=>tap('[data-hall-familiar='+id+']'));await attempt('familiar-chest',()=>tap('[data-tab=hall-chest]'));await tap('.tb-hall-back');}}
  await attempt('progress',()=>nav('progress'));
  for(const s of ['chapter','calendar','mastery','achievements','bosses','trophies','all']){await attempt('progress-'+s,()=>tap('[data-progress-view="'+s+'"]'));if(s==='calendar'){const [a,b]=await receipt('calendar-claim',()=>tap('[data-tbp=calendar]:not([disabled])'));assert.equal(b.silver-a.silver,110);}await tap('[data-progress-view=dashboard]');}
  await attempt('lore',()=>tap('#tbProgressionOverlay [data-progress-tab=lore]'));
  for(const s of ['diary','relationships','legend','history','shards','secret']){await attempt('lore-'+s,()=>tap('[data-lore-page="'+s+'"]'));await tap('[data-lore-page=home]');}
  await attempt('discovery',()=>tap('#tbProgressionOverlay [data-progress-tab=discoveries]'));
  await attempt('discovery-cards',()=>tap('[data-discovery-category=cards]'));await attempt('discovery-card-detail',()=>tap('[data-discovery-entry]'));await tap('[data-discovery-back]');
  await attempt('discovery-relics',()=>tap('[data-discovery-category=relics]'));await attempt('discovery-filters',()=>tap('[data-discovery-toggle]'));await pclose();
  await attempt('shop',()=>nav('shop'));
  const [aShop,bShop]=await receipt('shop-purchase-local',()=>tap('[data-shop-buy=heal_10]'));assert.equal(aShop.silver-bShop.silver,20);
  for(const s of ['event','diamond','exchange'])await attempt('shop-'+s,()=>tap('[data-shop-currency="'+s+'"]'));
  await tap('.tb-shop-close');
  await attempt('account',()=>nav('account'));const [aSetting,bSetting]=await receipt('sound-toggle',()=>tap('.tb-mute-toggle'));assert.notEqual(aSetting.sound,bSetting.sound);
  await attempt('community',()=>nav('community'));
  for(const s of ['friends','guild','pass','rating','endgame','tower']){
   await attempt('community-'+s,async()=>{if(!await page.locator('#socPanel [data-soc=open-friends]').filter({visible:true}).count())await tap('#socPanel button[data-soc=home]');await tap('#socPanel [data-soc="open-'+s+'"]');await page.waitForTimeout(300)});
   if(s==='friends'){for(const t of ['requests','ghosts','search'])await attempt('friends-'+t,()=>tap('[data-friends-tab='+t+']'));}
   if(s==='guild'){for(const t of ['members','chat','treasury','tasks'])await attempt('guild-'+t,()=>tap('[data-guild=tab][data-tab='+t+']'));}
   if(s==='pass')await attempt('pass-quests',()=>tap('[data-eg=pass-tab][data-tab=quests]'));
   if(s==='rating'){await attempt('rating-guild',async()=>{await tap('[data-soc=rating-tab][data-tab=guild]');await page.locator('.tb-guild-rank-row').first().waitFor({timeout:5000});assert.equal(await page.locator('.tb-guild-rank-row').count(),2)});await attempt('rating-season',()=>tap('[data-soc=rating-tab][data-tab=season]'));}
  }
 }catch(e){rows.push({label:'fatal',error:String(e)});console.error('FATAL',tag,e.stack);}
 finally{fs.writeFileSync(path.join(out,tag+'-results.json'),JSON.stringify({viewport,rows,errors,bad},null,2));await page.close();}
 console.log('SUMMARY',tag,JSON.stringify({screens:rows.filter(r=>r.file).length,failures:rows.filter(r=>r.error),errors,bad:bad.length}));
 return {failures:rows.filter(r=>r.error),errors};
}
(async()=>{const {server,url}=await serverFor(root);const browser=await chromium.launch({executablePath:process.env.TB_CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});let result;
try{result=await Promise.all(cases.map(v=>run(browser,url,v)))}finally{await browser.close();server.close()}assert.ok(result.every(x=>x.failures.length===0&&x.errors.length===0),'all real mobile scenarios must pass');
})().catch(e=>{console.error(e);process.exitCode=1});
