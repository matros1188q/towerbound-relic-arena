const test=require('node:test'),assert=require('node:assert/strict');
const {bundlePageStyles,stripBundledShell}=require('../scripts/bundle-page-styles.cjs');
const link=n=>'<link rel="stylesheet" href="./'+n+'.css?v=7">';
test('only contiguous exact root styles combine and preserve bytes/order',()=>{
 const css={'one.css':'a{color:red;background:url(./assets/a.png)}','two.css':'a{color:blue}','three.css':'b{color:gold}','four.css':'b{color:silver}'};
 const original=link('one')+'\n'+link('two')+'<script src="./keep.js"></script>'+link('three')+link('four');
 const r=bundlePageStyles(original,f=>css[f],1932);
 assert.equal(r.outputs.size,2);assert.equal(r.removed.length,4);assert.match(r.html,/v=1932.*<script src="\.\/keep.js"><\/script>.*v=1932/);
 for(const [name,body] of r.outputs){assert.match(name,/^tb-shell-style-[a-f0-9]{20}\.css$/);assert.match(body,/\n/);}
 assert.deepEqual([...r.outputs.values()], [css['one.css']+'\n'+css['two.css']+'\n',css['three.css']+'\n'+css['four.css']+'\n']);
 assert.deepEqual(bundlePageStyles(original,f=>css[f],1932),r);
});
test('unsafe directives and nonexact attrs are barriers',()=>{
 const css={'one.css':'a{}','two.css':'@import "x.css";','three.css':'b{}','four.css':'c{}'};
 const h=link('one')+link('two')+link('three')+link('four')+'<link rel="stylesheet" media="print" href="./four.css">';
 const r=bundlePageStyles(h,f=>css[f],1932);
 assert.ok(r.html.startsWith(link('one')+link('two')));assert.equal(r.outputs.size,1);assert.match(r.html,/media="print"/);assert.deepEqual(r.removed,['./three.css?v=7','./four.css?v=7']);
});
test('skip missing, unbalanced or unknown stylesheet content',()=>{
 const h=link('one')+link('two')+link('three')+link('four');
 const r=bundlePageStyles(h,f=>({'one.css':'a{','two.css':'b{}','three.css':'\ufeffc{}'})[f],1932);
 assert.equal(r.html,h);assert.equal(r.outputs.size,0);
});
test('only exact replaced shell references are removed; repeated retained refs are safe',()=>{
 const worker="const CACHE = 'towerbound-v1932';\nconst SHELL = [\n  './',\n './one.css?v=7', './one.css?v=6', './two.css?v=7', './keep.js?v=7'\n];";
 const r=stripBundledShell(worker,['./one.css?v=7','./two.css?v=7'],link('two'));
 assert.ok(!r.includes('./one.css?v=7')); assert.ok(r.includes('./one.css?v=6'));assert.ok(r.includes('./two.css?v=7'));assert.ok(r.includes('./keep.js?v=7'));
});
test('inline raw text and comments remain untouched and act as barriers',()=>{
 const fake=link('one')+link('two'),h='<script>const text='+JSON.stringify('</style>'+fake)+'</script>'+fake+'<!--'+fake+'-->'+link('three');
 const r=bundlePageStyles(h,()=> 'a{}',1932);
 assert.ok(r.html.startsWith(h.slice(0,h.indexOf('</script>')+9)));assert.ok(r.html.includes('<!--'+fake+'-->'));
 assert.equal(r.outputs.size,1);assert.deepEqual(r.removed,['./one.css?v=7','./two.css?v=7']);
});
