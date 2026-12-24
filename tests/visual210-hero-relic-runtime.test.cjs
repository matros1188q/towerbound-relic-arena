'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path');
const moduleRoot=process.env.TB210_ROOT||(fs.existsSync(path.join(__dirname,'visual210-hero-relic.js'))?__dirname:path.resolve(__dirname,'..'));
const root=process.env.TB_ROOT||moduleRoot,api=require(path.join(moduleRoot,'visual210-hero-relic.js'));
const config=require(path.join(root,'configs/balance/bundle.json')).configs,asset=f=>fs.readFileSync(path.join(moduleRoot,'assets/ui/visual210/hero',f),'utf8');
test('all seven canonical classes and 21 actual specialization ids have distinct original medallions and colors',()=>{
 const colors=[],art=[],background=[];
 for(const [id,c] of Object.entries(config.classes.classes)){background.push(asset('portrait-'+id+'.svg'));for(const b of c.branches){const theme=api.branchTheme({classId:id,branch:b.id});assert.ok(theme,id+':'+b.id);assert.match(theme.color,/^#[a-f0-9]{6}$/i);assert.equal(theme.asset,'medal-'+id+'-'+b.id+'.webp');colors.push(theme.color);art.push(asset(theme.asset));assert.deepEqual(api.branchTheme({classId:id,branch:{id:b.id}}),theme)}}
 assert.equal(colors.length,21);assert.equal(new Set(colors).size,21);assert.equal(new Set(art).size,21);assert.equal(new Set(background).size,7);
 assert.equal(api.branchTheme({classId:'assassin',branch:'nature'}),null);assert.equal(api.branchTheme({classId:'shaman',branch:null}),null);
});
test('only real eligible set pieces/known active relics and supported material types decorated',()=>{
 const c={classId:'assassin',relics:['true-relic'],relicRecycling:{echoes:[{relicId:'echo'}]}};
 assert.equal(api.relicOwned(c,'true-relic'),true);assert.equal(api.relicOwned(c,'echo'),false);assert.equal(api.relicOwned(c,'missing'),false);
 assert.equal(api.setPiece(c,{id:'s',type:'equipment',classId:'assassin',slot:'weapon'}),true);assert.equal(api.setPiece(c,{id:'s',type:'equipment',class_id:'assassin',slot:'boots'}),true);
 for(const item of [{type:'equipment',classId:'bishop',slot:'weapon'},{type:'equipment',classId:'assassin',slot:'fake'},{type:'equipment',classId:'assassin',slot:'chest',legacyEquipment:true},{type:'cosmetic',classId:'assassin',slot:'chest'}])assert.equal(api.setPiece(c,item),false);
 for(const type of ['craft_material','refine_stone','chisel','enhancement_stone','enchant_scroll','refine_guard','safe_refine'])assert.ok(asset(api.materialAsset(type)));
 assert.equal(api.materialAsset('equipment'),null);assert.equal(api.materialAsset('relic'),null);
});
test('native page navigation derives only visible existing identifiers, deduped, no wrap',()=>{
 assert.deepEqual(api.pageNeighbors(['a','b','b','c'],'b'),{prev:'a',next:'c',index:2,total:3});
 assert.deepEqual(api.pageNeighbors(['a','b'],'a'),{prev:null,next:'b',index:1,total:2});
 assert.deepEqual(api.pageNeighbors(['a','b'],'b'),{prev:'a',next:null,index:2,total:2});assert.equal(api.pageNeighbors(['a'],'missing'),null);
});
test('actual engine complete set effects only; 9 real eligible pieces and six exact godlike bonus symbols',()=>{
 const {createEngine}=require(path.join(root,'rpg-rework-v2.js'));let t=0,seq=0;const e=createEngine(JSON.parse(JSON.stringify(config)),{random:()=>((++seq*31)%997)/997,now:()=>++t});e.createCharacter('QA','assassin');const c=e.state.characters[0];
 const slots=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'];
 const item=(slot,ix)=>({id:'piece-'+ix,name:'Gear',type:'equipment',classId:'assassin',slot,rarity:'Богоподобная',itemLevel:25,refine:1,stats:{attack:5},installedGems:[]});
 c.gear=slots.slice(0,8).map(item);c.gear.push(null);const before=JSON.stringify(e.state),incomplete=e.getSetBonuses(c.id);assert.equal(incomplete.complete,false);assert.deepEqual(api.effectKeys(incomplete),[]);assert.equal(JSON.stringify(e.state),before);
 c.gear[8]=item('belt',8);const complete=e.getSetBonuses(c.id);assert.equal(complete.complete,true);assert.deepEqual(api.effectKeys(complete),['damage','health','defense','skillPower','crit','damageReduction']);for(const k of api.effectKeys(complete))assert.ok(asset('effect-'+k+'.webp'));
 const stable=JSON.stringify(e.state);for(const gear of c.gear)assert.ok(api.setPiece(c,gear));assert.equal(JSON.stringify(e.state),stable);
 assert.deepEqual(api.effectKeys({complete:true,bonuses:[{key:'damage',value:0},{key:'unknown',value:1},{key:'crit',value:NaN}]}),[]);
});
test('only visual modules, no saving/engine mutations/storage; respects reduced motion',()=>{
 const js=fs.readFileSync(path.join(moduleRoot,'visual210-hero-relic.js'),'utf8'),css=fs.readFileSync(path.join(moduleRoot,'visual210-hero-relic.css'),'utf8');
 assert.ok(!/localStorage|sessionStorage|\.save\(|\.equipItem\(|\.refine\(|\.buyRelic\(|preventDefault\(|stopPropagation\(/.test(js));assert.match(css,/prefers-reduced-motion/);assert.match(css,/pointer-events:\s*none/);assert.match(js,/data-item-select/);assert.match(js,/getSetBonuses/);
 for(const f of ['set-clasp.svg','weapon-trace.svg'])assert.ok(asset(f));
});
