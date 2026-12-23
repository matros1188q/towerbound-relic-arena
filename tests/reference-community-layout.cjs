'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');const http=require('node:http');const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
  const server=http.createServer((req,res)=>{
    const u=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
    if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
    fs.readFile(file,(err,data)=>err?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(data));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try{
    browser=await chromium.launch({headless:true});
    const url='http://127.0.0.1:'+server.address().port;
    const page=await browser.newPage({viewport:{width:440,height:956},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'});
    await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
    await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');});
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundSocial,{timeout:15000});
    await page.evaluate(()=>{window.TowerboundBalanceQA.createCharacter('Reference QA','duelist');window.TowerboundReworkUI.showMap();});
    await page.waitForTimeout(1000);
    await page.evaluate(()=>document.querySelector('.tb-lira-pop:not(.is-hidden) .tb-lira-close')?.click());
    await page.locator('#tbGlobalBottomNav [data-nav-tab="profile"]').click();
    await page.locator('.tb-hero-sheet').waitFor();
    assert.deepEqual(await page.locator('.tb-sheet-tabs button').evaluateAll(nodes=>nodes.map(n=>n.dataset.tab)),['stats','talents','gear','craft','skills','extra'],'Original character tabs stay unchanged');
    if(process.env.TB_REFERENCE_CAPTURE)await page.screenshot({path:process.env.TB_REFERENCE_CAPTURE+'-character.png'});
    // The fixture is isolated from live Supabase. Populate representative test rows without publishing any account.
    await page.evaluate(()=>{
      const sample=[{user_id:'qa-a',nickname:'ShadowKnight',class:'assassin',battle_power:12450,max_stage:89},{user_id:'qa-b',nickname:'DragonLord',class:'dragonkin',battle_power:11980,max_stage:81},{user_id:'qa-c',nickname:'MysticRogue',class:'duelist',battle_power:10150,max_stage:75},{user_id:'qa-d',nickname:'DarkPaladin',class:'bishop',battle_power:9320,max_stage:70}];
      Object.defineProperty(window.TowerboundCloud,'signedIn',{configurable:true,get:()=>true});
      Object.defineProperty(window.TowerboundCloud,'client',{configurable:true,get:()=>({rpc:async name=>({data:name==='tb_friend_list'?sample.slice(0,3):name==='tb_friend_requests_list'?{incoming:[],outgoing:[]}:[],error:null})})});
      window.TowerboundCloud.refreshFromServer=async()=>{};
      if(window.TowerboundOnline)window.TowerboundOnline.getLeaderboard=async()=>sample;
      window.TowerboundSocial.openTab('home');
    });
    const issues=[];const tabs=[['home','Сообщество'],['duels','Друзья'],['guild','Гильдия'],['pass','Пропуск'],['leaderboard','Рейтинг'],['endgame','Эндгейм'],['tower','Башня']];
    for(const [tab,title] of tabs){
      await page.evaluate(t=>{window.TowerboundSocial.openTab(t)},tab);
      await page.waitForFunction(t=>document.querySelector('#socPanel')?.dataset.tab===t,tab);
      if(tab!=='duels')await page.evaluate(()=>window.TowerboundFriends?.refresh?.());
      await page.waitForTimeout(300);
      const shell=page.locator('#socPanel .soc-window');
      assert.ok(await shell.locator(':scope > header.tb-home-topbar, :scope > header.soc-topbar').count(),'Hero identity present on '+tab);
      if(tab!=='home')assert.match(await shell.locator('.soc-reference-heading h2').innerText(),new RegExp(title),'Correct title for '+tab);
      assert.equal(await page.locator('#tbGlobalBottomNav > button').count(),6,'Original global navigation retains six controls');
      const m=await page.evaluate(()=>{
        const s=document.querySelector('#socPanel .soc-window'), main=s.querySelector('main'),nav=document.querySelector('#tbGlobalBottomNav'),r=main.getBoundingClientRect(),n=nav.getBoundingClientRect();
        return {mainBottom:r.bottom,navTop:n.top,navHeight:n.height,contentWidth:main.clientWidth,scrollWidth:main.scrollWidth,friendOnOther:!!main.querySelector('.tbf-wrap,.tbf-card')&&document.querySelector('#socPanel').dataset.tab!=='duels'};
      });
      console.log(tab,JSON.stringify(m));
      assert.ok(!m.friendOnOther,'Friends async refresh cannot overwrite '+tab);
      if(m.scrollWidth>m.contentWidth+2)issues.push('Horizontal overflow in '+tab);
      if(m.mainBottom>m.navTop+1)issues.push('Content below global navigation on '+tab+' by '+(m.mainBottom-m.navTop));
      if(process.env.TB_REFERENCE_CAPTURE)await page.screenshot({path:process.env.TB_REFERENCE_CAPTURE+'-'+tab+'.png'});
    }
    assert.deepEqual(issues,[],'All community screens fit above the unchanged dock');
    await page.close();
  }finally{await browser?.close();server.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
