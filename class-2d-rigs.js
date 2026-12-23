/* Per-class skeletal mesh animation for TowerBound hero art v3. */
(function(w){
"use strict";const d=w.document;if(!d||w.__TB_CLASS_RIGS_V2__)return;w.__TB_CLASS_RIGS_V2__=1;
const W=512,H=512,C=16,R=20,F=1000/24;
const P={
assassin:{src:/image_1-Photoroom\.png/i,b:[["root",null,255,300,255,300,170],["torso","root",255,300,255,145,82],["head","torso",255,145,255,48,48],["leftUpperArm","torso",220,155,170,205,50],["leftForearm","leftUpperArm",170,205,105,270,38],["rightUpperArm","torso",295,155,345,195,52],["rightForearm","rightUpperArm",345,195,375,255,42],["leftHand","leftForearm",105,270,95,282,22],["rightHand","rightForearm",375,255,390,265,22],["leftThigh","root",235,300,215,390,52],["leftShin","leftThigh",215,390,205,485,36],["leftFoot","leftShin",205,485,220,495,22],["rightThigh","root",275,300,295,390,52],["rightShin","rightThigh",295,390,305,485,36],["rightFoot","rightShin",305,485,290,495,22],["coat","torso",255,180,255,440,66],["blade","leftHand",105,270,8,350,18]]},
bishop:{src:/image_2-Photoroom\(1\)\.png/i,b:[[ "root",null,255,315,255,315,180],["torso","root",255,315,255,160,86],["head","torso",255,160,255,72,52],["leftUpperArm","torso",210,165,170,195,54],["leftForearm","leftUpperArm",170,195,166,155,42],["rightUpperArm","torso",300,165,330,205,54],["rightForearm","rightUpperArm",330,205,290,235,42],["leftHand","leftForearm",166,155,166,170,22],["rightHand","rightForearm",290,235,270,245,22],["leftThigh","root",235,315,220,400,54],["leftShin","leftThigh",220,400,220,485,38],["leftFoot","leftShin",220,485,232,495,22],["rightThigh","root",275,315,290,400,54],["rightShin","rightThigh",290,400,290,485,38],["rightFoot","rightShin",290,485,305,495,22],["mantle","torso",255,190,255,465,76],["staff","leftHand",166,155,166,350,22]]},
dragonkin:{src:/image_3-Photoroom\.png/i,b:[["root",null,238,300,238,300,180],["torso","root",238,300,238,155,86],["head","torso",238,155,238,45,62],["leftUpperArm","torso",180,170,145,220,56],["leftForearm","leftUpperArm",145,220,155,285,44],["rightUpperArm","torso",292,170,320,220,56],["rightForearm","rightUpperArm",320,220,345,300,44],["leftHand","leftForearm",155,285,170,300,24],["rightHand","rightForearm",345,300,360,312,24],["leftThigh","root",210,300,185,390,58],["leftShin","leftThigh",185,390,175,475,40],["leftFoot","leftShin",175,475,190,485,22],["rightThigh","root",265,300,290,390,58],["rightShin","rightThigh",290,390,310,475,40],["rightFoot","rightShin",310,475,325,485,22],["tail","root",205,300,55,405,66],["blade","leftHand",155,285,450,220,25]]},
destroyer:{src:/image_4-Photoroom\.png/i,b:[["root",null,255,300,255,300,190],["torso","root",255,300,255,165,112],["head","torso",255,165,255,50,64],["leftUpperArm","torso",175,165,95,205,72],["leftForearm","leftUpperArm",95,205,52,285,62],["rightUpperArm","torso",335,165,415,205,72],["rightForearm","rightUpperArm",415,205,455,285,62],["leftHand","leftForearm",52,285,68,302,30],["rightHand","rightForearm",455,285,440,302,30],["leftThigh","root",220,305,185,395,72],["leftShin","leftThigh",185,395,170,485,48],["leftFoot","leftShin",170,485,190,495,28],["rightThigh","root",290,305,340,395,72],["rightShin","rightThigh",340,395,350,485,48],["rightFoot","rightShin",350,485,370,495,28],["armor","torso",255,205,255,365,86]]},
elemental:{src:/image_5-Photoroom\.png/i,b:[["root",null,255,285,255,285,175],["torso","root",255,285,255,175,88],["head","torso",255,175,255,105,52],["leftUpperArm","torso",205,185,145,145,58],["leftForearm","leftUpperArm",145,145,85,85,46],["rightUpperArm","torso",305,185,365,145,58],["rightForearm","rightUpperArm",365,145,425,85,46],["leftHand","leftForearm",85,85,70,70,24],["rightHand","rightForearm",425,85,440,70,24],["leftThigh","root",235,285,215,385,52],["leftShin","leftThigh",215,385,210,455,36],["leftFoot","leftShin",210,455,225,465,22],["rightThigh","root",275,285,295,385,52],["rightShin","rightThigh",295,385,300,455,36],["rightFoot","rightShin",300,455,285,465,22],["robe","torso",255,205,255,475,74]]},
shaman:{src:/image_6-Photoroom\.png/i,b:[["root",null,255,300,255,300,175],["torso","root",255,300,255,150,90],["head","torso",255,150,255,55,56],["leftUpperArm","torso",205,165,155,225,58],["leftForearm","leftUpperArm",155,225,112,305,48],["rightUpperArm","torso",305,165,355,225,58],["rightForearm","rightUpperArm",355,225,420,305,48],["leftHand","leftForearm",112,305,98,318,24],["rightHand","rightForearm",420,305,435,318,24],["leftThigh","root",225,300,195,395,58],["leftShin","leftThigh",195,395,190,485,40],["leftFoot","leftShin",190,485,205,495,22],["rightThigh","root",285,300,315,395,58],["rightShin","rightThigh",315,395,320,485,40],["rightFoot","rightShin",320,485,305,495,22],["spiritCloak","torso",255,190,255,420,76],["leftMace","leftHand",112,305,30,345,28],["rightMace","rightHand",420,305,485,345,28]]},
duelist:{src:/image_7-Photoroom\.png/i,b:[["root",null,255,300,255,300,170],["torso","root",255,300,255,145,82],["head","torso",255,145,255,48,48],["leftUpperArm","torso",220,155,170,205,50],["leftForearm","leftUpperArm",170,205,105,270,38],["rightUpperArm","torso",295,155,345,195,52],["rightForearm","rightUpperArm",345,195,375,255,42],["leftHand","leftForearm",105,270,95,282,22],["rightHand","rightForearm",375,255,390,265,22],["leftThigh","root",235,300,215,390,52],["leftShin","leftThigh",215,390,205,485,36],["leftFoot","leftShin",205,485,220,495,22],["rightThigh","root",275,300,295,390,52],["rightShin","rightThigh",295,390,305,485,36],["rightFoot","rightShin",305,485,290,495,22],["coat","torso",255,180,255,440,66],["rapier","leftHand",105,270,8,350,18],["shield","rightHand",375,255,455,205,32]]}
};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),rot=(p,o,a)=>{let c=Math.cos(a),s=Math.sin(a),x=p[0]-o[0],y=p[1]-o[1];return[o[0]+x*c-y*s,o[1]+x*s+y*c]},dist=(p,a,b)=>{let x=b[0]-a[0],y=b[1]-a[1],z=x*x+y*y||1,t=cl(((p[0]-a[0])*x+(p[1]-a[1])*y)/z,0,1);return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y)};
const ease=t=>(t=cl(t,0,1),t*t*(3-2*t));
function pose(k,m,t){let u=t/({attack:.82,hit:.44,death:1.05,victory:1.2}[m]||1),p={},s=(a,v)=>p[a]=v;
 if(m==="idle"){
  // Slow, readable breathing with a separate weight-shift rhythm.
  const breath=Math.sin(t*1.45),sway=Math.sin(t*.78),shift=Math.sin(t*.96),settle=Math.sin(t*1.9);
  s("torso",.018*breath+.009*sway);s("head",-.012*breath+.009*Math.sin(t*.57));
  s("leftThigh",.012*shift);s("rightThigh",-.012*shift);
  s("leftShin",.009*shift);s("rightShin",-.009*shift);
  s("leftUpperArm",.014*breath+.009*sway);s("rightUpperArm",-.014*breath+.009*sway);
  s("leftForearm",.009*settle);s("rightForearm",-.009*settle);
  s("leftHand",.012*Math.sin(t*1.12));s("rightHand",-.012*Math.sin(t*1.12+.35));
  ["robe","mantle","coat","spiritCloak"].forEach((a,i)=>s(a,.025*Math.sin(t*.82-i*.22)+.008*breath));
  // Class-specific silhouettes and idle character.
  if(k==="assassin"){s("torso",.014*breath+.016*sway);s("head",-.014*breath-.012*sway);s("leftUpperArm",-.018*breath);s("rightUpperArm",.012*breath);s("leftForearm",.018*settle);s("rightForearm",-.022*settle);s("leftHand",.018*Math.sin(t*1.35));s("rightHand",-.02*Math.sin(t*1.35+.4));s("coat",.038*Math.sin(t*.9));}
  else if(k==="bishop"){s("torso",.022*breath);s("head",-.016*breath+.006*sway);s("leftUpperArm",.009*breath);s("rightUpperArm",-.009*breath);s("staff",.012*Math.sin(t*.72));s("mantle",.032*Math.sin(t*.7));}
  else if(k==="dragonkin"){s("torso",.032*breath+.008*sway);s("head",-.02*breath);s("tail",.055*Math.sin(t*.82)+.018*Math.sin(t*1.4));s("leftUpperArm",.018*breath);s("rightUpperArm",-.016*breath);s("blade",.012*Math.sin(t*.78));}
  else if(k==="destroyer"){s("torso",.03*breath+.006*sway);s("head",-.014*breath);s("leftUpperArm",.022*breath);s("rightUpperArm",-.022*breath);s("leftForearm",.014*breath);s("rightForearm",-.014*breath);s("leftHand",.009*settle);s("rightHand",-.009*settle);s("armor",.014*breath);}
  else if(k==="elemental"){s("torso",.018*breath);s("head",-.014*breath);s("leftUpperArm",-.035*Math.sin(t*.9));s("rightUpperArm",.035*Math.sin(t*.9+.5));s("leftForearm",-.045*Math.sin(t*.9+.2));s("rightForearm",.045*Math.sin(t*.9+.7));s("leftHand",.025*Math.sin(t*1.1));s("rightHand",-.025*Math.sin(t*1.1+.5));s("robe",.04*Math.sin(t*.75));}
  else if(k==="duelist"){s("torso",.014*breath+.022*shift);s("head",-.012*breath);s("leftUpperArm",.012*settle);s("rightUpperArm",-.014*settle);s("leftForearm",.012*Math.sin(t*.85));s("rightForearm",-.014*Math.sin(t*.85+.3));s("coat",.034*Math.sin(t*.82));s("shield",.009*Math.sin(t*.7));s("rapier",.012*Math.sin(t*.8));}
  else if(k==="shaman"){s("torso",.024*breath);s("head",-.018*breath+.008*sway);s("leftUpperArm",.025*Math.sin(t*.82));s("rightUpperArm",-.025*Math.sin(t*.82+.6));s("leftHand",.02*Math.sin(t*1.15));s("rightHand",-.02*Math.sin(t*1.15+.6));s("spiritCloak",.045*Math.sin(t*.72));s("leftMace",.014*Math.sin(t*.76));s("rightMace",-.014*Math.sin(t*.76+.4));}
 }
 if(m==="attack"){let a=ease(u/.28)*(1-ease((u-.29)/.58)),b=Math.sin(Math.PI*cl((u-.24)/.48,0,1)),v={bishop:[-.03,.05,-.25,.8,-.2,-.55,.18,-.42],dragonkin:[-.18,.24,-.28,.9,-.18,-.75,.16,-.48],destroyer:[-.12,.18,-.2,.7,-.18,-.55,.18,-.72],elemental:[-.05,.08,-.2,-.42,-.2,-.35,.2,.42],shaman:[-.1,.14,-.3,.55,-.2,-.65,.3,-.55],duelist:[-.1,.12,-.18,.75,-.2,-.5,.08,-.12],assassin:[-.16,.22,-.48,.72,-.34,-.58,.22,-.42]}[k]||[-.1,.12,-.2,.65,-.16,-.48,.12,-.3];s("torso",v[0]*a+v[1]*b);s("leftUpperArm",v[2]*a+v[3]*b);s("leftForearm",v[4]*a+v[5]*b);s("rightUpperArm",v[6]*a+v[7]*b);s("rightForearm",-.12*a+.3*b);s("leftHand",.08*b);s("rightHand",-.08*b);s("leftShin",.08*b);s("rightShin",-.08*b);s("head",-.04*b);
  ["mantle","robe","coat","spiritCloak","tail"].forEach(x=>s(x,.08*b));
  if(k==="assassin")s("coat",-.2*a+.12*b);
  if(k==="bishop"){s("staff",-.16*a+.2*b);s("mantle",.13*b);}
  if(k==="dragonkin"){s("tail",-.18*a+.28*b);s("blade",-.12*a+.22*b);}
  if(k==="destroyer")s("armor",.12*b);
  if(k==="elemental"){s("robe",.16*b);s("leftHand",.16*b);s("rightHand",-.16*b);}
  if(k==="duelist"){s("shield",-.12*a+.1*b);s("rapier",-.2*a+.24*b);}
  if(k==="shaman"){s("leftMace",-.14*a+.2*b);s("rightMace",-.14*a+.2*b);s("spiritCloak",.16*b);}
 }
 if(m==="hit"){
  const impact=u<.22?ease(u/.22):Math.max(0,1-ease((u-.22)/.78));
  const rebound=Math.sin(Math.PI*cl((u-.22)/.78,0,1))*Math.max(0,1-u);
  const v={
   assassin:[-.19,.2,-.2,.26,.24,-.2,.08,-.06],
   bishop:[-.12,.13,-.1,.18,.12,-.12,.04,-.03],
   dragonkin:[-.17,.18,-.18,.24,.2,-.16,.06,-.04],
   destroyer:[-.1,.1,-.08,.14,.08,-.08,.03,-.02],
   elemental:[-.14,.16,-.16,.2,.17,-.14,.05,-.03],
   duelist:[-.2,.22,-.23,.28,.22,-.2,.09,-.07],
   shaman:[-.13,.15,-.13,.19,.16,-.13,.05,-.04]
  }[k]||[-.13,.15,-.13,.19,.16,-.13,.05,-.04];
  s("torso",v[0]*impact+.018*rebound);s("head",v[1]*impact-.012*rebound);
  s("leftUpperArm",v[2]*impact);s("rightUpperArm",v[3]*impact);
  s("leftForearm",v[4]*impact);s("rightForearm",v[5]*impact);
  s("leftHand",v[6]*impact);s("rightHand",v[7]*impact);
  s("leftThigh",.045*impact);s("rightThigh",-.035*impact);
  s("leftShin",.065*impact);s("rightShin",-.05*impact);
  if(k==="dragonkin")s("tail",-.12*impact+.035*rebound);
  if(k==="bishop")s("mantle",.09*impact);
  if(k==="assassin"||k==="duelist")s("coat",-.065*impact);
  if(k==="shaman")s("spiritCloak",.1*impact);
  if(k==="elemental")s("robe",.07*impact);
  // Recoil travels into the class weapon and off-hand gear.
  if(k==="assassin")s("blade",-.18*impact+.06*rebound);
  if(k==="bishop")s("staff",-.14*impact+.05*rebound);
  if(k==="dragonkin")s("blade",-.16*impact+.06*rebound);
  if(k==="destroyer"){s("weapon",-.12*impact+.04*rebound);s("armor",.06*impact);}
  if(k==="elemental"){s("leftHand",-.08*impact);s("rightHand",.08*impact);}
  if(k==="duelist"){s("rapier",-.18*impact+.06*rebound);s("shield",.1*impact);}
  if(k==="shaman"){s("leftMace",-.14*impact+.05*rebound);s("rightMace",-.14*impact+.05*rebound);}
 }
 if(m==="death"){
  const z=ease(u),v={
   assassin:[.34,-.28,-.72,.38,-.42,.24,.25,-.2,.12],
   bishop:[.5,-.22,-.38,.58,-.2,.36,.18,-.12,.08],
   dragonkin:[.42,-.3,-.62,.48,-.4,.32,.2,-.18,.32],
   destroyer:[.58,-.16,-.28,.34,-.18,.24,.24,-.2,.06],
   elemental:[.46,-.24,-.5,.52,-.32,.34,.18,-.16,.14],
   duelist:[.3,-.32,-.78,.44,-.48,.28,.28,-.22,.1],
   shaman:[.44,-.25,-.48,.6,-.3,.4,.2,-.18,.24]
  }[k]||[.45,-.22,-.5,.5,-.3,.35,.2,-.18,.1];
  s("torso",v[0]*z);s("head",v[1]*z);
  s("leftUpperArm",v[2]*z);s("rightUpperArm",v[3]*z);
  s("leftForearm",v[4]*z);s("rightForearm",v[5]*z);
  s("leftThigh",v[6]*z);s("rightThigh",-v[6]*.9*z);
  s("leftShin",v[7]*z);s("rightShin",-v[7]*.9*z);
  s("leftHand",v[8]*z);s("rightHand",-v[8]*.85*z);
  if(k==="dragonkin")s("tail",.42*z);
  if(k==="bishop")s("mantle",.18*z);
  if(k==="assassin"||k==="duelist")s("coat",.22*z);
  if(k==="elemental")s("robe",.2*z);
  if(k==="shaman")s("spiritCloak",.26*z);
 }
 if(m==="victory"){let z=1-ease(u),v={assassin:[-.12,-.18,.72,-.48,.5,-.35,.18,-.2],bishop:[-.08,-.08,-.62,.68,-.34,.42,-.22,.3],dragonkin:[-.16,-.1,-.72,.8,-.4,.62,.22,.35],destroyer:[.12,.08,-.82,-.72,-.48,-.42,.34,.3],elemental:[-.1,-.12,-.78,.76,-.38,.38,.16,-.16],duelist:[-.14,-.12,-.72,.18,-.4,.52,.22,-.18],shaman:[-.06,-.04,-.7,.74,-.35,.48,.28,-.3]}[k]||[-.04,-.05,-.3,.28,-.16,-.14,-.08,.08];s("torso",v[0]*z);s("head",v[1]*z);s("leftUpperArm",v[2]*z);s("rightUpperArm",v[3]*z);s("leftForearm",v[4]*z);s("rightForearm",v[5]*z);s("leftHand",v[6]*z);s("rightHand",v[7]*z);s("leftShin",-.06*z);s("rightShin",.06*z);["mantle","robe","coat","spiritCloak","tail"].forEach(x=>s(x,((k==="dragonkin"||k==="shaman")?.28:.12)*z));}
 return p;
}
function affine(s,d){let[p0,p1,p2]=s,[q0,q1,q2]=d,den=p0[0]*(p1[1]-p2[1])+p1[0]*(p2[1]-p0[1])+p2[0]*(p0[1]-p1[1]);if(Math.abs(den)<1e-5)return null;let a=(q0[0]*(p1[1]-p2[1])+q1[0]*(p2[1]-p0[1])+q2[0]*(p0[1]-p1[1]))/den,c=(q0[0]*(p2[0]-p1[0])+q1[0]*(p0[0]-p2[0])+q2[0]*(p1[0]-p0[0]))/den,e=(q0[0]*(p1[0]*p2[1]-p2[0]*p1[1])+q1[0]*(p2[0]*p0[1]-p0[0]*p2[1])+q2[0]*(p0[0]*p1[1]-p1[0]*p0[1]))/den,b=(q0[1]*(p1[1]-p2[1])+q1[1]*(p2[1]-p0[1])+q2[1]*(p0[1]-p1[1]))/den,dv=(q0[1]*(p2[0]-p1[0])+q1[1]*(p0[0]-p2[0])+q2[1]*(p1[0]-p0[0]))/den,f=(q0[1]*(p1[0]*p2[1]-p2[0]*p1[1])+q1[1]*(p2[0]*p0[1]-p0[0]*p2[1])+q2[1]*(p0[0]*p1[1]-p1[0]*p0[1]))/den;return[a,b,c,dv,e,f]}
const TEXC=new Map();function keepTex(src,tex){try{const c=d.createElement("canvas");c.width=tex.width;c.height=tex.height;c.getContext("2d").drawImage(tex,0,0);TEXC.set(src,c);if(TEXC.size>24)TEXC.delete(TEXC.keys().next().value)}catch(e){}}
class Rig{
 constructor(img,stage,k){this.img=img;this.stage=stage;this.k=k;this.bones=P[k].b.map(([id,parent,x,y,bx,by,r])=>({id,parent,a:[x,y],b:[bx,by],r}));this.by=new Map(this.bones.map(b=>[b.id,b]));this.ch=new Map(this.bones.map(b=>{let a=[],n=b;while(n){a.unshift(n);n=n.parent?this.by.get(n.parent):null}return[b.id,a]}));
 this.v=[];for(let y=0;y<=R;y++)for(let x=0;x<=C;x++){let p=[W*x/C,H*y/R],a=[];for(let b of this.bones)if(b.id!=="root"){let q=Math.max(0,1-dist(p,b.a,b.b)/b.r);if(q)a.push([b.id,q*q])}a.sort((x,y)=>y[1]-x[1]);let top=a.slice(0,3),sum=top.reduce((n,x)=>n+x[1],0);this.v.push({p,w:sum?top.map(x=>[x[0],x[1]/sum]):[]})}
 this.tr=[];for(let y=0;y<R;y++)for(let x=0;x<C;x++){let a=y*(C+1)+x,b=a+1,c=a+C+1,e=c+1;this.tr.push([a,b,e],[a,e,c])}
 this.cv=d.createElement("canvas");this.cv.className="tb-class-rig-canvas";this.cv.width=W;this.cv.height=H;this.ctx=this.cv.getContext("2d",{alpha:true,desynchronized:true});this.wrap=d.createElement("div");this.wrap.className="tb-class-rig-wrap";this.wrap.appendChild(this.cv);if(getComputedStyle(stage).position==="static")stage.style.position="relative";stage.appendChild(this.wrap);
 this.tex=d.createElement("canvas");this.tex.width=W;this.tex.height=H;this.tx=this.tex.getContext("2d",{alpha:true});this.mode="idle";this.start=performance.now();this.last=0;this.dead=false;this.src=img.currentSrc||img.src;this.im=new Image();this.im.onload=()=>{if(this.dead)return;this.tx.clearRect(0,0,W,H);this.tx.drawImage(this.im,0,0,W,H);keepTex(this.src,this.tex);this.loaded=true;this.render(0);this.img.classList.add("tb-class-rig-source");this.resize()};this.im.onerror=()=>this.restore();{const hit=TEXC.get(this.src);if(hit){this.tx.drawImage(hit,0,0,W,H);this.loaded=true;this.render(0);this.img.classList.add("tb-class-rig-source")}else this.im.src=this.src}this.resize();this.ro=new ResizeObserver(()=>this.resize());this.ro.observe(img);this.mo=new MutationObserver(()=>this.check());this.mo.observe(img,{attributes:true,attributeFilter:["class","src"]});this.event=e=>this.from(e.detail?.className,true);img.addEventListener("tb:combat-animation",this.event);this.tick=this.tick.bind(this);this.raf=requestAnimationFrame(this.tick);}
 resize(){let a=this.img.getBoundingClientRect(),b=this.stage.getBoundingClientRect();if(!a.width||!a.height)return;this.wrap.style.cssText="position:absolute;pointer-events:none;overflow:visible;z-index:4;left:"+(a.left-b.left+this.stage.scrollLeft)+"px;top:"+(a.top-b.top+this.stage.scrollTop)+"px;width:"+a.width+"px;height:"+a.height+"px";let ratio=this.img.naturalWidth/this.img.naturalHeight||1,fh=Math.min(a.width/ratio,a.height),fw=fh*ratio;this.cv.style.cssText="position:absolute;pointer-events:none;width:"+(fw)+"px;height:"+(fh)+"px;left:"+((a.width-fw)/2)+"px;top:"+(a.height-fh)+"px;filter:"+getComputedStyle(this.img).filter;}
 play(m){this.rate=m==="attack"?(this.img.closest(".tb-fast-battle")?3.9:1.78):1;this.mode=m;this.cv.dataset.clip=m;this.start=performance.now();this.cv.style.opacity="1";}
 from(c,force){let m=c==="tb-attack-"+this.k?"attack":/tb-hero-hit-react|tb-flinch/.test(c)?"hit":c==="tb-actor-death"?"death":c==="tb-hero-victory-pose"?"victory":null;if(m&&(force||this.active!==c)){this.active=c;this.play(m)}}
 check(){let next=cls(this.img);if(next!==this.k){this.restore();this.img.__tbRig=null;if(next)mount(this.img,next);return}for(let c of ["tb-actor-death","tb-attack-"+this.k,"tb-hero-hit-react","tb-flinch","tb-hero-victory-pose"])if(this.img.classList.contains(c)){this.from(c);return}this.active="";let s=this.img.currentSrc||this.img.src;if(s&&s!==this.src){this.img.classList.remove("tb-class-rig-source");this.src=s;this.loaded=false;this.im.src=s}}
 deform(p,b,a){let q=p;for(let n of this.ch.get(b.id)){let z=a[n.id]||0;if(z){let o=n.a;for(let par of this.ch.get(n.id).slice(0,-1)){let v=a[par.id]||0;if(v)o=rot(o,par.a,v)}q=rot(q,o,z)}}return q}
 render(t){
  // Each bone chain is affine. Evaluate its basis once, then blend at each vertex.
  const a=pose(this.k,this.mode,t),matrices=new Map();
  for(const bone of this.bones){
   const [x,y]=this.deform([0,0],bone,a),u=this.deform([1,0],bone,a),v=this.deform([0,1],bone,a);
   matrices.set(bone.id,[u[0]-x,u[1]-y,v[0]-x,v[1]-y,x,y]);
  }
  const pts=this.v.map(v=>{
   if(!v.w.length)return v.p;
   let x=0,y=0;
   for(const [id,z] of v.w){
    const m=matrices.get(id);
    x+=(m[0]*v.p[0]+m[2]*v.p[1]+m[4])*z;
    y+=(m[1]*v.p[0]+m[3]*v.p[1]+m[5])*z;
   }
   return [x,y];
  });
  this.ctx.clearRect(0,0,W,H);
  if(w.TowerboundArena?.mesh(this.ctx,this.tex,this.v,this.tr,pts,this.src))return;
  for(let tri of this.tr){let s=tri.map(i=>this.v[i].p),q=tri.map(i=>pts[i]),m=affine(s,q);if(!m)continue;this.ctx.save();this.ctx.beginPath();this.ctx.moveTo(...q[0]);this.ctx.lineTo(...q[1]);this.ctx.lineTo(...q[2]);this.ctx.closePath();this.ctx.clip();this.ctx.setTransform(...m);this.ctx.drawImage(this.tex,0,0,W,H);this.ctx.restore()}}
 tick(now){if(this.dead)return;if(!this.img.isConnected){this.restore();return}if(this.loaded&&now-this.last>=F){this.last=now;let dur=({attack:820,hit:440,death:1050,victory:1200})[this.mode],t=(now-this.start)*(this.rate||1)/1000;if(dur&&t>=dur/1000){if(this.mode==="death"){this.render(dur/1000);this.mode="dead";this.cv.style.opacity="0"}else{this.mode="idle";this.cv.dataset.clip="idle";this.rate=1;this.start=now;t=0}}if(this.mode!=="dead")this.render(t);if(this.mode==="death")this.cv.style.opacity=String(Math.max(0,1-t/1.05))}this.raf=requestAnimationFrame(this.tick)}
 restore(){this.dead=true;cancelAnimationFrame(this.raf);this.mo?.disconnect();this.ro?.disconnect();this.img.removeEventListener("tb:combat-animation",this.event);this.img.classList.remove("tb-class-rig-source");this.wrap?.remove()}
}
function cls(img){if(img.closest(".new-hero-stage")?.dataset.heroGender==="female")return"";let h=String(img.closest(".new-hero-stage")?.dataset.heroClass||img.dataset.heroClass||"").toLowerCase();for(let k of Object.keys(P))if(h.includes(k))return k;let s=img.currentSrc||img.src||"";for(let[k,v]of Object.entries(P))if(v.src.test(s))return k;return""}
function mount(img,k){let stage=img.closest(".new-hero-stage");if(!k||!stage)return;if(k==="assassin"&&w.__TB_ASSASSIN_RIG_V1__)return;try{img.__tbRig=new Rig(img,stage,k)}catch(e){img.classList.remove("tb-class-rig-source")}}
function scan(){if(w.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)return;d.querySelectorAll("#tbRpg .new-hero-stage-img").forEach(img=>{let k=cls(img);if(img.__tbRig&&img.__tbRig.k!==k){img.__tbRig.restore();img.__tbRig=null}if(!img.__tbRig)mount(img,k)})}
let style=d.createElement("style");style.id="tb-class-rig-style-v3";style.textContent=".tb-class-rig-wrap{pointer-events:none}.tb-class-rig-canvas{display:block;pointer-events:none}.tb-class-rig-source{opacity:0!important;visibility:hidden!important}@media(prefers-reduced-motion:reduce){.tb-class-rig-canvas{display:none!important}.tb-class-rig-source{opacity:1!important;visibility:visible!important}}";d.head.appendChild(style);
new MutationObserver(scan).observe(d.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["src","data-hero-class","data-hero-gender"]});if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",scan,{once:true});else scan();w.TowerBoundClassRigs={scan,classes:Object.keys(P)};
})(window);