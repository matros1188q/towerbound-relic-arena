'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const M=require('../aaa-lira-gameplay-voice.js'),V=require('../aaa-character-voice.js');
const root=path.join(__dirname,'..'),w={};vm.runInNewContext(fs.readFileSync(path.join(root,'character-voice-manifest.js'),'utf8'),{window:w});const manifest=w.TowerboundCharacterVoiceManifest;
for(const [group,count] of Object.entries({win:20,lose:5,'refine-success':10,'refine-fail':10,legendary:20})){const entries=Object.entries(manifest.lines).filter(([id])=>id.startsWith('lira:event:'+group+':'));assert.equal(entries.length,count,group);for(const [id,e] of entries){assert.equal(e.actorName,'Лира');assert(V.clipFor(manifest,id,'ru','Лира'));if(group==='legendary')assert(e.text.trim().split(/\s+/).length>=5&&e.text.trim().split(/\s+/).length<=10,id);}}
for(const id of ['refine-max','boss-first','godlike','spec-unlock'])assert(manifest.lines['lira:event:'+id]);
const hero={id:'h',classId:'assassin',gender:'female'},item=(slot,extra={})=>({type:'equipment',rarity:'Легендарная',slot,...extra});
const types=[
 [item('weapon',{classId:'assassin',weaponType:'sword'}),'dagger'],[item('weapon',{classId:'destroyer',branchId:'fists',weaponType:'sword'}),'fists'],
 [item('weapon',{classId:'destroyer',branchId:'greatsword',weaponType:'sword'}),'greatsword'],[item('weapon',{classId:'destroyer',branchId:'wand_shield'}),'wand'],
 [item('weapon',{classId:'duelist',branchId:'dual_swords'}),'sword'],[item('weapon',{classId:'duelist',branchId:'rapier'}),'rapier'],[item('weapon',{classId:'bishop',weaponType:'staff'}),'staff'],
 [item('weapon',{classId:'destroyer',name:'Легендарный молот'}),'hammer'],[item('weapon',{classId:'destroyer',name:'Легендарная булава'}),'mace'],[item('weapon',{classId:'elemental',name:'Гримуар'}),'grimoire'],
 [item('offhand',{classId:'elemental',offhandType:'focus'}),'grimoire'],[item('offhand',{classId:'bishop',offhandType:'shield'}),'shield'],[item('offhand',{classId:'shaman',offhandType:'focus'}),'focus'],
 [item('chest',{classId:'bishop',armorType:'mantle'}),'mantle'],[item('chest',{classId:'dragonkin',armorType:'mantle'}),'armor'],[item('chest'),'armor'],[item(2),'helmet'],[item(3),'boots'],[item(4),'gloves'],[item(5),'amulet'],[item(7),'ring'],[item(8),'belt']
];
for(const [i,t] of types){assert.equal(M.equipmentKind(i,hero),t);assert(manifest.lines['lira:event:legendary:'+t]);}
assert.equal(M.equipmentKind({...item('weapon'),rarity:'Редкая'},hero),null);assert.equal(M.equipmentKind({type:'craft_material',rarity:'Легендарная',slot:'weapon'},hero),null);
let spoken=[],scope=true,muted=false,busy=false,dialogue=false,clock=0,scheduled=[],callbacks=0;
const win={document:{hidden:false},localStorage:{getItem:()=>muted?'0':null}};
const p=M.create({win,manifest:()=>manifest,language:()=>'ru',random:()=>0,now:()=>clock,play:(id,key,scope)=>{assert(scope());spoken.push(id);busy=true;return true;},busy:()=>busy,dialogue:()=>dialogue,cancel:()=>busy=false,timer:f=>{scheduled.push(f);return scheduled.length;},clear:()=>{}});
for(let i=0;i<40;i++){busy=false;assert(p.emit('win',{hero,token:{},scope:()=>scope,interrupt:true}));}
assert.equal(new Set(spoken.slice(0,20)).size,20);assert(!spoken.some((id,i)=>i>0&&spoken[i-1]===id));
const token={};busy=false;assert(p.emit('win',{hero,token,scope:()=>scope,interrupt:true}));assert(!p.emit('win',{hero,token,scope:()=>scope,interrupt:true}));assert(p.emit('legendary',{hero,token,item:item('boots'),scope:()=>scope}));assert.equal(p.pending(),1);assert(p.after(()=>callbacks++,()=>scope));assert.equal(p.pending(),2);
busy=false;scheduled.shift()();assert.equal(spoken.at(-1),'lira:event:legendary:boots');assert.equal(callbacks,0);
busy=false;scheduled.shift()();assert.equal(callbacks,1);
busy=false;dialogue=true;const n=spoken.length;assert(p.emit('lose',{hero,token:{},scope:()=>scope,interrupt:true}));assert.equal(spoken.length,n);scope=false;dialogue=false;scheduled.shift()();assert.equal(spoken.length,n);assert.equal(p.pending(),0);
scope=true;muted=true;assert(!p.emit('refine-success',{hero,token:{},scope:()=>scope,interrupt:true}));muted=false;
const ui=fs.readFileSync(path.join(root,"rpg-rework-ui.js"),"utf8");assert.match(ui,/branch==="greatsword"\)artKey="weapon"/);assert.match(ui,/branch==="wand_shield"\)return EQUIPMENT_ART_ROOT\+"elemental\/wand_/);
const files=[];class Audio{play(){files.push(this.src);return Promise.resolve()};pause(){};load(){};removeAttribute(){}}
const vp=V.createPlayer({win:{Audio,document:{hidden:false},localStorage:{getItem:()=>muted?'0':null},setInterval:()=>1,clearInterval(){}},manifest:()=>manifest,prefs:()=>({sound_enabled:true}),language:()=>'ru',speechBusy:()=>false});
assert(!vp.playEvent('lira:event:win:01','a',()=>true));vp.gesture({isTrusted:true});assert(vp.playEvent('lira:event:win:01','a',()=>true));assert.match(files.at(-1),/event-win-01/);vp.cancel();muted=true;assert(!vp.playEvent('lira:event:win:02','b',()=>true));muted=false;
console.log('PASS 65 core + 4 extra exact Lira event clips, 20-item classification, nonrepeat, no stale or overlapping dialogue, mute, real transport path.');
