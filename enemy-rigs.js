// Scenery-independent enemy poses. A single shared atlas and one mesh draw for the party.
(function(w,d){
 'use strict';
 const motion=w.matchMedia('(prefers-reduced-motion: reduce)');
 const blocked=()=>d.hidden||motion.matches||d.body.matches('.tbp-low-effects,.tbv2199-low')||w.TowerboundRework?.state?.account?.settings?.disable_particles;
 const selector='#tbRpg .new-enemy-item > img.new-enemy-img';
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
 const band=(y,a,b)=>smooth((y-a)/(b-a));
 const actions=new WeakMap();
 let scene,scheduled=false;
 const loading=new WeakMap();
 function ready(img){
  if(img.matches('.tb-actor-death,.tb-boss-actor-death'))return false;
  if(img.complete&&img.naturalWidth&&img.offsetWidth&&img.offsetHeight)return true;
  // Image load can precede decode or the first measurable layout on WebKit.
  if(loading.get(img)!==img.src){
   const src=img.src;loading.set(img,src);
   const retry=()=>{if(img.isConnected&&img.src===src)request()};
   img.decode?.().then(retry,()=>{});
   for(const ms of [80,250,650,1500,3200])setTimeout(()=>{
    if(img.isConnected&&img.src===src&&!img.classList.contains('tb-rigged-foe'))retry();
   },ms);
  }
  return false;
 }
 function stop(){
  if(!scene)return;
  cancelAnimationFrame(scene.frame);
  scene.observer?.disconnect();
  for(const a of scene.actors){a.img.classList.remove('tb-rigged-foe');a.canvas.remove()}
  scene=null;
 }
 function request(){
  if(scheduled)return;scheduled=true;
  requestAnimationFrame(()=>{scheduled=false;try{mount()}catch(err){console.warn("enemy mesh",err);stop()}});
 }
 function mount(){
  const webkit=/AppleWebKit/i.test(String(w.navigator?.userAgent||''))&&(/iPhone|iPad|iPod/i.test(String(w.navigator?.userAgent||''))||!/(Chrome|Chromium|Edg|OPR|Android)/i.test(String(w.navigator?.userAgent||'')));
  if(blocked()||(webkit&&d.querySelector('.tb-perspective-pve'))||!w.TowerboundArena?.partyMesh)return stop();
  const list=[...d.querySelectorAll(selector)].filter(ready).slice(0,9);
  if(scene&&scene.actors.length===list.length&&scene.actors.every((a,i)=>a.img===list[i]&&a.src===a.img.src))return;
  stop();if(!list.length)return;
  const tex=d.createElement('canvas'),out=d.createElement('canvas');
  const edge=w.TowerboundArena.partySize?.()||512;
  tex.width=tex.height=out.width=out.height=edge;
  const source=tex.getContext('2d'),ctx=out.getContext('2d');
  const cols=Math.ceil(Math.sqrt(list.length)),side=Math.floor(edge/cols),size=side*.76,grid=[],tri=[],points=[],actors=[];
  scene={actors,frame:0};
  list.forEach((img,i)=>{
   const host=img.parentElement,id=host.dataset.enemyId||'',role=host.dataset.enemyRole;
   const beast=/wolf|spider|imp/.test(id),heavy=/golem|knight|colossus|minotaur|titan/.test(id)||role==='tank';
   const ranged=/archer|witch|alchemist|abbot/.test(id)||['ranged','caster','healer'].includes(role);
   const x=i%cols*side,y=Math.floor(i/cols)*side,pad=(side-size)/2;
   const scale=size/Math.max(img.naturalWidth,img.naturalHeight),width=scale*img.naturalWidth,height=scale*img.naturalHeight;
   const left=x+(side-width)/2,top=y+pad+size-height;
   source.drawImage(img,left,top,width,height);
   const canvas=d.createElement('canvas');canvas.width=canvas.height=side;canvas.className='tb-foe-mesh';canvas.setAttribute('aria-hidden','true');
   canvas.style.filter=getComputedStyle(img).filter;
   const a={img,src:img.src,host,canvas,paint:canvas.getContext('2d'),x,y,beast,heavy,ranged,phase:i*2.17+id.length*.32,vertices:[]};
   actors.push(a);
   // Blend chest, neck, weapon side and far shoulder into an anchored pelvis.
   const N=edge===512?14:10;
   for(let j=0;j<=N;j++)for(let k=0;k<=N;k++){
    const u=k/N,v=j/N,px=left+u*width,py=top+v*height,index=grid.length;
    const chest=1-band(v,beast?.28:.36,.88),head=(1-band(v,.14,.34))*(beast?1-u:1);
    const arms=band(v,.09,.3)*(1-band(v,.47,.74)),hand=arms*(1-band(u,.13,.46)),back=arms*band(u,.54,.9);
    grid.push({p:[px,py]});points.push([px,py]);
    a.vertices.push({px,py,chest,head,hand,back,point:points[index]});
    if(j&&k)tri.push([index-N-2,index-N-1,index],[index-N-2,index,index-1]);
   }
   function align(){
    const unit=Math.min(img.offsetWidth/width,img.offsetHeight/height);
    const span=unit*side;
    Object.assign(canvas.style,{width:span+'px',height:span+'px',left:(img.offsetLeft+(img.offsetWidth-span)/2)+'px',top:(img.offsetTop+img.offsetHeight-span+unit*pad)+'px'});
   }
   a.align=align;align();
  });
  if(w.ResizeObserver){scene.observer=new ResizeObserver(()=>actors.forEach(a=>a.align()));actors.forEach(a=>{scene.observer.observe(a.img);scene.observer.observe(a.host)})}
  let last=-Infinity,painted=false;
  const owner=scene;
  function tick(now){
   if(scene!==owner)return;
   if(blocked()){stop();return}
   if(actors.some(a=>!a.img.isConnected)){stop();request();return}
   const active=actors.some(a=>actions.has(a.img));
   if(now-last<(active?16:40)){owner.frame=requestAnimationFrame(tick);return}
   last=now;
   try{
    for(const a of actors){
     const clock=now*.001*(a.beast?3.3:a.heavy?1.65:2.24)+a.phase,breath=Math.sin(clock);
     const action=actions.get(a.img),t=action?clamp((now-action.start)/action.ms):1;
     if(t>=1)actions.delete(a.img);
     const attack=action?.attack,hit=action&&!attack;
     const wind=attack?band(t,0,.26)*(1-band(t,.26,.48)):0;
     const drive=attack?band(t,.27,.47)*(1-band(t,.55,1)):0;
     const recoil=hit?band(t,0,.15)*(1-band(t,.18,.76))-.14*band(t,.54,.77)*(1-band(t,.77,1)):0;
     const weight=a.heavy?.63:1,reach=a.ranged?.32:a.beast?1.18:1;
     const lean=.009*Math.sin(clock*.52)+weight*(.046*wind-.069*drive*reach+.058*recoil*(action?.power||1));
     const lift=-.009*breath+.019*wind+.012*drive+.009*recoil;
     const arm=.012*Math.sin(clock-.65)+.036*wind-.05*drive+.02*recoil;
     const nod=.006*Math.sin(clock-.45)-.015*drive+.02*recoil;
     for(const v of a.vertices){
      v.point[0]=v.px+size*(lean*v.chest+nod*v.head+arm*(v.hand-.35*v.back));
      v.point[1]=v.py+size*(lift*v.chest+nod*v.head*.45+(.012*Math.sin(clock-.9)-.054*wind+(a.ranged?-.049:.017)*drive)*v.hand+.012*breath*v.back);
     }
    }
    ctx.clearRect(0,0,edge,edge);
    if(!w.TowerboundArena.partyMesh(ctx,tex,grid,tri,points,'party'))return stop();
    for(const a of actors){
     a.paint.clearRect(0,0,side,side);a.paint.drawImage(out,a.x,a.y,side,side,0,0,side,side);
     if(!painted){a.host.append(a.canvas);a.img.classList.add('tb-rigged-foe')}
    }
    painted=true;owner.frame=requestAnimationFrame(tick);
   }catch(err){console.warn("enemy mesh",err);stop()}
  }
  owner.frame=requestAnimationFrame(tick);
 }
 d.addEventListener('tb:combat-animation',e=>{
  const img=e.target;if(!img.matches?.(selector)||blocked())return;
  const name=e.detail.className;
  if(name.includes('death')){actions.delete(img);request();return}
  const attack=name.startsWith('tb-enemy-attack');
  if(!attack&&name!=='tb-enemy-hit-react')return;
  img.parentElement.style.setProperty('--tb-contact-delay',Math.max(0,(e.detail.contact||0)-(e.detail.elapsed||0))+'ms');
  const power=img.dataset.tbReaction==='block'?.32:img.dataset.tbReaction==='critical'?1.45:1;
  actions.set(img,{attack,power,start:performance.now()+(e.detail.contact||0)-(e.detail.elapsed||0),ms:(attack?510:345)*(img.closest('.tb-fast-battle')?.56:1)});
 },true);
 d.addEventListener('load',e=>{if(e.target.matches?.(selector))request()},true);
 d.addEventListener('visibilitychange',()=>d.hidden?stop():request());
 motion.addEventListener('change',()=>motion.matches?stop():request());
 const watch=new MutationObserver(records=>{
  if(records.some(r=>r.target===d.body||r.target.matches?.(selector)||[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches(selector)||n.querySelector(selector)))))request();
 });
 watch.observe(d.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
 new MutationObserver(request).observe(d.body,{attributes:true,attributeFilter:['class']});request();
})(window,document);
