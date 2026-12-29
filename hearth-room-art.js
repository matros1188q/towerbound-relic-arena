/* Original TowerBound rank-room concept art. Presentation-only geometry.
 * Canonical saved positions remain integers (existing gesture x14–86/y38–92);
 * legacy/imported x/y0–100 also render by a continuous reversible map.
 * No progression, inventory, saving or game state is owned by this module. */
(function(root){
'use strict';
const DATA=[[0,0,"ordinary-living.webp",825,776,[[0.0752,0.7152],[0.4994,0.5206],[0.9236,0.7152],[0.4982,0.9407]]],[0,5,"ordinary-pets.webp",827,776,[[0.0653,0.7165],[0.4994,0.5258],[0.9359,0.7216],[0.4994,0.9394]]],[1,0,"rare-living.webp",599,587,[[0.0551,0.7291],[0.5025,0.5588],[0.9432,0.7308],[0.5025,0.937]]],[1,1,"rare-bedroom.webp",603,588,[[0.058,0.7279],[0.4975,0.5748],[0.942,0.7296],[0.4975,0.9371]]],[1,5,"rare-pets.webp",598,587,[[0.0535,0.7308],[0.5,0.5792],[0.9398,0.7342],[0.5,0.937]]],[2,0,"epic-living.webp",680,476,[[0.0676,0.6954],[0.5176,0.5756],[0.9397,0.6954],[0.5176,0.9265]]],[2,1,"epic-bedroom.webp",683,476,[[0.0688,0.6849],[0.5095,0.5945],[0.9297,0.687],[0.5095,0.9286]]],[2,2,"epic-library.webp",679,483,[[0.0574,0.7122],[0.514,0.5714],[0.9367,0.7122],[0.514,0.9193]]],[2,5,"epic-pets.webp",685,483,[[0.0701,0.7143],[0.5036,0.5735],[0.9358,0.7143],[0.5051,0.9234]]],[3,0,"legendary-living.webp",581,432,[[0.0775,0.7477],[0.5146,0.5926],[0.9277,0.7477],[0.5112,0.9167]]],[3,1,"legendary-bedroom.webp",584,430,[[0.0788,0.7233],[0.5137,0.5488],[0.9349,0.7233],[0.5103,0.914]]],[3,2,"legendary-library.webp",590,430,[[0.0797,0.7302],[0.5017,0.586],[0.9271,0.7279],[0.5034,0.9186]]],[3,3,"legendary-hall.webp",582,433,[[0.0704,0.7159],[0.5241,0.582],[0.9313,0.7229],[0.5189,0.9192]]],[3,5,"legendary-pets.webp",582,432,[[0.0722,0.7269],[0.5086,0.5926],[0.9347,0.7315],[0.512,0.919]]],[4,0,"godlike-living.webp",566,407,[[0.0618,0.7322],[0.5035,0.6069],[0.9311,0.7322],[0.5035,0.9214]]],[4,1,"godlike-bedroom.webp",565,401,[[0.0708,0.7232],[0.5027,0.586],[0.9345,0.7232],[0.5027,0.9102]]],[4,2,"godlike-library.webp",565,407,[[0.0673,0.7273],[0.5009,0.5921],[0.9345,0.7273],[0.5009,0.9165]]],[4,3,"godlike-hall.webp",567,421,[[0.06,0.7221],[0.4991,0.5724],[0.9312,0.7268],[0.4991,0.9145]]],[4,4,"godlike-observatory.webp",566,421,[[0.0671,0.7173],[0.5053,0.5629],[0.9399,0.7173],[0.5071,0.9145]]],[4,5,"godlike-pets.webp",573,421,[[0.0663,0.715],[0.5044,0.5582],[0.9354,0.7173],[0.5044,0.9145]]]];
const records=new Map();
for(const [rank,room,name,width,height,pairs] of DATA){
 const floor=Object.freeze(Object.fromEntries(['left','rear','right','front'].map((k,i)=>[k,Object.freeze(pairs[i].slice())])));
 const entry=Object.freeze({rank,room,path:'./assets/hearth/rank-rooms/'+name,width,height,aspect:width/height,floor});
 records.set(rank+':'+room,entry);
}
const get=(rank,room)=>Number.isInteger(rank)&&Number.isInteger(room)?records.get(rank+':'+room)||null:null;
const preview=(rank,room)=>Number.isInteger(rank)&&rank>=0&&rank<=4&&Number.isInteger(room)&&room>=0&&room<=5?get(room===5?rank:Math.max(rank,room),room):null;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
function linear(x,x0,x1,y0,y1){return y0+(y1-y0)*(x-x0)/(x1-x0)}
function piecewise(x,xs,ys){
 let i=0;
 while(i<xs.length-2&&x>xs[i+1])i++;
 return linear(x,xs[i],xs[i+1],ys[i],ys[i+1]);
}
const wallY=x=>Math.round(51+Math.abs(50-x)*.47);
const CANON_X=Object.freeze([0,14,50,86,100]);
function xKnots(entry){
 const f=entry.floor,center=(f.rear[0]+f.front[0])*50;
 return [14.5,16,center,84,85.5];
}
const projectX=(entry,x)=>piecewise(x,CANON_X,xKnots(entry));
const reverseX=(entry,x)=>piecewise(x,xKnots(entry),CANON_X);
function floorBand(entry,displayX){
 if(!entry)return [51+Math.abs(50-displayX)*.47,92-Math.abs(50-displayX)*.53];
 const {left,rear,right,front}=entry.floor;
 const x=clamp(displayX/100,left[0],right[0]);
 const interpolate=middle=>x<=middle[0]?linear(x,left[0],middle[0],left[1],middle[1]):linear(x,middle[0],right[0],middle[1],right[1]);
 return [interpolate(rear)*100,interpolate(front)*100];
}
function yKnots(entry,x,displayX){
 // All approved artwork has a safe convex floor guide. Map the entire legacy
 // rectangle continuously, rather than silently clamping old saved anchors.
 const [rear,front]=floorBand(entry,displayX),depth=front-rear;
 const back=rear+Math.min(1.2,depth*.12);
 const wallUpper=Math.max(39,back-28),wallGesture=wallUpper+(back-wallUpper)*.22;
 return {source:[0,38,wallY(x),92,100],target:[wallUpper,wallGesture,back,front-Math.min(1.8,depth*.18),front-Math.min(.6,depth*.06)]};
}
function display(entry,x,y){
 if(!entry)return [x,y];
 const px=projectX(entry,x),v=yKnots(entry,x,px);
 return [px,piecewise(y,v.source,v.target)];
}
function inverse(entry,px,py){
 if(!entry)return [px,py];
 const x=reverseX(entry,px),v=yKnots(entry,x,px);
 return [x,piecewise(py,v.target,v.source)];
}
function actor(entry,x,y){
 if(!entry)return [x,y];
 // Ambient actors have no persisted placement. Keep their feet on the floor,
 // including back-row canonical spots that were above an old floor seam.
 const px=projectX(entry,x),[rear,front]=floorBand(entry,px),depth=front-rear;
 const top=rear+Math.min(1.5,depth*.15),bottom=front-Math.min(1.8,depth*.18);
 return [px,linear(clamp(y,54,94),54,94,top,bottom)];
}
function drag(entry,x,y,dx,dy){
 const [px,py]=display(entry,x,y);
 // Existing gesture limits apply only to an explicit move; ordinary rendering
 // never writes or clamps the stored values.
 const qx=entry?clamp(px+dx,projectX(entry,14),projectX(entry,86)):px+dx;
 const [cx,cy]=inverse(entry,qx,py+dy);
 return [clamp(Math.round(cx),14,86),clamp(Math.round(cy),38,92)];
}
function stageStyle(entry){
 return entry?'background-image:url('+entry.path+');background-size:100% 100%;background-position:50% 50%;aspect-ratio:'+entry.width+'/'+entry.height+';--hh-art-aspect-number:'+entry.aspect.toFixed(7)+';--hh-art-native-width:'+entry.width+'px;':'';
}
function planStyle(entry){
 return entry?'--room-art:url('+entry.path+');--room-size:contain;--room-pos:50% 50%;':'';
}
const defaultZoom=(entry,portrait)=>portrait&&(!entry||entry.aspect>=1.17)?1:0;
// Image loading is separate from all geometry. A missing or undecodable image
// never activates the new geometry, allowing the unmodified legacy atlas path.
const loaded=new Set(),pending=new Map(),failed=new Map();
const RETRY_COOLDOWN_MS=15000,LOAD_TIMEOUT_MS=20000,MAX_ATTEMPTS=3;
const monotonicNow=()=>typeof root.performance?.now==='function'?root.performance.now():Date.now();
const key=e=>e.rank+':'+e.room;
function ready(rank,room){
 const entry=get(rank,room);
 return entry&&loaded.has(key(entry))?entry:null;
}
function ensure(rank,room,options){
 const entry=get(rank,room);
 if(!entry||typeof root.Image!=='function')return Promise.resolve(null);
 const id=key(entry);
 if(loaded.has(id))return Promise.resolve(entry);
 if(pending.has(id))return pending.get(id);
 const previous=failed.get(id);
 // Ordinary redraws, plans and miniatures never restart a failed download.
 // Explicit room entry can retry after a cooldown, at most three attempts/session.
 if(previous&&(options?.retry!==true||previous.count>=MAX_ATTEMPTS||monotonicNow()-previous.at<RETRY_COOLDOWN_MS))return Promise.resolve(null);
 const img=new root.Image();
 const work=new Promise(resolve=>{
  let settled=false,timer;
  const finish=ok=>{
   if(settled)return;settled=true;clearTimeout(timer);img.onload=img.onerror=null;
   const good=ok&&img.naturalWidth===entry.width&&img.naturalHeight===entry.height;
   if(good){loaded.add(id);failed.delete(id);}
   else failed.set(id,{count:(previous?.count||0)+1,at:monotonicNow()});
   resolve(good?entry:null);
  };
  timer=setTimeout(()=>finish(false),LOAD_TIMEOUT_MS);
  img.onload=()=>typeof img.decode==='function'?Promise.resolve().then(()=>img.decode()).then(()=>finish(true),()=>finish(false)):finish(true);
  img.onerror=()=>finish(false);
  try{img.src=entry.path;}catch{finish(false);}
 });
 pending.set(id,work);
 work.then(()=>{if(pending.get(id)===work)pending.delete(id)});
 return work;
}
root.TBHearthRoomArt=Object.freeze({get,preview,display,inverse,actor,drag,floorBand,wallY,stageStyle,planStyle,defaultZoom,ready,ensure});
})(globalThis);
