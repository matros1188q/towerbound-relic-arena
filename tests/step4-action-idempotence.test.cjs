'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=process.env.TB_TEST_ROOT||path.join(__dirname,'..'),sources=process.env.TB_TEST_SOURCES||root;
const {createEngine}=require(path.join(sources,'rpg-rework-v2.js'));
const balanceDir=path.join(root,'configs/balance');
const balance=Object.fromEntries(fs.readdirSync(balanceDir).filter(x=>x.endsWith('.json')).map(x=>[x.slice(0,-5),JSON.parse(fs.readFileSync(path.join(balanceDir,x),'utf8'))]));
const ui=fs.readFileSync(path.join(sources,'rpg-rework-ui.js'),'utf8'),end=fs.readFileSync(path.join(sources,'endgame-systems.js'),'utf8');
const between=(s,a,b)=>{let i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,`Missing source anchors: ${a}, ${b}`);return s.slice(i,j);};
const line=(s,a)=>{const l=s.split('\n').find(x=>x.trimStart().startsWith(a));assert(l,`Missing source ${a}`);return l.trim();};
const authorHelpers=between(ui,' const recentPurchases=new Map();',' async function handleModernClick(event){');
async function main(){
 let time=Date.UTC(2026,11,23,12),seed=0;
 let engine=createEngine(balance,{now:()=>time,random:()=>((++seed*.61803398875)%1)}),c=engine.createCharacter('QA','assassin');
 const bp=engine.combatPower(c),ghost=id=>({id,online:true,bot:false,classId:'assassin',name:id,bp,stats:{attack:40,maxHp:100,defense:10}});
 engine.matchmakePvp(c.id,ghost('first'));assert.throws(()=>engine.matchmakePvp(c.id,ghost('second')),/заверши текущую дуэль/);
 assert.equal(engine.state.account.pvpDaily.duels,1);assert.equal(engine.state.account.pvpDaily.pending.opponentId,'first');
 engine.resolvePvpDuel(c.id,true);engine.matchmakePvp(c.id,ghost('second'));assert.equal(engine.state.account.pvpDaily.duels,2);
 time+=86400000;engine.matchmakePvp(c.id,ghost('tomorrow'));assert.equal(engine.state.account.pvpDaily.duels,1);assert.equal(engine.state.account.pvpDaily.pending.opponentId,'tomorrow');
 // The actual async UI case: replacing the disabled DOM node cannot open a second search.
 const pvpCase=between(ui,'   case "pvp-match":{','   case "pvp-fight":');
 let author='a',hero={id:'a-hero'},now=0,pending=[],matches=[],notices=[];
 const cloud={session:{user:{id:author}}};
 const pctx=vm.createContext({window:{TowerboundCloud:cloud,TowerboundOnline:{findGhost:()=>new Promise(resolve=>pending.push(resolve))}},performance:{now:()=>now},live:()=>hero,engine:{ensurePvpDaily:()=>({pending:null}),matchmakePvp:(id,opponent)=>{matches.push([id,opponent]);return{opponent};}},save(){},render(){},notify:m=>notices.push(m)});
 vm.runInContext(authorHelpers+';this.search=async function(t){switch("pvp-match"){'+pvpCase+'}};',pctx);
 const button=()=>({disabled:false,isConnected:true});
 const first=pctx.search(button()),duplicate=pctx.search(button());assert.equal(pending.length,1);await duplicate;pending[0]({name:'one'});await first;assert.equal(matches.length,1);
 const old=pctx.search(button());hero={id:'b-hero'};const next=pctx.search(button());assert.equal(pending.length,3);pending[1]({name:'old'});await old;pending[2]({name:'new'});await next;assert.deepEqual(matches.map(x=>x[0]),['a-hero','b-hero']);
 const signingOut=pctx.search(button());cloud.session={user:{id:'b'}};pending[3]({name:'stale account'});await signingOut;assert.equal(matches.length,2);
 // Actual dedicated shop delegate, with a render failure after the successful debit.
 let handler,charged=[],throwRender=false,clock=0;
 const overlay={set outerHTML(v){if(throwRender)throw Error('test rendering failed');}};
 const rootStub={contains:()=>true,querySelector:()=>overlay,addEventListener:(type,fn)=>{assert.equal(type,'click');handler=fn}};
 const shopCode=between(ui,' root.addEventListener("click",event=>{\n  const target=event.target?.closest?.("[data-shop-tab]',' window.addEventListener("towerbound-auth-change"');
 const sctx=vm.createContext({window:{TowerboundCloud:{session:{user:{id:'account'}}}},root:rootStub,performance:{now:()=>clock},live:()=>({id:'hero'}),engine:{purchase:(id,store,sku)=>charged.push([id,store,sku]),buyCosmeticChest:id=>{charged.push(['cosmetic',id]);return{name:id}},purchasePvpItem:(id,sku)=>{charged.push(['pvp',sku]);return{item:{name:sku}}}},save(){},render(){},notify(){},shopOverlayMarkup:()=>'<div/>',SHOP_PRODUCT_META:{}});
 vm.runInContext(authorHelpers+shopCode,sctx);
 const click=dataset=>handler({target:{closest:()=>({dataset,disabled:false})}});
 click({shopBuy:'heal_20',shopStore:'silver'});clock=100;click({shopBuy:'heal_20',shopStore:'silver'});assert.equal(charged.length,1);
 click({shopBuy:'heal_30',shopStore:'silver'});click({shopBuy:'heal_20',shopStore:'diamond'});assert.equal(charged.length,3);
 clock=500;throwRender=true;assert.throws(()=>click({shopBuy:'heal_20',shopStore:'silver'}),/test rendering failed/);throwRender=false;clock=550;click({shopBuy:'heal_20',shopStore:'silver'});assert.equal(charged.length,4,'render failure retains duplicate protection');
 clock=1000;click({cosmeticBuy:'basic'});click({cosmeticBuy:'basic'});click({pvpBuy:'consumable'});click({pvpBuy:'consumable'});assert.equal(charged.length,6);
 assert(!/if\(t\.dataset\.(?:shopBuy|cosmeticBuy|cosmeticEquip)\)\{/.test(ui),'modern delegate must not mutate shop purchases');
 // A stale victory/reward event cannot award another card, but a new reward can.
 let heroReward={id:'hero',classId:'assassin',deck:[],pendingCardReward:[{id:'rare',name:'Rare'}]},current;
 const cardDefs={rare:{id:'rare',name:'Rare',rarity:'rare',classId:'assassin'},curse_wound:{id:'curse_wound',name:'Wound'}};
 const rctx=vm.createContext({window:{},document:{querySelector:()=>current},live:()=>heroReward,ensureCardDeck(){},CARD_DATABASE:cardDefs,createCardInstance:id=>({...cardDefs[id]}),unlockCardPermanently(){},unlockedCardIds:()=>[],gameRandom:()=>.1,save(){},render(){},notify(){},skipCardReward(){heroReward.pendingCardReward=null;current.remove()}});
 const rewardHelpers=between(ui,' function isCurrentCardRewardButton(button){',' function handleOverlayClick(event){');
 vm.runInContext(rewardHelpers+'this.reward=function(t,event){'+line(ui,'if(t.dataset.victoryContinue!==undefined)')+line(ui,'if(t.dataset.cardRewardRisk!==undefined)')+line(ui,'if(t.dataset.cardRewardPick!==undefined)')+line(ui,'if(t.dataset.cardRewardSkip!==undefined)')+'};',rctx);
 const dialog=()=>({isConnected:true,remove(){this.isConnected=false;if(current===this)current=null;}});
 const rewardButton=(d,dataset)=>({dataset,closest:()=>d});
 current=dialog();const risk=rewardButton(current,{cardRewardRisk:''});rctx.reward(risk,{});rctx.reward(risk,{});assert.equal(heroReward.deck.length,2);
 current=dialog();heroReward.pendingCardReward=[cardDefs.rare];rctx.reward(risk,{});assert.equal(heroReward.deck.length,2,'stale previous reward cannot consume new pending');
 const pick=rewardButton(current,{cardRewardPick:'0'});rctx.reward(pick,{});assert.equal(heroReward.deck.length,3);rctx.reward(pick,{});assert.equal(heroReward.deck.length,3);
 let continued=0;current=dialog();current._onContinue=()=>continued++;const v=rewardButton(current,{victoryContinue:''});rctx.reward(v,{preventDefault(){}});rctx.reward(v,{preventDefault(){}});assert.equal(continued,1);
 // Real endgame action functions on a small in-memory state, not the live game.
 let tower={floor:1,active:true,hp:100,battle:null},receipt,finishCalls=0,nowChest=0,chero={id:'hero',level:50,bag:[{type:'epic_chest'},{type:'epic_chest'}]},gems={diamonds:0};
 const ectx=vm.createContext({window:{TowerboundCloud:{session:{user:{id:'u'}}},TowerboundReworkUI:{startTowerFloor(info){receipt=info.attempt;return true}},TowerboundSocial:{refresh(){}}},document:{querySelector:()=>null},performance:{now:()=>nowChest},player:()=>chero,towerState:()=>tower,floorEnemy:()=>({name:'mob',kind:'normal'}),floorPower:()=>({maxHp:100,damage:5}),engine:{maxHp:()=>100,state:{account:gems}},save(){},notify(){},render(){},open(){},finishEncounter(won){finishCalls++;if(won)tower.floor++;},overlay:null});
 vm.runInContext('let towerCardAttempt=null,battle=null;const recentChestTaps=new Map();'+line(end,'function acceptChestTap(action)')+line(end,'function launchTowerCard()')+line(end,'function consumeTowerCardAttempt(attempt)')+line(end,'function towerFloorResult(won,hpLeft,attempt)')+line(end,'function towerFloorAbort(hpLeft,attempt)')+line(end,'function openEpicChest()')+line(end,'function openGuildChest()')+line(end,'function act(action,b)')+';this.launch=launchTowerCard;this.result=towerFloorResult;this.abort=towerFloorAbort;this.action=act;',ectx);
 ectx.launch();let oldReceipt=receipt;ectx.result(true,80,receipt);ectx.result(true,80,oldReceipt);assert.equal(finishCalls,1);assert.equal(tower.floor,2);
 ectx.launch();ectx.result(true,80,oldReceipt);assert.equal(finishCalls,1);ectx.result(true,80,receipt);assert.equal(finishCalls,2);assert.equal(tower.floor,3);
 ectx.launch();ectx.abort(50,receipt);ectx.result(true,80,receipt);assert.equal(finishCalls,2);assert.equal(tower.hp,50);
 ectx.launch();ectx.result(true,70,receipt);assert.equal(finishCalls,3,'aborted floor can be legitimately retried');
 ectx.action('open-epic-chest',{});nowChest=100;ectx.action('open-epic-chest',{});assert.equal(chero.bag.filter(x=>x.type==='epic_chest').length,1);nowChest=500;ectx.action('open-epic-chest',{});assert.equal(chero.bag.filter(x=>x.type==='epic_chest').length,0);
 chero.bag.push({type:'guild_boss_chest'},{type:'guild_boss_chest'});ectx.action('guild-chest',{});nowChest=550;ectx.action('guild-chest',{});assert.equal(gems.diamonds,500);nowChest=1000;ectx.action('guild-chest',{});assert.equal(gems.diamonds,1000);
 console.log('Step 4 action idempotence behavior: PASS');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
