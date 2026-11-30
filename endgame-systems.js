(()=>{'use strict';
if(window.__TB_ENDGAME_V1__)return;window.__TB_ENDGAME_V1__=true;
const KEY='tb-endgame-v1',DAY=86400000,$=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let engine=null,view='home',battle=null,overlay=null,toastTimer=0;
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(_){return{}}};
const data=read();
const save=()=>{try{
 const c=player(),t=c&&data.tower?.[c.id];
 if(t&&battle?.mode==='tower'&&!battle.done){t.battle=JSON.parse(JSON.stringify(battle));t.active=true;t.hp=Math.max(0,Number(battle.playerHp)||0);}
 localStorage.setItem(KEY,JSON.stringify(data));window.TowerboundCloud?.queueSave?.()
}catch(e){console.warn('Endgame save failed',e)}};
const player=()=>engine?.state?.characters?.find(c=>c.id===engine.state.activeCharacterId)||engine?.state?.characters?.[0]||null;
const stats=()=>{const c=player();return c&&engine?engine.getCombatStats(c):null};
const notify=m=>{if(window.TowerboundRPG?.toast)window.TowerboundRPG.toast(m);else{let n=$('#tbEndToast');if(!n){n=document.createElement('div');n.id='tbEndToast';document.body.append(n)}n.textContent=m;n.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('show'),2600)}};
const dayKey=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function initData(){data.tower=data.tower&&typeof data.tower==='object'?data.tower:{};data.pass=data.pass&&typeof data.pass==='object'?data.pass:{startedAt:Date.now(),xp:0,premium:false,claimedFree:[],claimedPremium:[]};data.pass.startedAt=Number(data.pass.startedAt)||Date.now();data.pass.xp=Math.max(0,Math.min(5000,Number(data.pass.xp)||0));data.pass.premium=!!data.pass.premium;data.pass.claimedFree=Array.isArray(data.pass.claimedFree)?data.pass.claimedFree:[];data.pass.claimedPremium=Array.isArray(data.pass.claimedPremium)?data.pass.claimedPremium:[];data.guild=data.guild&&typeof data.guild==='object'?data.guild:{};delete data.evolution;if(!battle)restoreTowerBattle();save()}
function passState(){const p=data.pass,age=Date.now()-Number(p.startedAt||Date.now());if(age>=30*DAY){data.pass={startedAt:Date.now(),xp:0,premium:false,claimedFree:[],claimedPremium:[]};save()}return data.pass}
function passLevel(){return Math.min(50,Math.floor(passState().xp/100))}
function addBP(n){const p=passState(),before=passLevel();p.xp=Math.min(5000,Math.max(0,(p.xp||0)+Math.floor(Number(n)||0)));save();const after=passLevel();if(after>before)notify('Боевой пропуск · уровень '+after+'/50');return p.xp}
function grant(item,amount){const c=player();if(!c)return;if(item==='silver')c.silver=(c.silver||0)+1000;if(item==='diamonds')engine.state.account.diamonds=(engine.state.account.diamonds||0)+(amount||200);if(item==='potion'){const p=c.bag.find(x=>x.type==='healing_potion');if(p)p.quantity=(p.quantity||1)+1;else c.bag.push({id:'bp-potion-'+Date.now(),type:'healing_potion',quantity:1})}if(item==='skin'){c.cosmetic='seasonal-ashen-warden';data.pass.skinOwned=true}if(item==='chest'){c.bag.push({id:'bp-epic-'+Date.now(),name:'Сундук эпического снаряжения',type:'epic_chest',rarity:'Эпическая',quantity:1})}}
const freeRewards={5:['silver'],10:['potion'],15:['silver'],20:['diamonds:100','potion'],25:['silver'],30:['potion'],35:['silver'],40:['diamonds:100','potion'],45:['silver'],50:['potion']};
const premiumRewards={5:['chest'],10:['diamonds:200'],15:['chest'],20:['diamonds:200'],25:['skin'],30:['diamonds:200'],35:['chest'],40:['diamonds:200'],45:['chest'],50:['diamonds:200']};
function claimPass(kind,level){const p=passState(),key=kind==='free'?'claimedFree':'claimedPremium',table=kind==='free'?freeRewards:premiumRewards;if(level>passLevel()||!table[level]||p[key].includes(level))throw Error('Награда пока недоступна');if(kind==='premium'&&!p.premium)throw Error('Сначала открой платную ветку за 500 алмазов');const rewards=table[level];for(const reward of rewards){const parts=reward.split(':');grant(parts[0],Number(parts[1])||undefined)}p[key].push(level);save();notify('Награда боевого пропуска получена');render()}
function openEpicChest(){const c=player(),i=c?.bag?.findIndex(x=>x.type==='epic_chest');if(i===undefined||i<0)throw Error('Нет эпического сундука');c.bag.splice(i,1);const lv=Math.max(1,c.level||1),slots=['weapon','chest','head','legs','hands','accessory'],item={id:'bp-epic-item-'+Date.now(),name:'Реликвия Бездонной короны',rarity:'Эпическая',slot:slots[Math.floor(Math.random()*slots.length)],itemLevel:lv,stats:{attack:Math.round(lv*2.4),defense:Math.round(lv*1.7),health:Math.round(lv*5)},bossLoot:true,unique:true,sockets:[],socketsAvailable:0,refine:0};c.bag.push(item);save();notify('Сундук открыт · '+item.name);render()}
function buyPass(){const p=passState(),a=engine.state.account;if(p.premium)throw Error('Платная ветка уже открыта');if((a.diamonds||0)<500)throw Error('Нужно 500 алмазов');a.diamonds-=500;p.premium=true;save();notify('Платная ветка открыта');render()}
function currentSeason(){const season=engine?.state?.season||{};return{id:Number.isFinite(Number(season.id))?Number(season.id):Math.floor(Date.now()/(30*DAY)),modifier:season.modifier&&typeof season.modifier==='object'?{...season.modifier}:null}}
function towerSeason(t=towerState()){const locked=t.seasonId!==null&&t.seasonId!==undefined&&Number.isFinite(Number(t.seasonId));return locked?{id:Number(t.seasonId),modifier:t.seasonModifier&&typeof t.seasonModifier==='object'?t.seasonModifier:null}:currentSeason()}
function towerState(){const c=player(),id=c?.id||'none';let t=data.tower[id];if(!t||typeof t!=='object')t=data.tower[id]={record:0,floor:1,active:false,rewards:{diamonds:0,xp:0},hp:0,seasonId:null,seasonModifier:null};t.seasonId=t.seasonId!==null&&t.seasonId!==undefined&&Number.isFinite(Number(t.seasonId))?Number(t.seasonId):null;t.seasonModifier=t.seasonModifier&&typeof t.seasonModifier==='object'?t.seasonModifier:null;t.record=Math.max(0,Math.floor(Number(t.record)||0));t.floor=Math.max(1,Math.floor(Number(t.floor)||1));t.active=!!t.active;t.rewards=t.rewards&&typeof t.rewards==='object'?t.rewards:{diamonds:0,xp:0,silver:0};t.rewards.diamonds=Math.max(0,Math.floor(Number(t.rewards.diamonds)||0));t.rewards.xp=Math.max(0,Math.floor(Number(t.rewards.xp)||0));t.rewards.silver=Math.max(0,Math.floor(Number(t.rewards.silver)||0));t.hp=Math.max(0,Number(t.hp)||0);return t}
function restoreTowerBattle(){
 const c=player();if(!c)return false;
 const t=data.tower?.[c.id],saved=t?.battle;
 if(!t?.active||!saved||saved.mode!=='tower'||!saved.enemy||!Number.isFinite(Number(saved.playerHp)))return false;
 try{battle=JSON.parse(JSON.stringify(saved));battle.done=false;view='battle';return true;}
 catch(error){delete t.battle;console.warn('[Towerbound] saved Tower battle was discarded',error);return false;}
}
function enemyFor(kind,floor,s,modifier=null){const pools={normal:['Пепельный охотник','Костяной палач','Проклятый страж','Пустотный паук','Кровавый жнец','Теневой волк'],elite:['Рыцарь-истязатель','Пожиратель душ','Капитан бездны','Осквернённый голем'],boss:['Архонт Пепла','Матерь Бездны','Король костей','Звёздный разрушитель','Древний титан']};const pool=pools[kind]||pools.normal,plan=engine.stagePlan(s.character,10),seed=plan.mobs[Math.floor(Math.random()*plan.mobs.length)]||{role:'normal'},base=engine.getEnemyStats(s.character.id,10,{...seed,type:kind}),scale=Math.pow(1.05,Math.max(0,floor-1));let hp=base.hp*scale,damage=base.damage*scale;if(modifier){const damageMultiplier=Number(modifier.enemy_damage_multiplier)||Number(modifier.enemy_attack_speed_multiplier)||1;damage*=Math.max(.1,damageMultiplier);if(modifier.id==='cursed_levels'&&floor%10===5){const curse=Math.max(1,Number(modifier.cursed_stage_multiplier)||2);hp*=curse;damage*=curse;}}return{kind,type:kind,name:pool[Math.floor(Math.random()*pool.length)],icon:kind==='boss'?'♛':kind==='elite'?'⚔':'☠',maxHp:Math.max(1,Math.round(hp)),hp:0,damage:Math.max(1,Math.round(damage))}}
function startTower(){const c=player();if(!c)throw Error('Сначала создай персонажа');if((c.level||0)<50)throw Error('Бесконечная Башня откроется на 50 уровне персонажа');const t=towerState();if(!t.active){const season=currentSeason();t.active=true;t.seasonId=season.id;t.seasonModifier=season.modifier;t.floor=Math.max(1,t.floor||1);t.rewards={diamonds:0,xp:0,silver:0};t.hp=engine.maxHp(c)}beginEncounter('tower');}
function beginEncounter(mode){const c=player(),s=stats();if(!c||!s)throw Error('Персонаж не найден');const t=mode==='tower'?towerState():null;const floor=t?.floor||0,season=mode==='tower'?towerSeason(t):null,modifier=season?.modifier||null,roll=Math.random(),eliteChance=Math.min(.8,.2*Math.max(1,Number(modifier?.elite_chance_multiplier)||1)),normalLimit=1-eliteChance-.1,kind=mode==='guild'?'boss':roll<normalLimit?'normal':roll<.9?'elite':'boss';let e=enemyFor(kind,mode==='guild'?Math.max(1,c.level):floor,{...s,character:c},modifier);if(mode==='guild'){const g=guildState();e.name='Мировой Босс · Древний Пожиратель';e.maxHp=Math.max(1,g.hp);e.hp=e.maxHp;e.damage=Math.max(8,Math.round(s.attack*.6));}else e.hp=e.maxHp;battle={mode,floor,enemy:e,playerHp:mode==='tower'?(t.hp||engine.maxHp(c)):engine.maxHp(c),maxHp:engine.maxHp(c),damage:0,turn:1,done:false};view='battle';save();render()}
function guildState(){const today=dayKey();if(!data.guild||typeof data.guild!=='object')data.guild={};const g=data.guild;if(!Number.isFinite(Number(g.hp))||!Number.isFinite(Number(g.maxHp))||Number(g.maxHp)<=0){Object.assign(g,{day:today,hp:5000000,maxHp:5000000,damage:0,helpDay:'',respawnAt:0,claimPending:false})}g.maxHp=Math.max(1,Math.floor(Number(g.maxHp)||5000000));g.hp=Math.max(0,Math.min(g.maxHp,Math.floor(Number(g.hp)||0)));g.damage=Math.max(0,Math.floor(Number(g.damage)||0));g.helpDay=String(g.helpDay||'');g.respawnAt=Math.max(0,Number(g.respawnAt)||0);g.updatedAt=Math.max(0,Number(g.updatedAt)||0);if(g.maxHp!==5000000){const ratio=g.hp/g.maxHp;g.maxHp=5000000;g.hp=Math.round(5000000*ratio)}if(g.respawnAt&&Date.now()>=g.respawnAt){g.day=today;g.hp=5000000;g.maxHp=5000000;g.damage=0;g.respawnAt=0;g.claimPending=false;g.helpDay=''}return g}
function playerTurn(action){if(!battle||battle.done)return;const c=player(),s=stats(),e=battle.enemy;let dealt=0;
if(action==='potion'){if(battle.mode==='tower'&&battle.enemy.kind==='boss'&&towerSeason().modifier?.boss_no_potion)throw Error('Сезонный модификатор запрещает зелья против боссов');const p=c.bag.find(x=>x.type==='healing_potion'&&(x.quantity||1)>0);if(!p)throw Error('Нет зелий лечения');p.quantity=(p.quantity||1)-1;c.bag=c.bag.filter(x=>x.quantity!==0);battle.playerHp=Math.min(battle.maxHp,battle.playerHp+Math.round(battle.maxHp*.35));}
else{dealt=Math.max(1,Math.round((action==='skill'?s.dps*2.5:s.dps*.55)*(s.damageMultiplier||1)));if(action==='skill'&&c.resource!==undefined)c.resource=Math.max(0,c.resource-10);e.hp=Math.max(0,e.hp-dealt);battle.damage+=dealt;window.TowerFX?.hit(false,e.kind==='boss',action==='skill'?'arcane':'physical')}
if(e.hp<=0){finishEncounter(true);return}
const mitigation=1-Math.min(.65,(s.defense||0)/((s.defense||0)+100+10*c.level));const incoming=Math.max(1,Math.round(e.damage*mitigation));battle.playerHp=Math.max(0,battle.playerHp-incoming);battle.turn++;if(battle.playerHp<=0)finishEncounter(false);save();render()}
function grantTowerMilestoneRewards(t,c,floor){
 const cards=window.TowerboundCards?.generateReward?.(c)||[];
 if(cards.length){c.pendingCardReward=cards;window.TowerboundCards?.showReward?.(cards);}
 const relicPool=Object.entries(engine?.RELICS_DATABASE||{}).filter(([id])=>!(c.relics||[]).includes(id));
 if(relicPool.length){const picked=relicPool[Math.floor(Math.random()*relicPool.length)];c.relics=c.relics||[];c.relics.push(picked[0]);notify('Реликвия Башни: '+picked[1].name);}
 t.rewards.silver=(t.rewards.silver||0)+250+floor*10;
 t.rewards.xp=(t.rewards.xp||0)+100+floor*5;
 notify('Пятый этаж пройден · карта, реликвия и бонусные ресурсы получены');
}
function finishEncounter(won){if(!battle||battle.done)return;const b=battle,c=player(),mode=b.mode;b.done=true;
if(mode==='tower'){const t=towerState();t.battle=null;t.hp=b.playerHp;if(won){t.record=Math.max(t.record,b.floor);const modifier=towerSeason(t).modifier||{};t.rewards.xp+=Math.round((35+b.floor*4)*(Number(modifier.reward_xp_multiplier)||1));t.rewards.silver+=Math.round((100+b.floor*25)*(Number(modifier.reward_silver_multiplier)||1));if(b.floor%5===0){grantTowerMilestoneRewards(t,c,b.floor);if(b.floor%10===0)t.rewards.diamonds+=1;}addBP(15);t.floor=b.floor+1;t.hp=Math.min(engine.maxHp(c),b.playerHp+Math.round(engine.maxHp(c)*.12));t.active=true;}else{t.active=false;t.floor=1;t.hp=engine.maxHp(c);claimTowerRewards(t);}}
else{const g=guildState();g.hp=Math.max(0,g.hp-b.damage);g.damage=(g.damage||0)+b.damage;g.updatedAt=Date.now();if(g.hp===0&&!g.claimPending){g.claimPending=true;g.respawnAt=Date.now()+DAY;awardGuildChest();notify('Мировой Босс повержен · получен сундук с 500 алмазами');}}
if(mode==='tower')towerState().battle=null;battle=null;view=mode==='tower'?'tower':'guild';save();render()}
function claimTowerRewards(t){const c=player();if(!c)return;const diamonds=Math.max(0,Math.floor(t.rewards?.diamonds||0)),xp=Math.max(0,Math.floor(t.rewards?.xp||0)),silver=Math.max(0,Math.floor(t.rewards?.silver||0));engine.state.account.diamonds=(engine.state.account.diamonds||0)+diamonds;c.silver=(c.silver||0)+silver;if(xp>0&&engine.awardXp)engine.awardXp(c,xp);t.rewards={diamonds:0,xp:0,silver:0};save();notify('Награды Башни: '+diamonds+' алмазов · '+silver+' серебра · '+xp+' опыта');}
function awardGuildChest(){const c=player();if(!c)return;c.bag=c.bag||[];c.bag.push({id:'guild-chest-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),type:'guild_boss_chest',name:'Сундук Мирового Босса',rarity:'Легендарная',rewardDiamonds:500});}
function openGuildChest(){const c=player(),i=c?.bag?.findIndex(x=>x.type==='guild_boss_chest');if(i===undefined||i<0)throw Error('Нет сундука Мирового Босса');c.bag.splice(i,1);engine.state.account.diamonds=(engine.state.account.diamonds||0)+500;save();notify('Сундук открыт · +500 алмазов')}
function helpGuild(){const g=guildState();if(g.hp<=0)throw Error('Мировой Босс уже повержен и возродится через 24 часа');if(g.helpDay===dayKey())throw Error('Помощь гильдии уже использована сегодня');const n=Math.min(g.hp,Math.round(100000+Math.random()*400000));g.hp-=n;g.damage=(g.damage||0)+n;g.helpDay=dayKey();g.updatedAt=Date.now();if(g.hp===0){g.claimPending=true;g.respawnAt=Date.now()+DAY;awardGuildChest()}save();notify(g.hp===0?'Союзники добили босса · получен сундук с 500 алмазами':'Союзники нанесли '+n.toLocaleString('ru-RU')+' урона');render()}
function rewardLabel(items){return items.map(x=>x==='silver'?'1000 серебра':x==='potion'?'Зелье':x==='skin'?'Уникальный скин':x==='chest'?'Эпический сундук':x.startsWith('diamonds:')?x.split(':')[1]+' 💎':x).join(' + ')}
function renderPass(){
 const p=passState(),lvl=passLevel(),chests=(player()?.bag||[]).filter(x=>x.type==='epic_chest').length,next=Math.min(5000,Math.ceil((p.xp+1)/100)*100),rows=Array.from({length:10},(_,i)=>(i+1)*5);
 const rewardRows=rows.map(n=>{const fr=freeRewards[n]||[],pr=premiumRewards[n]||[],fc=p.claimedFree.includes(n),pc=p.claimedPremium.includes(n),step=Math.max(0,Math.min(100,p.xp-(n-1)*100)),unlocked=n<=lvl;return '<div class="soc-pass-milestone '+(unlocked?'is-unlocked':'')+'"><div class="soc-pass-level"><b>'+String(n).padStart(2,'0')+'</b><small>ЭТАП</small><i><em style="width:'+step+'%"></em></i></div><div class="soc-pass-reward"><small>БЕСПЛАТНО</small><strong>'+(fr.length?esc(rewardLabel(fr)):'Награда позже')+'</strong><button data-eg="claim-free" data-level="'+n+'" '+(!unlocked||fc||!fr.length?'disabled':'')+'>'+(fc?'✓ Получено':!unlocked?'Закрыто':fr.length?'Забрать':'—')+'</button></div><div class="soc-pass-reward is-premium"><small>ПРЕМИУМ</small><strong>'+(pr.length?esc(rewardLabel(pr)):'Награда позже')+'</strong><button data-eg="claim-premium" data-level="'+n+'" '+(!p.premium||!unlocked||pc||!pr.length?'disabled':'')+'>'+(pc?'✓ Получено':!p.premium?'Нужен премиум':!unlocked?'Закрыто':pr.length?'Забрать':'—')+'</button></div></div>'}).join('');
 return '<article class="soc-feature-card soc-pass-hero"><div class="soc-card-eyebrow">СЕЗОННЫЙ ПРОПУСК · 30 ДНЕЙ</div><div class="soc-section-heading"><div><h3>Боевой пропуск</h3><p>Проходи этапы, получай BP и открывай награды сезона.</p></div><div class="soc-pass-level-badge"><b>'+lvl+'</b><small>ИЗ 50</small></div></div><div class="soc-progress-track"><i style="width:'+lvl/50*100+'%"></i></div><div class="soc-metric-grid"><div><small>ОПЫТ ПРОПУСКА</small><b>'+p.xp.toLocaleString('ru-RU')+' BP</b></div><div><small>ДО СЛЕДУЮЩЕГО</small><b>'+(lvl>=50?'Максимум':(next-p.xp)+' BP')+'</b></div><div><small>ТВОЯ ВЕТКА</small><b>'+(p.premium?'Премиум':'Бесплатная')+'</b></div></div><button class="soc-primary-action" data-eg="buy-pass" '+(p.premium?'disabled':'')+'>'+(p.premium?'✓ Премиум открыт':'Открыть премиум · 500 💎')+'</button></article><article class="soc-feature-card soc-pass-track-card"><div class="soc-card-eyebrow">ПУТЬ НАГРАД</div><div class="soc-section-heading"><div><h3>Рубежи сезона</h3><p>Десять крупных этапов. Каждые пять уровней — новая награда.</p></div><span class="soc-count-pill">'+lvl+'/50</span></div><div class="soc-pass-milestones">'+rewardRows+'</div>'+(chests?'<button class="soc-secondary-action" data-eg="open-epic-chest">Открыть эпический сундук ×'+chests+'</button>':'')+'<p class="soc-muted-note">+10 BP за завершённый этап · +15 BP за этаж Бесконечной Башни. Каждая награда выдаётся один раз.</p></article>';
}
function renderTower(){
 const c=player(),t=towerState(),season=towerSeason(t),modifier=season.modifier,unlocked=(c?.level||0)>=50,hasRewards=!!((t.rewards?.diamonds||0)+(t.rewards?.silver||0)+(t.rewards?.xp||0)),bossIn=Math.max(0,10-((t.floor-1)%10));
 const status=t.active?'ЗАБЕГ ПРОДОЛЖАЕТСЯ':unlocked?'ГОТОВ К ВХОДУ':'ЗАКРЫТО ДО 50 УРОВНЯ';
 return '<article class="soc-feature-card soc-tower-hero"><div class="soc-card-eyebrow">БЕСКОНЕЧНОЕ ИСПЫТАНИЕ · СЕЗОН '+(season.id+1)+'</div><div class="soc-section-heading"><div><h3>Бесконечная Башня</h3><p>Поднимайся этаж за этажом. Каждый новый противник сильнее предыдущего.</p></div><span class="soc-status-pill '+(t.active?'is-live':unlocked?'':'is-resting')+'">'+status+'</span></div><div class="soc-tower-art"><span>♜</span><div><small>ТВОЙ ЛИЧНЫЙ РЕКОРД</small><strong>'+Number(t.record||0)+' <i>ЭТАЖ</i></strong><em>'+(t.record>=100?'Легенда Башни':t.record>=50?'Покоритель высоты':t.record>=10?'Восходящий герой':'Путь только начинается')+'</em></div></div><div class="soc-metric-grid"><div><small>РЕКОРД</small><b>'+(t.record||0)+' этаж</b></div><div><small>ТЕКУЩИЙ ЭТАЖ</small><b>'+(t.floor||1)+'</b></div><div><small>ДО БОССА</small><b>'+(bossIn===10?'Босс на 10-м':bossIn+' этаж.')+'</b></div></div><div class="soc-tower-season"><div><small>СЕЗОННЫЙ МОДИФИКАТОР</small><b>'+esc(modifier?.name||'Без модификатора')+'</b></div><span>✦</span></div><p class="soc-muted-note">Эффект сезона фиксируется при входе в забег. На каждом 10-м этаже появляется босс, каждые 5 этажей — особая награда. Сила врагов растёт на 5% за этаж.</p><div class="soc-action-stack"><button class="soc-primary-action" data-eg="tower-start" '+(!unlocked?'disabled':'')+'>'+(t.active?'⚔ Продолжить · этаж '+t.floor:'♜ Начать восхождение')+'</button><button class="soc-secondary-action" data-eg="tower-claim" '+(!hasRewards?'disabled':'')+'>Завершить забег и забрать награды</button></div></article><article class="soc-feature-card soc-tower-rewards"><div class="soc-card-eyebrow">НАКОПЛЕННЫЕ НАГРАДЫ</div><h3>Трофеи восхождения</h3><div class="soc-tower-wallet"><div><span>💎</span><small>АЛМАЗЫ</small><b>'+(t.rewards?.diamonds||0)+'</b></div><div><span>✦</span><small>СЕРЕБРО</small><b>'+Number(t.rewards?.silver||0).toLocaleString('ru-RU')+'</b></div><div><span>⌑</span><small>ОПЫТ</small><b>'+Number(t.rewards?.xp||0).toLocaleString('ru-RU')+'</b></div></div><p class="soc-muted-note">Награды хранятся до выхода из Башни. Поражение завершает забег и автоматически выдаёт накопленное.</p></article>';
}
function renderGuild(){
 const g=guildState(),hasChest=(player()?.bag||[]).some(x=>x.type==='guild_boss_chest'),left=Math.max(0,g.respawnAt-Date.now()),hours=Math.floor(left/3600000),minutes=Math.floor(left%3600000/60000),pct=Math.max(0,Math.min(100,g.hp/g.maxHp*100)),defeated=g.hp<=0;
 return '<article class="soc-feature-card soc-guild-hero"><div class="soc-card-eyebrow">МИРОВОЕ СОБЫТИЕ · СОВМЕСТНОЕ ИСПЫТАНИЕ</div><div class="soc-section-heading"><div><h3>Гильдия</h3><p>Вместе ослабляйте мирового босса и забирайте награды за общий вклад.</p></div><span class="soc-status-pill '+(defeated?'is-resting':'is-live')+'">'+(defeated?'ВОЗРОЖДЕНИЕ':'БОСС АКТИВЕН')+'</span></div><div class="soc-boss-card"><div class="soc-boss-mark">☠</div><div class="soc-boss-copy"><small>ТЕКУЩИЙ ПРОТИВНИК</small><strong>Древний Пожиратель</strong><span>'+(defeated?'Босс повержен. Скоро вернётся сильнее.':'Мировая угроза для всех героев Башни')+'</span></div></div><div class="soc-boss-progress"><div class="soc-progress-label"><span>ЗДОРОВЬЕ БОССА</span><b>'+pct.toFixed(1)+'%</b></div><div class="soc-progress-track is-danger"><i style="width:'+pct+'%"></i></div><strong>'+g.hp.toLocaleString('ru-RU')+' <small>/ '+g.maxHp.toLocaleString('ru-RU')+' HP</small></strong></div><div class="soc-metric-grid"><div><small>ТВОЙ УРОН</small><b>'+Number(g.damage||0).toLocaleString('ru-RU')+'</b></div><div><small>ПОМОЩЬ</small><b>'+(g.helpDay===dayKey()?'Использована':'Доступна')+'</b></div><div><small>ОБНОВЛЕНО</small><b>'+(g.updatedAt?new Date(g.updatedAt).toLocaleDateString('ru-RU'):'Сегодня')+'</b></div></div>'+(defeated?'<div class="soc-info-strip">Возвращение босса через <b>'+hours+' ч '+minutes+' мин.</b></div>':'')+'<div class="soc-action-stack"><button class="soc-primary-action" data-eg="guild-fight" '+(defeated?'disabled':'')+'>⚔ Сразиться с боссом</button><button class="soc-secondary-action" data-eg="guild-help" '+(defeated||g.helpDay===dayKey()?'disabled':'')+'>'+(g.helpDay===dayKey()?'✓ Помощь на сегодня использована':'Поддержать союзников · раз в день')+'</button>'+(hasChest?'<button class="soc-premium-action" data-eg="guild-chest">✦ Открыть сундук · 500 💎</button>':'')+'</div></article><article class="soc-feature-card soc-guild-reward"><div class="soc-card-eyebrow">НАГРАДА ЗА ОБЩУЮ ПОБЕДУ</div><div class="soc-section-heading"><div><h3>Сундук Мирового Босса</h3><p>Особая награда за победу над Древним Пожирателем.</p></div><span class="soc-reward-emblem">✦</span></div><div class="soc-reward-preview"><span>✧</span><div><b>500 алмазов</b><small>Легендарный сундук · единоразовая награда за победу</small></div></div><p class="soc-muted-note">Прогресс гильдии в текущей версии хранится локально в этом браузере и пока не является общим серверным рейтингом.</p></article>';
}
function renderBattle(){const b=battle,e=b.enemy,pct=Math.max(0,Math.min(100,e.hp/e.maxHp*100)),tower=b.mode==='tower';return '<article class="soc-feature-card soc-tower-battle"><div class="soc-card-eyebrow">'+(tower?'БЕСКОНЕЧНАЯ БАШНЯ · ЭТАЖ '+b.floor:'ГИЛЬДИЯ · МИРОВОЕ СОБЫТИЕ')+'</div><div class="soc-section-heading"><div><h3>'+(tower?'Испытание продолжается':'Сражение с мировым боссом')+'</h3><p>Ход '+b.turn+' · твоя очередь действовать</p></div><span class="soc-status-pill is-live">В БОЮ</span></div><div class="soc-boss-card"><div class="soc-boss-mark">'+esc(e.icon)+'</div><div class="soc-boss-copy"><small>ПРОТИВНИК</small><strong>'+esc(e.name)+'</strong><span>'+e.kind.toUpperCase()+' · '+e.damage.toLocaleString('ru-RU')+' урона за ответ</span></div></div><div class="soc-boss-progress"><div class="soc-progress-label"><span>ЗДОРОВЬЕ ПРОТИВНИКА</span><b>'+pct.toFixed(1)+'%</b></div><div class="soc-progress-track is-danger"><i style="width:'+pct+'%"></i></div><strong>'+e.hp.toLocaleString('ru-RU')+' <small>/ '+e.maxHp.toLocaleString('ru-RU')+' HP</small></strong></div><div class="soc-metric-grid"><div><small>ТВОЁ ЗДОРОВЬЕ</small><b>'+b.playerHp.toLocaleString('ru-RU')+' / '+b.maxHp.toLocaleString('ru-RU')+'</b></div><div><small>НАНЕСЕНО</small><b>'+b.damage.toLocaleString('ru-RU')+'</b></div><div><small>ХОД</small><b>'+b.turn+'</b></div></div><div class="soc-action-stack"><button class="soc-primary-action" data-eg="attack">⚔ Обычная атака</button><button class="soc-secondary-action" data-eg="skill">✦ Мощное умение</button><button class="soc-secondary-action" data-eg="potion">🧪 Использовать зелье</button></div><p class="soc-muted-note">Пошаговый бой: действие героя → ответный удар противника. Победа откроет следующий этаж.</p></article>'}
function body(){
 if(view==='battle')return renderBattle();
 if(view==='pass')return renderPass();
 if(view==='tower')return renderTower();
 if(view==='guild')return renderGuild();
 const c=player(),p=passState(),g=guildState(),t=towerState(),rank=Number(c?.level||1),owned=(player()?.bag||[]).length;
 return '<article class="soc-feature-card soc-endgame-hero"><div class="soc-card-eyebrow">ПРОГРЕСС ПОСЛЕ ОСНОВНОГО ПОХОДА</div><div class="soc-section-heading"><div><h3>Эндгейм Башни</h3><p>Три долгосрочные цели, которые продолжают развивать героя после обычных этапов.</p></div><span class="soc-endgame-symbol">♜</span></div><div class="soc-metric-grid"><div><small>УРОВЕНЬ ГЕРОЯ</small><b>'+rank+'</b></div><div><small>РЕКОРД БАШНИ</small><b>'+(t.record||0)+'</b></div><div><small>ПРОПУСК</small><b>'+passLevel()+'/50</b></div></div></article><article class="soc-feature-card"><div class="soc-card-eyebrow">ВЫБЕРИ СЛЕДУЮЩУЮ ЦЕЛЬ</div><h3>Активности эндгейма</h3><button class="soc-endgame-link" data-eg="open-tower"><span class="soc-endgame-icon">♜</span><span><small>БЕСКОНЕЧНОЕ ИСПЫТАНИЕ</small><b>Бесконечная Башня</b><em>Рекорд · этаж '+Number(t.record||0)+'</em></span><i>›</i></button><button class="soc-endgame-link" data-soc="open-pass"><span class="soc-endgame-icon">✦</span><span><small>СЕЗОННЫЕ НАГРАДЫ</small><b>Боевой пропуск</b><em>Уровень '+passLevel()+' из 50 · '+(p.premium?'Премиум':'Бесплатная ветка')+'</em></span><i>›</i></button><button class="soc-endgame-link" data-soc="open-guild"><span class="soc-endgame-icon">⚜</span><span><small>ОБЩЕЕ ИСПЫТАНИЕ</small><b>Мировой босс</b><em>'+(g.hp<=0?'Возрождение босса':g.hp.toLocaleString('ru-RU')+' HP осталось')+'</em></span><i>›</i></button></article><article class="soc-feature-card soc-endgame-note"><div class="soc-card-eyebrow">СЛЕДИ ЗА РОСТОМ</div><h3>Долгая дистанция</h3><p>Собирай награды пропуска, улучшай рекорд Башни и вноси вклад в победу над мировым боссом.</p><div class="soc-info-strip">В инвентаре сейчас <b>'+owned+' предметов</b> · уровень героя <b>'+rank+'</b></div></article>';
}
function render(){window.TowerboundSocial?.refresh?.()}
function renderCommunity(tab='home'){initData();if(!player())return '<section class="eg-card"><h3>Создай героя</h3><p>Чтобы открыть раздел, сначала создай персонажа.</p></section>';if(tab==='guild'&&window.TowerboundGuild?.render)return window.TowerboundGuild.render();view=battle&&((tab==='guild'&&battle.mode==='guild')||(tab==='tower'&&battle.mode==='tower'))?'battle':(['home','guild','pass','tower','battle'].includes(tab)?tab:'home');return body()}
function open(tab='home'){initData();if(!player()){notify('Сначала создай персонажа');return}if(window.TowerboundSocial?.openTab){window.TowerboundSocial.openTab(tab==='tower'?'tower':tab==='pass'?'pass':tab==='guild'?'guild':'endgame');return}view=tab;notify('Раздел сообщества ещё загружается');}
function act(action,b){try{if(action==='close'){overlay?.remove();overlay=null;return}if(action==='back-map'){overlay?.remove();overlay=null;window.TowerboundReworkUI?.showMap?.();return}if(action==='open-tower'){view='tower'}if(action==='open-pass'){view='pass'}if(action==='open-guild'){view='guild'}if(action==='buy-pass')buyPass();if(action==='open-epic-chest')openEpicChest();if(action==='claim-free')claimPass('free',Number(b.dataset.level));if(action==='claim-premium')claimPass('premium',Number(b.dataset.level));if(action==='tower-start')startTower();if(action==='tower-claim'){const t=towerState();t.active=false;t.floor=1;claimTowerRewards(t);save();view='tower'}if(action==='guild-help')helpGuild();if(action==='guild-chest')openGuildChest();if(action==='guild-fight'){const g=guildState();if(g.hp<=0)throw Error('Босс возродится через 24 часа');beginEncounter('guild')}if(action==='attack'||action==='skill'||action==='potion')playerTurn(action);render();window.TowerboundSocial?.refresh?.()}catch(e){notify(e.message)}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-eg]');if(b){e.preventDefault();act(b.dataset.eg,b)}});
// Community navigation routes Guild and Pass explicitly; legacy click hijack removed.
function decorateProfile(){document.body.classList.toggle('tb-bp-skin',!!data.pass?.skinOwned);const grid=$('.tb-stat-grid');if(grid&&!grid.querySelector('[data-eg-record]')){const t=towerState(),cell=document.createElement('div');cell.dataset.egRecord='1';cell.innerHTML='<small>РЕКОРД БАШНИ</small><b>Этаж '+(t.record||0)+'</b>';grid.append(cell)}}
let buttonObserver=null,buttonFrame=0,lastDecoratedGrid=null;
function installButtons(){
 const grid=$('.tb-stat-grid');
 if(grid&&grid!==lastDecoratedGrid){decorateProfile();lastDecoratedGrid=grid;}
 else if(!grid)lastDecoratedGrid=null;
 $('#tbEndgameMenu')?.remove();$('#tbTowerMapBtn')?.remove();
}
function scheduleInstallButtons(){
 if(buttonFrame)return;
 const run=()=>{buttonFrame=0;installButtons();};
 if(typeof requestAnimationFrame==='function')buttonFrame=requestAnimationFrame(run);
 else buttonFrame=setTimeout(run,32);
}
function observeProfileChanges(){
 const host=document.getElementById('tbRpg');
 if(!host||buttonObserver)return;
 buttonObserver=new MutationObserver(records=>{
  for(const record of records){
   if(record.type!=='childList')continue;
   const changed=[...record.addedNodes,...record.removedNodes];
   const profileChanged=changed.some(node=>node.nodeType===1&&(
    node.matches?.('.tb-stat-grid,.tb-profile-sections,.tb-profile-screen,.tb-v2,#tbEndgameMenu,#tbTowerMapBtn')||
    node.querySelector?.('.tb-stat-grid,#tbEndgameMenu,#tbTowerMapBtn')
   ));
   if(profileChanged||record.target?.matches?.('.tb-stat-grid')){scheduleInstallButtons();break;}
  }
 });
 buttonObserver.observe(host,{childList:true,subtree:true});
 scheduleInstallButtons();
}
function boot(){
 initData();
 const ready=window.TowerboundReworkReady;
 if(ready)ready.then(value=>{
  engine=value;if(!engine)return;
  initData();restoreTowerBattle();
  const old=engine.finishEnemy;
  engine.finishEnemy=function(id,flags){const result=old(id,flags);if(result?.stageComplete)addBP(10);return result};
  save();installButtons();observeProfileChanges();window.TowerboundSocial?.refresh?.();
  const t=towerState();if(t.active&&!t.hp)t.hp=engine.maxHp(player());save();
 }).catch(e=>console.warn('Endgame init failed',e));
 else setTimeout(boot,500);
}
const style=document.createElement('style');style.textContent=`
#tbEndgameMenu{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 12px;position:relative;z-index:20}.eg-tower-record{display:flex;align-items:center;justify-content:center;padding:8px 10px;border:1px solid #d9b66b66;border-radius:9px;color:#ffe4a3;font-size:11px;font-weight:900;grid-column:1/-1}#tbEndgameMenu button{flex:1 1 0;min-width:0;padding:9px 6px;font-size:11px;font-weight:800;border-color:#d9b66b66;background:linear-gradient(135deg,#473b2c,#1a2037);white-space:nowrap}.eg-shop-pass{display:block;width:100%;margin:10px 0;padding:12px;border-color:#e7c77a;background:linear-gradient(135deg,#5d4930,#2b2742);font-weight:900}body.tb-bp-skin #tbRpg .tb-char-art img,body.tb-bp-skin #tbRpg .tb-mini-avatar img,body.tb-bp-skin .tb-visible-hero{filter:hue-rotate(145deg) saturate(1.45) drop-shadow(0 0 12px #9b7cff)!important}.eg-map-button{display:block;width:100%;margin:12px 0;padding:13px;font-weight:900;border-color:#e7c77a;background:linear-gradient(135deg,#77522d,#30243b)}#tbEndgame{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:12px}.eg-shade{position:absolute;inset:0;background:#050711e8;backdrop-filter:blur(8px)}.eg-window{position:relative;width:min(720px,100%);max-height:92dvh;display:flex;flex-direction:column;overflow:hidden;border:1px solid #c5a76b66;border-radius:20px;background:linear-gradient(160deg,#252b46,#101525);box-shadow:0 20px 80px #000b}.eg-window header{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:7px;padding:14px;border-bottom:1px solid #fff2}.eg-window header small{font-size:9px;letter-spacing:.16em;color:#e8c77c}.eg-window h2{margin:3px 0}.eg-window nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;padding:8px}.eg-window nav button{font-size:11px;padding:8px 3px;min-width:0}.eg-window main{overflow:auto;padding:0 10px 14px;overscroll-behavior:contain}.eg-card{padding:14px;margin-bottom:10px;border:1px solid #fff2;border-radius:14px;background:#ffffff08}.eg-card h3{margin:0 0 8px;color:#f3d99e}.eg-card h4{margin:14px 0 6px}.eg-card p,.eg-card small{font-size:12px;color:#c4c9dc;line-height:1.5}.eg-card button{margin:4px;max-width:100%;white-space:normal}.eg-progress,.eg-hp{height:12px;background:#080b13;border-radius:99px;overflow:hidden;margin:10px 0}.eg-progress i,.eg-hp i{display:block;height:100%;background:linear-gradient(90deg,#6fdbb0,#e7c77a);transition:width .2s}.eg-rewards,.eg-grid,.eg-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.eg-rewards button,.eg-grid button,.eg-actions button{margin:0;min-width:0;font-size:11px;padding:10px 6px}.eg-skill{padding:10px 0;border-top:1px solid #fff2}.eg-skill small{display:block}.eg-skill button small{pointer-events:none}.eg-skill button{display:block;width:100%;margin:6px 0;position:relative;z-index:1;text-align:left}.eg-pass-list{display:grid;gap:7px}.eg-pass-row{display:grid;grid-template-columns:72px minmax(0,1fr) minmax(0,1fr);gap:7px;align-items:center;padding:8px;border:1px solid #fff2;border-radius:10px;background:#ffffff06}.eg-pass-row>div{min-width:0;display:grid;gap:4px}.eg-level-track{display:block;height:4px;margin-top:5px;background:#ffffff18;border-radius:9px;overflow:hidden}.eg-level-track em{display:block;height:100%;background:linear-gradient(90deg,#6fdbb0,#e7c77a)}.eg-pass-row small{font-size:9px;color:#e8c77c}.eg-pass-row button{font-size:10px;padding:8px 5px;margin:0}.eg-pass-row span{font-size:11px;color:#8790aa}.eg-fight{text-align:center}.eg-fight-head{display:flex;justify-content:space-between;color:#e8c77c;font-size:11px}.eg-fight .eg-hp{height:15px}.eg-actions{margin-top:14px}.eg-fight>button{width:100%}#tbEndToast{position:fixed;z-index:120;left:50%;bottom:calc(20px + env(safe-area-inset-bottom));transform:translateX(-50%);background:#f1d28b;color:#20182a;padding:10px 15px;border-radius:12px;font-weight:900;opacity:0;pointer-events:none;transition:opacity .2s}#tbEndToast.show{opacity:1}@media(max-width:430px){#tbEndgameMenu button{font-size:10px;padding:8px 4px}.eg-window nav button{font-size:10px}.eg-window{max-height:94dvh}.eg-rewards,.eg-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.eg-card{padding:11px}.eg-pass-row{grid-template-columns:58px minmax(0,1fr) minmax(0,1fr);gap:4px}.eg-pass-row button{font-size:9px;padding:7px 3px}}#tbEndgameMenu{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:100%;min-width:0}#tbEndgameMenu button{min-width:0;min-height:42px;white-space:normal;overflow-wrap:anywhere;line-height:1.2}#tbEndgame .eg-window,#tbEndgame .eg-card{min-width:0;max-width:100%;overflow-wrap:anywhere}#tbEndgame .eg-actions button,#tbEndgame .eg-rewards button,#tbEndgame .eg-grid button{min-height:44px;overflow-wrap:anywhere}@media(max-width:380px){#tbEndgameMenu{gap:5px}#tbEndgameMenu button{font-size:9px;padding:8px 3px;letter-spacing:0}.eg-window nav{gap:3px;padding:7px}.eg-window nav button{font-size:9px;padding:8px 1px}}@media(max-width:330px){#tbEndgameMenu{grid-template-columns:1fr}.eg-window nav{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
style.textContent += `
/* Endgame navigation: responsive button layout without global writing-mode resets. */
#tbEndgame .eg-window nav{
 display:grid;
 grid-template-columns:repeat(3,minmax(0,1fr));
 align-items:stretch;
 gap:6px;
}
#tbEndgame .eg-window nav > button,
#tbEndgameMenu > button{
 display:flex;
 flex-direction:row;
 align-items:center;
 justify-content:center;
 box-sizing:border-box;
 min-width:0;
 min-height:44px;
 max-width:100%;
 padding:8px 6px;
 white-space:normal;
 overflow-wrap:anywhere;
 word-break:normal;
 line-height:1.2;
 text-align:center;
 writing-mode:horizontal-tb;
 text-orientation:mixed;
}
#tbEndgameMenu{
 display:grid;
 grid-template-columns:repeat(3,minmax(0,1fr));
 align-items:stretch;
 gap:7px;
 width:100%;
 min-width:0;
}
#tbEndgame .eg-window nav button{font-size:clamp(9px,2.8vw,12px)}
@media(max-width:380px){
 #tbEndgame .eg-window nav{gap:4px;padding:6px}
 #tbEndgame .eg-window nav > button,#tbEndgameMenu > button{padding:7px 3px;font-size:9px}
 #tbEndgameMenu{gap:4px}
}
`;
document.head.append(style);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.addEventListener('towerbound-cloud-restore',()=>{
 try{
  const restored=read();
  for(const key of Object.keys(data))delete data[key];
  if(restored&&typeof restored==='object')Object.assign(data,restored);
  battle=null;initData();
  if(!battle)view='home';
  render();
 }catch(error){console.warn('[Towerbound] Endgame cloud restore failed',error);}
});
window.TowerboundEndgame={open,addBP,passLevel,getTowerRecord:()=>towerState().record,renderCommunity,handleCommunityAction:(action,button)=>{act(action,button);window.TowerboundSocial?.refresh?.()}};
})();