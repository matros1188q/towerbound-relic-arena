'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const root=path.join(__dirname,'..'),file=process.env.TB_TEST_UI_SOURCE||path.join(root,'rpg-rework-ui.js'),source=fs.readFileSync(file,'utf8');
const from=source.indexOf(' const mobPortraits='),to=source.indexOf(' const chapterBackgrounds=',from),portraitFrom=source.indexOf(' function wardenArt('),portraitTo=source.indexOf(' const PERSISTED_BATTLE_FIELDS=',portraitFrom);
assert(from>=0&&to>from&&portraitFrom>=0&&portraitTo>portraitFrom);
const context=vm.createContext({});vm.runInContext(`const CHARACTER_ART_ROOT='./assets/characters/'; const engine={gateFor:(t,s)=>t.mobId==='warden-24'&&s===55}; const battle={stage:55}; const bossArchetypeForStage=()=>({id:'mirror-executioner'});\n`+source.slice(from,to)+source.slice(portraitFrom,portraitTo)+'\nthis.portrait=enemyPortrait;',context);
const p=context.portrait,base='./assets/characters/';
const champion=Object.freeze({type:'elite',role:'normal',champion:true,mechanic:'teleport',name:'Призрачный Дуэлянт',mobId:'abyss-knight'});
test('canonical named Phantom Duelist champion uses its approved art without mutating actual enemy identity',()=>{assert.equal(p(champion),base+'enemies/phantom-duelist.png');assert.equal(champion.mobId,'abyss-knight');const manifestPath=process.env.TB_TEST_ENEMY_MANIFEST||path.join(root,'assets/characters/enemies/manifest.json'),manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8')),asset=manifest.assets.find(x=>x.id==='phantom-duelist');assert.equal(p(champion),'./'+asset.relative_path);});
test('ordinary floor mob, other champion mechanic/name and unknown art fallbacks retain original resolution',()=>{for(const t of [{...champion,champion:false},{...champion,mechanic:'poison'},{...champion,name:'Зеркальный Страж',mechanic:'reflect'}])assert.equal(p(t),base+'enemies/abyss-knight.png');assert.equal(p({role:'normal',mobId:'unknown'}),base+'enemies/image_4.png');});
test('canonical normal sentry and gate boss portraits are untouched',()=>{assert.equal(p({type:'normal',mobId:'sentry-4'}),base+'wardens/04.webp');assert.equal(p({type:'boss',mobId:'warden-24'}),base+'wardens/24.webp');assert.equal(p({type:'boss',mobId:'abyss-knight'}),base+'bosses/mirror-executioner.png');});

const guardian=Object.freeze({type:'elite',role:'poison',champion:true,mechanic:'summon',name:'Страж Разлома',mobId:'abyss-knight'});
test('only the canonical named Rift Guardian summoner uses its approved WebP; inherited identity remains unchanged',()=>{
 assert.equal(p(guardian),base+'enemies/rift-guardian.webp');assert.equal(guardian.mobId,'abyss-knight');
 assert.equal(p({...guardian,mobId:'soul-harvester'}),base+'enemies/rift-guardian.webp');
 for(const t of [{...guardian,champion:false},{...guardian,name:'Повелитель Пепельных Прислужников'},{...guardian,role:'tank'},{...guardian,mechanic:'reflect'}])assert.equal(p(t),base+'enemies/abyss-knight.png');
 const file=process.env.TB_TEST_GUARDIAN_MANIFEST||path.join(root,'assets/characters/enemies/champion-art-manifest.json'),m=JSON.parse(fs.readFileSync(file,'utf8')),a=m.assets.find(x=>x.id==='rift-guardian');assert(a);assert.equal(p(guardian),'./'+a.relative_path);assert.equal(a.image_format,'webp');assert.equal(a.width,1024);assert.equal(a.height,1536);
 const asset=fs.readFileSync(process.env.TB_TEST_GUARDIAN_ART||path.join(root,a.relative_path)),crypto=require('node:crypto');assert.equal(asset.toString('ascii',0,4),'RIFF');assert.equal(asset.toString('ascii',8,12),'WEBP');assert.equal(crypto.createHash('sha256').update(asset).digest('hex'),a.sha256);assert.equal(asset.length,a.bytes);
});
