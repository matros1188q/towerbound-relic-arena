'use strict';
// Actual modifier renderer and click closure on disposable real engine; no persistence.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const clone=x=>JSON.parse(JSON.stringify(x)),now=Date.UTC(2026,11,23),day=Math.floor(now/86400000)%config.heroic.map_modifiers.length;let draws=0;
const e=createEngine(clone(config),{now:()=>now,random:()=>((++draws*31)%997)/997}),made=e.createCharacter('Артур','assassin'),c=e.state.characters.find(x=>x.id===made.id);
e.state.season={id:Math.floor(now/(config.seasons.season_length_days*86400000)),modifier:clone(config.seasons.modifiers.find(x=>x.id===config.heroic.map_modifiers[day].id))};
c.run.offeredModifierIds=['elite_bounty','iron_skin','glass_cannon'];
const nodes=[],styles=[],saves=[],errors=[];
function element(){return{className:'',dataset:{},innerHTML:'',get isConnected(){return nodes.includes(this)},addEventListener(key,fn){this[key]=fn},querySelector(){return null},remove(){const i=nodes.indexOf(this);if(i>=0)nodes.splice(i,1)}}}
const document={createElement:element,getElementById:id=>styles.find(x=>x.id===id)||null,querySelector:selector=>nodes.find(x=>'.'+x.className===selector)||null,head:{appendChild(n){styles.push(n)}},body:{appendChild(n){nodes.push(n)}}};
const ctx=vm.createContext({document,engine:e,balance:e.balance,live:()=>c,esc:x=>String(x??''),save:()=>saves.push(clone(e.state)),render(){},notify:x=>errors.push(x)});
const start=source.indexOf('function modifierRatio('),end=source.indexOf('async function resetTalentTree(',start);assert(start>=0&&end>start);vm.runInContext(source.slice(start,end),ctx);
const state=()=>JSON.stringify(e.state),before=state(),beforeDraws=draws;ctx.showSeasonModifiersOverlay();let modal=document.querySelector('.tb-season-modifiers-overlay');
assert(modal);assert.match(modal.innerHTML,/data-modifier-source="daily" data-modifier-status="duplicate"/);assert.match(modal.innerHTML,/Не суммируется/);assert.match(modal.innerHTML,/до трёх/i);assert.equal((modal.innerHTML.match(/data-modifier-select="/g)||[]).length,3);assert.match(modal.innerHTML,/Не действуют в карточном бою/);
assert.equal(state(),before);assert.equal(draws,beforeDraws);assert.equal(saves.length,0);
const previous=modal,click=(node,id)=>node.click({target:{closest:s=>s==='[data-modifier-select]'?{dataset:{modifierSelect:id}}:null}});
const safeState=clone(e.state);safeState.characters[0].run.runModifierId='iron_skin';click(modal,'iron_skin');assert.equal(c.run.runModifierId,'iron_skin');assert.equal(state(),JSON.stringify(safeState));assert.equal(draws,beforeDraws);assert.equal(saves.length,1);
modal=document.querySelector('.tb-season-modifiers-overlay');assert.notEqual(previous,modal);assert.match(modal.innerHTML,/data-modifier-select="iron_skin" aria-pressed="true"/);click(previous,'elite_bounty');assert.equal(c.run.runModifierId,'iron_skin');click(modal,'last_stand');assert.equal(c.run.runModifierId,'iron_skin');assert.equal(saves.length,1);
e.beginStage(c.id,1);ctx.showSeasonModifiersOverlay();modal=document.querySelector('.tb-season-modifiers-overlay');assert.match(modal.innerHTML,/УСЛОВИЯ ТЕКУЩЕГО ЗАБЕГА/);assert.equal((modal.innerHTML.match(/data-modifier-select="/g)||[]).length,0);assert.match(modal.innerHTML,/Действует до конца забега/);assert.match(modal.innerHTML,/Бесконечная Башня использует только свой сезон/);
console.log('PASS actual UI shows duplicate exclusion, candidate projection, one real choice, no reroll, stale button and active lock');
