'use strict';
// Genuine responsive roster, local fixture only (never user's account).
const assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
const scope='#tbRpg .tb-v2[data-screen="characters"]';
const heading=scope+' .tb-selected-hero-panel h2';
const waitFrames=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
runNative({domain:'marked-roster-fix',fixture:async({page,hero,phase,screenshot,tap,point,dismiss})=>{
 phase('isolated native roster');
 await hero({classId:'assassin',branch:'bleed',level:51,name:'МАТРОСCHEG'});
 const fixture=await page.evaluate(()=>{
  const e=window.TowerboundBalanceQA.engine(),c=e.state.characters[0],id=c.id;
  c.progress.highestEver=191;c.progress.currentStage=172;
  const second=e.createCharacter('Второй QA','bishop');e.state.activeCharacterId=id;
  window.TowerboundPreview.characters();
  return {id,second:second.id,level:c.level,power:e.combatPower(c)};
 });
 await dismiss();await page.locator(heading+'[data-tbv2132-emblem="assassin"]').waitFor();await waitFrames(page);
 const info=await page.locator(scope+' .tb-character-select-shell').evaluate(async el=>{
  const h=el.querySelector('.tb-selected-hero-panel h2'),badge=el.querySelector('.tb-selected-hero-branch.is-badge>img'),medal=el.querySelector('.tb-selected-hero-branch.is-badge>.tbv2134-medal'),tower=el.querySelector('.tb-selected-hero-stats>div:nth-child(2)'),svg=tower.querySelector('svg'),empty=el.querySelector('.tb-hero-slot-empty[data-tbv210-empty="1"]'),plus=empty.querySelector('.tb-hero-slot-plus');
  const get=(e,p)=>getComputedStyle(e,p),b=get(h,'::before'),t=get(tower,'::before'),v=get(empty,'::before'),decode=async css=>{const src=css.match(/url\(["']?(.*?)["']?\)/)?.[1];if(!src)return 0;const i=new Image();i.src=src;await i.decode();return i.naturalWidth;};
  await badge.decode();const art=el.querySelector('.tb-selected-hero-art>img');await art.decode();
  return {name:h.textContent,crest:b.backgroundImage,crestWidth:await decode(b.backgroundImage),crestAnimation:b.animationName,
   branch:badge.getAttribute('src'),badgeWidth:badge.naturalWidth,badgeAlt:badge.alt,medal:medal&&get(medal).display,medalBox:medal?.getBoundingClientRect().width,
   towerArt:t.backgroundImage,towerDecoded:await decode(t.backgroundImage),svg:get(svg).display,floor:tower.querySelector('b').textContent,power:el.querySelector('.tb-selected-hero-stats>div:first-child b').textContent,
   empty:v.backgroundImage,emptyDecoded:await decode(v.backgroundImage),emptyDisplay:v.display,plus:get(plus).color,plusText:plus.textContent,emptyAria:empty.getAttribute('aria-label'),art:art.getAttribute('src'),artWidth:art.naturalWidth,headingFits:h.getBoundingClientRect().right<=innerWidth+1};
 });
 assert.match(info.name,/МАТРОСCHEG/);assert.match(info.crest,/icon_class_assassin\.png/);assert.ok(info.crestWidth>0);assert.equal(info.crestAnimation,'none');assert.ok(info.headingFits);
 assert.match(info.branch,/branch-badges\/assassin-bleed\.png/);assert.match(info.badgeAlt,/Кровотеч/);assert.ok(info.badgeWidth>0);assert.equal(info.medal,'none');assert.equal(info.medalBox,0);
 assert.match(info.towerArt,/asset-polish\/tower-cutout\.webp/);assert.ok(info.towerDecoded>0);assert.equal(info.svg,'none');assert.equal(info.floor,'191');
 assert.equal(Number(info.power),fixture.power);assert.match(info.empty,/asset-polish\/social\.webp/);assert.ok(info.emptyDecoded>0);assert.equal(info.emptyDisplay,'block');assert.notEqual(info.plus,'rgba(0, 0, 0, 0)');assert.equal(info.plusText,'+');assert.match(info.emptyAria,/Создать персонажа/);assert.ok(info.artWidth>0);
 console.log('MARKED_ROSTER_VISUAL',JSON.stringify(info));
 await screenshot('marked-roster-assassin',{selector:scope+' .tb-selected-hero-panel h2'});
 phase('real selectable roster classes and return');
 await tap(scope+' .tb-hero-slot[data-pick="'+fixture.second+'"]');
 await page.locator(heading+'[data-tbv2132-emblem="bishop"]').waitFor();
 assert.match(await page.locator(heading).evaluate(e=>getComputedStyle(e,'::before').backgroundImage),/icon_class_bishop\.png/);
 await tap(scope+' .tb-hero-slot[data-pick="'+fixture.id+'"]');
 await page.locator(heading+'[data-tbv2132-emblem="assassin"]').waitFor();
 phase('empty slot remains genuine create action');
 await tap(scope+' .tb-hero-slot-empty[data-action="new"]');
 await page.locator('.tb-forge-dialog').waitFor();
}});
