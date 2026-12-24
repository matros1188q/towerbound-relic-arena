'use strict';
const assert=require('node:assert/strict');
const {runNative,LOCAL_CLOUD,stableProbe}=require('./visual210-p2-native.cjs');
const cloudBody=LOCAL_CLOUD+'window.__ornamentCloudKind="online";window.TowerboundCloud.status=()=>({kind:window.__ornamentCloudKind,text:"Локальная QA-проверка"});';
// WebKit's page process can terminate after multiple independently heavy
// screens in one browser journey. Keep every genuine assertion but isolate
// the independent journeys in fresh native processes. Chromium retains its
// original continuous flow and evidence names.
const fixture=journey=>async({page,phase,point:rawPoint,dock,hero,dismiss,screenshot})=>{
 const includes=name=>journey==='all'||journey===name;
 await hero({classId:'assassin',branch:'bleed',level:10,name:'Артур',deck:true});await dismiss();
 if(includes('profile')||includes('talents'))await dock('profile');
 const scope='#tbRpg .tb-hero-sheet';
 // A delayed genuine Lira or level-up dialogue may appear during a
 // native profile/map journey. Dismiss its real control, wait for the real
 // scroll restoration, and acquire a fresh hit-tested point. Do not retry
 // after dispatching a touch, and never force or synthesize a click.
 const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
 const tap=async(selector,opts={})=>{
  let failure;
  for(let i=0;i<5;i++){
   await dismiss();await frames();
   const target=page.locator(selector).filter({visible:true}).nth(opts.index||0);
   await target.waitFor({timeout:4000});
   const initial=await target.evaluate(stableProbe,opts.vertical??.5);
   if(!initial.point){
    await target.evaluate(el=>{
     const dock=document.querySelector('#tbGlobalBottomNav'),d=dock?.getBoundingClientRect();
     const limit=d&&d.height>0&&getComputedStyle(dock).display!=='none'?Math.min(innerHeight,d.top):innerHeight;
     for(let p=el.parentElement;p;p=p.parentElement){
      const css=getComputedStyle(p),max=p.scrollHeight-p.clientHeight;
      if(max>1&&['scroll','auto'].includes(css.overflowY)){
       const q=p.getBoundingClientRect(),r=el.getBoundingClientRect(),top=Math.max(q.top,0),bottom=Math.min(q.bottom,limit);
       if(bottom>top+8)p.scrollTop=Math.max(0,Math.min(max,p.scrollTop+r.y+r.height/2-(top+bottom)/2));
      }
      if(p.matches('.tb-v2,#socPanel'))break;
     }
    });await frames();
   }
   await dismiss();
   let hit;
   try{hit=await rawPoint(selector,{...opts,scroll:false,timeout:1400});}
   catch(e){failure=e;continue;}
   await page.touchscreen.tap(hit.point.x,hit.point.y);
   return;
  }
  throw failure||Error('Native touch not reached '+selector);
 };
 const style=async(selector,pseudo,prop)=>page.locator(selector).first().evaluate((e,{pseudo,prop})=>getComputedStyle(e,pseudo)[prop],{pseudo,prop});
 const paint=async(selector,pseudo,name)=>assert.ok((await style(selector,pseudo,'backgroundImage')).includes(name),'actual painted '+name+' on '+selector);
 const capture=(label,selector)=>screenshot(label,{selector});
 const summary=scope+' .tb-sheet-more>summary',spec=scope+' .tb-stats-specialization';
 const open=async()=>{if(!await page.locator(scope+' .tb-sheet-more').evaluate(e=>e.open))await tap(summary);await page.locator(spec).waitFor()};
 if(includes('profile')){
 await page.locator(scope+' .tb-hs-title').waitFor();
 phase('111 tower heraldry');
 await paint(scope+' .tb-hs-title>span','::before','tower-motif.svg');
 await paint(scope+' .tb-hs-title>span','::after','tower-motif.svg');
 await capture('111-tower-ornament',scope+' .tb-hs-title');
 phase('112 real class watermark');
 await page.locator(scope+' .tb-hs-block[data-v210-watermark="assassin"]').first().waitFor();
 assert.equal(await page.locator(scope+' .tb-hs-block[data-v210-watermark="assassin"]').count(),2);
 await paint(scope+' .tb-hs-block','::before','watermark-assassin.svg');
 await capture('112-class-watermark',scope+' .tb-hs-block');
 phase('114 rivet corners');
 const rivets=await style(scope+' .tb-hs-panel','::after','backgroundImage');
 assert.equal((rivets.match(/rivet\.svg/g)||[]).length,4);
 await capture('114-rivets',scope+' .tb-hs-panel');
 phase('115 semantic heading seals');
 await paint(scope+' .tb-hs-block>h3','::before','heading-stats.svg');
 await paint(scope+' .tb-hs-block+.tb-hs-block>h3','::before','heading-combat.svg');
 await capture('115-heading-seals',scope+' .tb-hs-block+.tb-hs-block');
 phase('118 unaltered numerals');
 const number=await page.locator(scope+' .tb-hs-row>b').first().innerText();
 assert.match(number,/\d/);assert.match(await style(scope+' .tb-hs-row>b',null,'fontVariantNumeric'),/tabular-nums/);
 assert.match(await style(scope+' .tb-hs-row>b',null,'fontVariantNumeric'),/lining-nums/);
 const hp=await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters.find(x=>x.id===e.state.activeCharacterId);return e.maxHp(c)});
 assert.equal(Number(number.replace(/\s/g,'')),hp,'actual HP not reformatted into different value');
 await capture('118-numerals',scope+' .tb-hs-block');
 phase('120 real wallet and XP resource icons');
 await paint('#tbRpg header.tb-ch-topbar .tb-home-coin',null,'currency-silver.svg');
 await paint('#tbRpg header.tb-ch-topbar .tb-home-gem',null,'currency-diamond.svg');
 await paint(scope+' .tb-hs-xp-num','::before','currency-xp.svg');
 const expected=await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters.find(x=>x.id===e.state.activeCharacterId);return [c.silver,e.state.account.diamonds]});
 const actual=(await page.locator('#tbRpg header.tb-ch-topbar .tb-home-currency>b').allTextContents()).map(x=>Number(x.replace(/\s/g,'')));
 assert.deepEqual(actual,expected);await capture('120-resource-icons','#tbRpg header.tb-ch-topbar');
 phase('119 actual native disclosure');
 assert.equal(await page.locator(scope+' .tb-sheet-more').evaluate(e=>e.open),false);
 const before=await style(summary,'::after','content');assert.match(before,/▾/);
 await open();assert.equal(await page.locator(scope+' .tb-sheet-more').evaluate(e=>e.open),true);
 const opened=await style(summary,'::after','content');assert.match(opened,/▴/);assert.notEqual(opened,before,'actual disclosure state changes static arrow in both motion modes');assert.equal(await style(summary,'::after','animationName'),'none');
 await capture('119-touch-affordance',summary);
 phase('113 information parchment');
 const desc=spec+' .tb-branch-description';
 await paint(desc,null,'parchment.svg');assert.match(await page.locator(desc).innerText(),/\S{5}/);
 assert.match(await style(desc,null,'color'),/60, 41, 32/);
 await capture('113-parchment',desc);
 phase('116 selected specialization preview');
 const token=()=>page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters.find(x=>x.id===e.state.activeCharacterId);return{branch:c.branch,silver:c.silver}});
 const initial=await token();
 await tap(spec+' [data-branch="poison"]');await open();
 const poison=spec+' [data-branch="poison"]';
 assert.equal(await page.locator(poison).getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator(spec+' [data-branch="bleed"]').getAttribute('aria-pressed'),'false');
 assert.equal(await style(poison,null,'outlineWidth'),'2px');
 assert.notEqual(await style(poison,null,'boxShadow'),await style(spec+' [data-branch="bleed"]',null,'boxShadow'));
 assert.deepEqual(await token(),initial,'preview never buys/respecs');
 await capture('116-active-highlight',spec+' .tb-branch-options');
 await tap(spec+' [data-action="cancel-branch"]');assert.deepEqual(await token(),initial);
 }
 if(includes('talents')){
 phase('120 actual talent points');
 // Stay on the actual stats tab after the cancelled preview rather than
 // re-tapping the active dock item and racing its secondary render. If a
 // genuine delayed Lira/levelup overlay intercepts, dismiss it and touch the
 // still-visible talent tab again; do not simulate navigation or change data.
 await dismiss();await page.locator(scope).waitFor();
 const talentTab='#tbRpg .tb-sheet-tabs [data-tab="talents"]',talentScreen='#tbRpg .tb-tn-screen';
 await tap(talentTab);
 try{await page.locator(talentScreen).waitFor({timeout:3500})}catch(error){
  await dismiss();
  if(await page.locator(scope).isVisible()){await tap(talentTab)}
  await page.locator(talentScreen).waitFor({timeout:6000}).catch(async e=>{console.log('ORNAMENTS_TALENT_ROUTE',await page.evaluate(()=>({screen:document.querySelector('#tbRpg .tb-v2')?.dataset.screen,tabs:[...document.querySelectorAll('#tbRpg .tb-sheet-tabs [data-tab]')].map(x=>({tab:x.dataset.tab,active:x.getAttribute('aria-current')})),lira:!!document.querySelector('.tb-lira-pop:not([aria-hidden="true"]):not(.is-hidden)')})));throw e});
 }
 await page.locator('#tbRpg .tb-tree-points>b').waitFor({timeout:7000});
 await paint('#tbRpg .tb-tree-points>b','::before','currency-talent.svg');
 }
 if(includes('account')){
 phase('117 actual auth-state badges');
 for(const [kind,asset,shape] of [['online','badge-ok.svg','22px'],['pending','badge-wait.svg','4px'],['error','badge-error.svg','2px']]){
  await page.evaluate(k=>{window.__ornamentCloudKind=k},kind);await dock('account');
  const sel='#tbRpg .tb-account-status.is-'+kind;await page.locator(sel).waitFor();
  await paint(sel,'::before',asset);assert.equal(await style(sel,null,'borderTopLeftRadius'),shape);
  if(kind==='online')await capture('117-purpose-badges',sel);
  else await capture('117-purpose-badges-'+kind,sel);
 }
 }
 if(includes('community')){
 phase('120 actual pass BP');
 await dock('community');await page.locator('#socPanel .soc-home').waitFor();await tap('#socPanel [data-soc="open-pass"]');await page.locator('.soc-pass-progress-caption>b').waitFor();
 await paint('.soc-pass-progress-caption>b','::before','currency-bp.svg');
 await tap('#socPanel .soc-back-home[data-soc="home"]');await tap('#socPanel .soc-home [data-soc="close"]');
 }
 if(includes('map')){
 phase('120 actual PvP points');
 await dock('map');await dismiss();await page.locator('.tb-home-more>summary').waitFor();
 if(!await page.locator('.tb-home-more').evaluate(e=>e.open))await tap('.tb-home-more>summary');
 await paint('.tb-map-pvp>summary>b','::before','currency-pvp.svg');
 }
 if(includes('combat')){
 phase('120 actual combat resource HUD');
 await page.evaluate(()=>{const qa=window.TowerboundBalanceQA,c=qa.engine().state.characters[0];c.progress.highestEver=0;c.progress.currentStage=1;c.run.active=true;qa.startStage(1)});
 await page.locator('.new-hero-resource-text[data-v210-resource="assassin"]').waitFor();
 await paint('.new-hero-resource-text','::before','resource-assassin.svg');
 await paint('.tb-energy-orb[data-v210-energy] small','::before','currency-energy.svg');
 const resourceText=await page.locator('.new-hero-resource-text').innerText();
 const resourceMatch=resourceText.match(/комбо\s*·\s*(\d+)\s*\/\s*(\d+)/i);assert.ok(resourceMatch,resourceText);
 const real=await page.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters.find(x=>x.id===e.state.activeCharacterId);return [Math.round(c.resource),Math.round(c.resourceMax)]});assert.deepEqual(resourceMatch.slice(1).map(Number),real,'exact actual HUD counter remains unchanged');
 await capture('120-class-resource','.new-hero-resource-text');
 }
};
(async()=>{
 const journeys=process.env.TB_BROWSER==='webkit'?['profile','talents','account','community','map','combat']:['all'];
 const failures=[];
 for(const journey of journeys){
  const domain=journey==='all'?'ornaments':'ornaments-'+journey;
  try{await runNative({domain,cloudBody,ready:async page=>page.waitForFunction(()=>window.TowerboundVisual210Ornaments),fixture:fixture(journey)});}
  catch(error){failures.push(error);console.error('ORNAMENTS_JOURNEY_FAILURE',journey,error);}
 }
 if(failures.length)throw new AggregateError(failures,'All ornaments native journeys must pass');
})().catch(e=>{console.error(e);process.exitCode=1});
