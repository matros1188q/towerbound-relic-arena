'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TB_WORLD_ROOT||process.cwd(),moduleRoot=process.env.TB_WORLD_MODULE||root;
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(moduleRoot,'visual210-world-atmosphere.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(root,'tower-expedition-map.js'),'utf8'),ctx);const W=ctx.TowerboundWorldAtmosphere,M=ctx.TowerboundExpeditionMap;
const loc=stage=>({src:'assets/arenas/vault-'+String(Math.ceil(stage/5)).padStart(2,'0')+'.webp'});
const assets=new Set(fs.readdirSync(path.join(moduleRoot,'assets/ui/visual210/world')));
test('actual location identity, bounded localized decorative assets and unchanged route data',()=>{
 const observed=new Set();
 for(let stage=1;stage<=250;stage++){
  const map=M.createMap(stage,'world:'+stage),before=JSON.stringify(map);
  const types=Array.from(W.locationEffects(loc(stage),map.biome));assert.equal(types.length,2);
  for(const t of types){observed.add(t);assert.ok(assets.has(t+'.svg'));}
  const html=W.mapMarkup(loc(map.stage),map.biome);assert.equal((html.match(/data-tb210-world-effect/g)||[]).length,2);
  const enabled=new Set(M.availableNodes(map).map(n=>n.id));
  for(const n of map.nodes){const markup=W.nodeMarkup(n.type,n.status,enabled.has(n.id),n.eventKind,true,true);
   assert.equal(markup.includes('world-mechanism'),enabled.has(n.id)&&n.type==='passage');
   assert.equal(markup.includes('world-barrier'),!enabled.has(n.id)&&n.type==='passage'&&n.status==='locked');
  }
  assert.equal(JSON.stringify(map),before);assert.equal(types.includes('frost'),[26,35,36].includes(Math.ceil(stage/5)));
 }
 assert.deepEqual([...observed].sort(),['bats','ember','frost','lava','ravens','spores','water','web']);
});
test('actual available gate and disabled passage deliberately disjoint, no hidden route leak',()=>{
 assert.match(W.nodeMarkup('passage','locked',true,null,true,true),/world-mechanism/);
 assert.doesNotMatch(W.nodeMarkup('passage','locked',true,null,true,true),/world-barrier/);
 assert.match(W.nodeMarkup('passage','locked',false,null,true,true),/world-barrier/);
 for(const status of ['current','cleared'])assert.doesNotMatch(W.nodeMarkup('passage',status,false,null,true,true),/world-barrier|world-mechanism/);
 assert.doesNotMatch(W.nodeMarkup('elite','locked',false,null,true,true),/world-barrier|world-mechanism/);
 const source=fs.readFileSync(process.env.TB_WORLD_UI||path.join(root,'rpg-rework-ui.js'),'utf8');
 assert.match(source,/let worldMechanisms=0,worldBarriers=0/);assert.match(source,/worldMechanisms\+\+<1,barrier=.*worldBarriers\+\+<2/);
 assert.match(source,/visible\.map\(node=>\{[\s\S]{0,2400}?decorate\?\.nodeMarkup\(/);
});
test('every actual expedition and special event category has a genuine original asset; unknown falls back safely',()=>{
 const source=fs.readFileSync(process.env.TB_WORLD_UI||path.join(root,'rpg-rework-ui.js'),'utf8');
 const data=source.slice(source.indexOf('function showMapEventOverlay()'),source.indexOf('function resolveMapEventChoice('));
 const special=Array.from(data.matchAll(/(?:\{|,)([a-z_]+):\["[^"]*","[^"]*","[^"]*"/g),m=>m[1]);
 assert.ok(special.length>=12,JSON.stringify(special));
 for(const kind of [...Object.keys(M.NODE_TYPES),'start','boss',...special]){const result=W.miniature(kind);assert.ok(result,kind);assert.ok(assets.has(path.basename(result.src)));}
 for(const {id} of M.EVENT_KINDS){const result=W.miniature('event',id);assert.equal(result.id,id);assert.ok(assets.has(path.basename(result.src)));}
 assert.equal(W.miniature('bad\"><script>'),null);
 assert.equal(W.miniature('event','unknown').id,'event');
});
