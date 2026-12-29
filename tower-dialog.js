(function(w,d){
'use strict';
let active=null,activeAbort=null,notice=null,timeout;
const english=()=>w.TowerboundLocale?.getLanguage?.()==='en'||d.documentElement.lang==='en';
const tr=(a,b)=>english()?b:a;
function node(tag,cls,text){
 const el=d.createElement(tag);el.className=cls;
 if(text!=null)el.textContent=String(text);return el;
}
function dismiss(){clearTimeout(timeout);notice?.remove();notice=null}
function toast(value){
 const message=String(value??'').trim();if(!message)return;
 dismiss();
 const error=/ошиб|не удалось|недостаточно|нельзя|невозможно|запрещ|failed|error|not enough/i.test(message);
 const box=node('div','tb-scroll-note'+(error?' is-error':''));
 box.setAttribute('role',error?'alert':'status');
 const mark=node('span','td-gem');mark.setAttribute('aria-hidden','true');
 box.append(mark,node('span','td-copy',message));
 const host=(active?.isConnected&&active)||Array.from(d.querySelectorAll?.('dialog[open]')||[]).pop()||d.body;
 host.append(box);notice=box;
 timeout=setTimeout(dismiss,Math.min(9000,Math.max(3000,70*message.length)));
}
// Track the visible rectangle while the software keyboard or browser chrome moves.
function fitViewport(el,field){
 const vv=w.visualViewport;
 if(!vv||!w.requestAnimationFrame)return ()=>{};
 let frame=0;
 const update=()=>{
  frame=0;
  if(!el.isConnected)return;
  const h=Math.floor(vv.height);
  if(h<=0||vv.scale>1.05){
   el.removeAttribute('data-compact');
   for(const key of ['--td-top','--td-height','--td-bottom'])el.style.removeProperty(key);
   return;
  }
  const top=Math.max(0,Math.round(vv.offsetTop||0));
  el.style.setProperty('--td-top',top+'px');
  el.style.setProperty('--td-height',h+'px');
  el.style.setProperty('--td-bottom',Math.max(0,w.innerHeight-top-h)+'px');
  el.toggleAttribute('data-compact',h<490);
  if(field&&field===d.activeElement){
   const body=field.parentElement;
   body.scrollTop=body.scrollHeight;
  }
 };
 const queue=()=>{if(!frame)frame=w.requestAnimationFrame(update)};
 vv.addEventListener('resize',queue);vv.addEventListener('scroll',queue);
 queue();
 return ()=>{vv.removeEventListener('resize',queue);vv.removeEventListener('scroll',queue);if(frame)w.cancelAnimationFrame(frame)};
}
function ask(title,action,message,initial){
 const input=initial!==undefined,negative=input?null:false;
 // A screen/account transition may detach the DOM without a native close event.
 // Resolve that request negatively before accepting another.
 if(active&&!active.isConnected)activeAbort?.();
 if(active||!d.body)return Promise.resolve(negative);
 const dialog=node('dialog','tb-scroll-dialog');
 dialog.setAttribute('aria-labelledby','td-title');
 dialog.setAttribute('aria-describedby','td-message');
 const head=node('header','td-head');
 const emblem=node('span','td-gem');emblem.setAttribute('aria-hidden','true');
 const heading=node('h2','td-title',tr(title,input?'Edit':'Confirm action'));heading.id='td-title';
 head.append(emblem,heading);
 const body=node('div','td-body');body.id='td-message';
 const [rawQuestion,...more]=String(message??'').replace(/\\n/g,'\n').split(/\r?\n/);
 // Keep the exact premium-currency/random-reward question understandable in EN.
 // Capture the supplied price; do not change the operation or any generic dialog.
 const familiarQuestion=english()&&title==='Сундук спутников'&&action==='Открыть'
  ? /^Открыть сундук за ([0-9]+(?:[ \u00a0][0-9]{3})*) донатных кристаллов\? Выпадет одна случайная награда\.$/.exec(rawQuestion)
  : null;
 const question=familiarQuestion?'Open the companion chest for '+familiarQuestion[1]+' premium crystals? You will receive one random reward.':rawQuestion;
 body.append(node('p','td-question',question));
 for(const row of more)if(row.trim())body.append(node('p',/×\s*\d+\s*$/.test(row)?'td-item':'td-info',row));
 const field=input?node('input','td-input'):null;
 if(field){
  field.type='text';field.value=String(initial??'');field.setAttribute('aria-label',question);
  if(action==='Скопировать')field.readOnly=true;
  body.append(field);
 }
 const actions=node('footer','td-actions');
 const cancel=node('button','td-cancel',tr('Отмена','Cancel'));
 const ok=node('button','td-accept',tr(action,field?.readOnly?'Copy':input?'Save':'Confirm'));
 cancel.type=ok.type='button';actions.append(cancel,ok);
 dialog.append(head,body,actions);
 const session=()=>[w.TowerboundCloud?.session?.user?.id,w.TowerboundRework?.state?.activeCharacterId,w.TowerboundRework?.state?.account];
 const start=session();
 return new Promise(resolve=>{
  let unfit=()=>{},copyPending=false;
  function finish(result){
   if(active!==dialog)return;
   active=null;activeAbort=null;unfit();
   w.removeEventListener('pagehide',abort);
   w.removeEventListener('towerbound-auth-change',abort);
   try{if(dialog.open)dialog.close()}catch(_){}
   dialog.remove();resolve(result);
  }
  function abort(){finish(negative)}
  function approve(){
   if(active!==dialog||copyPending)return;
   const now=session();
   if(now.some((v,i)=>v!==start[i])){abort();toast(tr('Аккаунт или герой изменился. Повтори действие.','Account or hero changed. Please try again.'));return}
   if(field?.readOnly){
    field.select();
    const manual=()=>{if(active!==dialog)return;copyPending=false;ok.disabled=false;field.select();toast(tr('Скопируй выделенный текст вручную.','Copy the selected text manually.'));};
    if(!navigator.clipboard?.writeText){manual();return}
    copyPending=true;ok.disabled=true;
    try{navigator.clipboard.writeText(field.value).then(()=>{if(active!==dialog)return;finish(field.value);toast(tr('Ссылка скопирована','Link copied'))},manual)}catch(_){manual()}
   }else finish(field?field.value:true);
  }
  active=dialog;activeAbort=abort;dismiss();d.body.append(dialog);
  dialog.addEventListener('cancel',e=>{e.preventDefault();abort()});
  dialog.addEventListener('close',abort);
  dialog.addEventListener('keydown',e=>{
   e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();abort()}
   if(e.key==='Enter'&&e.target===field&&!e.isComposing){e.preventDefault();approve()}
  });
  cancel.onclick=abort;ok.onclick=approve;
  w.addEventListener('pagehide',abort);w.addEventListener('towerbound-auth-change',abort);
  try{
   dialog.showModal();unfit=fitViewport(dialog,field);
   if(field){field.focus({preventScroll:true});field.select()}
   else cancel.focus({preventScroll:true});
  }catch(_){abort();toast(tr('Не удалось открыть окно. Действие отменено.','Dialog unavailable. Action cancelled.'))}
 });
}
w.TowerboundDialog=Object.freeze({ask,toast,fitViewport});
w.TowerboundToast=toast;
})(window,document);
