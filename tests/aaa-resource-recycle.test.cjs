'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(process.argv[2]||require('node:path').join(__dirname,'..','rpg-rework-ui.js'),'utf8');
// Extract real standalone draw-loop functions; deterministic fixture stubs only shuffling and live character lookup.
function fn(name){const start=src.indexOf(`function ${name}(`);if(start<0)return '';const end=src.indexOf('\n function ',start);return src.slice(start,end<0?undefined:end).trim();}
const start=src.indexOf('function drawCards(amount)'); const end=src.indexOf('\n function logExpeditionEvent',start);
const pre=src.indexOf('function isResourceRecycleProducer');const code=(pre>=0?src.slice(pre,end):src.slice(start,end));
const fields=JSON.parse(src.match(/PERSISTED_BATTLE_FIELDS=(\[[^\]]+\])/)[1]);
const fixture=()=>{let c={deck:[],discard:[],hand:[]},b={round:1};const cues=[];const ctx={live:()=>c,battle:b,screen:"battle",playSfx:k=>cues.push(k),ensureCardDeck:()=>{},shuffleCards:a=>a.slice(),cardEffects:x=>(x.isUpgraded?x.upgradedEffects||x.effects:x.effects)||{},isAttackCard:(card,e)=>Number(e.damage)>0||Number(e.damageAll)>0,console};vm.createContext(ctx);vm.runInContext(code,ctx);return{c,b,ctx,cues,mark:card=>ctx.markResourceRecycleSpent?.(card),draw:n=>ctx.drawCards(n),persist:()=>JSON.parse(JSON.stringify(Object.fromEntries(fields.filter(x=>b[x]!==undefined).map(x=>[x,b[x]])))),next:()=>{b.round++;ctx.releaseResourceRecycleAtTurn?.(b)}}};
const dash=id=>({id:'dash',instanceId:id,effects:{draw:1,block:3},type:'skill',cost:0});
const attack={id:'rampage',instanceId:'a1',type:'attack',magicNumberIncrement:2,effects:{damage:5}};
let failures=0;function test(label,fn){try{fn();console.log('PASS',label)}catch(e){failures++;console.error('FAIL',label,e.message)}}
test('sole played Dash cannot draw itself; discard preserved',()=>{let f=fixture(),d=dash('d1');f.mark(d);f.c.discard.push(d);assert.equal(f.draw(1),0);assert.equal(f.c.hand.length,0);assert.equal(f.c.discard[0].instanceId,'d1')});
test('played resource instance locked but separate copy and attack remain drawable',()=>{let f=fixture(),d=dash('d1'),other=dash('d2');f.mark(d);f.c.discard.push(d,other,attack);assert.equal(f.draw(3),2);assert.equal(f.c.hand.map(x=>x.instanceId).join(','),'d2,a1');assert.equal(f.c.discard[0].instanceId,'d1')});
test('playing ordinary repeat attack does not lock it from recycle',()=>{let f=fixture();f.mark(attack);f.c.discard.push(attack);assert.equal(f.draw(1),1);assert.equal(f.c.hand[0].instanceId,'a1')});
test('persisted combatState retains spent identity and restores the restriction',()=>{let f=fixture(),d=dash('d1');f.mark(d);f.c.discard.push(d);const snapshot=f.persist();let restored=fixture();Object.assign(restored.b,snapshot);restored.c.discard.push(d);assert.equal(restored.draw(1),0);assert.equal(restored.c.discard.length,1);assert.ok(fields.includes('resourceRecycleSpent'))});
test('next genuine turn releases played producer and only then',()=>{let f=fixture(),d=dash('d1');f.mark(d);f.c.discard.push(d);f.ctx.releaseResourceRecycleAtTurn?.(f.b);assert.equal(f.draw(1),0);f.next();assert.equal(f.draw(1),1);assert.equal(f.c.hand[0].instanceId,'d1')});
test('a full hand never recycles locked resource while discarding overflow',()=>{let f=fixture(),d=dash('d1');f.mark(d);f.c.discard.push(d);f.c.hand.push(...Array(10).fill(attack));assert.equal(f.draw(3),0);assert.equal(f.c.discard.length,1);assert.equal(f.c.deck.length,0)});
test("draw sound is emitted once per successful bundle, never for an empty hand or non-battle",()=>{const f=fixture();assert.equal(f.draw(2),0);assert.equal(f.cues.length,0);f.c.deck.push(dash("d1"),dash("d2"));assert.equal(f.draw(2),2);assert.equal(f.cues.join(","),"draw");f.ctx.screen="map";f.c.deck.push(dash("d3"));assert.equal(f.draw(1),1);assert.equal(f.cues.length,1)});
if(failures)process.exitCode=1;
