const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(process.env.ROOM_ART_MODULE||path.join(__dirname,'..','hearth-room-art.js'),'utf8');
function env(){
 let now=0,id=0;const images=[],timers=new Map();
 class Img{set src(v){this.path=v;images.push(this)}decode(){return this.badDecode?Promise.reject(Error('decode')):Promise.resolve()}}
 const c={Image:Img,performance:{now:()=>now},setTimeout(fn,ms){timers.set(++id,{fn,at:now+ms});return id;},clearTimeout(i){timers.delete(i)}};
 vm.runInNewContext(src,c);const api=c.TBHearthRoomArt;
 const jump=ms=>{now+=ms;for(const [id,t] of [...timers])if(t.at<=now){timers.delete(id);t.fn();}};
 const fail=()=>images.at(-1).onerror?.();const success=(size=true,decode=true)=>{const img=images.at(-1),entry=api.get(1,0);img.naturalWidth=entry.width+(size?0:1);img.naturalHeight=entry.height;img.badDecode=!decode;img.onload?.();};
 return{api,images,timers,jump,fail,success};
}
test('failure releases pending, default render never retries, explicit later entry recovers; request dedup',async()=>{
 const e=env(),a=e.api;const first=a.ensure(1,0);assert.equal(a.ensure(1,0,{retry:true}),first);e.fail();assert.equal(await first,null);
 assert.equal(a.ready(1,0),null);assert.equal(await a.ensure(1,0,{retry:true}),null);assert.equal(e.images.length,1);
 e.jump(15000);assert.equal(await a.ensure(1,0),null);assert.equal(e.images.length,1);
 const second=a.ensure(1,0,{retry:true});assert.equal(a.ensure(1,0,{retry:true}),second);assert.equal(e.images.length,2);
 e.success();assert.equal(await second,a.get(1,0));assert.equal(a.ready(1,0),a.get(1,0));assert.equal(await a.ensure(1,0),a.get(1,0));assert.equal(e.images.length,2);assert.equal(e.timers.size,0);
});
test('timeout, incorrect natural size, decode rejection never activate geometry; explicit requests capped at three',async()=>{
 const e=env(),a=e.api;const first=a.ensure(1,0);e.jump(20000);assert.equal(await first,null);assert.equal(a.ready(1,0),null);assert.equal(e.images[0].onload,null);
 e.jump(15000);const second=a.ensure(1,0,{retry:true});e.success(false);assert.equal(await second,null);assert.equal(a.ready(1,0),null);
 e.jump(15000);const third=a.ensure(1,0,{retry:true});e.success(true,false);assert.equal(await third,null);assert.equal(a.ready(1,0),null);
 e.jump(999999);assert.equal(await a.ensure(1,0,{retry:true}),null);assert.equal(e.images.length,3);assert.equal(e.timers.size,0);
 // Unrelated room has its own budget and unaffected fallback mapping.
 const other=a.ensure(1,1);assert.equal(e.images.length,4);e.fail();assert.equal(await other,null);assert.equal(JSON.stringify(a.display(null,24,65)),JSON.stringify([24,65]));
});
