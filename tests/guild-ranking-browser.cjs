'use strict';
// Native mobile-sized production UI; isolated local account/RPC transport.
// Real SQL and RPC client contract are tested in guild-ranking-runtime.test.cjs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {serverFor,setupPage,realTouch,realDock,localHero,dismissOrdinary}=require('./visual210-p2-native.cjs');
const {fakeCloud}=require('./visual210-p4-social-cloud.cjs');
const root=path.resolve(__dirname,'..'),out=process.env.TB_GUILD_RANK_CAPTURE||'/tmp/tb-guild-rank-evidence';
function fixture(){
 const client=window.TowerboundCloud.client,rpc=client.rpc.bind(client);
 window.__guildRankMode='ok';
 client.rpc=async(name,args)=>{
  if(name!=='tb_guild_rank_status')return rpc(name,args);
  window.__communityCalls.push({name,args});
  if(window.__guildRankMode==='error')return {data:null,error:{code:'PGRST202'}};
  const rows=window.__guildRankMode==='empty'?[]:[
   {rank:1,name:'Стражи Алого Дозора',tag:'TWR',members:8,progressBps:10000,completedTasks:7,isMine:false},
   {rank:2,name:'Братство Зеркального Зла',tag:'QA',members:3,progressBps:5467,completedTasks:3,isMine:true},
   {rank:3,name:'Северный Орден',tag:'ICE',members:2,progressBps:500,completedTasks:0,isMine:false}
  ];
  return {data:{verification:'guild_week_receipts_not_anticheat',weekStart:'2026-12-21',total:rows.length,rows,mine:rows.find(r=>r.isMine)||null},error:null};
 };
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const {server,url}=await serverFor(root);
 const browser=await chromium.launch({headless:true,...(process.env.TB_CHROME?{executablePath:process.env.TB_CHROME}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  for(const viewport of [{width:375,height:812},{width:440,height:956}]){
   const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(45000);
   try{
    await setupPage(page,{url,seed:2712,cloudBody:'('+fakeCloud.toString()+')();('+fixture.toString()+')();'});
    await localHero(page,{classId:'assassin',branch:'poison',level:35,name:'Тестовый герой',deck:true});await dismissOrdinary(page);
    await realDock(page,'community');
    await realTouch(page,'#socPanel [data-soc="open-rating"]');await realTouch(page,'#socPanel [data-soc="rating-tab"][data-tab="guild"]');
    await page.locator('.tb-guild-rank-row').first().waitFor();
    assert.equal(await page.locator('.tb-guild-rank-row').count(),3);
    const geometry=await page.evaluate(async()=>{
     const p=document.querySelector('.tb-guild-rank-page'),h=p.querySelector('.tb-guild-rank-hero'),s=p.querySelector('.tb-rank-exact-scroll'),im=new Image();
     im.src='./assets/ui/citadel-redesign/guild-hall.webp';await im.decode();
     return {w:innerWidth,scroll:s.scrollWidth,client:s.clientWidth,art:getComputedStyle(h).backgroundImage,loaded:im.naturalWidth,dock:document.querySelector('#tbGlobalBottomNav').getBoundingClientRect().bottom,rows:[...p.querySelectorAll('.tb-guild-rank-row')].map(r=>({name:r.querySelector('strong').innerText,overflow:r.scrollWidth>r.clientWidth}))};
    });
    assert.ok(geometry.loaded>0&&geometry.art.includes('guild-hall.webp'));assert.ok(geometry.scroll<=geometry.client+1);assert.ok(geometry.rows.every(r=>!r.overflow&&r.name.length>0));
    await page.screenshot({path:path.join(out,'guild-rank-'+viewport.width+'.png'),animations:'disabled'});
    assert.ok(await page.locator('.tb-guild-rank-row.is-me').innerText().then(s=>s.includes('54,67%')));
    await page.evaluate(()=>window.__guildRankMode='error');await realTouch(page,'#socPanel [data-soc="guild-rank-refresh"]');
    await page.locator('.tb-rank-state-error').waitFor();assert.equal(await page.locator('.tb-guild-rank-row').count(),0);
    await page.evaluate(()=>window.__guildRankMode='empty');await realTouch(page,'#socPanel .tb-rank-state-error [data-soc="guild-rank-refresh"]');
    await page.locator('.tb-rank-state-empty').waitFor();assert.equal(await page.locator('.tb-guild-rank-row').count(),0);
    await page.evaluate(()=>window.__guildRankMode='ok');await realTouch(page,'#socPanel .tb-rank-exact-toolbar [data-soc="guild-rank-refresh"]');
    await page.locator('.tb-guild-rank-row').first().waitFor();
    await realTouch(page,'#socPanel [data-soc="rating-tab"][data-tab="season"]');await page.locator('.soc-season-row').first().waitFor();
    await realTouch(page,'#socPanel [data-soc="rating-tab"][data-tab="guild"]');await page.locator('.tb-guild-rank-row').first().waitFor();
    await realTouch(page,'#socPanel button[data-soc="home"]');await realTouch(page,'#socPanel [data-soc="open-rating"]');await page.locator('.tb-guild-rank-row').first().waitFor();
    assert.deepEqual(errors,[]);console.log('PASS native',viewport,geometry);
   }finally{await page.close();}
  }
 }finally{await browser.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
