'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync((process.env.TB_MARKET_SOURCE||path.join(root,'towerbound-player-market.js')),'utf8');
const sha=crypto.createHash('sha1').update('blob '+Buffer.byteLength(source)+'\0').update(source).digest('hex');
assert.equal(sha,process.env.EXPECT_MARKET_SHA||'ef442ff231cb6d43706197ec1deabb1157d68497','exact production market module');
async function marketAudit(){
 const w=window,d=w.document;const requests=[],flushes=[],results=[];
 const wait=async()=>{for(let i=0;i<8;i++)await Promise.resolve();await new Promise(r=>w.setTimeout(r,0));};
 const account=(uid,cid=uid,options={})=>{w.TowerboundRework={state:{activeCharacterId:cid}};w.TowerboundCloud={configured:true,signedIn:true,savesReady:true,session:{user:{id:uid}},revision:1,flushSave:options.holdFlush?()=>new Promise(r=>flushes.push(r)):async()=>true,refreshFromServer:async()=>true,client:{rpc(name,args){let resolve;const promise=new Promise(r=>resolve=r);requests.push({uid,name,args,resolve});return promise;}}};w.dispatchEvent(new w.Event('towerbound-auth-change'));};
 const open=()=>w.TowerboundPlayerMarket.open();
 const read=()=>({wallet:d.querySelector('[data-market-wallet]')?.textContent||'',body:d.querySelector('[data-market-body]')?.textContent||'',status:d.querySelector('[data-market-status]')?.textContent||''});
 const click=s=>{const x=d.querySelector(s);if(!x)throw Error('Missing button '+s);x.click();return x;};
 const close=()=>{if(d.querySelector('[data-market-action=close]'))click('[data-market-action=close]');};
 const model=(name,silver)=>({enabled:true,server_time:'2027-01-02T00:00:00Z',wallets:[{silver}],can_claim:false,claimed:true,listings:[{id:'offer-'+name,kind:'materials',name:'Offer '+name,price:10,quantity:10}],assets:[{id:'stock-'+name,kind:'materials',name:name+'_PRIVATE_STOCK',quantity:10}],transactions:[]});
 const resolve=(i,data)=>requests[i].resolve({data,error:null});
 const error=(i,message)=>requests[i].resolve({data:null,error:{message}});
 const current=()=>requests.length-1,types=()=>requests.map(r=>[r.uid,r.name]);
 const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 const check=(name,before,after,ok,extra={})=>results.push({name,before,after,ok,...extra});
 const ready=async(name,silver)=>{account(name);open();resolve(current(),model(name,silver));await wait();};
 // Cross-account private stock and wallet must not be overwritten by an old state request.
 account('A','hero-a');open();let a=current();account('B','hero-b');open();let b=current();resolve(b,model('B',222));await wait();click('[data-market-tab=stock]');let before=read();resolve(a,model('A',111));await wait();let after=read();check('cross-account read',before,after,eq(before,after)&&/B_PRIVATE_STOCK/.test(after.body),{requests:types()});close();
 // Same-account closing and reopening is a new request generation, even with no auth/id change.
 account('A','hero-a');open();a=current();close();open();b=current();resolve(b,model('NEW',444));await wait();click('[data-market-tab=stock]');before=read();resolve(a,model('OLD',333));await wait();after=read();check('close-reopen generation',before,after,eq(before,after)&&/NEW_PRIVATE_STOCK/.test(after.body));close();
 // Two reads, same owner and panel. Latest read wins even if older read responds last.
 await ready('R',10);click('[data-market-action=refresh]');a=current();click('[data-market-action=refresh]');b=current();resolve(b,model('LATEST',30));await wait();before=read();resolve(a,model('OLDER',20));await wait();after=read();check('out-of-order refresh',before,after,eq(before,after)&&/LATEST/.test(after.body));close();
 // Delayed account-A error must not paint an error in the fresh account-B status.
 account('E-A');open();a=current();account('E-B');open();b=current();resolve(b,model('E-B',321));await wait();before=read();error(a,'OLD_PRIVATE_ERROR');await wait();after=read();check('stale account error',before,after,eq(before,after)&&!after.status.includes('OLD'));close();
 // A canceled confirmation never dispatches, including a stale old state read.
 await ready('C',100);click('[data-market-action=refresh]');a=current();const count=requests.length;click('[data-market-action=buy]');click('[data-market-action=no]');await wait();check('cancel read-only',count,requests.length,requests.length===count&&!d.querySelector('[data-market-action=yes]'));resolve(a,model('C',100));await wait();close();
 // Preserve accepted operation exactly once and do not render old read/clear processing status during mutation.
 await ready('M',100);click('[data-market-action=refresh]');a=current();click('[data-market-action=buy]');const yes=d.querySelector('[data-market-action=yes]');yes.click();yes.click();await wait();let mutation=current();let request=requests[mutation];const preMutation=read();resolve(a,model('OLD_DURING_MUTATION',999));await wait();const during=read();const oneBuy=requests.filter(r=>r.uid==='M'&&r.name==='tb_player_market_buy').length===1;resolve(mutation,{status:'sold',price:10});await wait();const newest=current();resolve(newest,model('RECEIPTED',90));await wait();const finished=read();check('operation read isolation',preMutation,during,eq(preMutation,during)&&oneBuy&&request.args.p_listing_id==='offer-M'&&request.args.p_character_id==='M'&&request.args.p_request_id&&finished.wallet.includes('90')&&finished.body.includes('RECEIPTED')&&finished.status.includes('Готово'),{finished,oneBuy,request:request.args});close();
 // Pending flush must not be used by a switched hero or account to create a different write.
 account('F-A','hero-f-a',{holdFlush:true});open();resolve(current(),model('F-A',100));await wait();click('[data-market-action=buy]');click('[data-market-action=yes]');await wait();const writesBefore=requests.filter(r=>r.name==='tb_player_market_buy').length;account('F-B','hero-f-b');flushes.shift()(true);await wait();const writesAfter=requests.filter(r=>r.name==='tb_player_market_buy').length;check('switch during flush cancels write',writesBefore,writesAfter,writesBefore===writesAfter&&!d.querySelector('dialog'));open();resolve(current(),model('F-B',202));await wait();close();
 return results;
}
(async()=>{let reports=[];if(process.env.QA_NATIVE==='1'){const {chromium}=require('playwright');const b=await chromium.launch({headless:true,args:['--disable-dev-shm-usage','--disable-gpu']});try{const p=await b.newPage({viewport:{width:375,height:812},hasTouch:true,isMobile:true});const errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.setContent('<button id="open">Market</button>');await p.addScriptTag({content:source});reports=await p.evaluate(marketAudit);assert.deepEqual(errors,[]);}finally{await b.close();}}else{const {JSDOM}=require('jsdom');const dom=new JSDOM('<button id="open">Market</button>',{url:'https://synthetic.invalid',runScripts:'outside-only'});try{dom.window.eval(source+'\nwindow.__auditMarket='+marketAudit.toString());reports=await dom.window.__auditMarket();}finally{dom.window.close();}}
 for(const r of reports)console.log('MARKET_STATE '+JSON.stringify(r));assert.equal(reports.filter(r=>r.ok).length,reports.length,'all market owner/generation/state scenarios');console.log('MARKET_STATE_PASS '+reports.length);
})().catch(e=>{console.error(e);process.exitCode=1;});
