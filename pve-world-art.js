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
 const grounded=key==='wolf'||key==='golem';
 img.style.rotate=grounded?'0deg':(dx<0?-1:1)*(angle-2)*-9+'deg';
 img.style.scale=dx<0?'-1 1':'1 1';
 const canvas=figure.querySelector('canvas.pet-motion');if(canvas&&grounded){canvas.style.rotate=img.style.rotate;canvas.style.scale=img.style.scale;}
 if(img.getAttribute('src')!==src&&(!grounded||!img.dataset.petFallback))img.src=src;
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
// Alpha bounds from the approved art, cached once per URL. This is purely
// presentation geometry; game state and familiar age/powers are never changed.
const petSilhouetteCache=new Map();
function alphaBox(img){
 if(!img?.complete||!img.naturalWidth||!img.naturalHeight)return null;
 const key=img.currentSrc||img.src;if(petSilhouetteCache.has(key))return petSilhouetteCache.get(key);
 let result=null;
 try{
  const c=img.ownerDocument.createElement('canvas');c.width=c.height=64;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,64,64);
  const a=ctx.getImageData(0,0,64,64).data;let x0=64,y0=64,x1=-1,y1=-1;
  for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(a[(y*64+x)*4+3]>100){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  if(x1>=x0&&y1>=y0)result={x0:x0/64,y0:y0/64,x1:(x1+1)/64,y1:(y1+1)/64};
 }catch(_){}
 if(petSilhouetteCache.size>=128)petSilhouetteCache.clear();petSilhouetteCache.set(key,result);return result;
}
// The battle stage can be magnified by CSS on mobile. Convert viewport
// measurements to the field's own absolute-positioning coordinate system;
// mixing the two produces a growing vertical error near the floor.
function fieldSpace(field){
 const rect=field.getBoundingClientRect(),sx=rect.width/field.offsetWidth,sy=rect.height/field.offsetHeight;
 if(!(Number.isFinite(sx)&&sx>0&&Number.isFinite(sy)&&sy>0))return null;
 return {left:rect.left,top:rect.top,sx,sy,width:field.clientWidth,height:field.clientHeight,clientLeft:field.clientLeft,clientTop:field.clientTop};
}
function renderedArtBox(img,origin){
 const a=alphaBox(img);if(!a)return null;
 const rect=img.getBoundingClientRect(),style=img.ownerDocument.defaultView.getComputedStyle(img);
 if(style.objectFit!=='contain'||!rect.width||!rect.height)return null;
 const pos=style.objectPosition.split(' ').map(v=>/^[-+]?\d+(?:\.\d+)?%$/.test(v)?parseFloat(v)/100:NaN);
 if(pos.length!==2||!pos.every(Number.isFinite))return null;
 const localW=rect.width/origin.sx,localH=rect.height/origin.sy,scale=Math.min(localW/img.naturalWidth,localH/img.naturalHeight);
 const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
 const x=(rect.left-origin.left)/origin.sx-origin.clientLeft+(localW-w)*pos[0],y=(rect.top-origin.top)/origin.sy-origin.clientTop+(localH-h)*pos[1];
 return {left:x+w*a.x0,right:x+w*a.x1,top:y+h*a.y0,bottom:y+h*a.y1};
}
function groundGeometry(field,hero,pet,age,enemyBoxes,hudTop,flipped){
 const F=field.width,H=field.height,heroHeight=hero.bottom-hero.top;
 if(!(F>0&&H>0&&heroHeight>0&&pet.x1>pet.x0&&pet.y1>pet.y0))return null;
 const growth=[.30,.35,.39,.43,.45][Math.max(0,Math.min(4,age-1))]||.30;
 const foot=Math.min(hero.bottom,hudTop-4,H-4),px0=flipped?1-pet.x1:pet.x0,px1=flipped?1-pet.x0:pet.x1;
 const visibleW=px1-px0,visibleH=pet.y1-pet.y0;
 // The actual square image has transparent padding, and the animated canvas
 // compresses it a little further. Size from visible body, not the file box.
 let size=Math.min(F*.33,H*.40,heroHeight*growth/(visibleH*.88));
 let corridorRight=Math.min(F-4,F*.55);
 for(const e of enemyBoxes)if(e.bottom>foot-visibleH*size-3&&e.top<foot+3&&e.right>hero.right-4)corridorRight=Math.min(corridorRight,e.left-4);
 // The protected hero half is an available depth plane: allow a small natural
 // overlap BEHIND the hero, never in front of the enemy or its click target.
 const corridorLeft=Math.max(4,hero.left+(hero.right-hero.left)*.48);
 const gap=corridorRight-corridorLeft;
 if(gap<12)return null;
 size=Math.min(size,gap/visibleW);
 if(size<12)return null;
 const footprint=size*visibleW;
 const center=Math.max(corridorLeft+footprint/2,Math.min(hero.right+footprint*.30,corridorRight-footprint/2));
 const left=center-size*(px0+px1)/2,top=foot-size*pet.y1;
 return {size,left,top,foot,shadowX:(px0+px1)/2*100,shadowW:visibleW*75,shadowY:pet.y1*100,rigOffset:(pet.y1-(.06+.88*pet.y1))*100};
}
function placeGroundCompanion(field,figure){
 const heroStage=field.querySelector('.new-hero-stage'),heroImg=heroStage?.querySelector('.new-hero-stage-img'),img=figure.querySelector('img'),bounds=alphaBox(img);
 if(!bounds||img.dataset.petFallback||!heroImg)return false;
 const rect=fieldSpace(field);if(!rect)return false;const hero=renderedArtBox(heroImg,rect);if(!hero)return false;
 const hud=field.querySelector('.new-hero-side'),hudRect=hud?.getBoundingClientRect();
 const hudTop=hudRect?.height?Math.max(0,(hudRect.top-rect.top)/rect.sy-rect.clientTop):rect.height;
 const enemyBoxes=[...field.querySelectorAll('.new-enemy-item .new-enemy-img')].map(e=>renderedArtBox(e,rect)).filter(Boolean);
 const result=groundGeometry(rect,hero,bounds,Number(figure.dataset.age)||1,enemyBoxes,hudTop,img.style.scale.startsWith('-'));
 if(!result)return false;
 for(const [name,value] of Object.entries({'--tb-pet-size':result.size+'px','--tb-pet-left':result.left+'px','--tb-pet-top':result.top+'px','--tb-pet-shadow-x':result.shadowX+'%','--tb-pet-shadow-w':result.shadowW+'%','--tb-pet-shadow-y':result.shadowY+'%','--tb-pet-rig-top':result.rigOffset+'%'}))figure.style.setProperty(name,value);
 figure.dataset.tbGroundCompanion='true';return true;
}
let companionWatch=null;
function sync(host,location,familiar,age=1){
 if(!host?.classList.contains('tb-perspective-pve'))return false;
 const p=profile(location?.src),field=host.querySelector('.new-battle-middle');if(!field)return false;
 host.dataset.worldBiome=p.biome;host.dataset.worldArena=String(p.id);host.style.setProperty('--world-rim',p.rim);host.style.setProperty('--world-zoom',p.zoom+'%');
 let foreground=field.querySelector('.tb-world-foreground');if(!foreground){foreground=field.ownerDocument.createElement('img');foreground.className='tb-world-foreground';foreground.alt='';foreground.setAttribute('aria-hidden','true');foreground.decoding='async';field.prepend(foreground);}
 foreground.src=foregroundArt[p.biome]||foregroundArt.stone;foreground.dataset.side=p.id%2===0?'left':'right';
 companionWatch?.();companionWatch=null;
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
  img.onerror=()=>{img.onerror=null;if(familiar==='wolf'||familiar==='golem'){img.dataset.petFallback='true';delete figure.dataset.tbGroundCompanion;}img.src=f.src;};
  figure.append(img);
  field.append(figure);
  const ground=familiar==='wolf'||familiar==='golem',view=d.defaultView,heroImg=field.querySelector('.new-hero-stage-img'),groundImages=ground?[heroImg,...field.querySelectorAll('.new-enemy-item .new-enemy-img')].filter(Boolean):[];
  let observer,pending=0;
  const position=()=>{
   pending=0;
   if(!figure.isConnected){dispose();return;}
   placeCompanion(field,figure);
   faceTarget(field,figure,familiar);
   if(ground){const flip=img.style.scale;if(placeGroundCompanion(field,figure)){faceTarget(field,figure,familiar);if(flip!==img.style.scale)placeGroundCompanion(field,figure);}else delete figure.dataset.tbGroundCompanion;}
  };
  const schedule=()=>{if(!pending&&view?.requestAnimationFrame)pending=view.requestAnimationFrame(position);};
  const dispose=()=>{observer?.disconnect();img.removeEventListener('load',schedule);for(const art of groundImages)art.removeEventListener('load',schedule);if(pending)view?.cancelAnimationFrame(pending);pending=0;if(companionWatch===dispose)companionWatch=null;};
  if(ground){companionWatch=dispose;img.addEventListener('load',schedule);for(const art of groundImages)art.addEventListener('load',schedule);if(view?.ResizeObserver){observer=new view.ResizeObserver(schedule);observer.observe(field);for(const art of groundImages)observer.observe(art);}}
  position();
  schedule();
 }
 return true;
}
return Object.freeze({profile,scaleEnemy,familiarArt,foregroundArt,sync});
});
