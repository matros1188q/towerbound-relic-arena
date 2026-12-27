'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {runNative}=require('./visual210-p2-native.cjs');
const intercept=({url,file})=>{
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 const src=fs.readFileSync(file,'utf8');
 return src.replace(' boot();',` window.__reserveQA=()=>{const c=live(),M=window.TowerboundExpeditionMap;c.progress.currentStage=1;engine.beginStage(c.id,1);const ids=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];c.run.active=true;c.run.deckCardIds=ids;c.run.deckReserve=['dagger'];c.unlockedCards.push('dagger');c.deck=ids.map(createCardInstance);c.hand=[];c.discard=[];c.exhaustPile=[];c.cardDeckVersion=3;let map,node;for(let i=0;i<100&&!node;i++){map=M.createMap(1,'reserve-qa-'+i);node=map.nodes.find(n=>n.type==='rest');}if(!node)throw Error('Missing rest fixture');c.run.expeditionMap=map;map.currentNodeId=node.id;node.status='current';showRestNodeOverlay('home');return{heroId:c.id,nodeId:node.id,saved:engine.equippedSavedDeck(c.id).cards};};boot();`);
};
runNative({domain:'reserve-unique-identity',intercept,fixture:async({page,hero,dismiss,tap,phase})=>{
 await hero({classId:'duelist',branch:'rapier',level:10});await dismiss();
 const initial=await page.evaluate(()=>window.__reserveQA());
 phase('actual rest reserve replacement');
 const overlay=page.locator('.tb-rest-node-overlay');await overlay.waitFor();await tap('button.tb-camp-option:has-text("Резерв колоды")');
 const select=page.locator('[data-run-swap-out]');await select.waitFor();const outgoing=await select.inputValue();await page.locator('[data-run-swap-in]').selectOption('dagger');
 await tap('[data-run-swap]');
 const after=await page.evaluate(({heroId,nodeId})=>{const e=TowerboundBalanceQA.engine(),c=e.state.characters.find(x=>x.id===heroId),cards=[...c.deck,...c.hand,...c.discard,...c.exhaustPile];return {cards:cards.map(x=>({id:x.id,instance:x.instanceId})),ids:c.run.deckCardIds,reserve:c.run.deckReserve,saved:e.equippedSavedDeck(c.id).cards,status:TowerboundExpeditionMap.getNode(c.run.expeditionMap,nodeId)?.status};},initial);
 assert.equal(after.cards.length,15);assert.equal(new Set(after.cards.map(c=>c.instance)).size,15);assert(after.ids.includes('dagger'));assert(!after.cards.some(c=>c.instance===outgoing));assert.deepEqual(after.saved,initial.saved);assert(!after.reserve.includes('dagger'));assert.equal(after.status,'cleared');
 console.log('actual rest reserve swap preserved all 15 unique identities and permanent loadout');
}});
