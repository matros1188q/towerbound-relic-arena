const fs=require('fs');
const assert=require('node:assert/strict');
const vm=require('vm');
const source=fs.readFileSync(process.argv[2]||'rpg-rework-ui.js','utf8');
const css=fs.readFileSync(process.argv[3]||'equipment-refine-glow.css','utf8');
const fn=source.match(/function equipmentRefineGlowTier\(value\)\{[\s\S]*?\n \}/)[0];
const slotCode=source.split('\n').find(line=>line.includes('const slotKeys=')&&line.includes('equipmentRefineGlowTier'));
assert(slotCode,'Renderer must use the live refine tier');
const context=vm.createContext({});
vm.runInContext(fn,context);
const expected=['normal','normal','normal','light-blue','light-blue','light-blue','dark-blue','dark-blue','dark-blue','dark-blue','purple','purple','purple','light-red','light-red','light-red',...Array(35).fill('bright-red')];
for(const [n,tier] of expected.entries()) {
 assert.equal(context.equipmentRefineGlowTier(n),tier,`refine ${n}`);
 assert.equal(context.equipmentRefineGlowTier(String(n)),tier,`string refine ${n}`);
 context.names=['Оружие','Броня'];
 context.slots=[{refine:n,id:'item-123',rarity:'Редкая'},null];
 context.esc=String;
 context.itemBagTitle=()=> 'Меч';
 context.inventoryIconHtml=()=>'<img src="item.png">';
 context.engine={equipmentSlotUnlockLevel:()=>1};
 context.c={level:25};
 context.rarityClass=()=> 'rare';
 const rendered=vm.runInContext('(()=>{'+slotCode+'return slotMarkup;})()',context);
 const [filled,empty]=rendered.split('</button>');
 assert.match(filled,new RegExp(`data-refine-glow="${tier}"`));
 assert.match(filled,/data-item-select="item-123"/);
 assert.match(filled,/data-rarity="Редкая"/);
 assert.match(filled,/<img src="item.png">/);
 assert.doesNotMatch(empty,/data-refine-glow|data-item-select/);
 assert.match(empty,/is-empty.*data-action="forge-slot-open"/,'empty slot still opens forge picker');
}
for(const v of [undefined,null,'',-1,NaN,'invalid',Infinity]) assert.equal(context.equipmentRefineGlowTier(v),'normal');
for(const tier of new Set(expected.filter(t=>t!=='normal')))assert(css.includes(`data-refine-glow="${tier}"`));
assert(!css.includes('data-refine-glow="normal"'));
assert(!/animation\s*:|transition\s*:|background\s*:|border\s*:|padding\s*:|width\s*:|height\s*:|filter\s*:/.test(css));
for(const [renderer,selector] of [['const heroSlotBtn=','.tb-hs-slot'],['const slotBtn=','.tb-sheet-slot'],['const slotKeys=','.tb-forge-slot'],['const tile=item=>','.tb-inv-tile']]){
 const line=source.split('\n').find(l=>l.includes(renderer)&&l.includes(selector.slice(1)));
 assert(line&&line.includes('data-refine-glow')&&line.includes('equipmentRefineGlowTier(item.refine)'),selector+' must show the live refine scale');
 assert(css.includes(selector==='.tb-forge-slot'?'.tb-paper-slot':selector),selector+' glow must be styled');
}
assert(!source.includes('class="tb-inv-doll"'),'backpack no longer duplicates equipped slots');
assert(css.split('{').length===css.split('}').length);
console.log('PASS: refine +0–50 (numeric/string), malformed values, exact renderer output, empty cells, rarity/art preservation and scoped static CSS.');
