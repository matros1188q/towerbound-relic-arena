'use strict';
// Native production DOM evidence; isolated data/API fixture only. No injected UI or fabricated screenshots.
// Run each scene independently, TB_P4_SCENE=inventory|battle-progress|social|account|polish.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {runNative,casesFromEnv}=require('./visual210-p2-native.cjs');
const {fakeCloud}=require('./visual210-p4-social-cloud.cjs');
const scope='#tbRpg .tb-v2[data-screen="profile"]',progress='#tbProgressionOverlay:not([hidden])';
const scene=process.env.TB_P4_SCENE||'inventory';
const domain=scene==='inventory'||scene==='battle-progress'?'collections':scene==='polish'?'final-polish':'profile-social';
const intercept=({file})=>{
 if(path.basename(file)!=='rpg-rework-ui.js')return;
 const s=fs.readFileSync(file,'utf8'),marker='\n boot();\n';assert.equal(s.split(marker).length,2);
 // Existing real UI handlers, not a rendered DOM fixture.
 return s.replace(marker,'\n window.__p4QA={raw:()=>({c:live(),b:battle}),render,save,loadBattleEnemy,notify,play:playCard,flush:flushPendingCardAction};\n boot();\n');
};
const init=page=>page.addInitScript(()=>{let n=2102026,low=false,k=0;Math.random=()=>{if(low)return .0001+(++k%500)/100000;n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};window.__p4Entropy=value=>{low=!!value;k=0;};});
async function capture(api,label,selector){await api.page.locator(selector).filter({visible:true}).first().waitFor({timeout:8000});await api.screenshot(label,{selector});}
async function tab(api,name,sub=false){await api.dismiss();const selector=scope+(sub?' .tb-sheet-subnav':' .tb-sheet-tabs')+' [data-tab="'+name+'"]';const selected=selector+'[aria-current="page"]';if(!await api.page.locator(selected).count())await api.tap(selector);await api.page.locator(selected).waitFor();}
async function quiet(api){await api.dismiss();await api.page.waitForTimeout(100);}
async function seed(api,level=25){await api.hero({classId:'assassin',branch:'poison',level});await api.page.waitForTimeout(500);await quiet(api);}
async function inventory(api){const {page,phase,dock}=api;await seed(api);
 phase('171 actual deck album');await dock('profile');await tab(api,'skills');await capture(api,'171-card-album',scope+' .tb-dk-grid');assert.match(await page.locator('.tb-dk-grid').evaluate(e=>getComputedStyle(e).backgroundImage),/linear-gradient/);
 phase('173,175 genuine unowned then purchased relic');await tab(api,'gear');await tab(api,'relics',true);await capture(api,'173-relic-silhouette','.tb-relic-shop-card:not(.is-owned) .tb-relic-shop-icon');
 const result=await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0],id=Object.values(e.RELICS_DATABASE).find(r=>e.relicEligible(r,c)&&!c.relics.includes(r.id)).id;c.silver=Math.max(c.silver,1000);e.purchaseRelic(c.id,id);window.__p4QA.render();return c.relics.includes(id)});
 assert.equal(result,true);await capture(api,'175-relic-stand','.tb-relic-shop-card.is-owned .tb-relic-shop-icon');
 phase('174 actual equipment collection seal');await tab(api,'collection',true);await capture(api,'174-collection-seal','.tb-equip-journal-head>strong');
 phase('180 true complete set');const set=await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0],slots=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'];c.gear=slots.slice(0,8).map((slot,i)=>({id:'p4-set-'+slot,name:'Предмет '+slot,type:'equipment',classId:'assassin',branchId:'poison',rarity:'Богоподобная',slot,itemLevel:25,refine:0,stats:{attack:20,health:40,defense:10}}));c.gear.push(null);c.bag.push({id:'p4-set-belt',name:'Пояс',type:'equipment',classId:'assassin',branchId:'poison',rarity:'Богоподобная',slot:'belt',itemLevel:25,stats:{attack:20,health:40,defense:10}});e.equipItem(c.id,'p4-set-belt');window.__p4QA.render();return e.getSetBonuses(c.id)});
 assert.equal(set.complete,true);await tab(api,'gear',true);await capture(api,'180-complete-set','[data-tbv2138-set="complete"]');
}
async function battleProgress(api){const {page,phase,clip,dock,tap,motion}=api;await seed(api,100);
 phase('172 genuine battle reward and measured boss');await page.evaluate(()=>{const q=window.TowerboundBalanceQA,E=q.engine(),c=E.state.characters[0],stage=30;c.progress.highestEver=stage-1;c.progress.currentStage=stage;c.run.active=true;c.run.playerHp=E.maxHp(c);c.run.stage=null;c.run.expeditionMap=null;c.run.deckCardIds=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];q.startStage(stage);});await page.locator('#cardHand').waitFor({state:'visible'});await page.waitForTimeout(180);
 phase('172 prepare genuine measured boss snapshot');await page.evaluate(()=>{const q=window.TowerboundBalanceQA,E=q.engine(),c=E.state.characters[0],h=window.__p4QA,b=h.raw().b,enemy=b?.enemies.find(x=>x.type==='boss');if(!enemy)throw Error('real boss unavailable');Object.assign(enemy,{maxHp:100,hp:1,shield:0,weakness:null,resistance:null,vulnerable:0,phase:1,reflectTurns:0});for(const x of b.enemies)if(x!==enemy){x.hp=0;x.shield=0}c.currentEnergy=3;c.hand=[{...q.cardDatabase().strike,instanceId:'p4-reward-hit',effects:{damage:10000,damageType:'physical'}}];q.setTarget(enemy.index);h.save();h.render();window.__p4Entropy(true)});
 await quiet(api);const clipEnd=await clip('172-loot-reveal',{tail:900});
 const receipt=await page.evaluate(()=>{const h=window.__p4QA,q=window.TowerboundBalanceQA,E=q.engine(),c=E.state.characters[0],accepted=h.play(0);if(accepted)h.flush();window.__p4Entropy(false);return {accepted,archive:E.getBossVictoryArchive(c.id),live:h.raw().b?.stage}});
 assert.equal(receipt.accepted,true);assert.ok(receipt.archive.entries.some(x=>x.normal?.best?.rounds>0),'real measured boss receipt');
 await capture(api,'172-loot-reveal','.tb-victory-loot li[data-v210-loot-rarity] .tb210-loot-art');await clipEnd();
 // Close ordinary reward modal via existing controls/QA reward resolver; no fabricated diary/archive data.
 await page.evaluate(()=>{const q=window.TowerboundBalanceQA,c=q.engine().state.characters[0];q.claimBestRelic();q.clearPostBattle();window.TowerboundReworkUI.showMap();});
 if(await page.locator('[data-victory-continue]').isVisible())await tap('[data-victory-continue]');await quiet(api);
 const echo=page.locator('.tb-echo-past-overlay button[data-echo-read]');if(await echo.isVisible()){await tap('.tb-echo-past-overlay button[data-echo-read]');await echo.waitFor({state:'detached'});}
 assert.equal(await page.locator('.tb-echo-past-overlay').count(),0,'actual echo receipt dismissed before viewing progress');
 await page.evaluate(()=>window.TowerboundProgression.openMetaProgress());await page.locator(progress+' .tbp-floor-route').waitFor();
 phase('177 real floor history');await capture(api,'177-floor-history','.tbp-floor-route');
 phase('178 earned archive results');await tap(progress+' [data-boss-victory-archive]>summary');await capture(api,'178-best-results','.tbp-archive-mode.is-earned [data-archive-best]');
 phase('186 personal record seal');await tap(progress+' [data-trophy-hall]>summary');await tap(progress+' .tbp-trophy-shelf>summary',{index:0});await capture(api,'186-personal-record','.tbp-trophy-row[data-trophy-boss] .tbp-trophy-tags');
 phase('176,179 bestiary and level cap');await tap(progress+' .tbp-extra>summary');await capture(api,'176-bestiary','.tbp-bestiary-line');await capture(api,'179-max-level','.tbp-feature-card[data-v210-max-level="true"]');
}
async function social(api,part='all'){const {page,phase,dock,tap}=api;
 if(part!=='all'){await page.evaluate(()=>window.TowerboundBalanceQA.createCharacter('Артур','assassin'));await page.waitForTimeout(100);await page.evaluate(()=>window.TowerboundReworkUI.showMap());await page.locator('#tbRpg .tb-v2[data-screen="map"]').waitFor();await page.waitForTimeout(300);}else{await page.evaluate(()=>window.TowerboundBalanceQA.createCharacter('Артур','assassin'));await page.waitForTimeout(100);const prepared=await page.evaluate(()=>window.TowerboundBalanceQA.prepareSpecialization('poison',55));assert.equal(prepared.level,55);await page.locator('#tbRpg .tb-v2[data-screen="map"]').waitFor();await page.waitForTimeout(180);await page.evaluate(()=>window.TowerboundEndgame.addBP(1500));await page.waitForTimeout(100);}await api.dismiss();await dock('community');await page.waitForFunction(()=>document.querySelector('#socPanel')?.dataset.tab==='home');await page.waitForTimeout(300);
 const section=async(tab,route)=>{if(await page.locator('#socPanel:not([data-tab="home"])').isVisible())await tap('#socPanel .soc-back-home[data-soc="home"]');await page.waitForFunction(()=>document.querySelector('#socPanel')?.dataset.tab==='home');const sel='#socPanel .soc-home-main [data-soc="open-'+route+'"]';try{await page.locator(sel).waitFor({state:'visible',timeout:8000});}catch(e){const diagnostic=await page.evaluate(()=>{const p=document.querySelector('#socPanel'),E=window.TowerboundRework;return{tab:p?.dataset.tab??null,window:p?.querySelector('.soc-window')?.className??null,children:p?.querySelector('main')?.textContent?.slice(0,200)??null,active:E?.state.activeCharacterId,heroCount:E?.state.characters.length,gameScreen:document.querySelector('#tbRpg .tb-v2')?.dataset.screen??null}});throw Error('Real community home route unavailable '+route+' '+JSON.stringify(diagnostic)+' '+e.message)}await page.waitForTimeout(180);await tap(sel,{timeout:10000});await page.waitForFunction(t=>document.querySelector('#socPanel')?.dataset.tab===t,tab);await page.waitForTimeout(120)};
 if(part==='all'||part==='friends'){phase('181 friend cards from actual read renderer');await section('duels','friends');await capture(api,'181-friend-card','.tbf-profile');}
 if(part==='all'||part==='rating'){phase('182,185 real ranking podium and stone rows');await section('leaderboard','rating');await capture(api,'182-avatar-ranks','.soc-rating-podium-card.place-1 .soc-rating-avatar');await capture(api,'185-stone-ranking','.soc-rating-row');
 phase('187 actual season');await tap('#socPanel [data-soc="rating-tab"][data-tab="season"]');await capture(api,'187-season-seal','.soc-season-ranking .soc-season-rule');assert.match(await page.locator('.soc-season-ranking .soc-season-rule').evaluate(e=>getComputedStyle(e).backgroundImage),/seal.webp/);}
 if(part==='all'||part==='guild'){phase('183,184 real guild tasks');await section('guild','guild');await page.locator('#socPanel [data-guild="enter"]').waitFor();await tap('#socPanel [data-guild="enter"]');await capture(api,'183-guild-banner','.tbg-head[data-v210-heraldry]');await tap('.tbg-nav [data-tab="tasks"]');await capture(api,'184-guild-task-icons','.tbg-rank[data-v210-task]');assert.equal(await page.locator('.tbg-rank[data-v210-task]').count(),7);}
}
async function account(api){const {page,phase,dock}=api;await seed(api);await dock('account');phase('188–190 real account controls and status');await capture(api,'188-account-icons','.tb-account-actions');await capture(api,'189-settings','.tb-account-setting.tb-account-volume');await capture(api,'190-cloud-stamp','.tb-account-status.is-online');assert.match(await page.locator('.tb-account-status').evaluate(e=>getComputedStyle(e,'::before').backgroundImage),/check.webp/);}
async function polish(api){const {page,phase,dock,tap,clip,motion}=api;await seed(api);
 phase('191 actual discovery modal');await page.evaluate(()=>window.TowerboundProgression.openDiscoveries());await capture(api,'191-modal-frame','.tbp-discovery-modal');await tap(progress+' [data-progress-tab="progress"]');
 phase('195 native expansion');const stop=await clip('195-expansion',{tail:650});await tap(progress+' .tbp-extra>summary');await capture(api,'195-expansion','.tbp-extra[open]>section');await stop();await tap(progress+' button[data-tbp="close"]');
 // Turn off test-mode suppression only during the canonical existing notify
 // invocation, then restore before any game mutation can occur.
 const notify=msg=>page.evaluate(m=>{const before=window.__TB_BALANCE_TEST_MODE;window.__TB_BALANCE_TEST_MODE=false;window.__p4QA.notify(m);window.__TB_BALANCE_TEST_MODE=before},msg);
 phase('192 genuine canonical toast');await notify('Предмет получен');await capture(api,'192-toast-scroll','#tbRpg .tb-toast.show');
 phase('193 actual warning message');await notify('Сначала выбери колоду');await capture(api,'193-warning','#tbRpg .tb-toast.show[data-v210-message="warning"]');
 phase('194 nonflashing error');const stopErr=await clip('194-error',{tail:700});await notify('Не удалось разыграть карту');await capture(api,'194-error','#tbRpg .tb-toast.show[data-v210-message="error"]');await stopErr();
 phase('197 actual progress scroll edge');await page.evaluate(()=>window.TowerboundProgression.openMetaProgress());await page.waitForFunction(()=>!!document.querySelector('#tbProgressionOverlay .tbp-content[data-v210-scroll="more"]'));await capture(api,'197-scroll-edge','#tbProgressionOverlay .tbp-content[data-v210-scroll="more"]');await tap(progress+' button[data-tbp="close"]');
 await dock('account');phase('196 keyboard focus, 198 depth, 200 color');const slider=page.locator('#tbMasterVolume');await slider.focus();await page.keyboard.press('Tab');await capture(api,'196-focus','#tbRpg input:focus-visible');await capture(api,'198-layer-depth','.tb-account-auth');await capture(api,'200-color-harmony','.tb-account-settings h3');
 phase('199 real saved settings identifies low effects');await page.evaluate(()=>{const e=window.TowerboundRework;e.saveSettings({disable_particles:true});window.__p4QA.render()});await page.waitForFunction(()=>document.body.classList.contains('tbv2199-low'));await capture(api,'199-low-effects','body.tbv2199-low .tb-account-settings');
}
const fixtures={inventory,'battle-progress':battleProgress,social,account,polish};assert.ok(fixtures[scene],scene);
const options={domain,intercept,init,cloudBody:'('+fakeCloud.toString()+')();',ready:page=>page.waitForFunction(()=>window.__p4QA&&window.TowerboundVisual210Collections&&window.TowerboundVisual210ProfileSocial&&window.TowerboundVisual210FinalPolish&&window.TowerboundProgression&&window.TowerboundSocial)};
async function run(){
 if(scene!=='social'||process.env.TB_BROWSER!=='webkit')return runNative({...options,fixture:fixtures[scene]});
 // WebKit reduced-motion used to die before first friend touch. Run each real
 // community route from fresh, low-level local hero. Same exact assertions;
 // no synthetic menu or bypass. Normal-mode journeys unchanged. Collect all
 // failures independently so a friends failure cannot hide rating/guild tests.
 const normal=casesFromEnv().filter(c=>c.motion==='no-preference'),reduce=casesFromEnv().filter(c=>c.motion==='reduce'),failures=[];
 if(normal.length)try{await runNative({...options,cases:normal,fixture:social})}catch(e){failures.push('normal: '+String(e))}
 if(reduce.length)for(const part of ['friends','rating','guild'])try{await runNative({...options,cases:reduce,fixture:api=>social(api,part)})}catch(e){failures.push(part+': '+String(e))}
 assert.deepEqual(failures,[],'all independent normal and reduced-motion journeys must pass');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
