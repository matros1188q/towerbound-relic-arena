const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const read=name=>fs.readFileSync(require('node:path').join(__dirname,'..',name),'utf8');
const ui=read('rpg-rework-ui.js');
const noop=()=>{};
function element(){return {style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function run(id){
 const root=element(),body=element(),section=element();let panel;
 const engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?root:null,createElement(tag){let el=element();if(tag==='dialog'){panel=el;el.querySelector=()=>section}return el}};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,crypto,structuredClone,innerWidth:390,innerHeight:844,TowerboundReworkReady:Promise.resolve(engine),TowerboundSaveManager:{load:()=>null},__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true};
 ctx.window=ctx;vm.createContext(ctx);
 for(let file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(ui.replace(' boot();',' window.testState=()=>battle;window.council=openTactics;window.showFight=battleScreen;boot();'),ctx);
 await new Promise(setImmediate);
 const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',id);engine.state.characters[0].run.active=true;qa.startStage(1);
 const before=qa.snapshot();
 assert.ok(before.battle,'battle '+before.screen);
 assert.match(ctx.showFight(),/open-tactics/);
 ctx.council();assert.ok(panel?.open);
 for(let view of [0,1,2]){panel.onclick({target:{closest:()=>({dataset:{view}})}});assert.match(section.innerHTML,[/В руке/,/противника/,/Добор/][view]);assert.doesNotMatch(section.innerHTML,/NaN|undefined/)}
 assert.deepEqual(qa.snapshot(),before);
 panel.close();
 const state=ctx.testState(),enemy=state.enemies[0];
 enemy.type="boss";enemy.phase=3;enemy.intent={type:"boss_double",label:"Двойная атака"};
 ctx.council();
 panel.onclick({target:{closest:()=>({dataset:{view:"1"}})}});
 assert.match(section.innerHTML,/Двойная атака/);
 panel.close();
 qa.endTurn();
 assert.ok(!qa.snapshot().battle||qa.snapshot().battle.round>before.battle.round);
 console.log(id,'OK');
}
(async()=>{for(let id of Object.keys(balance.classes.classes))await run(id)})().catch(e=>{console.error(e.stack.slice(0,680));process.exitCode=1});

const source=ui.slice(ui.indexOf('function tacticalPrice('),ui.indexOf('// End of pure tactical'));
const api={};
vm.runInNewContext(source,api);
const hero={classId:'duelist',currentEnergy:1,run:{}};
const row=(cost,damage,block,type='attack',effects={})=>({card:{cost,type},damage,block,effects});
const rows=[row(2,8,0),row(1,0,10,'skill'),row(1,4,0),row(0,0,0,'skill',{nextCardCostReduction:1})];
const plan=(guard,state={})=>Array.from(api.tacticalPlan(rows,hero,state,guard,7),r=>rows.indexOf(r));
assert.deepEqual(plan(false),[3,0]);
assert.deepEqual(plan(true),[1,3,2]);
assert.equal(api.tacticalPrice(rows[1].card,hero,{duelistFreeSkill:true}).cost,0);
assert.equal(api.tacticalPrice(rows[2].card,hero,{duelistFreeSkill:true}).cost,1);
api.engine={familiarPrice:()=>true};assert.equal(api.tacticalPrice(rows[2].card,hero,{}).cost,0);assert.equal(api.tacticalPrice(rows[2].card,hero,{familiarPreviewDisabled:true}).cost,1);delete api.engine;
assert.ok(api.tacticalLock({finisher:true},hero,{}));
assert.deepEqual(plan(false,{cardsPlayedThisTurn:20}),[]);
const result=api.tacticalForecast([{stunned:true},{intent:{type:'boss_guard'}},{},{}],8,3,()=>[10,6]);
assert.equal(result.total,32);
assert.equal(result.loss,22);
assert.equal(api.tacticalPiles([{id:'a'},{id:'a'},{id:'a',isUpgraded:true}])[0].count,2);
