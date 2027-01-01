'use strict';
// Deterministic RED fixture: invokes production reward renderer + click delegate in a private VM.
// No real saves, network, browser accounts, or edits to shared sources.
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TOWERBOUND_REPO||process.cwd(),source=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const clone=x=>JSON.parse(JSON.stringify(x));
function section(a,b){const start=source.indexOf('function '+a+'('),end=source.indexOf('function '+b+'(',start+9);assert.ok(start>=0&&end>start,a);return source.slice(start,end);}
const exactLine=name=>{const line=source.split("\n").find(x=>x.trimStart().startsWith("function "+name+"("));assert.ok(line,name);return line;};
const sections=[exactLine("cardFlatDamageKey"),exactLine("cardEffects"),exactLine("isAttackCard"),exactLine("isResourceRecycleProducer"),exactLine("isBattleTemporaryCard"),section("collectDeckCards","canRemoveRunCard"),section("forgeChoices","showCardRewardScreen"),section("displayCardType","battleCardDescription"),section('noteCardDiscovery','unlockCardPermanently'),section('tenthBossFloor','appendEncounterReceipt'),section('showCardRewardScreen','showRelicAcquiredScreen'),section('showBonusRewardOverlay','resolveBonusBattle'),section('cardDefinition','inferredEquipmentCardId'),section('isCurrentCardRewardButton','handleOverlayClick'),source.slice(source.indexOf('function handleOverlayClick('),source.indexOf(' document.addEventListener("click",handleOverlayClick)'))];
const S=(id,name,branch,rarity='legendary')=>({id,name,classId:'assassin',branchId:branch,rarity,type:'attack',cost:1,effects:{damage:7},signature:id.startsWith('sig_')});
const catalog={safe:S('safe','Безопасная карта','bleed','common'),sig_bleed:S('sig_bleed','Багровая клятва','bleed'),sig_poison:S('sig_poison','Тысяча доз','poison'),rare_poison:S('rare_poison','Чужая редкая','poison','rare'),rare_bleed:S('rare_bleed','Своя редкая','bleed','rare'),curse_wound:{id:'curse_wound',name:'Проклятие: Рана',type:'curse',effects:{unplayable:true},rarity:'common',cost:0}};
function fixture({floor=50,unlocked=[],state=null,cards=catalog}={}){
 let draws=0,saveCount=0,snapshot=null,active=0;const discoveries=[];
 const chars=state?.chars||[0,1].map(i=>({id:'hero-'+i,classId:'assassin',branch:'bleed',progress:{currentStage:floor,highestEver:floor},deck:[],hand:[],discard:[],exhaustPile:[],silver:100,run:{id:"qa-run",playerHp:100}}));
 const account=state?.account||{unlockedCards:unlocked.slice()},nodes=[];
 const document={createElement:()=>({className:'',dataset:{},innerHTML:'',setAttribute(){},get isConnected(){return nodes.includes(this)},remove(){const i=nodes.indexOf(this);if(i>=0)nodes.splice(i,1)}}),querySelector:selector=>nodes.find(n=>selector==='.'+n.className)||null,body:{appendChild(n){nodes.push(n)}}};
 const esc=x=>String(x??''),ctx=vm.createContext({document,window:{TowerboundDeckSynergy:{signatureForClass:(cls,branch)=>Object.values(cards).filter(x=>x.signature&&x.classId===cls&&(!branch||x.branchId===branch)),tagsForCard:()=>[],TAGS:[],roleBadge:()=>''}},CARD_DATABASE:cards,live:()=>chars[active],engine:{state:{account,characters:chars},recordCardDiscovery:(hero,id,proof)=>{discoveries.push({hero,id,proof});return true;},recordRelicDiscovery:()=>true},root:{contains:()=>false},
  trainingSession:null,guildRaid:null,dailyBossSession:null,towerFloorSession:null,battle:null,screen:'map',postBattleSummary:null,esc,cardArtPath:()=>'',gameRandom:()=>((++draws%97)+1)/100,cardIsOpen:(x,c)=>c.progress.currentStage>=(x.signature?30:x.rarity==='rare'?12:1),cardClassFor:c=>c.classId,ensureCardDeck:()=>{},unlockedCardIds:()=>account.unlockedCards,unlockCardPermanently:id=>{if(!account.unlockedCards.includes(id))account.unlockedCards.push(id);return true;},generateCardReward:(c,first,predicate)=>[clone(cards.safe)].filter(x=>predicate(c,x)),save(){saveCount++;snapshot=clone({chars,account});},render(){},notify(){},skipCardReward(){chars[active].pendingCardReward=null;document.querySelector('.card-reward-overlay')?.remove();ctx.save();},console});
 vm.runInContext(sections.join('\n'),ctx,{filename:'reward-ui-sections.js'});
 const offer=()=>{const c=chars[active];if(!c.pendingCardReward?.length){const floor=Number(c.progress.highestEver);ctx.createBossCardRewardOffer(c,{characterId:c.id,stage:floor},{stage:floor,boss:true,mobs:[{type:"boss"}],killedIndices:[0]},{stageComplete:true,encounterComplete:true,playerHp:100});ctx.save();}ctx.offerCardReward(c);},find=kind=>document.querySelector(kind),button=(kind,ds)=>{const modal=find(kind);assert.ok(modal);return{dataset:ds,isConnected:true,closest:()=>modal};},fire=b=>ctx.handleOverlayClick({preventDefault(){},target:{closest:()=>b}});
 return{ctx,chars,account,discoveries,offer,find,button,fire,draws:()=>draws,saves:()=>saveCount,snapshot:()=>snapshot,setActive:i=>{active=i}};
}
test('boss reward excludes dark bargain and incompatible cards; persisted offer survives reload',()=>{
 const f=fixture();f.offer();const modal=f.find('.card-reward-overlay');assert.ok(modal);assert.doesNotMatch(modal.innerHTML,/ТЁМНАЯ СДЕЛКА|Проклятие: Рана|Чужая редкая/);
 const saved=f.snapshot();assert.ok(saved);const reload=fixture({state:clone(saved)});reload.offer();assert.match(reload.find('.card-reward-overlay').innerHTML,/Безопасная карта/);
 const before=reload.chars[0].deck.length,b=reload.button('.card-reward-overlay',{cardRewardRisk:''});reload.fire(b);assert.equal(reload.chars[0].deck.length,before);assert.ok(reload.chars[0].pendingCardReward?.length);
 reload.fire(reload.button('.card-reward-overlay',{cardRewardPick:'0'}));assert.equal(reload.chars[0].deck.length,before+1);
});
test('off-floor (including the fifth-floor guardian) does not create an offer',()=>{
 for(const floor of [2,5,9,11]){const f=fixture({floor});f.offer();assert.equal(f.find('.card-reward-overlay'),null);assert.equal(f.chars[0].deck.length,0);}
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
 const b=reload.button('.card-reward-overlay',{cardRewardPick:'0'});reload.fire(b);assert.equal(reload.draws(),0);assert.equal(reload.chars[0].deck.length,1);reload.chars[0].progress.highestEver=60;reload.chars[0].progress.currentStage=60;
 reload.offer();const later=reload.chars[0].pendingCardRewardOffer;assert.notEqual(later.id,metadata.id);reload.fire(b);assert.equal(reload.chars[0].deck.length,1);
 reload.fire(reload.button('.card-reward-overlay',{cardRewardPick:'0'}));assert.equal(reload.chars[0].deck.length,2);assert.equal(reload.chars[0].pendingCardReward,null);
});
test('skip gives nothing; obsolete risk click cannot consume the valid choice',()=>{
 const f=fixture();f.offer();f.chars[0].pendingCardRewardOffer.riskCurseId='safe';f.fire(f.button('.card-reward-overlay',{cardRewardRisk:''}));assert.equal(f.chars[0].deck.length,0);assert.ok(f.chars[0].pendingCardReward.length);
 f.fire(f.button('.card-reward-overlay',{cardRewardSkip:''}));assert.equal(f.chars[0].deck.length,0);assert.equal(f.chars[0].pendingCardReward,null);assert.equal(f.chars[0].pendingCardRewardOffer,null);
});
