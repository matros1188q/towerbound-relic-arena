const {chromium,webkit}=require('playwright');
(async()=>{for(const b of [chromium,webkit]){
let browser=await b.launch();for(const [width,height] of b===chromium?[[440,956],[375,667]]:[[390,844]]){
let p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'}),url='http://127.0.0.1:8123/';
await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
await p.addInitScript(()=>window.__TB_BALANCE_TEST_MODE=true);p.on('pageerror',e=>console.log(e.message));await p.goto(url,{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>window.TowerboundRework&&window.TowerboundBalanceQA&&document.querySelector('#tbRpg .tb-v2'));
async function snap(key){await p.waitForTimeout(350);await p.screenshot({path:'proof/'+width+key+'.jpg',quality:92});let m=await p.evaluate(()=>[...document.querySelectorAll('.tb-dk-card,.tb-dk-detail-card,.v2-card')].filter(el=>el.offsetWidth).slice(-6).map(el=>[el.className,el.offsetWidth,el.offsetHeight,...[...el.children].map(c=>c.className+':'+c.offsetWidth+'x'+c.offsetHeight+'/'+c.scrollHeight)]));require('fs').writeFileSync('proof/'+width+key+'.json',JSON.stringify(m))}
await p.evaluate(()=>{let q=window.TowerboundBalanceQA;q.createCharacter("Артур","assassin");window.demo.openDeckBuilderForSelection("");}); await p.locator('.tb-dk-card').first().evaluate(e=>e.scrollIntoView({block:'center'}));await snap("deck");
await p.evaluate(()=>{const e=window.TowerboundRework,c=e.state.characters[0];c.run.active=true;window.TowerboundBalanceQA.startStage(1);});await snap('battle');
await p.evaluate(()=>{const d=window.demo;let c=d.live(),a=Object.values(window.TowerboundCardExpansion.cards).slice(0,22);c.hand=[0,5,11,13,16].map(k=>({...a[k]}));d.render()});await snap("hand");
await p.evaluate(()=>demo.showCardInspect(1));await snap('inspect');
await p.evaluate(()=>{document.querySelector('.tb-card-inspect-overlay')?.remove();demo.showDeckViewer()});await snap('pile');
await p.evaluate(()=>{document.querySelector('.tb-deck-viewer-overlay')?.remove();const d=demo,c=d.live(),a=Object.values(window.TowerboundCardExpansion.cards);c.pendingCardReward=[a[0],a[9],a[12]];d.showCardRewardScreen(c.pendingCardReward)});await snap('reward');await p.close()
}await browser.close()}})().catch(e=>{console.error(e);process.exit(1)})