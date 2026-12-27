'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');const {test}=require('node:test');
const root=path.resolve(__dirname,'..');const read=p=>fs.readFileSync(path.join(root,p),'utf8');const ui=read('rpg-rework-ui.js');
test('approved card images rotate without duplicating assets and manifest follows actual runtime mapping',()=>{
 const raw=ui.match(/const ART_MAPPING=Object\.freeze\((\{[^\n]*\})\);/);assert(raw);
 const mapping=vm.runInNewContext('('+raw[1]+')');
 const manifest=JSON.parse(read('configs/cards/art_manifest.json'));
 const rows=Object.values(manifest).find(v=>Array.isArray(v)&&v.some(x=>x.id==='assassin_poison_edge'));
 assert(rows);const detailed=JSON.parse(read('assets/cards/art-manifest.json')).cards;
 const expected={assassin_poison_edge:'assassin_bleed.png',assassin_bleed:'assassin_poison_mastery.png',assassin_poison_mastery:'assassin_poison_edge.png'};
 for(const [id,file] of Object.entries(expected)){
  assert.equal(mapping[id],file,id);assert.equal(rows.find(r=>r.id===id).file,file,id+' manifest');assert.equal(detailed.find(r=>r.id===id).file,file,id+' detailed manifest');
  assert.equal(Object.values(mapping).filter(x=>x===file).length,1,id+' distinct base image');
 }
 assert.equal(mapping.assassin_poison_blade,'assassin_poison_blade.png');
});
test('server push unavailable never requests permission or writes settings',()=>{
 const a=ui.indexOf(' function pushPermissionLabel(){'),b=ui.indexOf(' function openBattleSettings(){',a);assert(a>=0&&b>a);
 for(const permission of ['default','granted','denied']){
  const messages=[];let calls=0;
  const context={window:{isSecureContext:true},navigator:{serviceWorker:{},userAgent:''},Notification:{permission,requestPermission(){calls++;return Promise.resolve(permission)}},notify:v=>messages.push(v),engine:{saveSettings(){calls++}},save(){calls++},render(){calls++}};
  vm.createContext(context);vm.runInContext(ui.slice(a,b)+';this.label=pushPermissionLabel;this.request=requestPushNotifications;',context);
  assert.match(context.label(),/Серверная доставка.*не подключена/i);
  context.request();assert.equal(calls,0);assert.match(messages[0],/серверная доставка/i);
 }
});
test('portrait and current familiar scene request only visible native art, not all backgrounds',()=>{
 const companion=read('lira-companion.js');assert.match(companion,/tb-lira-portrait[^>]*><img [^>]*(?:fetchpriority="high")[^>]*(?:decoding="async")/);
 const body=ui.slice(ui.indexOf(' function hallFamiliarMarkup'),ui.indexOf(' function towerTrailMarkup'));
 assert.match(body,/tb-hall-scene-backdrop/);assert.match(body,/tb-hall-creature[^>]+fetchpriority="high"/);
 assert.match(body,/tb-hall-scene-backdrop[^>]+fetchpriority="high"/);
});
