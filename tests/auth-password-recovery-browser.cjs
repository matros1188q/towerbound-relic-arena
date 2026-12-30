'use strict';
// Actual pinned Supabase browser SDK, actual cloud module, synthetic local transport.
// No calls to production or real accounts. Shortens only timeout constants for the fixture.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.TB_PLAYWRIGHT_PATH||'playwright');
const root=path.resolve(process.env.TB_ROOT||process.cwd()),sdk=process.env.TB_SUPABASE_SDK||path.join(root,'supabase.js');
const originalCloud=fs.readFileSync(path.join(root,'towerbound-cloud.js'),'utf8');const cloud=process.env.TB_REAL_TIMEOUT==='1'?originalCloud:originalCloud.replace('const CLOUD_TIMEOUT_MS=15000;','const CLOUD_TIMEOUT_MS=300;').replace('const PASSWORD_ATTEMPT_MS=[12000,18000];','const PASSWORD_ATTEMPT_MS=[90,150];').replace('const PASSWORD_LOGIN_TIMEOUT_MS=35000;','const PASSWORD_LOGIN_TIMEOUT_MS=400;').replace('const PASSWORD_RETRY_DELAY_MS=350;','const PASSWORD_RETRY_DELAY_MS=10;');
(async()=>{const b=await chromium.launch({...(process.env.TB_CHROMIUM_PATH?{executablePath:process.env.TB_CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const mode of (process.env.TB_AUTH_MODES||'hang-first,offline,http-429,invalid,healthy').split(',')){
  const p=await b.newPage({viewport:{width:440,height:956},hasTouch:true,isMobile:true,serviceWorkers:'block'});let pageErrors=[];p.on('pageerror',e=>pageErrors.push(e.message));
  await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!=='https://game-audit.test')return r.abort();if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><body><script src="/sdk.js"></script><script src="/cloud.js"></script></body>'});if(u.pathname==='/sdk.js')return r.fulfill({contentType:'application/javascript; charset=utf-8',path:sdk});if(u.pathname==='/cloud.js')return r.fulfill({contentType:'application/javascript; charset=utf-8',body:cloud});return r.abort()});
  await p.addInitScript(mode=>{window.TOWERBOUND_SUPABASE_CONFIG={url:'https://synthetic-auth.test',publishableKey:'public-test-key'};window.requests=[];window.aborted=0;window.eventErrors=[];
   const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','x-supabase-api-version':'2024-01-01'}});
   const id='00000000-0000-4000-8000-000000000123',user={id,email:'audit-user@towerbound.com',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'};
   const b64=x=>btoa(JSON.stringify(x)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');const access=b64({alg:'HS256',typ:'JWT'})+'.'+b64({sub:id,exp:Math.floor(Date.now()/1000)+3600,aud:'authenticated'})+'.fixture';
   const makeSession=()=>json({access_token:access,refresh_token:'fixture-refresh',expires_in:3600,token_type:'bearer',user});
   window.fetch=async (input,init={})=>{const u=new URL(typeof input==='string'?input:input.url||String(input));if(u.origin!=='https://synthetic-auth.test')throw Error('external request forbidden');if(u.pathname==='/auth/v1/token'&&u.searchParams.get('grant_type')==='password'){
    const email=JSON.parse(init.body).email;window.requests.push(email);const count=window.requests.length;
    if(mode==='offline'||(mode==='hang-first'&&count===1))return new Promise((_,reject)=>{if(init.signal?.aborted){window.aborted++;reject(new DOMException('Aborted','AbortError'));return}init.signal?.addEventListener('abort',()=>{window.aborted++;reject(new DOMException('Aborted','AbortError'))},{once:true});});
    if(mode==='http-429')return json({code:'over_request_rate_limit',message:'Too many requests'},429);
    if(mode==='invalid')return json({code:'invalid_credentials',message:'Invalid login credentials'},400);
    return makeSession();
   }if(u.pathname.startsWith('/rest/v1/'))return json([]);if(u.pathname==='/auth/v1/user')return json(user);return json({});};
  },mode);
  await p.goto('https://game-audit.test/');await p.waitForFunction(()=>window.TowerboundCloud&&window.TowerboundCloudReady);await p.evaluate(()=>window.TowerboundCloudReady);
  const result=await p.evaluate(async mode=>{let accepted=false,error='',duplicate='';let task=TowerboundCloud.signIn('audit-user','fixture-password',true);if(mode==='hang-first'){try{await TowerboundCloud.signIn('other','other-password',true)}catch(e){duplicate=e.message}}try{accepted=await task}catch(e){error=e.message}return{accepted,error,duplicate,requests:window.requests.slice(),aborted:window.aborted, signedIn:TowerboundCloud.signedIn}},mode);
  console.log(mode,JSON.stringify(result));
  if(mode==='hang-first'){assert.equal(result.accepted,true,'a stalled first password transport must abort and succeed on a fresh request');assert.equal(result.aborted,1);assert.match(result.duplicate,/Вход уже выполняется/);assert.deepEqual(result.requests,['audit-user@towerbound.com','audit-user@towerbound.com']);}
  if(mode==='offline'){assert.equal(result.accepted,false);assert.equal(result.aborted,2);assert.equal(result.requests.length,2);assert.match(result.error,/связ|сеть|время ожидания/i);assert.equal(result.signedIn,false);}
  if(mode==='http-429'){assert.equal(result.accepted,false);assert.equal(result.requests.length,1);assert.equal(result.aborted,0);}
  if(mode==='invalid'){assert.equal(result.accepted,false);assert.deepEqual(result.requests,['audit-user@towerbound.com','audit-user@towerbound.game']);assert.match(result.error,/Неверный логин или пароль/);}
  if(mode==='healthy'){assert.equal(result.accepted,true);assert.equal(result.requests.length,1);assert.equal(result.aborted,0);}
  assert.deepEqual(pageErrors,[]);await p.close();
 }console.log('PASS actual Supabase SDK bounded transport recovery, offline, HTTP errors, legacy and healthy login');
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
