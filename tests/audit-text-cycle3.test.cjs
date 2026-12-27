'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8'),source=read('lira-companion.js'),w={document:{documentElement:{}}};for(const f of ['locale-core.js','locale-flow.js','locale-canon.js','locale-social.js'])vm.runInNewContext(read(f),{window:w});
const L=w.TowerboundLocale,S=w.TowerboundLocaleSocial,c={data:{topicN:0},window:{TowerboundLocale:L,TowerboundLiraName:{state:()=>c.state}}};vm.createContext(c);const concealSource=read('lira-name.js');const concealStart=concealSource.indexOf('function conceal('),concealEnd=concealSource.indexOf('function grant(',concealStart);assert.ok(concealStart>=0&&concealEnd>concealStart);c.state={n:3,done:false};c.stateReader=()=>c.state;vm.runInContext('const state=stateReader;'+concealSource.slice(concealStart,concealEnd)+';window.TowerboundLiraName.conceal=conceal;',c);assert.equal(c.window.TowerboundLiraName.conceal('Мирель'),'…');vm.runInContext(source.slice(source.indexOf('const TAILS='),source.indexOf('function liraSpokenText'))+'\nglobalThis.exports={TAILS,plainOptions,nameTopic,storyFollow,CONTEXT_STORY_CHOICES,CONTEXT_AUTO_CHOICES,CONTEXT_INITIATIVE_CHOICES,display:typeof liraDisplayText==="function"?liraDisplayText:null};',c);
const D=c.exports,variants=new Set(),labels=new Set(),authored=new Set();
function visit(l){if(l.text)variants.add(l.text);for(const o of l.options||[]){labels.add(o.label);visit(o.reply)}}
for(const event of [...Object.keys(D.TAILS),'unknown']){let line={id:'branch',event};for(const o of D.plainOptions(line)){labels.add(o.label);visit(o.reply)}const t=D.TAILS[event]||'Иди дальше, я рядом.';for(let n=0;n<6;n++){c.state={n,done:false,gated:false};for(const o of D.nameTopic('branch',t)){labels.add(o.label);visit(o.reply)}}for(let i=0;i<3;i++){c.data.topicN=i;c.state={n:0,done:true,gated:false};for(const o of D.nameTopic('branch',t)){labels.add(o.label);visit(o.reply)}c.data.topicN=i;c.state={n:0,done:false,gated:true};for(const o of D.nameTopic('branch',t)){labels.add(o.label);visit(o.reply)}}}
for(const o of D.storyFollow({id:'branch'})){labels.add(o.label);visit(o.reply)}
function strings(v){if(typeof v==='string'&&/[А-Яа-яЁё]/u.test(v))authored.add(v);else if(v&&typeof v==='object')for(const s of Object.values(v))strings(s)}
strings(D.CONTEXT_STORY_CHOICES);strings(D.CONTEXT_AUTO_CHOICES);strings(D.CONTEXT_INITIATIVE_CHOICES);
assert.equal(variants.size,1454);assert.equal(labels.size,104);const text=D.display||L.text;c.state={n:6,done:true,gated:false};assert.equal(c.window.TowerboundLiraName.conceal('Мирель'),'Мирель');
for(const value of [...variants,...labels,...authored])assert.equal(text(value),value,'Russian source and recordings remain byte-identical');
L.setLanguage('en');const failures=[...variants,...labels,...authored].filter(v=>text(v)===v);
const reward=Array.from(variants).find(v=>v.includes('Первая буква моего имени'));
if(!/Letter unlocked: «М» · \+25 ◆/.test(text(reward+' ✦ Открыта буква «М» · +25 ◆')))failures.push('actual letter reward metadata is not translated');
if(!text(reward+' (Буква пока закрыта.)').endsWith('(Letter still locked.)'))failures.push('locked letter metadata is not translated');
const phrases={
'Епископ · ур. 34 · достигнутый этаж 56 · Поражение · Обычный':'Bishop · lv. 34 · highest floor 56 · Defeat · Normal',
'· Доступ до 1/1/2027, 3:35:51 AM':'· Access until 1/1/2027, 3:35:51 AM',
'Глава ·':'Leader ·',
'Атаковать':'Attack',
'Рейд · ровно 3 карты · 1 попытка в час':'Raid · exactly 3 cards · 1 attempt per hour',
'Правила рейда':'Raid rules',
'из 50,000,000':'of 50,000,000',
'Позиция определяется порядком глобального рейтинга; показано не более 100 опубликованных игроков. Показатели силы и максимального этажа берутся из опубликованных данных.':'Position follows the global ranking order; up to 100 published players are shown. Power and highest floor come from published data.'
};
for(const [ru,en] of Object.entries(phrases))if(S.text(ru)!==en)failures.push(ru+' => '+S.text(ru));
const ui=read('rpg-rework-ui.js'),marker='const SHOP_PRODUCT_META=Object.freeze(',from=ui.indexOf(marker)+marker.length,to=ui.indexOf('const SHOP_ACTIVE_IDS',from),meta=vm.runInNewContext('('+ui.slice(from,to).trim().replace(/\);?\s*$/,'')+')');
assert.equal(Object.keys(meta).length,22);
for(const [id,m] of Object.entries(meta))for(const key of ['name','description','group'])if(S.text(m[key])===m[key])failures.push('Untranslated shop '+id+' '+key);
for(const n of [10,25,35,50])if(S.text(meta['heal_'+n].description)!=='Restores '+n+'% of maximum health')failures.push('Incorrect healing shop copy '+n);
if(!/150–250/.test(meta.pity_token.description)||!S.text(meta.pity_token.description).includes('150–250'))failures.push('Pity token must disclose eligible floors in both languages');
for(const [ru,en] of [['Серебро','Silver'],['ТОРГОВЫЙ ЗАЛ БАШНИ','TOWER MARKET'],['ПРЕМИАЛЬНАЯ ЛАВКА','PREMIUM SHOP'],['В ПОЯС','TO BELT']])if(S.text(ru)!==en)failures.push('Untranslated native control '+ru);
if(failures.length){console.error(failures.length+' untranslated or incorrect texts; '+failures.slice(0,20).join('\n'));process.exitCode=1}else console.log('PASS '+variants.size+' unique composed replies, '+labels.size+' labels, '+authored.size+' distinct contextual strings, '+Object.keys(phrases).length+' social values, 22 shop products x 3 fields, four potion fractions, raw native shop controls, Russian unchanged');
