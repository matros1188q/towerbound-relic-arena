/* Read-only display enhancement: verify native rendered receipts, not requests. */
(function(){
"use strict";
if(window.__tb210ProgressionVisualInstalled)return;window.__tb210ProgressionVisualInstalled=true;
let appObserver=null,modalObserver=null,modal=null,app=null,pending=false,talentClick=null,deckClick=null,archiveClick=null,diaryOwner=null,diarySeen=new Set();
const q=(s,r=document)=>r?.querySelector(s),qa=(s,r=document)=>Array.from(r?.querySelectorAll(s)||[]);
const rank=node=>{const x=String(q(".tb-tn-rank",node)?.textContent||"").match(/^\s*(\d+)\//);return x?Number(x[1]):null;};
const alive=x=>x&&Date.now()-x.at<2500;
const getNode=id=>qa(".tb-tn[data-tree-select]",app).find(n=>n.dataset.treeSelect===id);
function fan(){
 // The current deck reference has its applied state in the compact header.
 // Only an accepted, owner-scoped apply may show a short noninteractive fan.
 const button=q('.tb-dkx-equipped.is-equipped[data-deck-equip]',app);
 if(button){
  const id=button.dataset.deckEquip,owner=button.dataset.deckOwner,rootState=window.TowerboundRework?.state,hero=rootState?.characters?.find(c=>c.id===owner),host=button.closest('.tb-dkx-head');
  if(!host||!alive(deckClick)||deckClick.id!==id||deckClick.owner!==owner||rootState?.activeCharacterId!==owner||hero?.cardDecks?.equippedSnapshot?.id!==id)return;
  if(q('.tb210-deck-fan',host))return;
  const el=document.createElement('div');el.className='tb210-deck-fan';el.setAttribute('aria-hidden','true');el.dataset.tb210DeckId=id;el.dataset.tb210DeckReceipt='';
  for(let i=0;i<4;i++)el.append(document.createElement('i'));host.classList.add('tb210-has-deck-receipt');host.append(el);deckClick=null;
  setTimeout(()=>{el.remove();if(!q('.tb210-deck-fan',host))host.classList.remove('tb210-has-deck-receipt');},900);return;
 }
 const loadout=q(".tb-dk-loadout.is-equipped",app);if(!loadout)return;
 const current=q(".tb-dk-deck.is-active.is-equipped[data-deck-pick]",app);if(!current)return;
 if(q(".tb210-deck-fan",loadout))return;
 const el=document.createElement("div");el.className="tb210-deck-fan";el.setAttribute("aria-hidden","true");el.dataset.tb210DeckId=current.dataset.deckPick;
 for(let i=0;i<4;i++)el.append(document.createElement("i"));
 if(alive(deckClick)&&deckClick.id===current.dataset.deckPick)el.dataset.tb210DeckReceipt="";
 loadout.append(el);deckClick=null;
}
function talents(){
 if(!alive(talentClick)){talentClick=null;return;}
 const n=getNode(talentClick.id);if(!n)return;
 const now=rank(n);if(now!==null&&now>talentClick.before){
  n.dataset.tb210TalentReceipt=String(now);talentClick=null;
 }
}
function diary(){
 const entries=qa(".tbp-lira-diary-entry",modal);if(!entries.length)return;
 // Scope in-memory visual dedupe to the active hero; read only its identity.
 const owner=String(window.TowerboundRework?.state?.activeCharacterId||"");
 if(owner!==diaryOwner){diaryOwner=owner;diarySeen=new Set();}
 for(const e of entries){
  const title=String(q(".tbp-lira-diary-title>b",e)?.textContent||"");
  if(!title)continue;
  if(!diarySeen.has(title)&&!e.classList.contains("is-read"))e.setAttribute("data-tb210-new-archive","unread");
  if(alive(archiveClick)&&archiveClick.title===title&&e.classList.contains("is-read")){
   e.setAttribute("data-tb210-new-archive","read");archiveClick=null;
  }
  diarySeen.add(title);
 }
}
function scan(){pending=false;talents();fan();diary();}
function schedule(){if(!pending){pending=true;requestAnimationFrame(scan);}}
const appRelevant=".tb-tn-screen,.tb-tn[data-tree-select],.tb-dk-loadout,.tb-dk-deck[data-deck-pick],.tb-deck-hub";
const modalRelevant=".tbp-lira-diary,.tbp-lira-diary-entry,.tbp-modal";
function relevant(records,selector){
 for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1&&(n.matches?.(selector)||n.querySelector?.(selector)))return true;return false;
}
function attach(){
 const currentApp=q("#tbRpg"),currentModal=q("#tbProgressionOverlay");
 if(currentApp!==app){appObserver?.disconnect();app=currentApp;if(app){appObserver=new MutationObserver(rs=>{if(app.querySelector('.tb-v2[data-screen="profile"]')&&relevant(rs,appRelevant)){if(deckClick)fan();schedule();}});appObserver.observe(app,{childList:true,subtree:true});}}
 if(currentModal!==modal){modalObserver?.disconnect();modal=currentModal;if(modal){modalObserver=new MutationObserver(rs=>{if(relevant(rs,modalRelevant))schedule();});modalObserver.observe(modal,{childList:true,subtree:true});}}
 schedule();
}
function before(e){
 const target=e.target?.closest?.("button[data-tree-node],button[data-deck-equip],button[data-tbp^='read-lira-diary:']");
 if(!target||target.disabled)return;
 if(target.dataset.treeNode){const n=getNode(target.dataset.treeNode),before=rank(n);if(before!==null)talentClick={id:target.dataset.treeNode,before,at:Date.now()};}
 if(target.dataset.deckEquip)deckClick={id:target.dataset.deckEquip,owner:target.dataset.deckOwner||window.TowerboundRework?.state?.activeCharacterId,at:Date.now()};
 if(target.dataset.tbp?.startsWith("read-lira-diary:")){const title=q(".tbp-lira-diary-title>b",target.closest(".tbp-lira-diary-entry"))?.textContent;if(title)archiveClick={title,at:Date.now()};}
 schedule();
}
function start(){document.addEventListener("click",before,true);attach();
 // Only body DIRECT children to locate the real roots; no global subtree observer.
 const rootObserver=new MutationObserver(rs=>{if(rs.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.id==="tbRpg"||n.id==="tbProgressionOverlay"||n.querySelector?.("#tbRpg,#tbProgressionOverlay")))))attach();});
 rootObserver.observe(document.body,{childList:true});
}
if(document.body)start();else document.addEventListener("DOMContentLoaded",start,{once:true});
})();
