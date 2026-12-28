/* TowerBound's 50 existing arena paintings, audited as thumbnails.
   Per-arena horizon and light direction; no replacement of the user's art. */
(function(w,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else w.TowerboundPveWorldArt=api;})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const data=[
[.74,'#b4d2ec','stone'],[.73,'#dc6859','stone'],[.68,'#b7d1ca','stone'],[.70,'#e4b265','stone'],[.69,'#d7c6a9','forest'],[.69,'#b68be9','stone'],[.71,'#a5bacd','stone'],[.72,'#e46f64','stone'],[.68,'#b5cef1','forest'],[.69,'#e0c995','forest'],
[.65,'#ef8158','ember'],[.63,'#f59666','ember'],[.67,'#f5a46d','ember'],[.67,'#e6aa85','ember'],[.66,'#f1a26d','ember'],[.69,'#e8a654','ember'],[.70,'#db8576','ember'],[.65,'#fa955d','ember'],[.68,'#db9c8b','ember'],[.70,'#e8a95c','ember'],
[.66,'#85b9eb','water'],[.65,'#b4a8d1','water'],[.64,'#64d3e2','water'],[.65,'#75d9ac','water'],[.69,'#c7afab','water'],[.68,'#8bd4e4','water'],[.66,'#6ac8ed','water'],[.68,'#d7b6e3','water'],[.68,'#a5d8e8','water'],[.70,'#d9c198','stone'],
[.65,'#f1d2b2','stone'],[.65,'#f2a267','ember'],[.70,'#d89870','ember'],[.67,'#dcc181','stone'],[.64,'#a1cce8','frost'],[.65,'#84dafb','frost'],[.70,'#b4a7ed','frost'],[.69,'#bed2e5','frost'],[.70,'#b7a0ed','void'],[.68,'#dbc3ed','void'],
[.65,'#e68c89','void'],[.65,'#e4a080','void'],[.71,'#c587ed','forest'],[.69,'#d7b2ae','forest'],[.72,'#c5b9ab','stone'],[.70,'#d5c3a2','stone'],[.68,'#b7aaf3','void'],[.65,'#a0b9fa','void'],[.70,'#da9ec9','void'],[.68,'#ff977d','void']
];
function profile(src){const m=String(src||'').match(/vault-(\d{2})\.webp/i),id=Number(m?.[1]),row=data[id-1]||[.68,'#cbb69b','stone'];return {id:Number.isInteger(id)&&id>=1&&id<=50?id:0,sourceHorizon:row[0],rim:row[1],biome:row[2],zoom:Math.round(Math.min(1.48,Math.max(1.08,.44/(1-row[0])))*100)};}
function faceTarget(field,figure,key){
 const img=figure.querySelector('img');
 const enemy=field.querySelector('.new-enemy-item.selected .new-enemy-img') ||
             field.querySelector('.new-enemy-item.selected, .new-enemy-item');
 const a=figure.getBoundingClientRect(), b=enemy?.getBoundingClientRect();
 const dx=b ? b.left+b.width/2-a.left-a.width/2 : -1;
 const dy=b ? b.top+b.height/2-a.top-a.height/2 : -1;
 const threshold=Math.abs(dx)*0.45;
 const angle=dy < -threshold ? 3 : dy > threshold ? 1 : 2;
 const src='./assets/familiars/ages/'+key+'-'+figure.dataset.age+'.webp';
 img.style.rotate=(dx<0?-1:1)*(angle-2)*-9+'deg';
 img.style.scale=dx<0?'-1 1':'1 1';
 if(img.getAttribute('src')!==src)img.src=src;
}
const combatNames=Object.freeze({wolf:'ash-wolf',raven:'dusk-raven',bat:'night-bat',golem:'rune-golem',owl:'eclipse-owl'});
const familiarArt=Object.freeze({
 wolf:{name:'Пепельный волк',src:'./assets/characters/enemies/ash-wolf.png',portrait:false},
 raven:{name:'Ворон сумрака',src:'./assets/ui/visual210/world/ravens.webp',portrait:true},
 bat:{name:'Ночная летучая мышь',src:'./assets/familiars/bat.webp',portrait:true},
 golem:{name:'Каменный фамильяр',src:'./assets/characters/enemies/rune-golem.png',portrait:false},
 owl:{name:'Сова затмения',src:'./assets/familiars/owl.webp',portrait:true}
});
function scaleEnemy(enemy){const words=[enemy?.mobId,enemy?.id,enemy?.name,enemy?.role].join(' ').toLowerCase();if(enemy?.type==='boss'||/golem|colossus|minotaur|titan|голем|колосс|минотавр/.test(words))return 100;if(/bat|imp|goblin|raven|spider|волк|летучая|бес|гоблин|ворон|паук/.test(words))return 84;return enemy?.type==='elite'||enemy?.role==='tank'?100:96;}
const foregroundArt=Object.freeze(Object.fromEntries(['stone','forest','ember','frost','water','void'].map(biome=>[biome,'./assets/ui/pve-foreground/'+biome+'.webp'])));
// Keep the familiar above the current deck/history rail (which grows during battle).
// Work only on its own absolute position, without reserving any new space.
function placeCompanion(field,figure){
 if(!field||!figure||!figure.isConnected)return;
 const rail=field.querySelector('.tb-card-history-rail'),box=field.getBoundingClientRect();
 if(!rail||!box.height)return;
 const hud=rail.getBoundingClientRect();if(!hud.height)return;
 const gap=8,height=figure.getBoundingClientRect().height||54;
 const bottom=Math.max(0,box.bottom-hud.top+gap);
 figure.style.setProperty('--tb-companion-bottom',Math.max(0,Math.min(bottom,box.height-height-4))+'px');
}
function sync(host,location,familiar,age=1){
 if(!host?.classList.contains('tb-perspective-pve'))return false;
 const p=profile(location?.src),field=host.querySelector('.new-battle-middle');if(!field)return false;
 host.dataset.worldBiome=p.biome;host.dataset.worldArena=String(p.id);host.style.setProperty('--world-rim',p.rim);host.style.setProperty('--world-zoom',p.zoom+'%');
 let foreground=field.querySelector('.tb-world-foreground');if(!foreground){foreground=field.ownerDocument.createElement('img');foreground.className='tb-world-foreground';foreground.alt='';foreground.setAttribute('aria-hidden','true');foreground.decoding='async';field.prepend(foreground);}
 foreground.src=foregroundArt[p.biome]||foregroundArt.stone;foreground.dataset.side=p.id%2===0?'left':'right';
 field.querySelector('.tb-world-companion')?.remove();
 const f=Object.hasOwn(combatNames,familiar) && familiarArt[familiar];
 if(f){
  const d=host.ownerDocument,figure=d.createElement('figure'),img=d.createElement('img');
  figure.className='tb-world-companion';
    const form=age?.life?.form||age?.age||age;
  figure.dataset.creature=familiar;
  figure.dataset.age=String([1,2,3,4,5].includes(form)?form:1);
  figure.title=age?.life?.name||f.name;
  figure.setAttribute('aria-label',figure.title);
  img.alt=f.name;
  img.style.height='100%';
  img.onerror=()=>{img.onerror=null;img.src=f.src;};
  figure.append(img);
  field.append(figure);
  const position=()=>{
   if(!figure.isConnected)return;
   placeCompanion(field,figure);
   faceTarget(field,figure,familiar);
  };
  position();
  d.defaultView?.requestAnimationFrame?.(position);
 }
 return true;
}
return Object.freeze({profile,scaleEnemy,familiarArt,foregroundArt,sync});
});
