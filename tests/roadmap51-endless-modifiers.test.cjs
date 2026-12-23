'use strict';
// VM loads real Endless functions and core; no network, persistent storage, user save or actual purchase.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'endgame-systems.js'),'utf8'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const clone=x=>JSON.parse(JSON.stringify(x)),DAY=86400000;let now=Date.UTC(2026,11,23),rng=0;
const e=createEngine(clone(config),{now:()=>now,random:()=>((++rng*31)%997)/997}),created=e.createCharacter('Артур','assassin'),c=e.state.characters.find(x=>x.id===created.id);c.level=55;c.run.active=true;
const tower={active:true,floor:10,record:9,hp:e.maxHp(c),seasonId:1,seasonModifier:clone(config.seasons.modifiers[2]),rewards:{xp:0,silver:0,diamonds:0}},launches=[];
const current=()=>tower,DateMock={now:()=>now},ctx=vm.createContext({DAY,Date:DateMock,engine:e,player:()=>c,stats:()=>({...e.getCombatStats(c)}),towerState:current,Math,window:{TowerboundReworkUI:{startTowerFloor:info=>{launches.push(clone(info));return true;}},TowerboundCloud:{session:null}},document:{querySelector:()=>null},save(){},overlay:null,towerCardAttempt:null});
function section(a,b){const start=source.indexOf(a),end=source.indexOf(b,start+a.length);assert(start>=0&&end>start);return source.slice(start,end);}
vm.runInContext([section('function currentSeason()','function towerState('),section('const TOWER_BASE_FLOOR=','function startTower()'),section('function launchTowerCard()','function consumeTowerCardAttempt('),section('const FLOOR_POOLS=','function fmtN(')].join('\n'),ctx);
function stack(season,daily,chosen){c.run.season={id:1,modifier:clone(season)};c.run.dailyModifier=clone(daily);c.run.runModifierId=chosen;}
stack(config.seasons.modifiers[1],config.heroic.map_modifiers[3],'elite_bounty');
const first=ctx.floorPower(10);stack(config.seasons.modifiers[3],config.heroic.map_modifiers[0],'glass_cannon');const second=ctx.floorPower(10);
assert.equal(second.damage,first.damage);assert.equal(second.maxHp,first.maxHp,'Endless base independent from normal campaign conditions');
ctx.launchTowerCard();assert.equal(launches[0].bossNoPotion,true);assert.equal(launches[0].damage,first.damage);
tower.seasonModifier=clone(config.seasons.modifiers[0]);const speedy=ctx.floorPower(10);const raw=e.getEnemyStats(c.id,180,{type:"boss",role:"boss",raw:true},{ignoreRunModifiers:true});assert.equal(speedy.damage,Math.round(raw.damage*Math.pow(1.04,9)*1.3*1.2));ctx.launchTowerCard();assert.equal(launches[1].bossNoPotion,false);
const old=ctx.towerSeason(tower);now+=31*DAY;e.state.season={id:Math.floor(now/(30*DAY)),modifier:clone(config.seasons.modifiers[3])};assert.equal(ctx.towerSeason(tower).modifier.id,old.modifier.id);tower.active=false;assert.equal(ctx.towerSeason(tower).modifier.id,'cursed_levels');
console.log('PASS actual Endless floorPower and launch ignore campaign stack, use own season, preserve active season across dates, show current after ending');
