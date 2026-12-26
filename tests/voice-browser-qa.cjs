const {chromium,webkit}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.cwd();
const html=`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><button id="s">Select</button><button id="b">Battle</button><button id="v">Victory</button><button id="m">Merchant</button>
<script src="/character-voice-manifest.js"></script><script src="/aaa-character-voice.js"></script>
<script>
var hero={id:"tester",classId:"assassin",gender:"male",run:{playerHp:100},progress:{}}, battle,ctx,player,report={starts:[],requests:[],errors:[]};
addEventListener("unhandledrejection",e=>report.errors.push(String(e.reason)));
function boot(){
 if(ctx)return;ctx=new (AudioContext||webkitAudioContext)();
 const create=ctx.createBufferSource.bind(ctx);
 ctx.createBufferSource=()=>{const source=create(),start=source.start.bind(source);source.start=(...args)=>{report.starts.push({duration:source.buffer.duration,time:ctx.currentTime,state:ctx.state});return start(...args)};return source};
 player=TowerboundCharacterVoice.configure({context:()=>ctx,prefs:()=>({sound_enabled:true,volume_master:.5,volume_effects:.8}),activeHero:()=>hero,authState:()=>true});
}
document.getElementById("s").onclick=e=>{boot();ctx.resume();report.selection=player.heroSelection(hero,{event:e,session:"roster",scope:()=>true})};
document.getElementById("b").onclick=e=>{player.gesture(e);player.cancel();battle={characterId:hero.id,stage:1,round:1,enemies:[{alive:true,hp:3}]};report.battle=player.battleStarted(hero,battle,{scope:()=>true})};
document.getElementById("v").onclick=e=>{player.gesture(e);battle.enemies[0].alive=false;battle.enemies[0].hp=0;report.victory=player.heroResult(hero,battle,{outcome:"victory",scope:()=>true})};
document.getElementById("m").onclick=e=>{player.gesture(e);player.cancel();report.merchant=player.npcEntered(hero,"merchant",1,()=>true)};
</script>`;
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://127.0.0.1').pathname;if(pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end(html);return;}const f=path.resolve(root,'.'+pathname);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':f.endsWith('.mp3')?'audio/mpeg':'text/javascript'});fs.createReadStream(f).pipe(res);});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;for(const [name,browserType] of [['Chromium',chromium],['WebKit',webkit]]){const browser=await browserType.launch({headless:true});try{const page=await browser.newPage({viewport:{width:440,height:956},hasTouch:true,isMobile:name==='WebKit'});let files=[];page.on('response',r=>{if(r.url().includes('.mp3'))files.push({url:r.url(),status:r.status()})});await page.goto(url);for(const [i,id] of ['s','b','v','m'].entries()){await page.locator('#'+id).tap();await page.waitForFunction(n=>window.report.starts.length>=n,i+1,{timeout:15000});}const report=await page.evaluate(()=>window.report);console.log(name,JSON.stringify({report,files}));assert.equal(report.starts.length,4);assert(report.starts.every(x=>x.duration>0&&x.state==='running'));assert.equal(files.length,4);assert(files.every(x=>x.status===200));assert.equal(report.errors.length,0);}finally{await browser.close()}}})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>server.close());
