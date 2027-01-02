'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{webkit}=require('playwright');
const root=process.cwd(),out=path.join(root,'artifacts/repeat2-art');fs.mkdirSync(out,{recursive:true});
const cardMap=JSON.parse(fs.readFileSync('tests/repeat2-art-card-paths.json'));
const tracked=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
const groups={
 cards:Object.values(cardMap),
 equipment:tracked.filter(p=>/^assets\/equipment-art\/.+\.png$/.test(p)),
 hero:tracked.filter(p=>/^assets\/characters\/(?:base|female|rear|specializations|heroes)\/.+\.(?:png|webp)$/.test(p)),
 enemies:tracked.filter(p=>/^assets\/characters\/(?:enemies|bosses)\/.+\.(?:png|webp)$/.test(p)),
 familiar:tracked.filter(p=>/^assets\/familiars\/ages\/.+\.webp$/.test(p)),
 home:tracked.filter(p=>/^assets\/hearth\/.+\.(?:webp|png)$/.test(p)),
 svg:tracked.filter(p=>/^(?:assets\/|art\/assets\/).+\.svg$/.test(p)),
 icons:tracked.filter(p=>/^(?:assets\/(?:icons|item-art|relics|atlases)\/|art\/assets\/status-).+\.(?:png|webp|jpe?g)$/.test(p))
};
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.jpeg':'image/jpeg','.jpg':'image/jpeg','.woff2':'font/woff2'};
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-art-cycle2-qa"}},queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{rpc:async()=>({data:null,error:null}),auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},functions:{invoke:async()=>({data:null,error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const server=http.createServer((req,res)=>{let u=new URL(req.url,'http://localhost').pathname;if(u==='/art-qa')return res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><meta charset="utf-8"><title>WebKit art decode</title>');const f=path.resolve(root,'.'+decodeURIComponent(u==='/'?'/index.html':u));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();if(f.endsWith('/towerbound-cloud.js'))return res.writeHead(200,{'Content-Type':'application/javascript'}).end(cloud);fs.readFile(f,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'}).end(b));});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port,browser=await webkit.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});await page.goto(url+'/art-qa');let all=[];
 for(const [name,paths] of Object.entries(groups)){
   let rows=[];for(let i=0;i<paths.length;i+=40){const result=await page.evaluate(async ps=>Promise.all(ps.map(async p=>{let i=new Image();i.src='/'+p.split('/').map(encodeURIComponent).join('/');try{await Promise.race([i.decode(),new Promise((_,j)=>setTimeout(()=>j(Error('decode timeout')),8000))]);if(!(i.naturalWidth&&i.naturalHeight))throw Error('empty natural size');const c=document.createElement('canvas');c.width=32;c.height=32;const ctx=c.getContext('2d');ctx.drawImage(i,0,0,32,32);const pixels=ctx.getImageData(0,0,32,32).data;let nonzero=0;for(let j=3;j<pixels.length;j+=4)if(pixels[j]>16)nonzero++;return {path:p,w:i.naturalWidth,h:i.naturalHeight,nonzero};}catch(e){return{path:p,error:String(e)}}})),paths.slice(i,i+40));rows.push(...result);}
   let failures=rows.filter(x=>x.error||!x.nonzero);console.log('WEBKIT_ART_GROUP',JSON.stringify({name,count:rows.length,failed:failures,dimensions:rows.slice(0,3)}));all.push(...rows.map(x=>({...x,group:name})));if(name==='equipment')assert(rows.every(x=>x.w===80&&x.h===80),'actual WebKit equipment image dimensions');
 }
 fs.writeFileSync(path.join(out,'webkit-decoded.json'),JSON.stringify(all));await page.close();
 // report all anomalies after collecting every group rather than fail early
 assert(!all.some(x=>x.error||!x.nonzero),'WebKit browser decode/canvas failed');
}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exit(1)});
