const {chromium,webkit}=require('playwright');
(async()=>{for(const b of [chromium]){
let browser=await b.launch();for(const [width,height] of b===chromium?[[440,800],[375,667],[440,956]]:[[390,844]]){
let p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'}),url='http://127.0.0.1:8123/';
await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
await p.addInitScript(()=>window.__TB_BALANCE_TEST_MODE=true);p.on('pageerror',e=>console.log(e.message));await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>window.TowerboundRework&&window.TowerboundBalanceQA&&document.querySelector('#tbRpg .tb-v2'));
async function snap(key){await p.waitForTimeout(350);await p.screenshot({path:'proof/'+width+key+'.jpg',quality:92});let m=await p.evaluate(()=>[...document.querySelectorAll('.tb-dk-card,.tb-dk-detail-card,.v2-card')].filter(el=>el.offsetWidth).slice(-6).map(el=>[el.className,el.offsetWidth,el.offsetHeight,...[...el.children].map(c=>c.className+':'+c.offsetWidth+'x'+c.offsetHeight+'/'+c.scrollHeight)]));require('fs').writeFileSync('proof/'+width+key+'.json',JSON.stringify(m))}
await p.evaluate(()=>{let q=window.TowerboundBalanceQA,e=window.TowerboundRework;q.createCharacter("Артур","assassin");let c=e.state.characters[0];c.run.active=true;c.progress.highestEver=170;c.progress.currentStage=171;e.beginStage(c.id,171);e.setExpeditionEncounter(c.id,'normal',false,false);q.startStage(171)});
await p.evaluate(()=>{let b=demo.battle;b.enemies.splice(1);demo.render()});
await snap('single'+height);
let t=await p.evaluate(()=>{let e=document.querySelector('.new-enemy-img'),a=[];while(e&&e.id!=='tbRpg'){let r=e.getBoundingClientRect(),s=getComputedStyle(e);a.push([e.className,...[r.top,r.bottom,r.width,r.height].map(Math.round),s.overflow,s.transform,s.maxHeight,s.position,s.zoom,s.scale,s.objectFit]);e=e.parentElement}return a});require('fs').writeFileSync('proof/actor'+height+'.json',JSON.stringify(t));
await p.close()
}await browser.close()}})().catch(e=>{console.error(e);process.exit(1)})