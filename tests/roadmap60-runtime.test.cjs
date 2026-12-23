'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TB_ROOT||process.cwd(),ui=process.env.TB_TROPHY_UI||path.join(root,'progression-24.js'),source=fs.readFileSync(ui,'utf8');
const shared='/workspace/scratch/2e126b864e1c/towerbound',clone=x=>JSON.parse(JSON.stringify(x));
const config=root=>require(path.join(root,'configs/balance/bundle.json')).configs;
const cards=require(path.join(fs.existsSync(path.join(root,'cards-expansion.js'))?root:shared,'cards-expansion.js')).cards;
let tick=1760000000000;
function engineAt(file,cfg){return require(file).createEngine(clone(cfg),{random:()=>0,now:()=>++tick})}
function setup(name,e){const a=e.createCharacter(name,'assassin'),c=e.state.characters.find(x=>x.id===a.id);c.xp=Array.from({length:9},(_,i)=>e.requiredXp(i+1)).reduce((n,x)=>n+x,0);e.recalcLevel(c);e.chooseBranch(c.id,'bleed',0);c.run.active=true;c.run.playerHp=e.maxHp(c);return c}
function win(E,c,floor){c.progress.highestEver=Math.max(c.progress.highestEver,floor-1);c.progress.currentStage=floor;c.run.stage=null;c.run.active=true;c.run.playerHp=E.maxHp(c);const plan=E.beginStage(c.id,floor);let result;for(let i=0;i<plan.mobs.length;i++)result=E.finishEnemy(c.id,{targetIndex:i});return result;}
function compose(){
 const engineFile=path.join(root,'rpg-rework-v2.js'),base=fs.existsSync(engineFile)?engineAt(engineFile,config(root)):null;
 // In final CI use the actual single cumulative engine. Local preparation can
 // delegate to the three real predecessor engine implementations until merged.
 const cumulative=base&&base.getBossVictoryArchive&&base.getDiscoveryBook&&base.achievementState;
 const A=cumulative?base:engineAt('/tmp/tb-roadmap53/after52/rpg-rework-v2.js',config('/tmp/tb-roadmap53/after52'));
 const D=cumulative?base:engineAt('/tmp/tb42-impl/impl/rpg-rework-v2.js',config(shared));
 const M=cumulative?base:engineAt('/tmp/roadmap58/impl/rpg-rework-v2.js',config('/tmp/roadmap58/impl'));
 const a=setup('Archive QA',A),d=cumulative?a:setup('Discovery QA',D),m=cumulative?a:setup('Medal QA',M);
 const view={balance:M.balance,RELICS_DATABASE:D.RELICS_DATABASE,getBossVictoryArchive:()=>A.getBossVictoryArchive(a.id),getDiscoveryBook:()=>D.getDiscoveryBook(d.id),achievementState:(_,id)=>M.achievementState(m.id,id)};
 D.registerDiscoveryCatalog(cards);
 return{A,D,M,a,d,m,view,cumulative,states:()=>JSON.stringify([A.state,D.state,M.state])};
}
function funcs(E,hero){const start=source.indexOf('const TROPHY_BOSS_ART='),end=source.indexOf('function progressMarkup',start);assert.ok(start>=0&&end>start,'trophy hall projection missing');const ctx={engine:E,window:{TowerboundCards:{database:cards},TowerboundReworkUI:{discoveryIconHtml:()=>'<span>◆</span>'}},esc:s=>String(s??'').replace(/[<>&"]/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[x])),hero};vm.createContext(ctx);vm.runInContext(source.slice(start,end)+';window.fixture={snapshot:()=>trophyHallSnapshot(engine,hero,window.TowerboundCards.database),markup:()=>trophyHallMarkup(hero)};',ctx);return{snapshot:()=>clone(ctx.window.fixture.snapshot()),markup:()=>ctx.window.fixture.markup()}}
function confirmedFixtures(f){
 const {A,D,M,a,d,m}=f;
 for(const floor of [10,30]){const r=win(A,a,floor),pending=a.run.pendingRelicChoices||[];if(pending.length)A.claimRelic(a.id,pending.find(id=>id!=='bloodstone')||pending[0]);}a.stats.boss_kills=100;
 const loot=D.rollLoot(d,{type:'boss'},80,true,false);assert.ok(loot.length&&loot[0].rarity!=='Обычная');
 const rare=Object.values(cards).find(x=>x.classId==='assassin'&&x.rarity==='rare'),access=Object.values(cards).find(x=>x.classId==='assassin'&&['rare','epic','legendary'].includes(x.rarity)&&x.id!==rare.id);
 d.deck.push({...rare,instanceId:'qa-confirmed-rare'});assert.equal(D.recordCardDiscovery(d.id,rare.id,{kind:'obtained',source:'reward',floor:80,instanceId:'qa-confirmed-rare'}),true);
 d.unlockedCards=d.unlockedCards||[];d.unlockedCards.push(access.id);assert.equal(D.recordCardDiscovery(d.id,access.id,{kind:'accessed',source:'merchant_access',floor:80}),true);
 d.silver+=1000;if(!d.relics.includes('bloodstone'))D.purchaseRelic(d.id,'bloodstone');
 // A genuine empty-pool boss reward -> inert echo -> actual recycle -> medal claim.
 m.relics=Object.values(M.RELICS_DATABASE).filter(r=>M.relicEligible(r,m)).map(r=>r.id);const r=win(M,m,50);assert.ok(r.relicEcho);M.recycleRelicEcho(m.id,r.relicEcho.id,{confirmed:true});assert.ok(M.achievementState(m.id,'achievement_32').ready);M.claimAchievement(m.id,'achievement_32');M.claimAchievement(m.id,'achievement_01');
 return{rare,access,loot:loot[0]};
}
test('real predecessor histories only; legacy counts/ready achievements/access or old owned items never become trophies',()=>{
 const f=compose(),{A,D,M,a,d,m,view}=f,{rare,access,loot}=confirmedFixtures(f);const g=funcs(view,a);
 a.progress.highestEver=250;a.stats.boss_kills=100;const oldKey=Object.keys(D.state.account.equipmentCollection)[0];assert.ok(oldKey);
 // Invalid historical book entries are omitted by the actual discovery getter.
 D.state.account.equipmentCollection['unknown|Богоподобная|weapon']={discovery:{source:'loot',firstAt:1,floor:250}};
 D.state.account.discoveryBook.cards['not-real-card']={obtained:{source:'reward',firstAt:1,floor:250}};
 m.achievements.push('not-real-achievement');const before=f.states(),v=g.snapshot();
 assert.ok(v.available);assert.ok(v.bosses.some(x=>x.stage===10&&x.bossId==='abyss-queen'));assert.ok(v.bosses.some(x=>x.stage===30&&x.bossId==='bone-colossus'));assert.ok(v.victories<100);
 assert.ok(v.finds.some(x=>x.kind==='equipment'&&x.row.rarity===loot.rarity));assert.ok(v.finds.some(x=>x.kind==='cards'&&x.row.id===rare.id));assert.ok(v.finds.some(x=>x.kind==='relics'&&x.row.id==='bloodstone'));assert.ok(!v.finds.some(x=>x.row.id===access.id||x.key.includes('not-real')||x.key.includes('unknown')));
 assert.deepEqual(v.achievements.map(x=>x.id),['achievement_32','achievement_01']);assert.equal(v.medals,1);assert.equal(f.states(),before);
 const markup=g.markup();assert.match(markup,/Зал трофеев/);assert.match(markup,/Королева Бездны/);assert.match(markup,/Пепел древности/);assert.match(markup,/Медаль получена/);assert.match(markup,/Находки аккаунта/);assert.doesNotMatch(markup,/data-achievement-claim|data-reward-claim|data-buy|not-real/);assert.equal(f.states(),before);
});
test('restored-owned rare record remains in actual discovery book but not new trophy; hero victories/medals separate from shared account finds',()=>{
 const f=compose(),{A,D,M,a,d,m}=f,{loot}=confirmedFixtures(f);const key=[loot.classId,loot.rarity,loot.slot].join('|'),entry=D.state.account.equipmentCollection[key];assert.ok(entry&&entry.discovery.source!=='restored_owned');
 assert.ok(funcs(f.view,a).snapshot().finds.some(x=>x.row.id===key));entry.discovery={source:'restored_owned',firstAt:null,floor:null};const owner=funcs(f.view,a).snapshot();assert.ok(!owner.finds.some(x=>x.row.id===key));assert.ok(D.getDiscoveryBook(d.id).equipment.some(x=>x.id===key));
 const a2=setup('Sibling A',A),d2=f.cumulative?a2:setup('Sibling D',D),m2=f.cumulative?a2:setup('Sibling M',M),view={...f.view,getBossVictoryArchive:()=>A.getBossVictoryArchive(a2.id),getDiscoveryBook:()=>D.getDiscoveryBook(d2.id),achievementState:(_,id)=>M.achievementState(m2.id,id)};
 const sibling=funcs(view,a2).snapshot();assert.equal(sibling.victories,0);assert.equal(sibling.medals,0);assert.deepEqual(sibling.achievements,[]);assert.deepEqual(sibling.finds,owner.finds);
});
test('missing old APIs show unavailable state, never infer counter-based victories or claimed records',()=>{const f=compose(),empty={balance:f.view.balance,RELICS_DATABASE:{}};f.a.stats.boss_kills=999;f.a.progress.highestEver=250;f.a.achievements=['achievement_32'];const v=funcs(empty,f.a).snapshot();assert.equal(v.available,false);assert.deepEqual(v.bosses,[]);assert.deepEqual(v.achievements,[]);assert.deepEqual(v.finds,[]);});
