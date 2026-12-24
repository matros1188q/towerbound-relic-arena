'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test');
const local=path.join(__dirname,'visual210-lira-polish.js'),root=process.env.TB_ROOT||path.resolve(__dirname,'..');
const modulePath=fs.existsSync(local)?local:path.join(root,'visual210-lira-polish.js');
const gameRoot=fs.existsSync(path.join(root,'lira-companion.js'))?root:path.join(process.cwd(),'visual210/phase2-base');
const source=fs.readFileSync(modulePath,'utf8'),story=fs.readFileSync(path.join(gameRoot,'lira-companion.js'),'utf8');
function fake(){
 class Node {
  constructor(tag,cls=''){this.tag=tag;this.className=cls;this.dataset={};this.children=[];this.parentNode=null;this.isConnected=true}
  matches(s){return s==='.'+this.className}setAttribute(k,v){this[k]=v}
  querySelector(s){const cls=s.replace(':scope > ','').slice(1);return this.children.find(n=>n.className===cls)||this.children.map(n=>n.querySelector(s)).find(Boolean)||null;}
  appendChild(n){n.parentNode=this;this.children.push(n)}insertBefore(n,b){n.parentNode=this;this.children.splice(this.children.indexOf(b),0,n)}
  remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(n=>n!==this);this.parentNode=null;}}
 }
 const win={document:{createElement:t=>new Node(t)}};vm.runInNewContext(source,{window:win});
 const overlay=new Node('section','tb-lira-pop'),panel=new Node('div','tb-lira-panel'),stream=new Node('div','tb-lira-conversation');overlay.appendChild(panel);panel.appendChild(stream);
 return{api:win.TowerboundVisual210Lira,overlay,panel,stream};
}
test('all four actual ending IDs, only on ending event, have separate illustrations',()=>{
 const {api,overlay,panel}=fake();
 for(const suffix of ['rewrite','together','free','guardian']){
  const id='lira_ending_'+suffix;assert.match(story,new RegExp("id:'"+id+"',event:'ending'"));assert.equal(api.pick(id,'story','smirk').ending,null);
  assert.equal(api.decorate(overlay,id,'ending','flirt'),true);assert.equal(overlay.dataset.v210LiraEnding,'ending-'+suffix);
  const art=panel.querySelector('.v210-lira-illustration');assert.equal(art.children[0].src,'./assets/ui/visual210/lira/ending-'+suffix+'.webp');assert.equal(panel.children.filter(e=>e.className==='v210-lira-illustration').length,1);
 }
 assert.equal(api.decorate(overlay,'welcome','welcome','smirk'),true);assert.equal(overlay.dataset.v210LiraEnding,undefined);assert.equal(panel.querySelector('.v210-lira-illustration'),null);
});
test('actual key scene and emotion metadata only; no fabricated art for unknown/malicious ids, no story writes',()=>{
 const {api,overlay,panel,stream}=fake();assert.equal(api.decorate(overlay,'lira_chapter_030','story','annoyed'),true);assert.equal(overlay.dataset.v210LiraScene,'red-thread');assert.equal(overlay.dataset.v210Mood,'annoyed');
 assert.equal(panel.children.at(-1),stream);assert.equal(api.decorate(overlay,'__proto__','ending','bad'),true);assert.equal(overlay.dataset.v210Mood,'smirk');assert.equal(overlay.dataset.v210LiraScene,undefined);assert.equal(panel.querySelector('.v210-lira-illustration'),null);
 assert.doesNotMatch(source,/localStorage|sessionStorage|setTimeout\(|MutationObserver|createElement\('canvas'|TowerboundRework\./);
});
test('hook invokes presentation only, original story and option mechanics preserved',()=>{
 assert.match(story,/const FINALE_PATHS=Object\.freeze/);assert.match(story,/if\(option\.ending&&!data\.ending\)\{data\.ending=option\.ending/);
 const candidate=path.join(__dirname,'lira-companion.js');if(fs.existsSync(candidate)){
  const next=fs.readFileSync(candidate,'utf8');assert.equal(next.replace("try{window.TowerboundVisual210Lira?.decorate(overlay,line.id,line.event,line.mood)}catch(_){}",''),story);
 } else if(modulePath!==local)assert.match(story,/TowerboundVisual210Lira\?\.decorate\(overlay,line\.id,line\.event,line\.mood\)/);
});
test('legacy artwork stays available for cached clients, four portrait paths remain native',()=>{
 const assets=fs.existsSync(path.join(__dirname,'assets/ui/visual210/lira'))?path.join(__dirname,'assets/ui/visual210/lira'):path.join(root,'assets/ui/visual210/lira');
 const names=fs.readdirSync(assets).filter(n=>n.endsWith('.svg'));assert.equal(names.length,14);
 for(const n of names){const svg=fs.readFileSync(path.join(assets,n),'utf8');assert.match(svg,/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);assert.ok(Buffer.byteLength(svg)<16000,n);assert.doesNotMatch(svg,/<script|<image|https?:\/\/(?!www\.w3\.org)/i);}
 for(const m of ['smirk','laugh','annoyed','flirt']){assert.ok(names.includes('hair-'+m+'.svg'));assert.match(story,new RegExp('/assets/lira/'+m+'\\.jpg'));}
});
test('each story scene and ending loads a distinct WebP illustration',()=>{
 const images=new Set();
 for(const id of ['030','040','050','150','175','250'].map(n=>'lira_chapter_'+n).concat(['rewrite','together','free','guardian'].map(n=>'lira_ending_'+n))){
  const {api,overlay,panel}=fake();
  api.decorate(overlay,id,id.includes('ending')?'ending':'story','smirk');
  const src=panel.querySelector('.v210-lira-illustration').children[0].src;
  assert.match(src,/\.webp$/);
  const bytes=fs.readFileSync(path.join(root,src));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  images.add(bytes.toString('base64'));
 }
 assert.equal(images.size,10);
});
