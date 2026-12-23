'use strict';
// Real Chromium compositor frames. No DOM/CSS/time manipulation:
// Page.startScreencast observes frames while the real game action runs.
// Optional additional evidence; ordinary regression commands remain unchanged.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function startClip(page,out,label,{enabled=true,tail=450}={}){
 if(!out||!enabled)return async()=>{};
 const dir=path.join(out,'clips',label);fs.mkdirSync(dir,{recursive:true});
 const session=await page.context().newCDPSession(page),frames=[];let ready;
 const first=new Promise(resolve=>ready=resolve),begin=Date.now();
 const listener=({data,metadata,sessionId})=>{
  // ACK immediately; no synchronous disk writes during animation.
  void session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
  const row={data,receivedMs:Date.now()-begin,stamp:metadata?.timestamp||null};
  if(frames.length<72)frames.push(row);
  else{frames.splice(1,1);frames.push(row);} // preserve first, bounded buffer
  ready();
 };
 session.on('Page.screencastFrame',listener);
 await session.send('Page.startScreencast',{format:'png',maxWidth:440,maxHeight:956,everyNthFrame:1});
 await Promise.race([first,new Promise(r=>setTimeout(r,450))]);
 const actionMayBegin=Date.now()-begin;
 return async()=>{
  try{
   await page.waitForTimeout(tail);
   await session.send('Page.stopScreencast');
  }finally{session.off('Page.screencastFrame',listener);await session.detach().catch(()=>{});}
  assert.ok(frames.length>=2,'insufficient actual compositor frames for '+label+' ('+frames.length+')');
  // Keep early frames to preserve short flashes, then sample the remainder.
  // Buffer contains original PNG bytes directly from actual compositor.
  const early=frames.filter(f=>f.receivedMs>=actionMayBegin-80&&f.receivedMs<=actionMayBegin+440);
  const late=frames.filter(f=>f.receivedMs>actionMayBegin+440);
  const sample=(a,n)=>a.length<=n?a:Array.from({length:n},(_,i)=>a[Math.round(i*(a.length-1)/(n-1))]);
  const chosen=[...new Set([frames[0],...sample(early,10),...sample(late,5),frames.at(-1)])].sort((a,b)=>a.receivedMs-b.receivedMs);
  const entries=chosen.map((f,i)=>{const file='frame-'+String(i).padStart(2,'0')+'.png';fs.writeFileSync(path.join(dir,file),Buffer.from(f.data,'base64'));return {file,receivedMs:f.receivedMs,compositorTimestamp:f.stamp};});
  fs.writeFileSync(path.join(dir,'frames.json'),JSON.stringify({label,actionMayBeginMs:actionMayBegin,totalObserved:frames.length,entries},null,2));
  console.log('VISUAL210_REAL_CLIP',label,entries.length,'frames; action after',actionMayBegin,'ms');
 };
}
module.exports={startClip};
