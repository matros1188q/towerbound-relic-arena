const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{execFile}=require('child_process'),{promisify}=require('util');
const fetchFile=promisify(execFile),base='https://matros1188q.github.io/towerbound-relic-arena/',root=__dirname,old=process.env.VERSION!=='1928',ref=old?'e1bf8c8859e7d60c56d427fd8e34e52f7c016947':'0eeb43d86373231f85291f889fcfb79dd61ddfaa',cached=path.resolve(root,'../hearth-endurance-v1927/site'),overlay=path.resolve(root,'../hearth-furniture-qa/public1928');
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const assert=(v,m)=>{if(!v)throw Error(m)};
(async()=>{const browser=await chromium.launch({executablePath:path.resolve(root,'../hearth-endurance-v1927/runtime/browser/chromium'),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const p=await browser.newPage({viewport:{width:440,height:956},hasTouch:true,isMobile:true,deviceScaleFactor:1,locale:'ru-RU',serviceWorkers:'block'});let errors=[];p.on('pageerror',e=>errors.push(String(e)));
const loading=new Map();
await p.route('**/*',async r=>{let u=r.request().url();if(!u.startsWith(base))return r.abort();let f=decodeURIComponent(u.slice(base.length).split('?')[0])||'index.html';if(f==='towerbound-cloud.js')return r.fulfill({contentType:'application/javascript',body:cloud});if(/\.(mp3|wav|ogg|mp4)$/i.test(f)&&!f.startsWith('assets/audio/hearth/'))return r.abort();
if(!old&&['index.html','hearth.js','decor.webp','service-worker.js','media-hashes.js'].includes(f))return r.fulfill({path:path.join(overlay,f)});let x=path.join(root,'cache',f);const exact=path.join(cached,f);if(fs.existsSync(exact)&&fs.statSync(exact).isFile())return r.fulfill({path:exact});if(fs.existsSync(x)&&fs.statSync(x).isFile())return r.fulfill({path:x});try{if(!f.startsWith('assets/')&&!f.startsWith('configs/')&&!(/\.(webp|png|jpg|svg|woff2?)$/.test(f)))return r.abort();if(!loading.has(f)){fs.mkdirSync(path.dirname(x),{recursive:true});loading.set(f,fetchFile('curl',['-fLsS','--max-time','25','https://raw.githubusercontent.com/matros1188q/towerbound-relic-arena/'+ref+'/'+f,'-o',x]).finally(()=>loading.delete(f)));}await loading.get(f);await r.fulfill({path:x})}catch(e){await r.abort()}});
await p.addInitScript(()=>{
 const records={interval:new Set(),timeout:new Set(),io:new Set(),mo:new Set()};
 const tagged=()=>/hearth(?:-motion|-sound)?\.js(?:\?|:)/.test(new Error().stack||'');
 const SI=window.setInterval.bind(window),CI=window.clearInterval.bind(window),ST=window.setTimeout.bind(window),CT=window.clearTimeout.bind(window);
 window.setInterval=function(fn,ms,...a){const id=SI(fn,ms,...a);if(tagged())records.interval.add(id);return id;};
 window.clearInterval=function(id){records.interval.delete(id);return CI(id);};
 window.setTimeout=function(fn,ms,...a){if(!tagged()||typeof fn!=='function')return ST(fn,ms,...a);let id;id=ST(function(...args){records.timeout.delete(id);return fn.apply(this,args);},ms,...a);records.timeout.add(id);return id;};
 window.clearTimeout=function(id){records.timeout.delete(id);return CT(id);};
 for(const [name,key] of [['IntersectionObserver','io'],['MutationObserver','mo']]){const Original=window[name];if(!Original)continue;window[name]=class extends Original{constructor(...a){super(...a);this.__hhTagged=tagged()}observe(...a){if(this.__hhTagged)records[key].add(this);return super.observe(...a)}disconnect(){records[key].delete(this);return super.disconnect()}}}
 window.__hhCounts=()=>Object.fromEntries(Object.entries(records).map(([k,v])=>[k,v.size]));
 window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1','ru');
});
await p.goto(base+'?endurance-v1927=1',{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&TowerboundCloud?.signedIn&&window.TowerboundOnline&&window.TBHearthLayouts&&window.TBHearthResidentActivity,null,{timeout:90000});
await p.evaluate(()=>{TowerboundLocale.setLanguage('ru');window.dispatchEvent(new Event('towerbound-auth-change'));const q=TowerboundBalanceQA,e=q.engine();
for(const [i,id] of ['assassin','bishop','elemental','duelist','shaman','destroyer'].entries())e.createCharacter('Герой '+id,id,i===4?'female':'male');e.state.activeCharacterId=e.state.characters[0].id;
const items=[[0,0,25,70],[5,0,71,58],[1,1,76,70],[3,2,22,57],[23,2,78,57],[20,2,50,78],[40,3,68,72],[43,4,50,60],[60,4,78,72]];
e.state.account.hearth1={rank:4,items,residents:e.state.characters.map(h=>({id:h.id,room:0,task:-1})),qaExisting:'preserve',layoutPresets:{version:1,slots:[{name:'Тихий вечер',items:items.map(x=>[...x])},null,null]}};
e.state.account.hearthSky={time:2,sky:2};e.state.account.familiarChest={version:1,owned:['wolf','owl','raven','bat','golem'],last:null};
for(const c of e.state.characters){c.progress.highestEver=250;c.cardDecks={active:'qa',equipped:'',list:[{id:'qa',name:'QA',icon:0,cards:[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')]}]};e.selectSavedDeck(c.id,'qa');}
TowerboundCloud.session={user:{id:'qa-local'}};for(const c of e.state.characters){const id='qa-local::'+c.id;localStorage.setItem('tb-lira-companion-v2-'+encodeURIComponent(id),JSON.stringify({id,accountId:'qa-local',characterId:c.id,trust:4,seen:[],relationship:{warmth:0,respect:0,honesty:0,shared:0}}));}
TowerboundSaveManager.save(e.state);TowerboundReworkUI.showMap();TowerboundLira?.close(true);TowerboundSpeech?.cancel();TowerboundCloud.refreshFromServer=async()=>true;TowerboundCloud.client={rpc:async(n)=>({data:n==='tb_hearth_club'?{board:[],book:[]}:[],error:null}),functions:{invoke:async()=>({data:{status:'none'},error:null})}};
});
const click=l=>l.tap({timeout:20000}),btn=k=>p.locator('tb-hearth [data-house="'+k+'"]:visible').first();
await click(p.locator('[data-action=bottom-account]:visible').first());if(!process.env.CONTROL){await click(p.locator('[data-tab=account-refuge]:visible').first());await p.locator('tb-hearth .hh-stage').waitFor();}
const read=()=>p.evaluate(()=>JSON.parse(JSON.stringify(TowerboundBalanceQA.engine().state.account.hearth1)));
const resources=()=>p.evaluate(()=>{let s=TowerboundBalanceQA.engine().state;return JSON.stringify([s.account.diamonds,s.account.familiarChest,s.characters.map(h=>[h.id,h.silver,h.bag,h.gear,h.level,h.xp,h.progress])])});
const initial=await read(),initialResources=await resources();await p.evaluate(()=>{window.__TB_BALANCE_TEST_MODE=false;window.__qaSaveCount=0;window.__qaSaveTrace=[];window.__qaOriginalManager=window.TowerboundSaveManager;window.TowerboundSaveManager={...window.__qaOriginalManager,save:(s)=>{window.__qaSaveCount++;window.__qaSaveTrace.push((new Error()).stack);return window.__qaOriginalManager.save(s)}};});
const saves=()=>p.evaluate(()=>window.__qaSaveCount);

const control=!!process.env.CONTROL,version=old?'1927':'1928';let externalSaves=0,actions=0;
const tapped=async l=>{await click(l);actions++;await p.waitForTimeout(100);};const B=k=>tapped(btn(k));
const cdp=await p.context().newCDPSession(p);await cdp.send('Performance.enable');
await p.evaluate(()=>{window.__qaDetachedRefs=[];window.__qaFinalized=0;window.__qaRegistry=new FinalizationRegistry(()=>window.__qaFinalized++);window.__qaWatch=e=>{window.__qaDetachedRefs.push(new WeakRef(e));window.__qaRegistry.register(e,1);};});
const measure=async(label)=>{await cdp.send('HeapProfiler.collectGarbage');await p.waitForTimeout(100);await cdp.send('HeapProfiler.collectGarbage');const {metrics}=await cdp.send('Performance.getMetrics');const perf=Object.fromEntries(metrics.filter(m=>['JSHeapUsedSize','Nodes','Documents','JSEventListeners'].includes(m.name)).map(m=>[m.name,m.value]));const counters=await cdp.send('Memory.getDOMCounters');const dom=await p.evaluate(()=>({activeNodes:document.querySelectorAll('*').length,activeIframes:document.querySelectorAll('iframe').length,activeHouses:document.querySelectorAll('tb-hearth').length,activeStages:document.querySelectorAll('tb-hearth .hh-stage').length,activeDialogs:document.querySelectorAll('tb-hearth dialog[open]').length,detachedWeakAlive:window.__qaDetachedRefs.filter(r=>r.deref()!=null).length,finalized:window.__qaFinalized,marked:window.__qaDetachedRefs.length,counts:window.__hhCounts(),sound:TBHearthSound.status(),hidden:document.hidden}));assert(!errors.length,label+' '+errors.join(';'));assert(!dom.hidden,'hidden page');assert(dom.sound.sourceCount<=2&&dom.sound.cached.length<=2&&dom.sound.cueCache.length<=2,'sound cap');assert(dom.counts.interval<=2&&dom.counts.timeout<=4&&dom.counts.io<=3&&dom.counts.mo<=1,label+' active owner cap');if(!dom.activeHouses)assert(Object.values(dom.counts).every(n=>n===0)&&!dom.sound.attached&&dom.sound.sourceCount===0&&dom.sound.cached.length===0,label+' owner leak '+JSON.stringify(dom));assert(dom.activeHouses<=1&&dom.activeStages<=1&&dom.activeDialogs===0,label+' DOM duplicate');return {label,perf,counters,...dom};};
const checkUnchanged=async(label)=>{assert(await saves()===externalSaves,label+' home save drift '+await saves()+' expected '+externalSaves);assert(JSON.stringify(await read())===JSON.stringify(initial),label+' home drift');assert(await resources()===initialResources,label+' resource drift');};
const activate=async()=>{if(control){assert(await p.locator('[data-tab=account-refuge]:visible').count()===1,'account not shown');assert((await p.locator('tb-hearth').count())===0,'control accidentally house');await p.waitForTimeout(450);return;}
await p.locator('tb-hearth .hh-stage[data-hh-rank-art="4:0"]').waitFor();const fit=btn('zoom0');if(await fit.count()&&await fit.getAttribute('aria-pressed')!=='true')await B('zoom0');await p.locator('tb-hearth .hh-stage').scrollIntoViewIfNeeded();await p.waitForTimeout(800);
};
const exit=async()=>{let before=await saves();if(!control)await p.locator('tb-hearth').evaluate(e=>window.__qaWatch(e));await tapped(p.locator('[data-action=bottom-map]:visible').first());await p.waitForTimeout(900);const trace=await p.evaluate(n=>window.__qaSaveTrace.slice(n),before),count=await saves()-before;assert(count>=1&&count<=2&&trace.length===count&&trace.every(t=>t.includes('handleModernClick')&&!t.includes('/hearth.js?')),'unexpected global map save '+JSON.stringify(trace));externalSaves+=count;await checkUnchanged('exit');};
const enter=async()=>{await tapped(p.locator('[data-action=bottom-account]:visible').first());if(!control){await tapped(p.locator('[data-tab=account-refuge]:visible').first());await p.locator('tb-hearth .hh-stage').waitFor();}await activate();await checkUnchanged('enter');};
console.log('MATCHED RESIDUAL',version,control?'global account control':'Hearth',new Date().toISOString());
await activate();let rows=[];for(let i=0;i<18;i++){
 // Initial 2 complete cycles are warm-up; next 16 measured exact same native entry/exit.
 const active=await measure('active '+i);await checkUnchanged('active '+i);
 await exit();const detached=await measure('detached '+i);assert(detached.activeHouses===0,'detached home remains');await checkUnchanged('detached '+i);
 console.log('CYCLE',i,JSON.stringify({active,detached,externalSaves}));if(i>=2)rows.push({active,detached});
 if(i<17)await enter();
}
const summarize=key=>{const a=rows.map(r=>r[key]);const range=f=>[Math.min(...a.map(f)),Math.max(...a.map(f))];return{heap:range(x=>x.perf.JSHeapUsedSize),docs:range(x=>x.perf.Documents),nodes:range(x=>x.perf.Nodes),listeners:range(x=>x.perf.JSEventListeners),activeDOM:range(x=>x.activeNodes),weakAlive:range(x=>x.detachedWeakAlive),first:a[0],last:a.at(-1)}};
console.log('PASS MATCHED',JSON.stringify({version,control,cycles:rows.length,warmup:2,actions,externalSaves,houseSaves:0,errors,active:summarize('active'),detached:summarize('detached')}));
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
