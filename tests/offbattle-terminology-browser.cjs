'use strict';
// Native mobile journey, isolated test hero and mocked cloud responses (no real accounts).
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const {serverFor,setupPage,realTouch,realDock,localHero,dismissOrdinary}=require('./visual210-p2-native.cjs');
const root=path.resolve(__dirname,'..'),src=fs.readFileSync(path.join(__dirname,'community-native-audit.cjs'),'utf8'),cloudBody='('+src.slice(src.indexOf('function fakeCloud(){'),src.indexOf('\n(async()=>')).trim().replace('tb_guild_snapshot:guild','tb_hero_guild_snapshot:{...guild,members:guild.members.map(m=>({...m,character_id:m.user_id===uid?args.p_character_id:m.user_id+"-hero"}))}').replace('tb_guild_class_task_status:','tb_hero_guild_class_task_status:')+')();';
(async()=>{
 const {server,url}=await serverFor(root);
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const size of [{width:375,height:812},{width:440,height:956}]){
   const page=await browser.newPage({viewport:size,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(25000);
   const tap=s=>realTouch(page,s,{timeout:5000}),nav=t=>realDock(page,t);
   await setupPage(page,{url,cloudBody,seed:2712});
   await localHero(page,{classId:'assassin',branch:'poison',level:35,name:'Тестовый герой',deck:true});
   await dismissOrdinary(page);
   await page.evaluate(()=>{const a=TowerboundBalanceQA.engine().state.account;a.tomeCopies={strike:2,assassin_poison_blade:1};});await nav('profile');await tap('.tb-sheet-tabs [data-tab="gear"]');await tap('.tb-forge-subnav-more>summary');await tap('.tb-forge-subnav [data-tab="merchant"]');
   const archive=page.locator('details.tm-shop').filter({hasText:'Из томов'});await archive.waitFor();await tap('details.tm-shop:has-text("Из томов") > summary');const merchant=archive.locator('.tm-row small');await merchant.first().waitFor();const rows=await merchant.allTextContents();assert.ok(rows.some(x=>/Все классы · Обычная/i.test(x))&&rows.some(x=>/Убийца · Редкая/i.test(x)),JSON.stringify(rows));
   await nav('community');await tap('#socPanel [data-soc="open-friends"]');
   const friend=page.locator('.tbct-friend-details').first();await friend.waitFor();assert.match(await friend.innerText(),/Епископ · Мощь: 19\s230/u);
   await tap('#socPanel button[data-soc="home"]');await tap('#socPanel [data-soc="open-guild"]');
   await page.locator('#socPanel [data-guild-view="boss"]').waitFor();await tap('#socPanel [data-guild="tab"][data-tab="members"]');
   assert.match(await page.locator('.tbg-member').first().innerText(),/Убийца · уровень 55/u);
   await tap('#socPanel [data-guild="tab"][data-tab="tasks"]');
   await page.waitForFunction(()=>document.querySelectorAll('.tbg-rank[data-class-task]').length===7);
   const tasks=page.locator('.tbg-rank[data-class-task]');assert.equal(await tasks.count(),7);
   assert.match(await tasks.nth(0).innerText(),/Убийца/u);assert.match(await tasks.nth(2).innerText(),/Драконит/u);assert.match(await tasks.nth(4).innerText(),/Владыка стихий/u);
   assert.equal(await page.locator('.tbg-rank[data-class-task][data-v210-task]').count(),7,'task icons preserved under canonical names');
   if(process.env.TB_CAPTURE){fs.mkdirSync(process.env.TB_CAPTURE,{recursive:true});await page.screenshot({path:path.join(process.env.TB_CAPTURE,size.width+'-guild-tasks-ru.png')});}
   // The existing screen-local translation walker is also exercised, without changing save data.
   await page.evaluate(()=>{window.TowerboundLocale.setLanguage('en');window.TowerboundLocaleSocial.apply(document.querySelector('#socPanel'));});
   assert.match(await tasks.nth(0).innerText(),/Assassin/u);assert.match(await tasks.nth(4).innerText(),/Elementalist/u);assert.equal(await page.locator('.tbg-rank[data-class-task][data-v210-task]').count(),7);
   await tap('#socPanel button[data-soc="home"]');await tap('#socPanel [data-soc="open-friends"]');await friend.waitFor();assert.match(await friend.innerText(),/Bishop · Battle power: 19,230/u);
   if(process.env.TB_CAPTURE)await page.screenshot({path:path.join(process.env.TB_CAPTURE,size.width+'-friends-en.png')});
   assert.deepEqual(errors,[]);await page.close();console.log('PASS native merchant, friends and guild RU/EN '+size.width+'×'+size.height);
  }
 }finally{await browser.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
