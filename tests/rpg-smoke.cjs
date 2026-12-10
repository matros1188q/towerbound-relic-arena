'use strict';
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const assert=require('node:assert/strict');
const battleCss=fs.readFileSync(path.join(__dirname,'../styles.css'),'utf8');
const {chromium}=require('playwright');
(async()=>{
 const root=process.cwd();
 const classConfig=JSON.parse(fs.readFileSync(path.join(root,"configs/balance/classes.json"),"utf8"));
 const skillConfig=JSON.parse(fs.readFileSync(path.join(root,"configs/balance/skills.json"),"utf8"));
 const xpConfig=JSON.parse(fs.readFileSync(path.join(root,"configs/balance/xp_curve.json"),"utf8"));
 const combatConfig=JSON.parse(fs.readFileSync(path.join(root,"configs/balance/combat.json"),"utf8"));
 assert.equal(xpConfig.base_multiplier,2.15,"XP multiplier is set to the requested progression target");
 assert.equal(xpConfig.base_required,180,"base XP requirement remains unchanged");
 assert.equal(xpConfig.exponent,1.3,"XP curve exponent remains unchanged");
 assert.equal(combatConfig.player_damage.crit_chance,0.05,"runtime base critical chance remains 5 percent; do not confuse it with unrelated 2 percent drop chances");
 assert.equal(skillConfig.panel.slot_count,6,"battle skill panel exposes all six slots");
 assert.equal(skillConfig.panel.attack_slots+2,skillConfig.panel.slot_count,"four attack skills plus counter and ultimate fill the six-slot panel");
 const mobileCss=fs.readFileSync(path.join(root,"native-pwa.css"),"utf8");
 assert.match(mobileCss,/\.tb-end-turn\{[^}]*z-index:30!important/s,"mobile End Turn button is layered above the potion belt");

 const cunning=classConfig.classes.assassin.base_skills.find(skill=>skill.name==="Коварный выпад");
 assert.equal(cunning.damage_multiplier,2,"Коварный выпад defines 200% damage");
 assert.equal(cunning.resource_cost,18,"Коварный выпад defines its resource cost");
 assert.match(cunning.description,/Урон: 200%/,"Коварный выпад has an explicit non-undefined description");
 const catalog=JSON.parse(fs.readFileSync(path.join(root,"configs/skills/catalog.json"),"utf8"));
 const skillEffects=JSON.parse(fs.readFileSync(path.join(root,"configs/balance/skill_effects.json"),"utf8"));
 const allConfiguredSkills=[...Object.entries(classConfig.classes).flatMap(([classId,definition])=>(definition.base_skills||[]).map(skill=>({...skill,class_id:classId}))),...catalog];
 assert.ok(allConfiguredSkills.every(skill=>!!skillEffects[skill.effect_template]),"every base and specialization skill maps to a known effect template");
 assert.ok(allConfiguredSkills.every(skill=>Number.isFinite(Number(skill.resource_cost??skillEffects[skill.effect_template].resource_cost??0))),"every skill has a finite resource-cost fallback");
 assert.ok(allConfiguredSkills.every(skill=>!!(skill.damage_multiplier??skillEffects[skill.effect_template].damage_multiplier??skillEffects[skill.effect_template].heal_multiplier??skillEffects[skill.effect_template].power_multiplier??skillEffects[skill.effect_template].shield_fraction??1)),"every skill has a safe effect-stat fallback");
 assert.equal(catalog.length,420,"specialization catalog contains 420 skills");
 assert.deepEqual([...new Set(catalog.map(skill=>skill.class_id))].sort(),["assassin","bishop","destroyer","dragonkin","duelist","elemental","shaman"].sort(),"catalog contains all seven classes");
 for(const [classId,definition] of Object.entries(classConfig.classes)){
  assert.ok(definition.base_skills.length>=4,classId+" has four base skills");
  assert.ok(definition.base_skills.every(skill=>Number.isFinite(skill.unlock_level)&&skill.unlock_level>=1),classId+" base skills have unlock levels");
  assert.equal(catalog.filter(skill=>skill.class_id===classId).length,60,classId+" has 60 branch skills");
 }
 const battleUiSource=fs.readFileSync(path.join(root,"rpg-rework-ui.js"),"utf8");
 const battleCssSource=fs.readFileSync(path.join(root,"styles.css"),"utf8");
 assert.ok(battleCssSource.includes("#tbRpg .tb-v2")&&battleCssSource.includes(".tb-battle-rebuild")&&battleCssSource.includes(".tb-battle-bottom")&&battleCssSource.includes(".tb-end-turn"),"active turn-based battle layout is served from the consolidated static stylesheet");
 assert.match(battleUiSource,/presets=\{click:\{wave:/,"Web Audio click effect is configured");
 assert.match(battleUiSource,/hit:\{wave:/,"Web Audio mob hit effect is configured");
 assert.match(battleUiSource,/crit:\{wave:/,"Web Audio critical effect is configured");
 assert.match(battleUiSource,/hurt:\{wave:/,"Web Audio player damage effect is configured");
 assert.match(battleCssSource,/max-height:150px/,"all mob and boss art frames have a 150px cap in the consolidated stylesheet");
 assert.match(battleUiSource,/function resolveSkill\(c,skillId\)/,"battle actions resolve class base skills and catalog skills");
 assert.ok(battleUiSource.includes("[data-stone-choice],[data-inspect-stone],[data-extract-gem]"),"gem insert, extract and inspect controls are included in delegated click handling");
  assert.match(battleUiSource,/function showSkillReplacementDialog\(slotIndex\)[\s\S]*?tb-skill-replace-overlay/,"six-slot active skills can be replaced from the character panel");
  assert.ok(battleUiSource.includes("tb-active-skill-slot")&&battleUiSource.includes("data-replace-skill="),"active skill slots expose a visible replace/select control");
 assert.ok(!battleUiSource.includes("evolvedSkill")&&!battleUiSource.includes("getSkillEvolution"),"skill evolution is removed from combat UI");
 assert.match(battleUiSource,/skill\.resource_cost\?\?effect\.resource_cost/,"skill cost prefers its configured value");
 assert.match(battleUiSource,/skill\.damage_multiplier\?\?skill\.damage\?\?effect\.damage_multiplier/,"skill damage prefers normalized damage and has a safe fallback");
 assert.match(battleUiSource,/Number\(source\.cost\?\?source\.resource_cost/,"skill resolver normalizes cost into a numeric field");
 assert.match(battleUiSource,/damage_multiplier:Number\(source\.damage_multiplier\?\?source\.damage\?\?effect\.damage_multiplier\?\?1\)\|\|1/,"missing damage multipliers use a neutral 1.0 instead of disabling attack damage");
 assert.match(battleUiSource,/Number\.isFinite\(Number\(skill\.unlock_level\)\)\?Number\(skill\.unlock_level\):1/,"missing skill unlock levels default to level one");
 assert.match(battleUiSource,/function safeTimeoutMs\(value,fallback=1000\)/,"all enemy turn delays pass through a numeric finite-value guard");
 assert.match(battleUiSource,/battle\.timerRemainingMs=0/,"battle countdown state is initialized and cleared as a number");
 assert.match(battleUiSource,/function recoverBattleControl\(error,message,clearQueue=true\)[\s\S]*?battle\.busy=false;battle\.isCardAnimating=false;[\s\S]*?battle\.actor=\{type:"player"/,"enemy-turn and card-action errors always restore player input and release UI locks");
 assert.match(battleUiSource,/function endPlayerTurn\(\)[\s\S]*?catch\(error\)\{recoverPlayerTurn\(error\);\}/,"player end-turn errors also recover instead of locking the UI");
 assert.match(battleUiSource,/function resumeAfterFocusLoss\(\)[\s\S]*?if\(battle\.enemyQueueState&&battle\.actor\?\.type==="enemy"\)\{resumeEnemyTurnQueue\(140\);save\(\);render\(\);return;\}/,"pause/resume preserves the interrupted enemy phase and resumes its queue");
 assert.match(battleUiSource,/scheduleEnemyTurnQueue\(queue,0,queueToken,500\)/,"enemy turns retain the 500ms sequential handoff");
 assert.match(battleUiSource,/function advanceToPlayerTurn\(\)[\s\S]*?battle\.busy=false/,"player turn handoff always clears battle.busy");

 assert.match(battleUiSource,/skill\.description\|\|/,"skill descriptions use safe fallbacks when config fields are absent");
 assert.match(battleUiSource,/function logExpeditionEvent\(message,color\)/,"stage 5 keeps a persistent per-run expedition log");
 assert.match(battleUiSource,/ЖУРНАЛ ЭКСПЕДИЦИИ/,"battle log presents persistent expedition history");
 assert.match(battleUiSource,/new-hero-warning/,"stage 5 shows low-health recovery guidance");
 assert.match(battleUiSource,/new-enemy-threat boss/,"boss encounters carry an explicit high-threat marker");
 assert.match(battleUiSource,/new-enemy-threat elite/,"elite encounters carry an explicit threat marker");
 assert.match(battleUiSource,/logExpeditionEvent\("Этап "\+battle\.stage\+" пройден/,"stage completion is written to the expedition log");
 assert.match(battleCssSource,/new-hero-warning\.critical/,"critical HP guidance has a distinct mobile-safe visual state");
 assert.equal((battleUiSource.match(/\{from:\d+,to:\d+,chapter:\d+,name:/g)||[]).length,18,"all 18 arena locations have stage ranges");
 assert.ok(battleUiSource.includes('name:"Затопленный сток",src:"assets/Fon/image_25.jpeg"'),"first arena location uses the first FON asset");
 assert.ok(battleUiSource.includes('name:"Финальные Врата",src:"assets/Fon/image_43.jpeg"'),"final boss gate uses the final FON asset");
 assert.match(battleUiSource,/filter\(item=>item\.chapter===location\.chapter\)/,"only the current chapter's arena backgrounds are preloaded");
 assert.match(battleUiSource,/image\.addEventListener\('load',apply/,"arena background switches only after its image is ready");
 assert.match(battleCssSource,/transition:opacity 1s ease-in-out/,"arena backgrounds crossfade smoothly");

  const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent((req.url||'/').split('?')[0]);
  const relative=pathname==='/'?'index.html':pathname.replace(/^\/+/,'');
  const file=path.resolve(root,relative);
  if(!file.startsWith(root+path.sep)&&file!==path.join(root,'index.html')){res.writeHead(403).end();return;}
  const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml'};
  fs.readFile(file,(error,data)=>{
   if(error){res.writeHead(404).end('not found');return;}
   res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(data);
  });
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
 page.on('dialog',dialog=>dialog.accept());
 const errors=[],consoleErrors=[],skillDebugLogs=[];
 page.on('pageerror',error=>errors.push(error.stack||error.message));
  page.on('console',message=>{if(message.type()==='error'&&!message.text().includes('Failed to load resource'))consoleErrors.push(message.text());});
 page.on('console',message=>{if(message.text().startsWith('SKILL DEBUG:')){const args=message.args();if(args[1])args[1].jsonValue().then(value=>skillDebugLogs.push(value)).catch(()=>{});}});
 await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2*',route=>route.abort());
 await page.addInitScript(()=>{
  let qaSeed=0x6d2b79f5;
  Math.random=()=>{qaSeed^=qaSeed<<13;qaSeed^=qaSeed>>>17;qaSeed^=qaSeed<<5;return(qaSeed>>>0)/4294967296;};
  window.supabase={createClient:()=>{let listener=null;const readSession=()=>{try{return JSON.parse(localStorage.getItem('__tb_qa_auth_session')||'null');}catch(e){return null;}};
   return{auth:{onAuthStateChange:cb=>{listener=cb;},getSession:async()=>({data:{session:readSession()},error:null}),
    signInWithPassword:async({email,password})=>{window.__tbLastAuth={email,password};if(email.startsWith('test123@')&&password!=='123456')return{data:{session:null},error:{message:'Invalid login credentials'}};const session={user:{id:'qa-user',email}};localStorage.setItem('__tb_qa_auth_session',JSON.stringify(session));if(listener)listener('SIGNED_IN',session);return{data:{session},error:null};},
    signUp:async({email,password})=>{window.__tbLastAuth={email,password};const session={user:{id:'qa-user',email}};localStorage.setItem('__tb_qa_auth_session',JSON.stringify(session));if(listener)listener('SIGNED_IN',session);return{data:{session},error:null};},
    signOut:async()=>{localStorage.removeItem('__tb_qa_auth_session');if(listener)listener('SIGNED_OUT',null);return{error:null};}},
    from:()=>{const query={select(){return this;},eq(){return this;},neq(){return this;},gte(){return this;},lte(){return this;},gt(){return this;},order(){return this;},limit:async()=>({data:[],error:null}),maybeSingle:async()=>({data:null,error:null}),upsert:async()=>({data:null,error:null})};return query;},
    rpc:async()=>({data:{revision:1},error:null})};
  }};
 });
 try{
  await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'networkidle'});
  try{await page.waitForSelector('#tbRpg .tb-login-gate',{timeout:30000});}catch(error){const startup=await page.evaluate(()=>({rootExists:!!document.querySelector('#tbRpg'),rootText:document.querySelector('#tbRpg')?.innerText?.slice(0,1200),rootHtml:document.querySelector('#tbRpg')?.innerHTML?.slice(0,2400),ready:!!window.TowerboundReworkReady,engine:!!window.TowerboundRework,loadError:window.TowerboundReworkLoadError?.message,cloud:!!window.TowerboundCloud,cloudSignedIn:window.TowerboundCloud?.signedIn,bodyText:document.body.innerText.slice(0,1600)}));console.error('LOGIN GATE STARTUP DIAGNOSTIC',JSON.stringify({startup,errors,consoleErrors}));throw error;}
  await page.waitForSelector('.tb-login-gate [data-action="empty-login"]',{timeout:20000});
  // The gate can re-render while startup finishes, so read all its controls in one atomic check.
  const gate=await (await page.waitForFunction(()=>{const g=document.querySelector('.tb-login-gate');if(!g)return null;const ok=['#login','#pass','[data-action="empty-login"]','[data-action="empty-register"]'].every(sel=>g.querySelector(sel));return ok?{h2:g.querySelector('h2')?.innerText||'',login:g.querySelectorAll('#login').length,pass:g.querySelectorAll('#pass').length,loginButton:g.querySelectorAll('[data-action="empty-login"]').length,register:g.querySelectorAll('[data-action="empty-register"]').length}:null;},undefined,{timeout:10000})).jsonValue();
  assert.equal(gate.h2,'Вход в игру','unauthenticated launch shows the centered login form');
  assert.equal(gate.login,1,'login field is in the character selection screen');
  assert.equal(gate.pass,1,'password field is in the character selection screen');
  assert.equal(gate.loginButton,1,'main login button is clickable');
  assert.equal(gate.register,1,'registration link is present');
  assert.equal(await page.locator('.tb-header .tb-account-button').count(),0,'redundant header account button is removed');
  await page.waitForLoadState('networkidle');
  await page.waitForSelector('.tb-brand img.game-logo',{timeout:20000});
  const brandLogo=page.locator('.tb-brand img.game-logo');
  assert.equal(await brandLogo.count(),1,'character selection header renders the new JPG TowerBound logo');
  const logoLayout=await brandLogo.evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,fit:getComputedStyle(el).objectFit,complete:el.complete&&el.naturalWidth>0}));
  assert.ok(logoLayout.width<=300.5,'TowerBound logo respects the 300px maximum width');
  assert.equal(logoLayout.fit,'contain','TowerBound logo preserves its aspect ratio');
  assert.ok(logoLayout.complete,'TowerBound logo JPG has loaded successfully');
  await page.waitForFunction(()=>window.TowerboundCloud?.configured===true,undefined,{timeout:20000});
  await page.waitForTimeout(400);
  await page.locator('.tb-character-login #login').fill('Test123');
  await page.locator('.tb-character-login #pass').fill('123456');
  await page.locator('[data-action="empty-register"]').click();
  await page.waitForFunction(()=>window.TowerboundCloud?.signedIn);
  assert.equal(await page.evaluate(()=>window.__tbLastAuth.email),'test123@towerbound.com','registration creates the lowercase .com synthetic email');
  await page.evaluate(()=>window.TowerboundCloud.signOut());
  await page.waitForFunction(()=>!window.TowerboundCloud?.signedIn);
  await page.locator('.tb-character-login #login').fill('Test123');
  await page.locator('.tb-character-login #pass').fill('wrongpass');
  await page.evaluate(()=>{window.__TB_AUTH_DIAGNOSTICS=true;});
  await page.locator('.tb-character-login [data-action="empty-login"]').click();
   try{await page.waitForFunction(()=>document.querySelector('.tb-login-message')?.textContent==='Неверный логин или пароль');}catch(error){console.error('INVALID LOGIN DEBUG',JSON.stringify(await page.evaluate(()=>({submit:window.__TB_AUTH_DIAGNOSTICS,message:document.querySelector('.tb-login-message')?.textContent,login:document.querySelector('#login')?.value,forms:document.querySelectorAll('.tb-character-login').length,button:!!document.querySelector('.tb-character-login [data-action="empty-login"]')}))));throw error;}
  assert.ok(await page.locator('.tb-login-message.is-error').count(),'invalid login error is styled red');
  await page.locator('.tb-character-login #login').fill('Test123');
  await page.locator('.tb-character-login #pass').fill('123456');
   assert.equal(await page.locator('.tb-character-login #login').inputValue(),'Test123','retry login retains the entered username in the active login form');
   assert.equal(await page.locator('.tb-character-login #pass').inputValue(),'123456','retry login retains the entered password in the active login form');
  await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
  assert.equal(await page.locator('.tb-character-login #login').inputValue(),'Test123','auth-state refresh preserves the login draft');
  assert.equal(await page.locator('.tb-character-login #pass').inputValue(),'123456','auth-state refresh preserves the password draft');
  await page.locator('.tb-character-login [data-action="empty-login"]').click();
  try{await page.waitForFunction(()=>window.TowerboundCloud?.signedIn,{timeout:5000});}catch(error){const diagnostic=await page.evaluate(()=>({signedIn:window.TowerboundCloud?.signedIn,session:window.TowerboundCloud?.session,ready:window.TowerboundCloud?.savesReady,lastAuth:window.__tbLastAuth,message:document.querySelector('.tb-login-message')?.textContent,buttonDisabled:document.querySelector('[data-action="empty-login"]')?.disabled,login:document.querySelector('#login')?.value,submitDiagnostics:window.__TB_AUTH_DIAGNOSTICS}));console.error('SECOND LOGIN DIAGNOSTIC',JSON.stringify(diagnostic));throw error;}
  assert.equal(await page.evaluate(()=>window.__tbLastAuth.email),'test123@towerbound.com','new-domain sign-in succeeds after registration');
  await page.evaluate(()=>window.TowerboundCloud.signOut());
  await page.waitForFunction(()=>!window.TowerboundCloud?.signedIn);
  await page.locator('.tb-character-login #login').fill('Matroscheg');
  await page.locator('.tb-character-login #pass').fill('qa-password');
  await page.locator('.tb-character-login #rememberMe').uncheck();
   assert.equal(await page.locator('.tb-character-login #login').inputValue(),'Matroscheg','unchecking remember-me preserves the entered username');
   assert.equal(await page.locator('.tb-character-login #pass').inputValue(),'qa-password','unchecking remember-me preserves the entered password');
   await page.evaluate(()=>{window.__TB_AUTH_DIAGNOSTICS=true;});
  await page.locator('.tb-character-login [data-action="empty-login"]').click();
  try{await page.waitForFunction(()=>window.TowerboundCloud?.signedIn,undefined,{timeout:12000});}catch(error){console.error('MATROSCHEG AUTH DEBUG',JSON.stringify(await page.evaluate(()=>({signedIn:window.TowerboundCloud?.signedIn,configured:window.TowerboundCloud?.configured,remember:localStorage.getItem('tb-remember-me'),message:document.querySelector('.tb-login-message')?.textContent,lastAuth:window.__tbLastAuth,submit:window.__TB_AUTH_DIAGNOSTICS,login:document.querySelector('#login')?.value,cloudStatus:window.TowerboundCloud?.status?.()})),null,2));throw error;}
  assert.equal(await page.evaluate(()=>window.__tbLastAuth.email),'matroscheg@towerbound.com','game login maps to lowercase synthetic email');
  await page.reload({waitUntil:'networkidle'});
  await page.waitForSelector('#tbRpg .tb-login-gate');
  assert.equal(await page.locator('.tb-login-gate h2').innerText(),'Вход в игру','login is required again when remember-me is unchecked');
  await page.locator('.tb-character-login #login').fill('Matroscheg');
  await page.locator('.tb-character-login #pass').fill('qa-password');
  await page.locator('.tb-character-login #rememberMe').check();
  await page.locator('.tb-character-login [data-action="empty-login"]').click();
  await page.waitForFunction(()=>window.TowerboundCloud?.signedIn);
  assert.equal(await page.evaluate(()=>localStorage.getItem('tb-remember-me')),'true','remember-me preference is persisted');
  await page.reload({waitUntil:'networkidle'});
  await page.waitForFunction(()=>!!window.TowerboundCloud?.signedIn);
  await page.waitForFunction(()=>document.querySelector('.tb-empty h2')?.textContent==='Башня ждёт своего героя');
  await page.waitForFunction(()=>!!window.TowerboundReworkReady);
  assert.equal(await page.locator('#tbCloudOverlay').evaluate(el=>el.classList.contains('open')),false,'login overlay does not cover the main character screen');
  await page.evaluate(()=>{document.querySelector('#titleScreen')?.classList.add('is-hidden');document.querySelector('#accountDialog')?.classList.remove('open');document.body.removeAttribute('data-tb-screen');});
  await page.waitForSelector('#tbRpg .tb-v2');
  assert.equal(await page.locator('.tb-character-card').count(),0,'new account starts with an empty character roster');
  assert.equal(await page.locator('[data-action="new"]').count(),1,'authenticated empty state exposes one create-character action');
  await page.locator('[data-action="new"]').first().click();
  assert.equal(await page.locator('[data-class]').count(),7,'all seven classes are shown');
  await page.locator('[data-class="assassin"]').click();
  await page.locator('[data-action="create-details"]').click();
  assert.equal(await page.locator('.tb-create-path-card-readonly').count(),3,'creation flow previews all three class paths without selecting a specialization');
  assert.equal(await page.locator('.tb-create-path-card-readonly button').count(),0,'specializations remain informational and cannot be selected during creation');
  await page.locator('[data-action="create-name"]').click();
  await page.locator('#name').fill('RPG QA');
  await page.locator('[data-action="confirm-create"]').click();
  await page.waitForFunction(()=>window.TowerboundRework?.state.characters.length===1);
  assert.match(await page.locator('#tbRpg').innerText(),/RPG QA/,'created character appears in roster');
  if(errors.length)console.error('UNCaught PAGE ERRORS:',JSON.stringify(errors,null,2));
  assert.deepEqual(errors,[],'login and character creation have no uncaught browser errors');
  assert.deepEqual(consoleErrors,[],'login and character creation have no console errors');
  console.log('AUTH GATE PASS: centered login, Supabase sign-in mock, remember-me, session restore, create-character gate, and mobile wordmark');
  const first=await page.evaluate(()=>JSON.parse(localStorage.getItem('tb-rpg-v2')));
  const baseSkillAvailability=await page.evaluate(()=>{
   const engine=window.TowerboundRework;
   return Object.entries(engine.balance.classes.classes).map(([classId,definition])=>{
    const skill=(definition.base_skills||[]).find(item=>Number(item.unlock_level||1)<=2);
    return{classId,skillId:skill?.id||null,available:!!skill&&engine.skillAvailable({classId,level:2,branch:null},skill)};
   });
  });
  assert.equal(baseSkillAvailability.length,7,"all seven classes expose base combat skills");
  assert.ok(baseSkillAvailability.every(item=>item.available&&item.skillId),"level-2 base skills are available for every class");
  console.log("SKILL AVAILABILITY BY CLASS:",JSON.stringify(baseSkillAvailability));
  assert.equal(first.characters[0].silver,100,'starter silver matches account.json');
  assert.equal(first.characters[0].bag.find(x=>x.type==='healing_potion').quantity,3);
  assert.ok(first.account.premiumUntil>Date.now());
  await page.reload({waitUntil:'networkidle'});
  await page.waitForSelector('#tbRpg .tb-v2');
  assert.match(await page.locator('#tbRpg').innerText(),/RPG QA/,'saved roster survives refresh');
  await page.evaluate(()=>{
   const engine=window.TowerboundRework,c=engine.state.characters[0];
   c.xp=200000;c.level=10;c.talentPoints=9;c.branch=null;c.silver=50000;
   c.progress.highestEver=1;c.progress.currentStage=2;
   c.bag.push({id:'qa-weapon',name:'Эпический Боевой клинок',slot:'weapon',rarity:'Эпическая',stats:{attack:10,defense:2,health:10,crit:.05},refine:0,sockets:[],socketsAvailable:0});
   c.bag.push({id:'qa-chisel',type:'chisel'});
   c.bag.push({id:'qa-refine',type:'refine_stone'});
   c.bag.push({id:'qa-salvage',type:'equipment',name:'QA Salvage Armor',slot:'chest',rarity:'Эпическая',itemLevel:120,stats:{attack:0,defense:10,health:25},refine:0,sockets:[],socketsAvailable:0});
   c.bag.push({id:'qa-chest-best',type:'equipment',name:'QA Best Chest',slot:'chest',rarity:'Легендарная',itemLevel:120,stats:{defense:20,health:150},refine:0,sockets:[],socketsAvailable:0});
   c.bag.push({id:'qa-weapon-best',type:'equipment',name:'QA Best Blade',slot:'weapon',rarity:'Легендарная',itemLevel:120,stats:{attack:25,crit:.05},refine:0,sockets:[],socketsAvailable:0});
   c.bag.push({id:'qa-gray',type:'equipment',name:'QA Gray Boots',slot:'legs',rarity:'Обычная',itemLevel:1,stats:{defense:1},refine:0,sockets:[],socketsAvailable:0});
   c.bag.push({id:'qa-craft',type:'craft_material',quantity:10});
   localStorage.setItem('tb-rpg-v2',JSON.stringify(engine.state));
  });
  await page.reload({waitUntil:'networkidle'});
  await page.waitForSelector('#tbRpg .tb-v2');
  await page.locator('[data-action="play"]').click();
  assert.equal(await page.locator('.tb-map-node').count(),250,'all 250 map stages render');
  const mapArtwork=await page.evaluate(async()=>{
   const node=document.querySelector('.tb-home-reference-screen')||document.querySelector('.tb-map-screen'),css=node?getComputedStyle(node).backgroundImage:'';
   const match=[...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)].pop();
   if(!match)return{url:'',width:0,height:0,background:css};
   const image=new Image();image.src=match[1];
   try{await image.decode();}catch(error){}
   return{url:image.currentSrc||image.src,width:image.naturalWidth,height:image.naturalHeight,background:css};
  });
  assert.ok(mapArtwork.width>0&&mapArtwork.height>0,'active floor map background image loads successfully: '+JSON.stringify(mapArtwork));
  // Validate both supported iPhone portrait sizes on the map and its compact stage toolbar.
  for(const viewport of [{width:390,height:844},{width:430,height:932}]){
   await page.setViewportSize(viewport);
   const layout=await page.evaluate(()=>({width:innerWidth,docWidth:document.documentElement.scrollWidth,bodyWidth:document.body.scrollWidth,stageTop:(document.querySelector('.tb-home-scene')||document.querySelector('.tb-tower-hero'))?.getBoundingClientRect().top,mapTop:document.querySelector('.tb-map-quick-panel')?.getBoundingClientRect().top,navBottom:document.querySelector('.tb-bottom-nav')?.getBoundingClientRect().bottom,viewportHeight:innerHeight}));
   assert.ok(layout.docWidth<=layout.width&&layout.bodyWidth<=layout.width,'no horizontal page overflow at '+viewport.width+'x'+viewport.height);
   console.log('MAP VIEWPORT LAYOUT:',JSON.stringify(layout));
   assert.ok(layout.stageTop<layout.mapTop,'tower stage controls stay above the map quick actions at '+viewport.width+'px');
   assert.ok(layout.navBottom<=layout.viewportHeight+1,'bottom navigation stays inside the viewport at '+viewport.width+'px');
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-action="bottom-profile"]:visible').click();
   assert.equal(await page.locator('.tb-sheet-tabs [data-tab]').count(),5,'character sheet exposes exactly the five tabs: stats, talents, gear, bag, development');
   await page.locator('.tb-sheet-tabs [data-tab="gear"]').click();
   assert.equal(await page.locator('.tb-profile-hub-subnav [data-tab]').count(),4,'equipment tab exposes bag, relics, stash and merchant sub-sections');
   await page.locator('.tb-profile-hub-subnav [data-tab="stash"]').click();
   assert.match(await page.locator('.tb-profile-content').innerText(),/Общий стеш/,'stash opens from the equipment tab sub-sections');
   await page.evaluate(()=>{
    const engine=window.TowerboundRework,beginStage=engine.beginStage.bind(engine);
    window.__tbUnexpectedStageStarts=0;
    engine.beginStage=(...args)=>{window.__tbUnexpectedStageStarts++;return beginStage(...args);};
   });
   await page.waitForTimeout(600);
   await page.locator('[data-action="bottom-map"]:visible').click();
   assert.equal(await page.evaluate(()=>window.__tbUnexpectedStageStarts),0,'returning from any profile sub-tab to the map must not auto-start an arena');
   assert.equal(await page.locator('#tbRpg .tb-v2[data-screen="map"] .tb-map-screen').count(),1,'profile navigation returns to the actual floor map, not the battle screen');
   const chestBefore=await page.evaluate(()=>window.TowerboundRework.state.characters[0].dailyChest?.lastOpenedAt||0);
   assert.equal(await page.locator('[data-action="daily-chest"]').isEnabled(),true,'daily chest is available from the map quick actions');
   await page.locator('[data-action="daily-chest"]').click();
   const chestAfter=await page.evaluate(()=>window.TowerboundRework.state.characters[0].dailyChest?.lastOpenedAt||0);
  assert.ok(chestAfter>chestBefore,'daily chest stores its last-opened timestamp in the character save');
  assert.equal(await page.locator('[data-action="daily-chest"]').isDisabled(),true,'daily chest button enters cooldown after claim');
  assert.equal(await page.locator('#tbExtraBar').count(),0,'duplicate top navigation is removed');
  await page.locator('[data-action="bottom-map"]:visible').click();
  const loreLayout=await page.locator('.tb-chapter-card').evaluate(el=>({width:el.getBoundingClientRect().width,titleWidth:el.querySelector('h2')?.getBoundingClientRect().width,textWidth:el.querySelector('p')?.getBoundingClientRect().width,titleDisplay:getComputedStyle(el.querySelector('h2')).display}));
  assert.ok(loreLayout.width>280&&loreLayout.titleWidth>250&&loreLayout.textWidth>250,'chapter lore title and paragraph retain readable full width');
  assert.equal(loreLayout.titleDisplay,'block','chapter lore title is a block, not a compressed flex item');
  await page.locator('[data-action="bottom-profile"]:visible').click();
  await page.evaluate(()=>{const character=window.TowerboundRework.state.characters[0];character.level=Math.max(10,Number(character.level)||1);window.saveTowerboundRework();});
  await page.locator('[data-action="stats-close"]').click();
  await page.locator('[data-action="bottom-profile"]:visible').click();
  await page.locator('.tb-sheet-tabs [data-tab="stats"]').click();
  await page.locator('[data-branch="bleed"]').click();
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].branch),null,'clicking a specialization only previews it and does not apply it');
  assert.equal(await page.locator('[data-action="confirm-branch"]').innerText(),'ПОДТВЕРДИТЬ ВЫБОР','pending specialization exposes an explicit confirmation button');
  await page.locator('[data-action="confirm-branch"]').click();
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].branch),'bleed','specialization applies only after confirmation');
  assert.equal(await page.locator('[data-action="confirm-branch"]').count(),0,'confirmation button disappears after branch is selected');
  await page.evaluate(()=>{
   const c=window.TowerboundRework.state.characters[0];
   if(!c.bag.some(item=>item.id==='qa-weapon'))c.bag.push({id:'qa-weapon',name:'Эпический Боевой клинок',slot:'weapon',rarity:'Эпическая',stats:{attack:10,defense:2,health:10,crit:.05},refine:0,sockets:[],socketsAvailable:0});
   if(!c.bag.some(item=>item.id==='qa-chisel'))c.bag.push({id:'qa-chisel',type:'chisel'});
   if(!c.bag.some(item=>item.id==='qa-heal-small'))c.bag.push({id:'qa-heal-small',type:'healing_potion',healFraction:0.1,quantity:1});
   if(!c.bag.some(item=>item.id==='qa-xp-boost'))c.bag.push({id:'qa-xp-boost',type:'xp_10',itemId:'xp_10',quantity:1});
   if(!c.bag.some(item=>item.id==='qa-repair-kit'))c.bag.push({id:'qa-repair-kit',type:'repair',itemId:'repair_kit',quantity:1});
   // Auto-equip accepts only gear for the character's confirmed specialization.
   for(const item of c.bag)if(['qa-weapon','qa-salvage','qa-chest-best','qa-weapon-best'].includes(item.id)){item.branch=c.branch;if(item.id==='qa-weapon')item.type='equipment';}
   localStorage.setItem('tb-rpg-v2',JSON.stringify(window.TowerboundRework.state));
  });
  await page.locator('.tb-sheet-tabs [data-tab="bag"]').click();
  await page.waitForSelector('[data-action="equip-best"]');
  assert.ok(await page.locator('.tb-bag-item').filter({hasText:'Зелье исцеления'}).count()>0,'healing potions display their Russian name');
  assert.ok(await page.locator('.tb-bag-item').filter({hasText:'Материал для крафта'}).count()>0,'craft materials display their Russian name');
  assert.ok(await page.locator('.tb-bag-item').filter({hasText:'Малое зелье лечения'}).count()>0,'small healing potions use their strength-specific Russian name');
  assert.ok(await page.locator('.tb-bag-item').filter({hasText:'Настой знания'}).count()>0,'purchased XP boosts display their catalog name');
  assert.ok(await page.locator('.tb-bag-item').filter({hasText:'Набор полевого кузнеца'}).count()>0,'purchased utility items display their catalog name');
  await page.locator('[data-bag-filter="consumables"]').click();
  assert.ok(await page.locator('.tb-bag-item').filter({hasText:'Малое зелье лечения'}).count()>0,'type filter shows consumables');
  assert.equal(await page.locator('.tb-bag-item').filter({hasText:'Боевой клинок'}).count(),0,'type filter hides equipment');
  await page.locator('[data-bag-purpose="use"]').click();
  assert.ok(await page.locator('.tb-bag-item').filter({hasText:'Набор полевого кузнеца'}).count()>0,'purpose filter includes usable utility items');
  await page.locator('[data-bag-purpose="all"]').click();
  await page.locator('[data-bag-filter="equipment"]').click();
  assert.ok(await page.locator('.tb-bag-item').filter({hasText:'Боевой клинок'}).count()>0,'equipment type filter restores gear');
  await page.locator('[data-bag-rarity="эпическая"]').click();
  assert.ok(await page.locator('.tb-bag-item').filter({hasText:'Боевой клинок'}).count()>0,'rarity filter keeps matching equipment');
  await page.locator('[data-bag-purpose="salvage"]').click();
  assert.ok(await page.locator('.tb-bag-item').filter({hasText:'Боевой клинок'}).count()>0,'salvage purpose filter keeps eligible equipment');
  await page.locator('[data-bag-filter="all"]').click();
  await page.locator('[data-bag-rarity="all"]').click();
  await page.locator('[data-bag-purpose="all"]').click();
  const sortBefore=await page.locator('[data-bag-sort="cycle"]').innerText();
  await page.locator('[data-bag-sort="cycle"]').click();
  assert.notEqual(await page.locator('[data-bag-sort="cycle"]').innerText(),sortBefore,'inventory sort button cycles to the next supported sort mode');

  const bladeText=await page.locator('.tb-bag-item').filter({hasText:'Боевой клинок'}).innerText();
  assert.equal((bladeText.match(/Эпическая/g)||[]).length,1,'equipment rarity appears exactly once in the full item title');
  const matsBefore=await page.evaluate(()=>window.TowerboundRework.state.characters[0].bag.find(x=>x.type==="craft_material")?.quantity||0);
  await page.locator('[data-action="salvage-gray"]').click();
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].bag.some(x=>x.id==="qa-gray")),false,'bulk gray salvage removes common gear from the bag');
  assert.ok(await page.evaluate(before=>(window.TowerboundRework.state.characters[0].bag.find(x=>x.type==="craft_material")?.quantity||0)>before,matsBefore),'bulk gray salvage converts items to crafting materials');
  await page.locator('[data-action="equip-best"]').click();
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].gear[0]?.id),'qa-weapon-best','Equip Best selects the highest-stat weapon');
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].gear[1]?.id),'qa-chest-best','Equip Best selects the highest-stat chest item');
  await page.locator('[data-item-select="qa-weapon"]').click();
  await page.waitForSelector('.tb-item-detail-overlay [data-equip="qa-weapon"]');
  await page.locator('.tb-item-detail-overlay [data-equip="qa-weapon"]').click();
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].gear[0]?.id),'qa-weapon','manual equip still replaces the equipped weapon');
  await page.locator('.tb-item-detail-close').click();
  await page.locator('#tbRpg .tb-sheet-tabs [data-tab="talents"]').click();
  await page.locator('#tbRpg [data-tree-select="assassin.heart"]').click();
  await page.locator('#tbRpg .tb-tn-buy[data-tree-node="assassin.heart"]').click();
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].talentTree.ranks['assassin.heart']),1,'tier talent tree applies an available core talent point');
  await page.locator('[data-action="tree-close"]').click();
  await page.locator('#tbRpg .tb-sheet-tabs [data-tab="gear"]').click();
  const equipmentScreen=page.locator('.tb-equipment-screen');
  assert.equal(await equipmentScreen.count(),1,'gear opens the current paper-doll equipment screen');
  assert.equal(await equipmentScreen.locator('.tb-paper-slot').count(),9,'paper doll exposes all nine equipment positions');
  await page.locator('.tb-paper-slot[data-item-select="qa-weapon"]').click();
  assert.match(await page.locator('.tb-item-detail-overlay').innerText(),/Боевой клинок/,'tapping the worn paper-doll weapon opens its detail card');
  assert.match(await page.locator('.tb-item-detail-overlay').innerText(),/КРИТ \+5(?:\.0)?%/,'worn weapon detail formats critical chance as a percentage');
  await page.locator('[data-refine-item="qa-weapon"]').click();
  assert.match(await page.locator('.tb-item-detail-overlay').innerText(),/ЗАТОЧКА \+1/,'worn weapon detail refreshes after refinement consumes a refine stone');
  await page.locator('.tb-item-detail-close').click();
  await page.locator('#tbRpg .tb-sheet-tabs [data-tab="bag"]').click();
  await page.locator('[data-item-select="qa-salvage"]').click();
  await page.locator('.tb-item-detail-overlay [data-salvage="qa-salvage"]').click();
  await page.waitForFunction(()=>window.TowerboundRework.state.characters[0].bag.some(item=>item.type==='craft_material'&&item.quantity>=20));
  await page.locator('.tb-bag-item').filter({hasText:'Материал для крафта'}).locator('[data-item-select]').click();
  await page.locator('.tb-item-detail-overlay [data-craft-stone="1"]').click();
  assert.ok(await page.evaluate(()=>window.TowerboundRework.state.characters[0].bag.some(item=>item.type==='enhancement_stone')),"craft button consumes 20 materials and creates a specialization stone");
  await page.locator('.tb-item-detail-overlay [data-item-select=""]').click();
  assert.ok(await page.evaluate(()=>window.TowerboundRework.state.characters[0].bag.some(item=>item.type==='enhancement_stone'&&item.stoneType.branch_id==='bleed')),'20 materials craft a specialization stone');
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].stats.items_salvaged),2,'bulk and individual salvaging both increment achievement progress');
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].stats.materials_crafted),1,'crafted stone increments achievement progress');
  await page.locator('#tbRpg .tb-sheet-tabs [data-tab="gear"]').click();
  await page.locator('.tb-paper-slot[data-item-select="qa-weapon"]').click();
  await page.locator('[data-add-socket="qa-weapon"]').click();
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].gear[0].socketsAvailable),1,'chisel opens a socket on the equipped weapon');
  await page.locator('[data-stone-picker="qa-weapon"]').click();
  await page.locator('[data-stone-choice][data-stone-item="qa-weapon"]').first().click();
  assert.equal(await page.evaluate(()=>(window.TowerboundRework.state.characters[0].gear[0].installedGems?.length?window.TowerboundRework.state.characters[0].gear[0].installedGems:window.TowerboundRework.state.characters[0].gear[0].sockets).length),1,'stone is recorded in installedGems after picker confirmation');
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].bag.some(item=>item.type==='enhancement_stone')),false,'inserted stone is removed from the backpack');
  await page.locator('[data-extract-gem="qa-weapon"]').click();
  assert.equal(await page.evaluate(()=>(window.TowerboundRework.state.characters[0].gear[0].installedGems?.length?window.TowerboundRework.state.characters[0].gear[0].installedGems:window.TowerboundRework.state.characters[0].gear[0].sockets).length),0,'extraction clears the equipment socket');
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.characters[0].bag.some(item=>item.type==='enhancement_stone')),true,'extracted stone returns to the backpack');
  await page.locator('.tb-item-detail-close').click();
  await page.locator('#tbRpg .tb-sheet-tabs [data-tab="bag"]').click();
  const stoneId=await page.evaluate(()=>window.TowerboundRework.state.characters[0].bag.find(item=>item.type==='enhancement_stone')?.id);
  assert.ok(stoneId,'crafted/extracted specialization stone remains in backpack');
  await page.locator('[data-item-select="'+stoneId+'"]').click();
  await page.locator('.tb-item-detail-overlay [data-inspect-stone]').click();
  assert.match(await page.locator('.tb-toast').innerText(),/к атаке/,'stone description displays its actual stat bonuses');
  await page.locator('.tb-item-detail-overlay [data-item-select=""]').click();
  await page.locator('[data-action="bottom-map"]:visible').click();
  await page.locator('[data-action="bottom-shop"]:visible').click();
  await page.locator('[data-shop-currency="silver"]').click();
  assert.match(await page.locator('#tbRpg').innerText(),/Звёздный компас/i,'current silver-store product is visible');
  await page.locator('[data-shop-currency="diamond"]').click();
  assert.match(await page.locator('#tbRpg').innerText(),/Звезда судьбы/i,'current diamond-store pity item is visible');
  assert.match(await page.locator('#tbRpg').innerText(),/Алмазный резец/i,'current diamond-store socket item is visible');
  await page.locator('[data-shop-close]').click();
  await page.waitForTimeout(500);
  await page.evaluate(()=>document.querySelector('[data-action="bottom-account"]').click());
  await page.waitForSelector('.tb-account-settings');
  assert.equal(await page.locator('.tb-account-settings').count(),1,'account destination renders the current settings panel');
  assert.match(await page.locator('.tb-account-settings').innerText(),/НАСТРОЙКИ ИГРЫ/,'account settings panel has its current title');
  assert.equal(await page.locator('[data-setting="volume_master"]').count(),1,'master volume setting is available');
  const volumeControl=page.locator('[data-setting="volume_master"]');
  assert.equal(await volumeControl.getAttribute('min'),'0','master volume starts at zero');
  assert.equal(await volumeControl.getAttribute('max'),'5','master volume ends at five');
  assert.equal(await volumeControl.getAttribute('step'),'1','master volume uses six clear levels');
  await volumeControl.fill('2');
  await volumeControl.blur();
  await page.waitForFunction(()=>window.TowerboundRework.state.account.settings?.volume_master===0.4,{timeout:5000});
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.account.settings.volume_master),0.4,'master volume level 2/5 persists to the game save');
  await page.locator('[data-action="toggle-mute"]').click();
  await page.waitForFunction(()=>window.TowerboundRework.state.account.settings?.sound_enabled===false,{timeout:5000});
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.account.settings.sound_enabled),false,'Mute disables sound effects');
  assert.match(await page.locator('[data-action="toggle-mute"]').innerText(),/ЗВУК ВЫКЛ/,'Mute button reflects its disabled state');
  await page.locator('[data-action="toggle-mute"]').click();
  assert.equal(await page.evaluate(()=>window.TowerboundRework.state.account.settings.sound_enabled),true,'Mute button restores sound effects');
  assert.match(await page.locator('[data-action="toggle-mute"]').innerText(),/ЗВУК ВКЛ/,'Mute button reflects its enabled state');
  await page.evaluate(()=>{const engine=window.TowerboundRework,c=engine.state.characters[0];c.level=1;c.gear=[null,null,null,null,null,null];c.talents={};c.progress.highestEver=10;c.progress.currentStage=11;engine.setDifficulty(c.id,'easy');window.saveTowerboundRework();});
  await page.locator('[data-action="bottom-map"]:visible').click();
  await page.evaluate(()=>{
   const c=window.TowerboundRework.state.characters[0];
   c.level=50;
   c.progress.highestEver=10;
   c.skillLoadout=['assassin.base.1','assassin.base.2'];
   window.saveTowerboundRework();
  });
  assert.equal(await page.evaluate(()=>typeof window.TowerboundEndgame?.open),'function','endgame screens expose their navigation API');
  for(const size of [{width:390,height:844},{width:430,height:932}]){
   await page.setViewportSize(size);
   for(const tab of ['tower','pass','guild','endgame']){
    const openDebug=await page.evaluate(tab=>{
     window.TowerboundEndgame.open(tab);
     const root=document.querySelector('#socPanel'),win=root?.querySelector('.soc-window');
     const box=el=>{if(!el)return null;const r=el.getBoundingClientRect(),s=getComputedStyle(el);return{display:s.display,visibility:s.visibility,opacity:s.opacity,width:r.width,height:r.height,left:r.left,top:r.top};};
     return{tab,root:box(root),window:box(win),body:box(document.body),htmlWidth:document.documentElement.scrollWidth};
    },tab);
    console.log('SOCIAL ENDGAME MOBILE OPEN:',JSON.stringify(openDebug));
    await page.waitForSelector('#socPanel .soc-window',{state:'visible',timeout:3000});
    if(tab==='pass')assert.equal(await page.locator('#socPanel .soc-pass-milestone').count(),10,'Battle Pass renders all 10 five-level milestone rewards');
    if(tab==='tower'){
     const towerFloor=await page.locator('#socPanel .soc-tower-current b').innerText();
     const towerStatus=await page.locator('#socPanel .soc-tower-current small').innerText();
     assert.equal(towerFloor.trim(),'1','Tower screen starts at floor one');
     assert.match(towerStatus,/ТЕКУЩИЙ ЭТАЖ|СЛЕДУЮЩИЙ ЗАБЕГ/,'Tower screen identifies whether a run is active or ready to start');
    }
    if(tab==='guild'){
     await page.waitForSelector('#socPanel .tbg-shell',{state:'attached',timeout:3000});
     assert.ok(await page.locator('#socPanel .tbg-shell').count()>0,'Guild tab renders the current guild interface');
    }
    if(tab==='endgame')assert.equal(await page.locator('#socPanel .soc-endgame-hero').count(),1,'Endgame tab renders the current shared community hub');
    const bounds=await page.locator('#socPanel .soc-window').evaluate(el=>{
     const r=el.getBoundingClientRect(),close=el.querySelector('.soc-close').getBoundingClientRect();
     return{left:r.left,right:r.right,top:r.top,bottom:r.bottom,closeLeft:close.left,closeRight:close.right,closeTop:close.top,closeBottom:close.bottom,docWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,viewportHeight:innerHeight};
    });
    assert.ok(bounds.left>=0&&bounds.right<=size.width+1&&bounds.top>=0&&bounds.bottom<=size.height+1,'community '+tab+' window stays inside '+size.width+'x'+size.height);
    assert.ok(bounds.bottom<=size.height-7,'community '+tab+' window preserves the bottom safe-area gap on mobile');
    assert.ok(bounds.closeLeft>=0&&bounds.closeRight<=size.width+1&&bounds.closeTop>=0&&bounds.closeBottom<=size.height+1,'community '+tab+' close button stays visible on mobile');
    assert.ok(bounds.docWidth<=bounds.viewportWidth,'community '+tab+' does not introduce horizontal page overflow');
    await page.locator('#socPanel .soc-close').click();
    await page.waitForSelector('#socPanel',{state:'detached',timeout:3000});
   }
  }
  await page.evaluate(()=>{
    const engine=window.TowerboundRework,c=engine.state.characters[0];
    c.level=1;c.branch=null;c.gear=[null,null,null,null,null,null];c.progression={...(c.progression||{}),bonusHp:30};c.run.active=false;c.run.stage=null;c.run.mapEvents={};c.run.completedMapEvents=[];c.progress.currentStage=1;c.progress.highestEver=0;
    const base=(engine.balance.classes.classes[c.classId]?.base_skills||[]).find(skill=>Number(skill.unlock_level||1)<=c.level);
    c.activeSkills=base?[base.id]:[];c.skillLoadout=[...c.activeSkills];
    window.saveTowerboundRework();
   });
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-action="bottom-map"]:visible').click();
  await page.waitForSelector('#tbRpg .tb-v2[data-screen="map"] .tb-map-screen',{state:'visible',timeout:5000});
  await page.evaluate(()=>{
   const engine=window.TowerboundRework;
   const beginStage=engine.beginStage.bind(engine);
   engine.beginStage=(...args)=>{
    const plan=beginStage(...args);
    const character=engine.state.characters.find(item=>item.id===engine.state.activeCharacterId);
    if(Array.isArray(character?.run?.stage?.mobs))character.run.stage.mobs.splice(1);
    return plan;
   };
   const getEnemyStats=engine.getEnemyStats.bind(engine);
   engine.getEnemyStats=(...args)=>({...getEnemyStats(...args),hp:40});
  });
  assert.equal(await page.locator('.tb-map-node.selected[data-stage="1"]').count(),1,'stage 1 is preselected on the Tower screen');
  // This test covers combat startup, not random-event dialogs; clear events generated by map rendering.
  await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];c.run.mapEvents={};c.run.completedMapEvents=[];window.saveTowerboundRework();});
  assert.equal(await page.evaluate(()=>Object.keys(window.TowerboundRework?.state?.characters?.[0]?.run?.mapEvents||{}).length),0,'smoke fixture clears random events before starting combat');
  // Level-up dialogs from the fixture character are now visible (they used to sit hidden under the game root); dismiss them like a player.
  for(let i=0;i<6;i++){const dismiss=page.locator('.tb-polish-backdrop .tb-polish-card button');if(!(await dismiss.count()))break;await dismiss.first().click();await page.waitForTimeout(200);}
  await page.locator('[data-action="start"]').click();
  const starterDeckConfirmForSmoke=page.locator('[data-starter-deck-confirm]');
  await starterDeckConfirmForSmoke.waitFor({state:'visible',timeout:5000});
  await page.evaluate(()=>{
   const state=window.TowerboundRework.state;
   const character=state.characters.find(item=>item.id===state.activeCharacterId);
   if(!character)throw new Error('Active QA character missing before battle start');
   character.run.mapEvents={...(character.run.mapEvents||{}),1:null};
   window.saveTowerboundRework();
  });
  await starterDeckConfirmForSmoke.click();
  await page.waitForSelector('.tb-expedition-overlay',{timeout:5000});
  // Combat-start smoke coverage should not depend on a random safe-route event sequence.
  // Keep the generated graph and available-node routing intact, but make the first reachable
  // choice a battle so this fixture verifies the real node-selection -> combat transition.
  await page.evaluate(()=>{
   const c=window.TowerboundRework.state.characters[0],map=c.run.expeditionMap,api=window.TowerboundExpeditionMap;
   const first=api.availableNodes(map)[0];if(first){first.type="battle";first.label="Бой";}
   window.saveTowerboundRework();
  });
  for(let routeStep=0;routeStep<12&&!await page.locator('.new-battle-wrap').count();routeStep++){
   // A rest node intentionally opens a blocking choice modal; resolve it before selecting the next route node.
   const restOverlay=page.locator('.tb-rest-node-overlay');
   if(await restOverlay.count()){
    await restOverlay.locator('[data-node-rest-heal]').click();
    await page.waitForTimeout(80);
    continue;
   }
   const nextNode=page.locator('.tb-expedition-overlay .tb-expedition-node:not([disabled])').first();
   await nextNode.waitFor({state:'visible',timeout:5000});
   await nextNode.click();
   await page.waitForTimeout(200);
  }
  const battleStartDiagnostic=await page.evaluate(()=>{const c=window.TowerboundRework?.state?.characters?.[0];return{runActive:c?.run?.active,stage:c?.run?.stage?.stage,stageMobs:c?.run?.stage?.mobs?.length,mapEvents:c?.run?.mapEvents,completedMapEvents:c?.run?.completedMapEvents,overlays:[...document.querySelectorAll('.tb-starter-deck-overlay,.tb-map-event-overlay,.tb-expedition-overlay,.card-reward-overlay,.tb-turn-tutorial')].map(node=>node.className),battleWrap:!!document.querySelector('.new-battle-wrap'),text:document.querySelector('#tbRpg')?.innerText.slice(0,900)};});
  console.log('BATTLE START DIAGNOSTIC',JSON.stringify(battleStartDiagnostic));
  await page.waitForSelector('.new-battle-wrap',{timeout:5000});
  const cardArtwork=await page.evaluate(async()=>{
   const images=[...document.querySelectorAll('#cardHand .card-img-wrapper img.card-image')];
   await Promise.race([Promise.all(images.map(image=>new Promise(resolve=>{
    if(image.complete){resolve();return;}
    image.addEventListener('load',resolve,{once:true});
    image.addEventListener('error',resolve,{once:true});
   }))),new Promise(resolve=>setTimeout(resolve,5000))]);
   return images.map(image=>({src:image.currentSrc||image.src,width:image.naturalWidth,height:image.naturalHeight,objectFit:getComputedStyle(image).objectFit,display:getComputedStyle(image).display}));
  });
  assert.equal(cardArtwork.length,5,'five combat cards have individual artwork nodes');
  assert.ok(cardArtwork.every(image=>image.width>0&&image.height>0),'all five combat card illustrations load successfully: '+JSON.stringify(cardArtwork));
  assert.ok(cardArtwork.every(image=>image.objectFit==='contain'&&image.display!=='none'),'combat card illustrations are fully contained and visible: '+JSON.stringify(cardArtwork));
  // The QA fixture creates one deterministic enemy with enough HP to exercise multiple player/enemy turns before victory.
  const seededHp=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];c.run.playerHp=100000;window.saveTowerboundRework();return c.run.playerHp;});
  assert.equal(seededHp,100000,'smoke fixture retains the high-HP test seed');
  assert.equal(await page.locator('.v2-card').count(),5,'card battle starts with five cards in hand');
  assert.ok(await page.locator('.v2-card.attack').count()>0,'starter hand contains attack cards');
  assert.ok(await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return [...(c.deck||[]),...(c.hand||[]),...(c.discard||[])].some(card=>card.type==='defense');}),'starter deck contains defense cards even when the shuffled opening hand does not draw one');
  assert.equal(await page.locator('.new-enemy-item').count(),1,'deterministic smoke encounter contains one enemy');
  assert.equal(await page.locator('.new-turn-guidance').count(),0,'compact arena leaves the turn guidance banner out');
  assert.equal(await page.locator('#energyDisplay').count(),1,'V2 battle displays current energy');
  assert.equal(await page.locator('#cardHand').count(),1,'V2 battle displays the card hand');
  assert.equal(await page.locator('#endturn').count(),1,'V2 battle has one End Turn control');
  const firstLayout=await page.evaluate(()=>{
   const box=selector=>{const el=document.querySelector(selector),r=el?.getBoundingClientRect();return el&&r?{height:r.height,display:getComputedStyle(el).display,visibility:getComputedStyle(el).visibility}:null;};
   return{hand:box('#cardHand'),end:box('#endturn'),width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth};
  });
  assert.ok(firstLayout.hand&&firstLayout.hand.height>=120,'card hand is large enough for touch input');
  assert.ok(firstLayout.end&&firstLayout.end.height>=44&&firstLayout.end.visibility!=='hidden'&&firstLayout.end.display!=='none','End Turn is visible in the initial player turn');
  assert.ok(firstLayout.scrollWidth<=firstLayout.width,'V2 battle has no horizontal page overflow on 390px mobile');
  assert.equal(await page.locator('.tb-turn-tutorial').count(),0,'no full-screen tutorial blocks combat input');
  const enemy=page.locator('.new-enemy-item').first();
  const targetId=await enemy.getAttribute('data-target');
  const enemyHitTest=await enemy.evaluate(el=>{const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y),describe=node=>node?{tag:node.tagName,className:typeof node.className==='string'?node.className:'',id:node.id,rect:(()=>{const b=node.getBoundingClientRect();return{x:b.x,y:b.y,width:b.width,height:b.height};})(),style:(()=>{const c=getComputedStyle(node);return{pointerEvents:c.pointerEvents,position:c.position,zIndex:c.zIndex,visibility:c.visibility,display:c.display};})()}:null;return{ok:hit?.closest('.new-enemy-item')===el,enemy:describe(el),hit:describe(hit),stack:document.elementsFromPoint(x,y).slice(0,8).map(describe),middle:describe(el.closest('.new-battle-middle')),bottom:describe(el.closest('.new-battle-wrap')?.querySelector('.new-battle-bottom'))};});
  assert.ok(enemyHitTest.ok,'enemy card must be the topmost tap target: '+JSON.stringify(enemyHitTest));
  await enemy.click();
  assert.ok(await page.locator('.new-enemy-item[data-target="'+targetId+'"]').evaluate(el=>el.classList.contains('selected')),'a real tap selects the enemy target');
  const targetBefore=await page.locator('.new-enemy-item[data-target="'+targetId+'"]').evaluate(el=>({hp:el.querySelector('.new-enemy-hp-text')?.textContent||"",barrier:[...el.querySelectorAll('.new-enemy-status')].find(node=>node.textContent.includes("Барьер"))?.textContent||""}));
  await page.locator('.v2-card.attack:not([disabled])').first().click();
  await page.waitForFunction(({targetId,targetBefore})=>{const node=document.querySelector('.new-enemy-item[data-target="'+targetId+'"]');if(!node)return false;const hp=node.querySelector('.new-enemy-hp-text')?.textContent||"",barrier=[...node.querySelectorAll('.new-enemy-status')].find(item=>item.textContent.includes("Барьер"))?.textContent||"";return hp!==targetBefore.hp||barrier!==targetBefore.barrier;},{targetId,targetBefore},{timeout:5000});
  assert.match(await page.locator('#energyDisplay').innerText(),/2\/3/,'playing an attack card spends one energy');
  const hpBeforeEnemyPhase=await page.evaluate(()=>window.TowerboundRework.state.characters[0].run.playerHp);
  await page.locator('#endturn').click();
  await page.waitForFunction(()=>{const button=document.querySelector('#endturn'),energy=document.querySelector('#energyDisplay');return button&&!button.disabled&&energy?.textContent.includes('3/3')&&document.querySelectorAll('#cardHand .v2-card').length===5;},undefined,{timeout:15000});
  const hpAfterEnemyPhase=await page.evaluate(()=>window.TowerboundRework.state.characters[0].run.playerHp);
  assert.ok(hpAfterEnemyPhase<hpBeforeEnemyPhase,'enemy performs its attack during the handoff before the next player turn');
  let defenseReady=false,defenseCost=0;
  for(let attempt=0;attempt<4&&!defenseReady;attempt++){
   const defenseCards=page.locator('.v2-card.defense:not([disabled])');
   const defenseIndex=await defenseCards.evaluateAll(cards=>cards.findIndex(card=>{const value=Number(card.querySelector('.card-cost')?.textContent?.trim());return Number.isFinite(value)&&value>0;}));
   defenseReady=defenseIndex>=0;
   if(defenseReady){const defenseCard=defenseCards.nth(defenseIndex);defenseCost=Number(await defenseCard.locator('.card-cost').innerText());await defenseCard.click();const expectedEnergy=(3-defenseCost)+'/3';await page.waitForFunction(expected=>document.querySelector('#energyDisplay')?.textContent.includes(expected),expectedEnergy,{timeout:3000});break;}
   await page.locator('#endturn').click();
   await page.waitForFunction(()=>{const button=document.querySelector('#endturn'),energy=document.querySelector('#energyDisplay');return button&&!button.disabled&&energy?.textContent.includes('3/3')&&document.querySelectorAll('#cardHand .v2-card').length===5;},undefined,{timeout:15000});
  }
  assert.ok(defenseReady,'a positive-cost defense card appears after cycling the shuffled deck');
  assert.match(await page.locator('#energyDisplay').innerText(),new RegExp((3-defenseCost)+'\\/3'),'playing a defense card spends its displayed energy cost');
  const cardBlockAfterDefense=await page.evaluate(()=>window.TowerboundRework.state.characters[0].run.stage.uiBattleSnapshot?.cardState?.cardBlock||0);
  assert.ok(cardBlockAfterDefense>0,'playing a defense card creates a saved block value');
  await page.locator('#endturn').click();
  await page.waitForFunction(()=>{const button=document.querySelector('#endturn'),energy=document.querySelector('#energyDisplay');return button&&!button.disabled&&energy?.textContent.includes('3/3')&&document.querySelectorAll('#cardHand .v2-card').length===5;},undefined,{timeout:15000});
  assert.equal(await page.locator('.v2-card').count(),5,'next player turn draws a fresh five-card hand');
  const completedRounds=await page.evaluate(()=>window.TowerboundRework.state.characters[0].run.stage.uiBattleSnapshot?.round||0);
  assert.ok(completedRounds>=3,'multiple complete enemy/player round handoffs advance the battle round counter');
  const endAfter=await page.locator('#endturn').evaluate(el=>({display:getComputedStyle(el).display,visibility:getComputedStyle(el).visibility,height:el.getBoundingClientRect().height}));
  assert.ok(endAfter.display!=='none'&&endAfter.visibility!=='hidden'&&endAfter.height>=44,'End Turn remains visible after enemy phase');
  await page.setViewportSize({width:430,height:932});
  const wide=await page.evaluate(()=>({width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,end:document.querySelector('#endturn')?.getBoundingClientRect().toJSON()}));
  assert.ok(wide.scrollWidth<=wide.width,'V2 battle has no horizontal overflow on 430px mobile');
  assert.ok(wide.end&&wide.end.height>=44,'End Turn remains reachable on 430px mobile');
  await page.setViewportSize({width:390,height:844});
  let won=false;
  for(let turn=0;turn<40&&!won;turn++){
   for(let plays=0;plays<3&&!won;plays++){
    if(!(await page.locator('.v2-card.attack:not([disabled])').count()))break;
    const currentEnemy=page.locator('.new-enemy-item[data-target="'+targetId+'"]');
    const currentHp=await currentEnemy.locator('.new-enemy-hp-text').innerText().catch(()=>null);
    const currentStatuses=await currentEnemy.locator('.new-enemy-statuses').innerText().catch(()=>null);
    const played=await page.evaluate(()=>{const card=document.querySelector('.v2-card.attack:not([disabled])');if(!card)return false;card.click();return true;});
    if(!played)break;
    await page.waitForFunction(({targetId,currentHp,currentStatuses})=>{const battle=document.querySelector('.new-battle-wrap'),enemy=document.querySelector('.new-enemy-item[data-target="'+targetId+'"]'),hp=enemy?.querySelector('.new-enemy-hp-text')?.textContent,statuses=enemy?.querySelector('.new-enemy-statuses')?.textContent;return !battle||!enemy||hp!==currentHp||statuses!==currentStatuses;},{targetId,currentHp,currentStatuses},{timeout:6000});
    won=!(await page.locator('.new-battle-wrap').count());
   }
   if(!won){
    const endTurn=page.locator('#endturn');
    if(!(await endTurn.count())){
     await page.waitForFunction(()=>!document.querySelector('.new-battle-wrap'),undefined,{timeout:6000});
     won=(await page.locator('.tb-expedition-overlay').count())>0;
     if(!won)break;
    }else{
     const ended=await page.waitForFunction(()=>{
      const battle=document.querySelector('.new-battle-wrap');
      // Winning the encounter removes the battle and opens the expedition route map.
      // Treat that terminal state as success instead of timing out while waiting for a button
      // that is correctly removed together with the completed battle UI.
      if(!battle)return !!document.querySelector('.tb-expedition-overlay')||!!document.querySelector('.tb-victory-overlay');
      const button=document.querySelector('#endturn');
      if(!button||button.disabled)return false;
      button.click();
      return true;
     },undefined,{timeout:15000}).then(()=>true).catch(async()=>{
      const diagnostic=await page.evaluate(()=>{
       const button=document.querySelector('#endturn'),snapshot=window.TowerboundReworkUI?.inspect?.(),character=window.TowerboundRework?.state?.characters?.[0];
       return{button:button?{disabled:button.disabled,html:button.outerHTML}:null,battle:snapshot?.battle||null,screen:snapshot?.screen||null,routeVisible:!!document.querySelector('.tb-expedition-overlay'),playerHp:character?.run?.playerHp};
      });
      process.stderr.write('END TURN DISABLED DIAGNOSTIC '+JSON.stringify(diagnostic)+'\\n');
      return false;
     });
     assert.ok(ended,'End Turn remains attached and enabled when the player commits the action or the encounter returns to the route map');
     await page.waitForFunction(()=>{
      const battle=document.querySelector('.new-battle-wrap');
      if(!battle)return !!document.querySelector('.tb-expedition-overlay')||!!document.querySelector('.tb-victory-overlay')||Number(window.TowerboundRework?.state?.characters?.[0]?.run?.playerHp)<=0;
      const button=document.querySelector('#endturn');
      return !!button&&!button.disabled;
     },undefined,{timeout:15000});
     await page.waitForFunction(()=>!!document.querySelector('[data-victory-continue]')||(!document.querySelector('.new-battle-wrap')&&!!document.querySelector('.tb-expedition-overlay')),undefined,{timeout:8000}).catch(()=>{});
     if(!(await page.locator('.new-battle-wrap').count())){
      // The victory screen can appear a moment after the last hit; wait for it, dismiss it,
      // then wait for the route map it leads to before judging the outcome.
      await page.waitForFunction(()=>!!document.querySelector('.tb-expedition-overlay')||!!document.querySelector('[data-victory-continue]'),undefined,{timeout:8000}).catch(()=>{});
      if(await page.locator('[data-victory-continue]').count()){await page.evaluate(()=>document.querySelector('[data-victory-continue]').click());}
      await page.waitForFunction(()=>!!document.querySelector('.tb-expedition-overlay'),undefined,{timeout:8000}).catch(()=>{});
     }
     won=!(await page.locator('.new-battle-wrap').count())&&(await page.locator('.tb-expedition-overlay').count())>0;
     if(!won&&!(await page.locator('.new-battle-wrap').count()))break;
    }
   }
  }
  if(!won){
   const victoryDiagnostic=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0],stage=c?.run?.stage,snapshot=stage?.uiBattleSnapshot;return{battle:!!document.querySelector('.new-battle-wrap'),stage:stage?.stage,playerHp:c?.run?.playerHp,killedIndices:stage?.killedIndices,mobs:stage?.mobs?.map(mob=>({index:mob.index,role:mob.role,hp:mob.hp,alive:mob.alive,dead:mob.dead})),snapshotEnemies:snapshot?.enemies?.map(enemy=>({index:enemy.index,hp:enemy.hp,alive:enemy.alive,dead:enemy.dead,shield:enemy.shield})),round:snapshot?.round,actor:snapshot?.actor,energy:document.querySelector('#energyDisplay')?.textContent,hand:document.querySelectorAll('#cardHand .v2-card').length,combatLog:document.querySelector('.new-log-row')?.innerText?.slice(-500)};});
   process.stderr.write('VICTORY DIAGNOSTIC '+JSON.stringify(victoryDiagnostic)+'\\n');
  }
  assert.ok(won,'the player can defeat the final enemy and complete the stage');
  assert.equal(await page.locator('.new-battle-wrap').count(),0,'winning the fight exits the battle screen');
  // Victory and level-up dialogs must be dismissed by the player before the route map appears (the level-up one used to be hidden under the game root).
  for(let i=0;i<8;i++){const cont=page.locator('.tb-victory-continue:visible,[data-victory-continue]:visible');const lev=page.locator('.tb-polish-backdrop .tb-polish-card button');if(await cont.count()){await cont.first().click();}else if(await lev.count()){await lev.first().click();}else break;await page.waitForTimeout(300);}
  await page.waitForSelector('.tb-expedition-overlay',{state:'visible',timeout:8000}).catch(()=>{});
  assert.ok(await page.locator('.tb-expedition-overlay').isVisible(),'winning an expedition encounter returns to the full-screen route map');
  const routeAfterVictory=await page.evaluate(()=>{
   const c=window.TowerboundRework.state.characters[0],map=c?.run?.expeditionMap,node=map&&window.TowerboundExpeditionMap.getNode(map,map.currentNodeId);
   return{currentStage:c?.progress?.currentStage,runActive:!!c?.run?.active,nodeStatus:node?.status,available:map?window.TowerboundExpeditionMap.availableNodes(map).length:0};
  });
  assert.equal(routeAfterVictory.nodeStatus,'cleared','the completed battle node is marked cleared');
  assert.ok(routeAfterVictory.available>0,'the next expedition route choices are unlocked');
  const rewardDeckSize=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return(c.deck||[]).length;});
  const pendingCardReward=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return Array.isArray(c.pendingCardReward)&&c.pendingCardReward.length>0;});
  if(pendingCardReward){
   await page.waitForSelector('.card-reward-overlay',{timeout:5000});
   assert.ok(await page.locator('[data-card-reward-pick]').count()>0,'an eligible victory offers at least one card reward');
   await page.locator('[data-card-reward-pick]').first().click();
   await page.waitForSelector('.card-reward-overlay',{state:'detached',timeout:3000});
  }
  const afterReward=await page.evaluate(()=>{const c=window.TowerboundRework.state.characters[0];return{deck:(c.deck||[]).length,currentStage:c.progress.currentStage,runActive:c.run.active};});
  assert.equal(afterReward.deck,rewardDeckSize+(pendingCardReward?1:0),'eligible card rewards are added to the deck when selected');
  assert.equal(afterReward.currentStage,1,'clearing an individual expedition encounter does not prematurely advance the tower floor');
  assert.equal(afterReward.runActive,true,'victory preserves the active run');
  assert.deepEqual(errors,[],'browser runtime must not throw uncaught errors');
  console.log('V2 RPG smoke passed: character creation, tower stage one, non-blocking guidance, enemy targeting, attack and defense cards, energy, enemy turn handoff, mobile layout, complete victory, reward selection and stage progression.');
}finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1);});

// Auth gate regression: inline overlay visibility is required even when app styles are overridden.
