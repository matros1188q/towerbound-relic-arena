'use strict';
// RED acceptance fixture against actual UI helpers / real graph. No real account or writes.
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TOWERBOUND_REPO||process.cwd(),source=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),cfg=JSON.parse(fs.readFileSync(path.join(root,'configs/talents_tree.json'),'utf8'));
const clone=x=>JSON.parse(JSON.stringify(x));
const {createEngine}=require('../rpg-rework-v2.js');
const actualEngine=createEngine(require('../configs/balance/bundle.json').configs,{random:()=>0.5});
function section(a,b){const start=source.indexOf('function '+a+'('),end=source.indexOf('function '+b+'(',start+9);assert.ok(start>=0&&end>start,a);return source.slice(start,end);}
const forbid=()=>{throw Error('search/path must not spend, save or use random')};
function setup(classId='assassin',level=100,ranks={}){
 const c={id:'qa-'+classId,classId,level,talentTree:{ranks:clone(ranks)},silver:1700};
 const ctx=vm.createContext({engine:actualEngine,talentTreeConfig:cfg,treeTierBranch:null,treeTierSelected:null,talentSearchHero:null,talentSearchQuery:"",talentSearchExpanded:false,talentPathTarget:null,CARD_DATABASE:{},classData:c=>cfg.classes.find(x=>x.id===c.classId),clsName:c=>c.classId,esc:s=>String(s??''),ruPoints:()=> 'очков',sheetTabsMarkup:()=>'',TREE_COLORS:{},TREE_TIER_ROMAN:['I','II','III','IV','V'],TREE_TIER_NAMES:['Основа','Ядро','Разрыв','Преследование','Мастерство'],render(){},requestAnimationFrame(){},save:forbid,purchaseTreeNode:forbid,gameRandom:forbid,live:()=>c});
 vm.runInContext([section('treePointsEarned','treeVisibleNodes'),section('treeBranchSpent','purchaseTreeNode'),section('treeEffectLabel','renderTalentGraph'),section('selectTalentSearchNode','showSeasonModifiersOverlay')].join('\n'),ctx);
 // Implementation should keep the new pure search / planner helpers adjacent in this block.
 return{c,ctx};
}
function search(f,q){assert.equal(typeof f.ctx.searchTalentNodes,'function','RED: missing pure searchTalentNodes');const prior=JSON.stringify(f.c),result=f.ctx.searchTalentNodes(f.c,q);assert.equal(JSON.stringify(f.c),prior,'search mutated state');return clone(result);}
function plan(f,id){assert.equal(typeof f.ctx.planTalentPath,'function','RED: missing pure planTalentPath');const prior=JSON.stringify(f.c),result=f.ctx.planTalentPath(f.c,id);assert.equal(JSON.stringify(f.c),prior,'planner mutated state');return clone(result);}
function validate(f,id,p){
 assert.equal(p.ok,true);assert.ok(Array.isArray(p.steps));const hero=clone(f.c),nodes=new Map(cfg.nodes.filter(n=>n.classId===hero.classId).map(n=>[n.id,n]));
 assert.equal(p.additionalPoints,p.steps.length);const free=Math.max(0,f.ctx.treePointsEarned(hero.level)-Object.values(hero.talentTree.ranks).reduce((a,b)=>a+b,0));assert.equal(p.freePoints,free);assert.equal(p.missingPoints,Math.max(0,p.additionalPoints-free));assert.equal(p.reachableNow,p.additionalPoints<=free);
 for(const step of p.steps){const n=nodes.get(step.nodeId);assert.ok(n,'foreign/missing node');const st=f.ctx.treeStatus(hero,n);assert.ok(st==='available'||st==='owned','illegal purchase '+n.id+' state '+st);const before=hero.talentTree.ranks[n.id]||0;assert.ok(before<n.maxRank);hero.talentTree.ranks[n.id]=before+1;assert.equal(step.rank,before+1);}
 assert.ok((hero.talentTree.ranks[id]||0)>(f.c.talentTree.ranks[id]||0),'target never bought in simulated plan');
}
test('RED: Russian name, description, branch and type search only current class; ё normalization',()=>{const f=setup('dragonkin');const result=search(f,'черный дракон');assert.ok(result.length);assert.ok(result.every(n=>n.classId==='dragonkin'&&n.branch==='black_dragon'));const ass=setup();assert.ok(search(ass,'вампиризм').length);const keys=search(ass,'ключевой');assert.ok(keys.length);assert.ok(keys.every(n=>n.shape==='diamond'));assert.equal(search(ass,'несуществующий talent 123').length,0);});
test('RED: empty rank path heart -> branch first node, accurate free budget',()=>{const f=setup('assassin',10);const p=plan(f,'assassin.bleed.01');validate(f,'assassin.bleed.01',p);assert.equal(p.additionalPoints,2);assert.equal(p.missingPoints,1);assert.deepEqual(p.steps.map(s=>s.nodeId),['assassin.heart','assassin.bleed.01']);});
test('RED: 90 total-point capstone gate requires 91 purchases without inventing branch-only requirement',()=>{const f=setup();const p=plan(f,'assassin.crit.23');validate(f,'assassin.crit.23',p);assert.equal(p.additionalPoints,91);assert.equal(p.reachableNow,true);});
test('RED: gates use ALL tree ranks; alternate directed prerequisite works without own branch prefix',()=>{const f=setup('assassin',100,{'assassin.heart':1,'assassin.bleed.11':1});const p=plan(f,'assassin.crit.11');validate(f,'assassin.crit.11',p);assert.equal(p.additionalPoints,1);assert.deepEqual(p.steps.map(s=>s.nodeId),['assassin.crit.11']);});
test('RED: already owned next rank costs one; maxed and foreign node handled without mutation',()=>{const f=setup('assassin',30,{'assassin.heart':1,'assassin.bleed.01':1});const p=plan(f,'assassin.bleed.01');validate(f,'assassin.bleed.01',p);assert.equal(p.additionalPoints,1);assert.equal(plan(f,'assassin.heart').additionalPoints,0);assert.equal(plan(f,'bishop.exorcism.01').ok,false);});
test('RED: all 21 capstones have legal simulated paths, no graph change',()=>{const before=JSON.stringify(cfg);for(const n of cfg.nodes.filter(n=>n.requiredBranchPoints===90)){const f=setup(n.classId);const p=plan(f,n.id);validate(f,n.id,p);assert.equal(p.additionalPoints,91,n.id);}assert.equal(JSON.stringify(cfg),before);});
test('baseline: active tier markup renders all three school lanes, real status uses directed prereqs',()=>{const f=setup();const html=f.ctx.renderTalentTiers(f.c);for(const school of ['bleed','poison','execution'])assert.match(html,new RegExp('data-school="'+school+'"'));assert.match(html,/data-tree-select="assassin.heart"/);assert.equal(f.ctx.treeStatus(f.c,cfg.nodes.find(n=>n.id==='assassin.bleed.01')),'locked');});
test('active tier UI renders cross-branch search, path target and exact prerequisite summary without allocating',()=>{
 const f=setup('assassin',10);f.ctx.renderTalentTiers(f.c);const before=JSON.stringify(f.c);
 f.ctx.talentSearchQuery='яд';f.ctx.talentSearchExpanded=true;assert.match(f.ctx.talentSearchResultsMarkup(f.c),/data-tree-search-result=/);
 f.ctx.selectTalentSearchNode('assassin.crit.23',true);assert.equal(f.ctx.treeTierBranch,'execution');assert.equal(f.ctx.treeTierSelected,'assassin.crit.23');const html=f.ctx.renderTalentTiers(f.c);
 assert.match(html,/is-path-target[^>]*data-tree-select="assassin.crit.23"/);assert.match(html,/не хватает 90/);assert.match(html,/data-tree-path-step="assassin.heart"/);assert.equal(JSON.stringify(f.c),before);
 f.ctx.selectTalentSearchNode('assassin.heart',false);assert.equal(f.ctx.talentPathTarget,'assassin.crit.23');assert.equal(JSON.stringify(f.c),before);
});
test('owned rank below max is manually upgradeable, foreign and unreachable cycle rejected',()=>{
 const f=setup('assassin',20,{'assassin.heart':1,'assassin.bleed.01':1});f.ctx.renderTalentTiers(f.c);f.ctx.selectTalentSearchNode('assassin.bleed.01',true);
 assert.match(f.ctx.renderTalentTiers(f.c),/data-tree-node="assassin.bleed.01">УЛУЧШИТЬ · 1 ОЧКО/);
 const n=clone(cfg);n.nodes.push({id:'qa-a',classId:'assassin',branch:'bleed',maxRank:1,connections:['qa-b']},{id:'qa-b',classId:'assassin',branch:'bleed',maxRank:1,connections:['qa-a']});f.ctx.talentTreeConfig=n;assert.equal(plan(f,'qa-a').ok,false);
});
