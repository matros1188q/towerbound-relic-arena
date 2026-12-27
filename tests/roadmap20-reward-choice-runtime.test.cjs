'use strict';
// Deterministic RED fixture: invokes production reward renderer + click delegate in a private VM.
// No real saves, network, browser accounts, or edits to shared sources.
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TOWERBOUND_REPO||process.cwd(),source=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const clone=x=>JSON.parse(JSON.stringify(x));
function section(a,b){const start=source.indexOf('function '+a+'('),end=source.indexOf('function '+b+'(',start+9);assert.ok(start>=0&&end>start,a);return source.slice(start,end);}
const exactLine=name=>{const line=source.split("\n").find(x=>x.trimStart().startsWith("function "+name+"("));assert.ok(line,name);return line;};
const sections=[exactLine("cardFlatDamageKey"),exactLine("cardEffects"),exactLine("isAttackCard"),exactLine("isResourceRecycleProducer"),exactLine("isBattleTemporaryCard"),section("collectDeckCards","canRemoveRunCard"),section("forgeChoices","showCardRewardScreen"),section("displayCardType","battleCardDescription"),section('noteCardDiscovery','unlockCardPermanently'),section('eligibleRewardCard','applyDefeatedEnemyReactions'),section('showCardRewardScreen','showRelicAcquiredScreen'),section('showBonusRewardOverlay','resolveBonusBattle'),section('cardDefinition','inferredEquipmentCardId'),section('isCurrentCardRewardButton','handleOverlayClick'),source.slice(source.indexOf('function handleOverlayClick('),source.indexOf(' document.addEventListener("click",handleOverlayClick)'))];
const S=(id,name,branch,rarity='legendary')=>({id,name,classId:'assassin',branchId:branch,rarity,type:'attack',cost:1,effects:{damage:7},signature:id.startsWith('sig_')});
const catalog={safe:S('safe','Безопасная карта','bleed','common'),sig_bleed:S('sig_bleed','Багровая клятва','bleed'),sig_poison:S('sig_poison','Тысяча доз','poison'),rare_poison:S('rare_poison','Чужая редкая','poison','rare'),rare_bleed:S('rare_bleed','Своя редкая','bleed','rare'),curse_wound:{id:'curse_wound',name:'Проклятие: Рана',type:'curse',effects:{unplayable:true},rarity:'common',cost:0}};
function fixture({floor=50,unlocked=[],state=null,cards=catalog}={}){
 let draws=0,saveCount=0,snapshot=null,active=0;const discoveries=[];
 const chars=state?.chars||[0,1].map(i=>({id:'hero-'+i,classId:'assassin',branch:'bleed',progress:{currentStage:floor,highestEver:floor},deck:[],hand:[],discard:[],exhaustPile:[],silver:100,run:{}}));
 const account=state?.account||{unlockedCards:unlocked.slice()},nodes=[];
 const document={createElement:()=>({className:'',dataset:{},innerHTML:'',setAttribute(){},get isConnected(){return nodes.includes(this)},remove(){const i=nodes.indexOf(this);if(i>=0)nodes.splice(i,1)}}),querySelector:selector=>nodes.find(n=>selector==='.'+n.className)||null,body:{appendChild(n){nodes.push(n)}}};
 const esc=x=>String(x??''),ctx=vm.createContext({document,window:{TowerboundDeckSynergy:{signatureForClass:(cls,branch)=>Object.values(cards).filter(x=>x.signature&&x.classId===cls&&(!branch||x.branchId===branch)),tagsForCard:()=>[],TAGS:[],roleBadge:()=>''}},CARD_DATABASE:cards,live:()=>chars[active],engine:{state:{account,characters:chars},recordCardDiscovery:(hero,id,proof)=>{discoveries.push({hero,id,proof});return true;},recordRelicDiscovery:()=>true},root:{contains:()=>false},
  trainingSession:null,guildRaid:null,dailyBossSession:null,towerFloorSession:null,battle:null,screen:'map',postBattleSummary:null,esc,cardArtPath:()=>'',gameRandom:()=>((++draws%97)+1)/100,cardIsOpen:(x,c)=>c.progress.currentStage>=(x.signature?30:x.rarity==='rare'?12:1),cardClassFor:c=>c.classId,ensureCardDeck:()=>{},unlockedCardIds:()=>account.unlockedCards,unlockCardPermanently:id=>{if(!account.unlockedCards.includes(id))account.unlockedCards.push(id);return true;},generateCardReward:()=>[clone(cards.safe)],save(){saveCount++;snapshot=clone({chars,account});},render(){},notify(){},skipCardReward(){chars[active].pendingCardReward=null;document.querySelector('.card-reward-overlay')?.remove();ctx.save();},console});
 vm.runInContext(sections.join('\n'),ctx,{filename:'reward-ui-sections.js'});
 const offer=()=>ctx.offerCardReward(chars[active]),find=kind=>document.querySelector(kind),button=(kind,ds)=>{const modal=find(kind);assert.ok(modal);return{dataset:ds,isConnected:true,closest:()=>modal};},fire=b=>ctx.handleOverlayClick({preventDefault(){},target:{closest:()=>b}});
 return{ctx,chars,account,discoveries,offer,find,button,fire,draws:()=>draws,saves:()=>saveCount,snapshot:()=>snapshot,setActive:i=>{active=i}};
}
test('RED: exact risk gift and curse are disclosed and persisted before click; reload does not reroll gift',()=>{
 const f=fixture();f.offer();const modal=f.find('.card-reward-overlay');assert.match(modal.innerHTML,/Багровая клятва/);assert.match(modal.innerHTML,/Проклятие: Рана/);
 const saved=f.snapshot();assert.ok(saved,'saved before receipt');const reload=fixture({state:clone(saved)});reload.offer();assert.match(reload.find('.card-reward-overlay').innerHTML,/Багровая клятва/);
 const before=reload.chars[0].deck.length,b=reload.button('.card-reward-overlay',{cardRewardRisk:''});reload.fire(b);reload.fire(b);
 assert.equal(reload.chars[0].deck.length,before+2);assert.equal(reload.chars[0].deck.filter(x=>x.id==='sig_bleed').length,1);assert.equal(reload.chars[0].deck.filter(x=>x.id==='curse_wound').length,1);assert.equal(reload.chars[0].pendingCardReward,null);
});
test('RED: fallback only eligible same-branch rare and names actual reward',()=>{
 const f=fixture({unlocked:['sig_bleed']});f.offer();const m=f.find('.card-reward-overlay');assert.match(m.innerHTML,/Своя редкая/);assert.doesNotMatch(m.innerHTML,/Чужая редкая/);f.fire(f.button('.card-reward-overlay',{cardRewardRisk:''}));assert.deepEqual(f.chars[0].deck.map(c=>c.id),['rare_bleed','curse_wound']);
});
test('RED: locked floor or no eligible risk card cannot consume a free offer or give curse alone',()=>{
 const f=fixture({floor:2,cards:{safe:catalog.safe,sig_bleed:catalog.sig_bleed,rare_poison:catalog.rare_poison,curse_wound:catalog.curse_wound}});f.offer();f.fire(f.button('.card-reward-overlay',{cardRewardRisk:''}));assert.equal(f.chars[0].deck.length,0);assert.ok(f.chars[0].pendingCardReward?.length);
});
test('RED: previous hero card reward overlay cannot claim a different hero pending reward',()=>{
 const f=fixture();f.offer();const stale=f.button('.card-reward-overlay',{cardRewardPick:'0'});f.setActive(1);f.chars[1].pendingCardReward=[clone(catalog.safe)];f.fire(stale);assert.equal(f.chars[1].deck.length,0);assert.ok(f.chars[1].pendingCardReward.length);
});
test('RED: detached bonus reward click cannot claim a later offer',()=>{
 const f=fixture();f.chars[0].run.bonusReward={choices:[{id:'silver',name:'Кошель',amount:100}]};f.ctx.showBonusRewardOverlay();const stale=f.button('.tb-map-event-overlay',{trialReward:'silver'});f.fire(stale);assert.equal(f.chars[0].silver,200);
 f.chars[0].run.bonusReward={choices:[{id:'silver',name:'Кошель',amount:140}]};f.ctx.showBonusRewardOverlay();f.fire(stale);assert.equal(f.chars[0].silver,200);assert.ok(f.chars[0].run.bonusReward);
});
test('baseline: free pick adds exactly one card, no curse; click replay cannot double receipt',()=>{
 const f=fixture();f.offer();const b=f.button('.card-reward-overlay',{cardRewardPick:'0'});f.fire(b);f.fire(b);assert.deepEqual(f.chars[0].deck.map(c=>c.id),['safe']);assert.equal(f.chars[0].pendingCardReward,null);
});
test('persisted offer survives re-render and receipt uses no random draw; subsequent reward gets fresh identity',()=>{
 const f=fixture();f.offer();const metadata=clone(f.chars[0].pendingCardRewardOffer),draws=f.draws(),saved=f.snapshot();f.offer();assert.deepEqual(clone(f.chars[0].pendingCardRewardOffer),metadata);assert.equal(f.draws(),draws);
 const reload=fixture({state:clone(saved)});reload.offer();assert.deepEqual(clone(reload.chars[0].pendingCardRewardOffer),metadata);assert.equal(reload.draws(),0);
 const b=reload.button('.card-reward-overlay',{cardRewardRisk:''});reload.fire(b);assert.equal(reload.draws(),0);assert.equal(reload.chars[0].deck.length,2);
 reload.offer();const later=reload.chars[0].pendingCardRewardOffer;assert.notEqual(later.id,metadata.id);reload.fire(b);assert.equal(reload.chars[0].deck.length,2);
 reload.fire(reload.button('.card-reward-overlay',{cardRewardPick:'0'}));assert.equal(reload.chars[0].deck.length,3);assert.equal(reload.chars[0].pendingCardReward,null);
});
test('skip gives nothing; invalid stored risk pair leaves safe choice and deck unchanged',()=>{
 const f=fixture();f.offer();f.chars[0].pendingCardRewardOffer.riskCurseId='safe';f.fire(f.button('.card-reward-overlay',{cardRewardRisk:''}));assert.equal(f.chars[0].deck.length,0);assert.ok(f.chars[0].pendingCardReward.length);
 f.fire(f.button('.card-reward-overlay',{cardRewardSkip:''}));assert.equal(f.chars[0].deck.length,0);assert.equal(f.chars[0].pendingCardReward,null);assert.equal(f.chars[0].pendingCardRewardOffer,null);
});
