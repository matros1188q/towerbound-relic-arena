'use strict';
const assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const cloudBody=`window.__TB_AUDIT_LOCAL_CLOUD=true;window.__arenaPending=[];window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:'qa-isolated-account'}},queueSave:()=>{},flushSave:async()=>true,status:()=>({kind:'online'}),client:{auth:{onAuthStateChange(){}},rpc:async()=>({data:null,error:null}),functions:{invoke(name,{body}){return new Promise(resolve=>window.__arenaPending.push({name,body,resolve}));}}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);`;
runNative({domain:'arena-scope-native',cloudBody,fixture:async({page,hero,dock,dismiss,tap,phase})=>{
 await hero({name:'Первый QA',classId:'assassin',branch:'bleed',level:10});await dismiss();
 const ids=await page.evaluate(()=>{const e=window.TowerboundBalanceQA.engine(),first=e.state.characters[0],second=e.createCharacter('Второй QA','duelist');e.state.activeCharacterId=first.id;return{first:first.id,second:second.id};});
 const count=()=>page.evaluate(()=>window.__arenaPending.length);
 phase('first real arena entry, pending mocked RPC');await tap('[data-action="open-pvp"]');await page.waitForFunction(()=>window.__arenaPending.length===1,null,{polling:100});
 assert.match(await page.locator('.tb-at-home-status').innerText(),/Подключение/);
 await tap('.tb-at-header [data-action="close-activity"]');await dock('account');
 await tap('[data-action="return-character-select"]');await page.locator('.tb-hero-roster').waitFor();
 await tap('[data-pick="'+ids.second+'"]');await tap('.tb-enter-tower');await dismiss();
 phase('new real hero request while first still pending');await tap('[data-action="open-pvp"]');await page.waitForFunction(()=>window.__arenaPending.length===2,null,{timeout:5000,polling:100});assert.equal(await count(),2);
 await page.evaluate(id=>window.__arenaPending[0].resolve({data:{status:'none',characterId:id}}),ids.first);await page.waitForTimeout(150);
 assert.match(await page.locator('.tb-at-home-status').innerText(),/Подключение/);assert.equal(await page.locator('[data-arena-primary]').count(),0,'old hero response cannot unlock new hero controls');
 await page.evaluate(id=>window.__arenaPending[1].resolve({data:{status:'none',characterId:id}}),ids.second);await page.locator('[data-arena-primary]:not([disabled])').waitFor();assert.match(await page.locator('[data-arena-primary]').innerText(),/Найти соперника/);
 assert.equal(await page.evaluate(()=>window.TowerboundBalanceQA.engine().state.activeCharacterId),ids.second);
}}).catch(e=>{console.error(e);process.exitCode=1;});
