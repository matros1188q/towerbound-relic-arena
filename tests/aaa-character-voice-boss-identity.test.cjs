'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const ui=read(process.env.TB_UI||(fs.existsSync(path.join(root,'rpg-rework-ui.voice.js'))?'rpg-rework-ui.voice.js':'rpg-rework-ui.js')),core=read('rpg-rework-v2.js');
const bosses=JSON.parse(read(fs.existsSync(path.join(root,'configs/balance/bosses.json'))?'configs/balance/bosses.json':'bosses.json'));
const map=JSON.parse(read(fs.existsSync(path.join(root,'configs/balance/map.json'))?'configs/balance/map.json':'map.json'));
function section(s,start,end){const i=s.indexOf(start),j=s.indexOf(end,i+start.length);assert(i>=0&&j>i);return s.slice(i,j)}
const g=section(core,' const keepers=[',' function expeditionFoe(');
const b=section(ui,' function bossArchetypeForStage(',' function bossReactionEnabled(');
const v=section(ui,' function characterVoiceBoss(',' function characterVoiceBattleStart(');
const context=vm.createContext({balance:{bosses,map},BOSS_PHASE_PRESENTATION:{},console});
vm.runInContext(g+'\nconst engine={gateFor};\n'+b+'\n'+v+'\nthis.lookup=characterVoiceBoss;this.gateAt=gateAt;',context);
const result=(c,b,t)=>JSON.parse(JSON.stringify(context.lookup(c,b,t)));
function actual(floor,mobId,name){
 const mob={index:0,type:'boss',role:'boss',mobId,...(name?{name}:{})},target={...mob,id:'enemy-0',alive:true,hp:100};
 return{c:{run:{stage:{stage:floor,boss:true,expedition:true,expeditionFinal:true,mobs:[mob]}}},b:{stage:floor,enemies:[target]},target};
}
assert.equal(bosses.archetypes[0].id,'abyss-queen');
assert.equal(bosses.archetypes[0].name,'Королева Бездны');
assert.equal(map.boss_every,10);
let z=actual(10,'shadow-goblin');
assert.deepEqual(result(z.c,z.b,z.target),{id:'abyss-queen',name:'Королева Бездны'},'actual final tenth-floor roster identity');
assert.equal(result(z.c,z.b,{...z.target}),null,'detached fake target rejected');
z.target.name='Не королева';assert.equal(result(z.c,z.b,z.target),null,'different actual name rejected');
z=actual(10,'shadow-goblin');z.target.mobId='fake';assert.equal(result(z.c,z.b,z.target),null,'mismatched real mob rejected');
z=actual(10,'shadow-goblin');z.c.run.stage.expeditionFinal=false;assert.equal(result(z.c,z.b,z.target),null,'non-final encounter rejected');
z=actual(20,'shadow-goblin');assert.equal(result(z.c,z.b,z.target),null,'no ordinary roster fallback');
z=actual(5,'warden-20','Аурея Восковая');assert.deepEqual(result(z.c,z.b,z.target),{id:'warden-20',name:'Аурея Восковая'});
z=actual(10,'shadow-goblin');z.b.dailyBoss=true;assert.equal(result(z.c,z.b,z.target),null);
console.log('PASS production canonical roster exact floor 10 Queen, gate Aureya, reject detached/wrong named/wrong mob/nonfinal/ordinary fallback/daily boss');
