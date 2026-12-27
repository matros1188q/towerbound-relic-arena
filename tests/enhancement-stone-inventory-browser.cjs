'use strict';
// Regression: actual inventory and workshop must use the same stone images,
// type emblems and tier frames, never generic material-stone overlay.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {serverFor,setupPage,realTouch,realDock,localHero,dismissOrdinary}=require('./visual210-p2-native.cjs');
(async()=>{let {server,url}=await serverFor(process.cwd()),browser=await chromium.launch({executablePath:process.env.TB_CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{for(const viewport of [{width:440,height:956},{width:375,height:812}]){
 const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await setupPage(page,{url,seed:2712});await localHero(page,{classId:'assassin',branch:'poison',level:35,name:'Камни QA',deck:true});await dismissOrdinary(page);
 await page.evaluate(()=>{const E=TowerboundRework,c=E.state.characters[0],types=E.balance.equipment.stone_types.filter(t=>t.class_id==='assassin'&&t.branch_id==='poison');for(const t of types)for(let l=1;l<=5;l++)c.bag.push({id:'qa-'+t.slot+'-'+l,type:'enhancement_stone',stoneType:t,level:l,quantity:l===2?3:1});});
 await realDock(page,'profile');await realTouch(page,'.tb-sheet-tabs [data-tab=gear]');await realTouch(page,'.tb-forge-subnav [data-tab=bag]');await page.waitForTimeout(300);
 const expected=(slot,level)=>level>=3?slot==='armor'?'C18_05_blue_crystal.png':'C18_01_red_crystal.png':slot==='armor'?'C15_10_sapphire.png':'C15_09_ruby.png';
 for (const slot of ['armor','weapon'])for(let l=1;l<=5;l++){
  const tile=page.locator('.tb-inv-tile[data-item-select="qa-'+slot+'-'+l+'"]');
  const facts=await tile.evaluate(el=>{const art=el.querySelector('.tb-dev-stone-art'),img=art?.querySelector('.tb-dev-stone-picture'),e=art?.querySelector('.tb-dev-stone-emblem');return{generic:el.hasAttribute('data-tbv2137-material'),visible:art&&getComputedStyle(art).visibility!=='hidden',level:art?.dataset.level,src:img?.getAttribute('src'),emblem:e?.getAttribute('src'),frame:art?getComputedStyle(art,'::before').backgroundImage:null,badge:el.querySelector('.tb-item-stone-level')?.textContent}});
  assert.equal(facts.generic,false,'no generic overlay on '+slot+' tier '+l);assert.equal(facts.visible,true);assert.equal(facts.level,String(l));assert.ok(facts.src.endsWith(expected(slot,l)));assert.ok(facts.emblem.endsWith(slot==='weapon'?'ico-attack.png':'ico-defense.png'));assert.ok(facts.badge.includes(String(l)));if(l>1)assert.notEqual(facts.frame,'none');
 }
 assert.equal(await page.locator('.tb-inv-tile[data-item-select=qa-weapon-2] .tb-inv-qty').innerText(),'3');
 await page.screenshot({path:(process.env.TB_STONE_SCREENSHOT||'/tmp/tb-stones')+'-'+viewport.width+'.png',animations:'disabled'});
 await realTouch(page,'.tb-inv-tile[data-item-select=qa-armor-5]');const detail=page.locator('.tb-item-detail-overlay .tb-item-stone-wrap .tb-dev-stone-picture');await detail.waitFor({state:'visible'});assert.match(await detail.getAttribute('src'),/C18_05_blue_crystal/);await realTouch(page,'.tb-item-detail-close'); 
 await realTouch(page,'.tb-sheet-tabs [data-tab=craft]');await realTouch(page,'[data-action=development-mode][data-mode=merge]');assert.equal(await page.locator('.tb-dev-grid .tb-dev-stone-art').count(),10);assert.deepEqual(errors,[]);
 console.log('PASS '+viewport.width+'×'+viewport.height+': all 10 actual inventory items, emblem, tiers, quantity and same workshop art');await page.close();
 }}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
