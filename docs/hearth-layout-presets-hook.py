from pathlib import Path
import sys
p=Path(__file__).parent
base=Path(sys.argv[1]) if len(sys.argv)>1 else p/'stage/core.js'
out=Path(sys.argv[2]) if len(sys.argv)>2 else p/'stage/hearth.js'
s=base.read_text()
def replace(a,b):
 global s
 assert s.count(a)==1, a[:120]
 s=s.replace(a,b)
replace("let recipe=-1,undo=null,turn=0,companion=-1,paused=false;","let recipe=-1,undo=null,turn=0,companion=-1,paused=false,layoutPresetsOpen=false;")
replace(" const stories=[",''' // Layout presets are private local metadata. Their application follows
 // the same validated, atomic furniture commit and its existing Undo.
 function saveLayoutMetadata(result){
  if(!result.ok)return false;
  const old=s.account.hearth1,had=Object.prototype.hasOwnProperty.call(s.account,'hearth1'),current=model(s);
  const base=old&&typeof old==='object'&&!Array.isArray(old)?old:{rank:current.rawRank,items:current.items,residents:residents(s,current.rank)};
  s.account.hearth1={...base,[globalThis.TBHearthLayouts.FIELD]:result.value};
  let ok=false;try{ok=save()===true}catch{}
  if(!ok){if(had)s.account.hearth1=old;else delete s.account.hearth1;}
  return ok;
 }
 function layoutReason(result){
  const words={
   UNSUPPORTED:'Этот формат планов нельзя изменить безопасно.',INVALID_NAME:'Введите название от 1 до 24 символов.',STALE:'План или дом изменился. Откройте предпросмотр снова.',
   INVALID_LAYOUT:'Расстановка повреждена или недоступна.',EMPTY:'Этот слот пуст.',CAPACITY:'Расстановка не помещается в открытых комнатах или превышает лимит мебели.',
   LOCKED_ITEMS:'Не все предметы сейчас доступны.',LEGACY_PROTECTED:'В текущем доме есть предметы, которые нельзя перемещать или убирать через план, пока они снова не открыты.',
   UNCHANGED:'Эта расстановка уже используется.'
  };
  return (words[result.reason]||'Не удалось выполнить действие.')+(result.ids?.length?' '+result.ids.map(title).join(' · '):'');
 }
 function layoutPresetsMarkup(){
  const api=globalThis.TBHearthLayouts;if(!api)return '';
  const data=api.read(s),count=data.slots.filter(x=>x.kind==='saved').length;
  return '<details class="hh-layout-presets" '+(layoutPresetsOpen?'open':'')+'><summary>Планы расстановки <small>'+count+'/3</small></summary><p>Сохраняет мебель во всех комнатах. Не выдаёт предметы; уют и ранг рассчитываются по текущим правилам.</p>'+
    (!data.writable?'<p role="status">Формат сохранённых планов пока недоступен.</p>':data.slots.map(slot=>{
     const has=slot.kind!=='empty',valid=slot.kind==='saved',disabled=preview?'disabled':'';
     return '<section class="hh-layout-slot"><div><b>'+esc(valid?slot.name:has?'Повреждённый план':'План '+(slot.index+1))+'</b><small>'+(valid?slot.items.length+' предметов':has?'Нужна замена':'Свободный слот')+'</small></div><div class="hh-layout-actions">'+
      (valid?button('layoutView'+slot.index,'Обзор',disabled):'')+button('layoutSave'+slot.index,has?'Заменить':'Сохранить',disabled)+(has?button('layoutDelete'+slot.index,'Удалить',disabled):'')+'</div></section>';
    }).join(''))+(preview?'<small>Сначала завершите текущую расстановку предмета.</small>':'')+'</details>';
 }
 function layoutRoomArt(rank,r){
  // The actual room art owns the precise natural aspect and coordinate map.
  // Never substitute the legacy atlas when the new room isn't decoded yet.
  const runtime=globalThis.TBHearthRoomArt;
  if(runtime){const entry=runtime.ready?.(rank,r);return entry?{style:runtime.stageStyle(entry),entry,runtime}:null;}
  if(globalThis.TBHearthRankArt||globalThis.TBHearthArt)return null;
  return {style:r?'background-image:url(hearth-wings.webp);background-size:200% 200%;background-position:'+((r-1)%2*100)+'% '+(r>2?100:0)+'%':
   'background-image:url(rooms.webp);background-size:200% 300%;background-position:'+(rank%2*100)+'% '+(Math.floor(rank/2)*50)+'%',entry:null,runtime:null};
 }
 function layoutPreviewRoom(result,r){
  const art=layoutRoomArt(result.proposed.rank,r),placed=result.items.filter(a=>a[1]===r);
  const miniature=art?'<div class="hh-layout-mini" style="'+art.style+'" role="img" aria-label="'+esc(rooms[r]+' · схема сохранённой расстановки')+'">'+placed.map(([id,,x,y,mirror])=>{
   const type=id%20,flat=id<100&&type===11,scale=id>=100?17:[18,26,23,23,16,24,17,13,16,17,15,28,12,12,21,15,14,18,21,16][type];
   const [px,py]=art.runtime?.display(art.entry,x,y)||[x,y];
   return '<span data-hh-layout-item="'+id+'" class="hh-layout-mini-item '+(flat?'is-flat ':'')+(mirror?'is-mirror':'')+'" style="left:'+px+'%;top:'+py+'%;width:'+scale+'%;z-index:'+(flat?1:Math.round(py)+2)+'">'+icon(id)+'</span>';
  }).join('')+'</div>':'';
  return miniature+'<p class="hh-layout-items">'+(placed.length?placed.map(a=>esc(title(a[0]))).join(' · '):'Комната пуста')+'</p>';
 }
 function openLayoutDialog(action,index,opener){
  const api=globalThis.TBHearthLayouts;if(!api||guest||mode!=='Мебель')return;
  if(preview){pendingWarning=true;message='Сначала поставь предмет или отмени размещение';draw();return;}
  const data=api.read(s),slot=data.slots[index];if(!data.writable||!slot)return;
  const view=document.createElement('dialog');view.className='hh-layout-dialog';view.setAttribute('aria-label','План расстановки');
  const captureModel=model(s),captureToken=JSON.stringify([captureModel.rank,captureModel.items]);
  let result=action==='View'?api.preview(s,index,model):null,previewRoom=room,alert='';
  const body=()=>{
   const head=action==='View'?'Обзор расстановки':action==='Delete'?'Удалить сохранённый план':slot.kind==='empty'?'Сохранить расстановку':'Заменить сохранённый план';
   let interior='';
   if(action==='View'){
    if(!result.ok)interior='<p role="alert">'+esc(layoutReason(result))+'</p>';
    else{
     if(!valid(previewRoom,result.proposed.rooms.length))previewRoom=0;
     interior='<h3>'+esc(result.name)+'</h3><div class="hh-layout-delta"><span>Уют<b>'+result.current.score+' → '+result.proposed.score+'</b></span><span>Мебель<b>'+result.current.count+' → '+result.proposed.count+'</b></span><span>Ранг<b>'+ranks[result.current.rank]+' → '+ranks[result.proposed.rank]+'</b></span></div><p>Предметов с изменениями: '+result.changes+'. Ранг не снижается.</p>'+
      '<div class="hh-layout-room-tabs">'+result.proposed.rooms.map((n,r)=>'<button type="button" data-hh-layout-room="'+r+'" aria-pressed="'+(r===previewRoom)+'">'+rooms[r]+' · '+n+'</button>').join('')+'</div>'+
      '<div class="hh-layout-room-preview">'+layoutPreviewRoom(result,previewRoom)+'</div>'+(result.same?'<p>Эта расстановка уже используется.</p>':'');
    }
   }else if(action==='Delete')interior='<p>Удалить «'+esc(slot.name||'Повреждённый план')+'»? Мебель в доме останется на месте.</p>';
   else interior='<p>'+(slot.kind==='empty'?'Сохранить текущую мебель во всех комнатах.':'Сохранённый план будет заменён текущей расстановкой. Дом не изменится.')+'</p><label>Название плана<input data-hh-layout-name maxlength="24" value="'+esc(slot.name||('План '+(index+1)))+'" autocomplete="off"></label>';
   return '<header><h2>'+head+'</h2><button type="button" data-hh-layout-close aria-label="Закрыть">×</button></header><main>'+interior+'<p role="alert" class="hh-layout-alert">'+esc(alert)+'</p></main><footer>'+
    (action==='View'?'<button type="button" data-hh-layout-confirm '+(!result.ok||result.same?'disabled':'')+'>Применить план</button>':action==='Delete'?'<button type="button" data-hh-layout-confirm>Удалить план</button>':'<button type="button" data-hh-layout-confirm>'+(slot.kind==='empty'?'Сохранить':'Заменить план')+'</button>')+
    '<button type="button" data-hh-layout-close>Отмена</button></footer>';
  };
  const loadMini=()=>{
   const runtime=globalThis.TBHearthRoomArt;if(action!=='View'||!result?.ok||!runtime?.ensure||runtime.ready?.(result.proposed.rank,previewRoom))return;
   const rank=result.proposed.rank,r=previewRoom,token=result.token;
   runtime.ensure(rank,r).then(entry=>{
    if(!entry||!view.isConnected||!view.open||result?.token!==token||previewRoom!==r)return;
    const target=view.querySelector('.hh-layout-room-preview');if(target)target.innerHTML=layoutPreviewRoom(result,r);
   }).catch(()=>{});
  };
  const paint=()=>{const offset=view.querySelector('main')?.scrollTop||0;view.innerHTML=body();view.querySelector('main').scrollTop=offset;loadMini()};
  const inform=value=>{alert=value;const out=view.querySelector('.hh-layout-alert');if(out)out.textContent=value};
  view.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return;e.stopPropagation();
   if(b.hasAttribute('data-hh-layout-close')){view.close();return;}
   if(owner!==user()||guest||mode!=='Мебель'||preview){view.close();return;}
   if(b.hasAttribute('data-hh-layout-room')){const target=Number(b.dataset.hhLayoutRoom);if(result?.ok&&valid(target,result.proposed.rooms.length)){previewRoom=target;paint();if(e.detail===0&&keyboardInput)view.querySelector('[data-hh-layout-room="'+target+'"]')?.focus({preventScroll:true});}return;}
   if(!b.hasAttribute('data-hh-layout-confirm'))return;
   if(action==='View'){
    const next=api.apply(s,index,model,result.token);
    if(!next.ok){if(next.reason==='STALE'){result=api.preview(s,index,model);alert='Дом или план изменился. Проверьте обновлённый обзор.';paint();}else inform(layoutReason(next));return;}
    if(e.detail===0&&keyboardInput)focusOverride={kind:'house',key:'layoutView'+index,scope:'main'};
    view.close();chosen=-1;pendingWarning=false;layoutPresetsOpen=true;message='План применён · '+next.name;
    return commit(model(s).rank,next.items,null,true);
   }
   if(action==='Save'){const liveModel=model(s);if(JSON.stringify([liveModel.rank,liveModel.items])!==captureToken){inform('Расстановка изменилась. Откройте сохранение снова.');return;}}
   const next=action==='Delete'?api.remove(s,index,slot.token,true):api.capture(s,index,view.querySelector('[data-hh-layout-name]')?.value,model,slot.token,slot.kind!=='empty');
   if(!next.ok){inform(layoutReason(next));return;}
   if(!saveLayoutMetadata(next)){inform('Не удалось сохранить план. Предыдущие данные сохранены.');return;}
   if(e.detail===0&&keyboardInput)focusOverride={kind:'house',key:'layoutSave'+index,scope:'main'};
   view.close();layoutPresetsOpen=true;message=action==='Delete'?'План удалён':'Расстановка сохранена';draw();
  });
  view.onclose=()=>{view.remove();if(opener?.isConnected&&keyboardInput)opener.focus({preventScroll:true})};
  paint();node.append(view);view.showModal();
 }
 const stories=[''')
replace("  const priorManagement=node.querySelector('.hh-room-management');if(priorManagement)managementOpen=priorManagement.open;","  const priorManagement=node.querySelector('.hh-room-management');if(priorManagement)managementOpen=priorManagement.open;\n  const priorLayouts=node.querySelector('.hh-layout-presets');if(priorLayouts)layoutPresetsOpen=priorLayouts.open;")
replace("   if(edit){\n    html+='<div>'+rooms[room]","   if(edit){\n    html+=layoutPresetsMarkup();\n    html+='<div>'+rooms[room]")
replace("   if(!guest&&key==='hall'){","   const layoutAction=/^layout(View|Save|Delete)([0-2])$/.exec(key);if(layoutAction){openLayoutDialog(layoutAction[1],Number(layoutAction[2]),e.target.closest('button'));return;}\n   if(!guest&&key==='hall'){")
out.write_text(s)
