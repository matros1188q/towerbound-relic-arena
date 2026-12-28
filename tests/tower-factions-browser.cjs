'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{runNative}=require('./visual210-p2-native.cjs');
if(process.env.TB_CHROMIUM_PATH){const {chromium}=require('playwright'),launch=chromium.launch.bind(chromium);chromium.launch=o=>launch({...o,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(o.args||[]),'--disable-dev-shm-usage','--disable-gpu']});}
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const s=fs.readFileSync(file,'utf8'),marker='\n boot();\n';assert.equal(s.split(marker).length,2);
 return s.replace(marker,`\n window.__factionQA={
 floor(){const c=live();c.progress.currentStage=8;c.progress.highestEver=7;c.run.active=true;c.run.stage=null;c.run.expeditionMap=null;c.run.mapEvents={};selectedStage=8;screen="map";render();},
 route(){const c=live(),A=window.TowerboundExpeditionMap,m=c.run.expeditionMap;let limit=0;while(!A.availableNodes(m).some(n=>n.id==="boss")){if(++limit>12)throw Error("No final path");const n=A.availableNodes(m).find(x=>x.routeId==="standard")||A.availableNodes(m)[0];A.selectNode(m,n.id);A.completeCurrentNode(m);}renderExpeditionMap();},
 weaken(){const c=live(),e=battle.enemies.find(x=>x.alive);e.hp=1;e.shield=0;loadBattleEnemy(e.index);c.hand=[createCardInstance("strike")];c.currentEnergy=3;render();},
 inspect:()=>({hero:live(),map:live().run.expeditionMap})
 };\n boot();\n`);
};
runNative({domain:'tower-factions',intercept,fixture:async({page,tap,dismiss,hero,phase,viewport})=>{
 const cap=async(name,selector)=>{if(process.env.TB_CAPTURE){const dir=process.env.TB_CAPTURE;fs.mkdirSync(dir,{recursive:true});await page.locator(selector).first().screenshot({path:path.join(dir,name+'-'+viewport.width+'x'+viewport.height+'.png')});}};
 await hero({classId:'assassin',branch:'poison',level:55});await page.evaluate(()=>__factionQA.floor());await dismiss();
 phase('faction choice with real mobile art and permanent membership');
 await tap('#tbRpg .tb-v2[data-screen="map"] .tb-gates-start[data-action="start"]');await page.locator('.tb-living-tower .tb-lt-screen').waitFor();
 await tap('[data-living-panel="factions"]');await page.locator('.tb-lt-faction-page').waitFor();
 assert.equal(await page.locator('.tb-lt-faction-link').count(),3);
 for(const id of ['wardens','archivists','hunters']){
  await tap('[data-living-panel="faction:'+id+'"]');const card=page.locator('.tb-faction-card[data-faction="'+id+'"]'),img=card.locator('.tb-faction-art img');await card.waitFor();await img.scrollIntoViewIfNeeded();assert(await img.evaluate(im=>im.complete&&im.naturalWidth>0||im.decode().then(()=>im.naturalWidth>0)));const box=await card.boundingBox();assert(box.width<=viewport.width&&box.x>=0);assert.equal(await card.locator('[data-faction-join]').count(),1);await cap('faction-'+id,'.tb-faction-card');await tap('.tb-lt-page-back[data-living-panel="factions"]');
 }
 await tap('[data-living-panel="faction:wardens"]');
 await tap('button[data-faction-join="wardens"]');
 await page.waitForFunction(()=>TowerboundRework.state.characters[0].progression?.towerFaction?.id==='wardens');
 assert.equal(await page.locator('button[data-faction-join]').count(),0);
 assert.match(await page.locator('.tb-lt-factions').innerText(),/Репутация 0 \/ 100/);
 await cap('faction-joined','.tb-faction-card');
 await tap('.tb-lt-page-back[data-living-panel="route"]');phase('real final combat receipt increments faction quests');
 await page.evaluate(()=>__factionQA.route());
 await tap('.tb-lt-card[data-living-choice="boss"]');await tap('.tb-lt-enter');
 await page.locator('#tbRpg .tb-v2[data-screen="battle"]').waitFor();await page.evaluate(()=>__factionQA.weaken());
 await tap('#cardHand [data-card-play="0"]');
 await page.locator('.tb-victory-overlay').waitFor({timeout:20000});
 const state=await page.evaluate(()=>{const q=TowerboundRework.state.characters[0];return {f:q.progression.towerFaction,highest:q.progress.highestEver,receipt:q.run.expeditionMap?.living?.combat?.final}});
 assert.equal(state.highest,8);assert.equal(state.f.counts.watch,1);assert.equal(state.f.counts.duty,1);assert.equal(state.f.claimed.length,0);assert.equal(state.receipt.firstClear,true);
 await cap('faction-victory','.tb-victory-overlay');
 console.log('FACTIONS_NATIVE_PASS',viewport);
}});
