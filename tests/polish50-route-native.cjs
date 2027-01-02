"use strict";
const {chromium}=require(process.env.TB_PLAYWRIGHT_PATH||'playwright'),fs=require('fs'),path=require('path'),{execFile}=require('child_process'),{promisify}=require('util'),assert=require('assert/strict');
const fetchFile=promisify(execFile),base='https://matros1188q.github.io/towerbound-relic-arena/',root=path.resolve(process.env.TB_OUTPUT||process.cwd()),gameRoot=path.resolve(process.env.TB_ROOT||path.join(__dirname,'..')),ref='23a5a2ec10edf2661e18228bd2c964e90011260a',cached=gameRoot,overlay=gameRoot,candidate=gameRoot,assetCache=path.join(root,'asset-cache');
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-balance-audit"}},getSeasonElection:async()=>({data:{source:"closed_season_poll",seasonId:Math.floor(Date.now()/2592000000),serverNow:new Date().toISOString(),selectedChoice:null}}),queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},rpc:async()=>({data:null,error:null}),functions:{invoke:async()=>({data:null,error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const source=fs.readFileSync(path.join(gameRoot,'rpg-rework-ui.js'),'utf8'),anchor='  const balanceSnapshot=()=>{';
assert.equal(source.split(anchor).length,2);
const injected=source.replace(anchor,`
  window.__curveAudit={
   load:(fixture)=>{if(!window.__TB_BALANCE_TEST_MODE)throw Error('not in QA');clearPendingTurnTimer();if(battle)battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;battle=null;postBattleSummary=null;trainingSession=null;guildRaid=null;dailyBossSession=null;routeChoice="standard";const data=JSON.parse(JSON.stringify(fixture));for(const key of Object.keys(engine.state))delete engine.state[key];Object.assign(engine.state,data.state);selectedId=engine.state.activeCharacterId;selectedStage=data.floor;window.__curveSeed=Number(data.seed)*10000+data.floor;screen="map";document.querySelectorAll('.tb-map-event-overlay,.tb-expedition-overlay,.tb-victory-overlay,.tb-victory-modal,.card-reward-overlay,.tb-relic-reward-overlay,.tb-level-up-overlay').forEach(n=>n.remove());beginExpeditionBattle(data.plan);return true;},
   actions:()=>{const c=live(),b=battle;if(!c||!b||b.actor?.type!=="player")return null;const target=b.enemies.find(e=>e.index===b.targetIndex&&e.alive&&e.hp>0);if(!target)return null;return {hp:c.run.playerHp,max:engine.maxHp(c),target:target.hp,maxEnemy:target.maxHp,incoming:b.enemies.filter(e=>e.alive&&e.hp>0).reduce((a,e)=>a+enemyIntentDamage(e,e.intent),0),block:b.cardBlock||0,energy:c.currentEnergy,round:b.round,choices:c.hand.map((card,index)=>{const plan=previewCardOutcome(card,target);if(!plan||plan.lock||plan.deadFromCost)return null;let damage=Object.values(plan.byTarget||{}).reduce((a,x)=>a+(Number(x.damage)||0)+(Number(x.shieldDamage)||0)*.8,0);return {index,id:card.id,cost:plan.price.cost,damage,block:plan.block,heal:plan.heal,effects:plan.effects,targetHP:target.hp}}).filter(Boolean)};},
   use:(i)=>{if(!battle||battle.actor?.type!=="player")return false;const before=battle.cardsPlayedThisTurn;resolveCardPlay(i);return !battle||battle.cardsPlayedThisTurn!==before;},
   turn:()=>{if(!battle||battle.actor?.type!=="player")return false;endPlayerTurn();return true;},
   target:(focused)=>{if(!battle)return;const t=battle.enemies.filter(e=>e.alive&&e.hp>0).sort((a,b)=>focused&&a.type!==b.type?(a.type==="boss"?-1:b.type==="boss"?1:0):(a.role==="healer"?-1:b.role==="healer"?1:a.hp-b.hp))[0];if(t&&t.index!==battle.targetIndex)setBattleTarget(t.index);}
  };
`+anchor);
(async()=>{
 const browser=await chromium.launch({...(process.env.TB_BROWSER?{executablePath:process.env.TB_BROWSER}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 const p=await browser.newPage({viewport:{width:440,height:956},hasTouch:true,isMobile:true,deviceScaleFactor:1,locale:'ru-RU',timezoneId:'Europe/Moscow',serviceWorkers:'block'});
 await p.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;window.__TB_BALANCE_SYNC_TURNS=true;window.__curveSeed=17;Math.random=()=>{window.__curveSeed=(Math.imul(window.__curveSeed,1664525)+1013904223)>>>0;return window.__curveSeed/4294967296;}});
 const errors=[],loading=new Map();
 p.on('pageerror',e=>{errors.push(String(e));console.log('ERROR',String(e))});p.on('console',m=>{if(m.type()==='error'&&/\[Towerbound\].*(failed|error)/i.test(m.text()))console.log('GAMEERROR',m.text().slice(0,200))});
 await p.route('**/*',async r=>{let u=r.request().url();if(u==='https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js')return r.fulfill({contentType:'application/javascript',path:require.resolve('phaser/dist/phaser.min.js')});if(!u.startsWith(base))return r.abort();let f=decodeURIComponent(u.slice(base.length).split('?')[0])||'index.html';if(f==='towerbound-cloud.js')return r.fulfill({contentType:'application/javascript',body:cloud});if(f==='rpg-rework-ui.js')return r.fulfill({contentType:'application/javascript',body:injected});if(/\.(mp3|wav|ogg|mp4)$/i.test(f))return r.abort();for(let x of [path.join(root,f),path.join(candidate,f),path.join(overlay,f),path.join(cached,f),path.join(assetCache,f)])if(fs.existsSync(x)&&fs.statSync(x).isFile())return r.fulfill({path:x});try{if(!f.startsWith('assets/')&&!f.startsWith('configs/')&&!(/\.(webp|png|jpg|svg|woff2?)$/.test(f)))return r.abort();let x=path.join(assetCache,f);if(!loading.has(f)){fs.mkdirSync(path.dirname(x),{recursive:true});loading.set(f,fetchFile('curl',['-fLsS','--max-time','15','https://raw.githubusercontent.com/matros1188q/towerbound-relic-arena/'+ref+'/'+f,'-o',x]).finally(()=>loading.delete(f)));}await loading.get(f);await r.fulfill({path:x})}catch(e){await r.abort()}});
 await p.goto(base+'?local-balance-native=1',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.TowerboundBalanceQA?.engine?.(),null,{timeout:60000});await p.waitForTimeout(1000);
 const requested=(process.env.CASES||'assassin-bleed-17-10,assassin-bleed-17-50').split(',');
 const output=[];
 for(const test of requested){
  const fixture=JSON.parse(fs.readFileSync(path.join(root,'fixtures',test+'.json'),'utf8'));
  const errorStart=errors.length;
  await p.evaluate(f=>window.__curveAudit.load(f),fixture);
  await p.waitForFunction(()=>window.TowerboundBalanceQA.inspect().battle?.actorType==='player',null,{timeout:15000});
  const first=await p.evaluate(()=>TowerboundBalanceQA.inspect());
  if(process.env.SHOTS==='1')await p.screenshot({path:root+'/native-'+test+'-'+(process.env.FOCUSED==='1'?'focused':'basic')+'-start.png'});
  const focused=process.env.FOCUSED==='1';const data=await p.evaluate(focused=>{
   const QA=TowerboundBalanceQA,H=__curveAudit;let actions=0,turns=0,potions=0,rounds=[],stuck=null;
   for(let n=0;n<600;n++){
    const v=QA.inspect();if(!v.battle||v.screen==="death")break;
    if(v.battle.actorType!=="player"){stuck='actor:'+v.battle.actorType;break;} H.target(focused);
    const a=H.actions();if(!a){stuck='no action state';break;}
    if(a.hp/a.max<.4&&QA.usePotion()){potions++;continue;}
    const need=Math.max(0,a.incoming-a.block);
    const chosen=a.choices.map(x=>({...x,score:(x.damage+Math.min(need,x.block)*(focused?(a.hp/a.max<.4?.8:a.hp/a.max<.6?.25:.01):(.9+(a.hp/a.max<.6?.7:0)))+Math.min(a.max-a.hp,x.heal)*1.5+(Number(x.effects.poison)||0)*4+(Number(x.effects.bleed)||0)*3+(Number(x.effects.burn)||0)*3+(Number(x.effects.vulnerable)||0)*4+(Number(x.effects.weak)||0)*need*.3+(Number(x.effects.draw)||0)*3+(Number(x.effects.energy)||0)*6+(Number(x.effects.strength)||0)*6)/(x.cost+.6)})).sort((a,b)=>b.score-a.score)[0];
    if(chosen&&chosen.score>0&&H.use(chosen.index)){actions++;continue;}
    rounds.push({round:a.round,hp:a.hp,target:a.target,block:a.block});if(!H.turn()){stuck='end turn denied';break;}turns++;
   }
   const end=QA.inspect();
   return{actions,turns,potions,rounds,stuck,end};
  },focused);
  const result={test,focused,first:{hp:first.character.hp,max:first.character.maxHp,level:first.character.level,enemies:first.battle.enemies},actions:data.actions,turns:data.turns,potions:data.potions,stuck:data.stuck,screen:data.end.screen,highest:data.end.character.highestEver,remaining:data.end.character.hp,maxHp:data.end.character.maxHp,summary:data.end.summary,errors:errors.slice(errorStart),rounds:data.rounds};
  output.push(result);console.log(JSON.stringify(result));
  if(process.env.SHOTS==='1')await p.screenshot({path:root+'/native-'+test+'-'+(focused?'focused':'basic')+'-end.png'});
  fs.writeFileSync(root+'/'+(process.env.RESULT_NAME||'native-results')+'-'+(focused?'focused':'basic')+'.json',JSON.stringify(output));
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
