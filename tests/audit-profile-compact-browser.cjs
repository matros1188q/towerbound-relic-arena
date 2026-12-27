'use strict';
// Native touch regression for the compact out-of-combat profile screens.
// Network and account writes remain isolated by the repository's QA harness.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const {runNative}=require('./visual210-p2-native.cjs');
if(process.env.TB_CHROMIUM_PATH){
 const launch=chromium.launch.bind(chromium);
 chromium.launch=opts=>launch({...opts,executablePath:process.env.TB_CHROMIUM_PATH,args:[...(opts.args||[]),'--disable-dev-shm-usage','--disable-gpu']});
}
runNative({domain:'audit-profile-compact',cases:[{viewport:{width:375,height:812},motion:'reduce'},{viewport:{width:440,height:956},motion:'reduce'}],fixture:async({page,hero,dock,dismiss,tap,phase})=>{
 await hero({classId:'assassin',branch:'poison',level:35});await dismiss();await dock('profile');await dismiss();
 const profile=tab=>tap('.tb-sheet-tabs button[data-tab="'+tab+'"]');
 phase('long deck name stays on a single line and retains accessible identity');
 await profile('skills');
 const name=page.locator('.tb-dkx-chooser>summary b');
 const info=await name.evaluate(el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect();return {text:el.textContent,whiteSpace:s.whiteSpace,overflow:s.overflow,textOverflow:s.textOverflow,width:r.width,height:r.height,lineHeight:parseFloat(s.lineHeight),label:el.parentElement.getAttribute('aria-label'),scrollWidth:el.scrollWidth};});
 assert.equal(info.text,'Проверочная колода');assert.equal(info.whiteSpace,'nowrap');assert.equal(info.textOverflow,'ellipsis');assert.ok(info.width>15&&info.height<=info.lineHeight+2,JSON.stringify(info));
 assert.ok(info.label?.includes(info.text),'full saved deck name retained in control accessibility label');
 await tap('.tb-dkx-chooser>summary');assert.match(await page.locator('.tb-dkx-dropdown .tb-dk-deck.is-active').innerText(),/Проверочная колода/);
 await tap('.tb-dkx-chooser>summary');
 assert.equal(await page.locator('.tb-dk-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),3);
 if(process.env.TB_CAPTURE)await page.screenshot({path:path.join(process.env.TB_CAPTURE,'deck-'+info.width+'.png')});
 phase('equipment management remains reachable from compact backpack');
 await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];c.gear[0]={id:'qa-blade',type:'equipment',rarity:'Редкая',classId:'assassin',branchId:'poison',slot:'weapon',itemLevel:25,stats:{attack:5},name:'QA клинок',refine:3};c.bag.push({id:'qa-core',type:'craft_material',quantity:100});});
 await profile('gear');await tap('.tb-forge-subnav [data-tab="bag"]');
 assert.equal(await page.locator('.tb-inventory .tb-inv-doll').count(),0,'no duplicate equipment doll in bag');
 assert.equal(await page.locator('.tb-inventory [data-item-select="qa-core"]').count(),1,'materials retained');
 const gearLink=page.locator('.tb-inv-gear-link');
 assert.match(await gearLink.innerText(),/1\s*\/\s*9/);
 const stored=await page.evaluate(()=>window.TowerboundRework.state.characters[0].gear[0]);
 await tap('.tb-inv-gear-link');assert.equal(await page.locator('.tb-paper-slot[data-slot-index]').count(),9);
 await tap('.tb-paper-slot[data-slot-index="0"]');assert.match(await page.locator('.tb-forge-picker').innerText(),/QA клинок/);await tap('[data-action="forge-slot-close"]');
 assert.deepEqual(await page.evaluate(()=>window.TowerboundRework.state.characters[0].gear[0]),stored);
 phase('one canonical archive; old journal retains summary and class filtering');
 await tap('.tb-forge-subnav-more>summary');await tap('.tb-forge-subnav [data-tab="collection"]');
 assert.equal(await page.locator('.tb-equip-journal-grid').count(),0,'no duplicate 45-card matrix');
 assert.equal(await page.locator('.tb-equip-journal-classes button').count(),7);
 assert.equal(await page.locator('.tb-equip-journal-summary-row').count(),5);
 await tap('.tb-equip-journal-classes [data-collection-class="bishop"]');
 assert.match(await page.locator('.tb-equip-journal-class-progress').innerText(),/Епископ/);
 const link=page.locator('.tb-collection-book-link');
 assert.equal(await link.getAttribute('data-collection-book-class'),'bishop');
 await tap('.tb-collection-book-link');
 assert.ok(await page.locator('#tbProgressionOverlay .tbp-discovery-modal').isVisible(),'real canonical archive reached');
}}).catch(e=>{console.error(e);process.exitCode=1;});
