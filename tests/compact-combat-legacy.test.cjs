'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const base=process.env.TB_ROOT||process.argv.find(x=>x.startsWith('--root='))?.slice(7)||process.cwd();
const source=fs.readFileSync(path.join(base,'combat-animations.js'),'utf8');
const ui=fs.readFileSync(path.join(base,'rpg-rework-ui.js'),'utf8');
const iOS='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Version/18.6 Mobile/15E148 Safari/604.1';
const chromium='Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36';
function host(ua){
 let now=0,i=0,peak=0,timers=new Map(),animations=[],docEvents={},mediaEvents={},events=[];
 function node(tag){
  const cls=new Set();
  return {tag,children:[],style:{setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}},dataset:{},className:'',isConnected:true,
    classList:{add(c){cls.add(c)},remove(c){cls.delete(c)},contains(c){return cls.has(c)}},setAttribute(){},appendChild(n){n.parent=this;n.isConnected=true;this.children.push(n);if(this.id==='tbAnimLayer')peak=Math.max(peak,this.children.length);return n},remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);this.isConnected=false},querySelectorAll(){return []},dispatchEvent(e){events.push(e)},animate(frames,opts){const a={frames,opts,node:this,cancelled:false,cancel(){this.cancelled=true;this.oncancel?.()}};animations.push(a);return a}};
 }
 const body=node('body'),head=node('head'),media={matches:false,addEventListener(k,cb){(mediaEvents[k]||=[]).push(cb)}},doc={readyState:'complete',hidden:false,body,head,createElement:node,addEventListener(k,cb){docEvents[k]=cb}};
 const root={document:doc,navigator:{userAgent:ua},innerWidth:440,matchMedia:()=>media};
 const setTimeout=(cb,ms=0)=>{const id=++i;timers.set(id,{cb,at:now+ms});return id},clearTimeout=id=>timers.delete(id);
 const ctx={window:root,document:doc,setTimeout,clearTimeout,CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail}},console};
 // Freeze input records and expose no engine/state API; exercise original public API unchanged.
 vm.runInNewContext(source,ctx,{filename:'combat-animations.js'});
 const rect=Object.freeze({left:20,top:70,width:100,height:90}),target=Object.freeze({left:200,top:80,width:90,height:110});
 const layer=body.children.find(n=>n.id==='tbAnimLayer');
 function advance(ms){const end=now+ms;for(let j=0;j<10000;j++){const due=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;timers.delete(due[0]);now=due[1].at;due[1].cb()}now=end}
 return {a:root.TowerboundAnim,rect,target,layer,timers,animations,events,node,advance,get peak(){return peak},reduce(){media.matches=true;mediaEvents.change.forEach(cb=>cb())},hide(){doc.hidden=true;docEvents.visibilitychange()}};
}
test('compact legacy burst caps actual spawned nodes and long duration without removing impact/heal display',()=>{
 const h=host(iOS);h.a.healFx(h.rect,false);
 assert.equal(h.layer.children.length,2);
 assert.equal(h.animations.length,2);
 for(const a of h.animations)assert.equal(a.opts.duration,450);
 h.a.impact(h.target,'fire',true,false,'dragonkin');
 assert.ok(h.layer.children.length>0);assert.ok(h.peak<=4);
 for(const n of h.layer.children){assert.equal(n.style.willChange,'auto');assert.equal(n.style.filter,'none');assert.equal(n.style.boxShadow,'none')}
 assert.ok(h.animations.some(a=>a.cancelled),'oldest live animation cancels at cap');
 h.advance(651);assert.equal(h.layer.children.length,0);assert.equal(h.timers.size,0);
});
test('compact ranged callbacks are capped and never regenerate after accepted end phase',()=>{
 const h=host(iOS);
 for(let i=0;i<20;i++)h.a.hitFx(h.target,h.rect,{style:'fire',type:'fire'},false,false);
 assert.ok(h.layer.children.length>0);assert.ok(h.peak<=4);
 assert.ok(h.timers.size<=8,'4 live disposal timers plus up to 4 delayed launches');
 const before=h.animations.length;
 h.a.endPlayerPhase();assert.equal(h.layer.children.length,0);assert.equal(h.timers.size,0);
 h.advance(2000);assert.equal(h.animations.length,before);assert.equal(h.layer.children.length,0);
 // Enemy's later true hit can still render.
 h.a.blockFx(h.target,false);assert.equal(h.layer.children.length,1);
 h.reduce();assert.equal(h.layer.children.length,0);assert.equal(h.timers.size,0);
 h.a.hitFx(h.target,h.rect,{style:'fire',type:'fire'},true,false);assert.equal(h.layer.children.length,0);
});
test('compact hidden document clears active and delayed overlay work',()=>{
 const h=host(iOS);h.a.hitFx(h.target,h.rect,{style:'fire',type:'fire'},false,false);h.hide();
 assert.equal(h.layer.children.length,0);assert.equal(h.timers.size,0);h.advance(2000);assert.equal(h.layer.children.length,0);
});
test('Chromium retains existing uncapped-per-burst 8-particle heal, duration and end-turn behavior',()=>{
 const h=host(chromium);h.a.healFx(h.rect,false);assert.equal(h.layer.children.length,8);assert.equal(h.animations[0].opts.duration,700);
 h.a.endPlayerPhase();assert.equal(h.layer.children.length,8);h.advance(901);assert.equal(h.layer.children.length,0);
});
test('actual actor animation event remains distinct from disposable overlay; end-turn gate follows busy/choice guards',()=>{
 const h=host(iOS),art=h.node('img');art.classList.add('new-hero-stage-img');
 h.a.classAttack(art,'assassin','bleed',11,0);
 assert.ok(art.classList.contains('tb-attack-assassin'));assert.equal(art.dataset.tbBranchMotion,'assassin.bleed');
 assert.equal(h.events[0].type,'tb:combat-animation');assert.equal(h.events[0].detail.eventId,11);
 h.a.endPlayerPhase();assert.ok(art.classList.contains('tb-attack-assassin'));
 h.advance(800);assert.ok(!art.classList.contains('tb-attack-assassin'));
 const start=ui.indexOf('function endPlayerTurn(){'),end=ui.indexOf('const c=live()',start),slice=ui.slice(start,end);
 assert.ok(start>=0&&end>start);assert.match(slice,/if\(battle\?\.pendingCardChoice\)return/);assert.match(slice,/if\(!battle\|\|battle\.actor\?\.type!=="player"\|\|battle\.paused\|\|battle\.busy\|\|battle\.isCardAnimating\|\|battle\.enemyQueueState\)return;[\s\S]*TowerboundAnim\?\.endPlayerPhase\?\.\(\)/);
 assert.ok(!/applyTargetDamage|\.currentEnergy\s*=|\.run\./.test(slice),'presentation cleanup before gameplay mutation');
});
