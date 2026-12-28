'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const {createEngine}=require('../rpg-rework-v2.js');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const balance=Object.fromEntries(fs.readdirSync(path.join(root,'configs/balance')).filter(f=>f.endsWith('.json')).map(f=>[f.slice(0,-5),JSON.parse(read('configs/balance/'+f))]));
let time=1;
const options={random:()=>0.5,now:()=>time++};
const engine=createEngine(balance,options);
const old=engine.createCharacter('Legacy hero','assassin');
const woman=engine.createCharacter('Female hero','bishop','female');
assert.equal(old.gender,'male');
assert.equal(woman.gender,'female');
assert.equal(woman.branch,null,'creation never selects a specialization');
assert.equal(woman.level,1);
const same=engine.createCharacter('Another bishop','bishop','male');
assert.equal(engine.maxHp(woman),engine.maxHp(same),'gender is cosmetic');
const snapshot=JSON.parse(JSON.stringify(engine.state));
delete snapshot.characters[0].gender;
const restored=createEngine(balance,{...options,state:snapshot});
assert.equal(restored.getChar(old.id).gender,'male','old saves receive male default');
assert.equal(restored.getChar(woman.id).gender,'female','female survives JSON serialization and normalization');
assert.equal(restored.getChar(woman.id).branch,null);
assert.equal(restored.createCharacter('Invalid value','duelist','unsupported').gender,'male');
const ui=read('rpg-rework-ui.js'),css=read('creation-visual-reference-pass.css');
const match=ui.match(/const FEMALE_HERO_ART_CLASSES=new Set\((\[[^\]]*\])\);/);
assert.ok(match,'female asset availability is explicit');
const enabled=vm.runInNewContext(match[1]);
const tracked=new Set(execFileSync('git',['ls-files'],{cwd:root,encoding:'utf8'}).split('\n'));
for(const id of enabled){
 assert.ok(balance.classes.classes[id],'female class is a valid class');
 for(const file of [id+'.webp','portrait-'+id+'.webp'])assert.ok(fs.existsSync(path.join(root,'assets/characters/female',file))||tracked.has('assets/characters/female/'+file),'female availability is backed by actual shipped artwork: '+file);
}
const markupScript=ui.slice(ui.indexOf('function createDialog(){'),ui.indexOf('\nfunction dailyChallengeDate()'));
const artCode=ui.slice(ui.indexOf('const FEMALE_HERO_ART_CLASSES='),ui.indexOf('const mobPortraits='));
for(const [id,data] of Object.entries(balance.classes.classes)){
  const context={window:{},balance,dialogOpen:true,selectedClass:id,creationGender:'male',creationName:'Name & <test>',CHARACTER_ART_ROOT:'./assets/characters/',baseArt:id=>'./assets/characters/base/'+id+'-base.png',portrait:id=>'portrait/'+id,branchBadgePath:(_,id)=>'badge/'+id,specializationArtPath:()=>'',specializationDescription:()=>'',esc:s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};
  vm.createContext(context);
  const html=vm.runInContext(artCode+markupScript+'createDialog()',context);
  assert.equal((html.match(/data-class="/g)||[]).length,7,'all classes available');
  assert.equal((html.match(/tb-create-path-card-readonly/g)||[]).length,3,'read-only specializations');
  assert.ok(html.includes('Name &amp; &lt;test>'),'name draft is escaped and preserved');
  assert.ok(html.includes('data-action="confirm-create"')&&html.includes('data-action="close"'));
  assert.ok(html.includes('base/'+id+'-base.png'),'male artwork retained');
  assert.equal(html.includes('data-creation-gender="female"'),enabled.includes(id),'female choice only when the class art exists');
  context.creationGender='female';
  const femaleHtml=vm.runInContext('createDialog()',context);
  assert.equal(femaleHtml.includes('female/'+id+'.webp'),enabled.includes(id));
  assert.equal(femaleHtml.includes('female/portrait-'+id+'.webp'),enabled.includes(id));
}
assert.ok(ui.includes('[data-creation-gender]'),'delegated gender control is wired');
assert.ok(ui.includes('data-hero-gender='));
const shim=read('assassin-2d-rig.js'),eligibility=shim.split('\n').find(line=>line.trimStart().startsWith('function eligible(img)'));assert.ok(eligibility);
const eligible=vm.runInNewContext(eligibility+';eligible');
const actor=(gender,rear=false)=>({dataset:{},closest:()=>({dataset:{heroGender:gender,heroClass:'assassin',heroRear:String(rear)}}),getAttribute:()=>''});
assert.equal(eligible(actor('male')),true,'legacy shim still renders front male assassin');
assert.equal(eligible(actor('female')),false,'female class rig exclusively owns female assassin');
assert.equal(eligible(actor('male',true)),false,'rear artwork is not remounted by legacy shim');
// The class rig now resolves gender via a local variable (and validates the
// actual female profile/class/branch); the former literal property comparison
// belongs only to the legacy assassin shim.
const rigs=read('class-2d-rigs.js'),resolveRig=rigs.slice(rigs.indexOf('function femaleKey(src)'),rigs.indexOf('function mount(img,spec)'));
assert.ok(resolveRig.includes('stage.dataset.heroGender')&&resolveRig.includes('if(gender==="female")'),'actual class rig dispatch reads hero gender');
assert.ok(resolveRig.includes('femaleKey(src)')&&resolveRig.includes('validateFemaleProfile(p)')&&resolveRig.includes('p.classId!==classId'),'female render uses the validated actual profile');
for(const m of css.matchAll(/url\("\.\/(.*?)"\)/g))assert.ok(fs.existsSync(path.join(root,m[1]))||tracked.has(m[1]),m[1]+' exists');
console.log('Creation reference: 7 classes, read-only branches, gender persistence/default and asset gating passed.');
