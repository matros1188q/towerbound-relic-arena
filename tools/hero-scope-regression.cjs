const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f+'.js','utf8'), ui=read('rpg-rework-ui'),core=read('rpg-rework-v2');
const part=(s,a,b)=>{assert(s.indexOf(a)>=0&&s.indexOf(b,s.indexOf(a))>0);return s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))};
const state={account:{diamonds:100,liraName:{n:3,gold:false},unlockedCards:[]},characters:[{id:'a',classId:'duelist'},{id:'b',classId:'shaman'}],activeCharacterId:'a'};
const active=()=>state.characters.find(c=>c.id===state.activeCharacterId);
const document={createElement:()=>({}),head:{appendChild(){},append(){}},querySelector:()=>null,documentElement:{classList:{toggle(){}}},querySelectorAll:()=>[],addEventListener(){}};
const w={window:null,addEventListener(){},setInterval(){},clearInterval(){},document,console,engine:{state},state,TowerboundRework:{state},TowerboundUtils:{escapeHTML:x=>x},TowerboundReworkUI:{liraNameHero:()=>active().id,liraNameGet:()=>active().liraName,liraNameSet:s=>!!(active().liraName=s),progress:()=>({level:1})},TowerboundCloud:{signedIn:true,savesReady:true,session:{user:{id:"u"}},client:{async rpc(name,args){assert.equal(name,'tb_hero_guild_snapshot');assert.equal(args.p_character_id,active().id);return {data:{member:active().id==='a',buffs:{attack:2}}}}}}};w.window=w;
const run=s=>vm.runInNewContext(s,w);
run(part(core,'// Legacy letters','state.characters.forEach(character=>'));
run(read('lira-name'));assert.equal(w.TowerboundLiraName.state().n,3);
state.activeCharacterId='b';assert.equal(w.TowerboundLiraName.state().n,0);assert.equal(w.TowerboundLiraName.grant().letter,'М');state.activeCharacterId='a';assert.equal(w.TowerboundLiraName.state().n,3);
run(read('cards-expansion'));run(read('tome-shop'));
run(part(ui,'const CARD_DATABASE_BASE','const ART_MAPPING')+';window.db=CARD_DATABASE;'+part(ui,'function defaultDeckIds','function deckCardLimit')+part(ui,'function deckCardAllowed','function linkedPresetDeck')+part(ui,'function deckOwnedIds','function resetDeckSearchFilters'));
const cards=Object.values(w.TowerboundCardExpansion.cards),sh=cards.find(c=>c.classId==='shaman'),gold=Object.values(w.db).find(c=>c.rarity==='legendary'&&!c.starter)||{id:'legend',rarity:'legendary'};
const pack=w.TowerTomes.draw([sh,gold],()=>0);Object.assign(state.account,w.TowerTomes.award(state.account,pack));assert.equal(state.account.tomeCopies[sh.id],2);assert(!w.deckOwnedIds(active()).has(sh.id));assert(w.deckOwnedIds(state.characters[1]).has(sh.id));
for(const classId of new Set(cards.map(c=>c.classId))){
 const list=w.filterDeckCards({classId},[...cards,w.db.strike],new Set(cards.map(c=>c.id)));
 assert.equal(list.length,67);assert(list.every(x=>['common',classId].includes(x.classId)));
 assert(w.defaultDeckIds(classId).every(id=>w.deckCardAllowed({classId},w.db[id])),classId)
}
run(read('towerbound-guild'));
(async()=>{await w.TowerboundGuild.load();assert.equal(active().guildBuffs.attack,2);assert(!state.characters[1].guildBuffs.attack);state.activeCharacterId='b';assert.equal(w.TowerboundGuild.snapshot,null);await w.TowerboundGuild.load();assert(!active().guildBuffs.attack);assert(w.TowerboundGuild.render().includes('Создать бесплатно'));console.log('PASS guild switch, buffs, creation UI, letters, all seven classes, starting decks and duplicate tome drops')})();
