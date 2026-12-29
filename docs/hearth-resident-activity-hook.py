import sys,pathlib
src=pathlib.Path(sys.argv[1]).read_text()
def rep(a,b):
 global src
 assert src.count(a)==1,(a[:120],src.count(a))
 src=src.replace(a,b)
rep('function places(heroes,items,task){\n const used=[];\n return heroes.map((h,i)=>{\n  const goal=items.find(a=>a[0]<100&&task(h)?.[1].includes(a[0]%20));', '''function places(heroes,items,task,fixture=()=>null){
 const used=[],result=[];
 const ordered=heroes.map((h,i)=>[h,i]).sort(([a],[b])=>Number(!!task(b))-Number(!!task(a)));
 ordered.forEach(([h,i])=>{
  const goal=items.find(a=>a[0]===fixture(h))||items.find(a=>a[0]<100&&task(h)?.[1].includes(a[0]%20));''')
rep('  used.push(pos);return pos;\n });\n}', '  used.push(pos);result[i]=pos;\n });\n return result;\n}')
rep("let recipe=-1,undo=null,turn=0,companion=-1,paused=false,layoutPresetsOpen=false;", "let recipe=-1,undo=null,turn=0,companion=-1,paused=false,layoutPresetsOpen=false,activitySlot=Math.floor(Date.now()/ROOM_VISIT_MS);")
rep("  const active=i=>{const task=activities[people[i]?.task];return task&&local.some(a=>a[0]<100&&task[1].includes(a[0]%20))?task:null};",'''  const manualTask=i=>{const task=activities[people[i]?.task];return task&&local.some(a=>a[0]<100&&task[1].includes(a[0]%20))?people[i].task:-1};
  const activityPlan=(residents,slot)=>globalThis.TBHearthResidentActivity?.assign({heroes:residents,people,items:items.filter(a=>a[1]===room),room,slot,activeId:s.activeCharacterId,activities:activities.map(a=>a[1])})||Object.create(null);
  if(!paused&&!document.hidden&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)activitySlot=visitTick;
  const activity=activityPlan(heroes,activitySlot);
  const taskFor=i=>activity[s.characters[i]?.id]?.task??manualTask(i);
  const active=i=>activities[taskFor(i)]||null;''')
rep("  const occupied=places(heroes,local,h=>active(s.characters.indexOf(h)));","  const occupied=places(heroes,local,h=>active(s.characters.indexOf(h)),h=>activity[h.id]?.fixtureId??null);")
rep("const id=s.characters.indexOf(h),task=active(id)?people[id].task:-1;","const id=s.characters.indexOf(h),task=taskFor(id);")
rep("    const attr='class=\"hh-hero '+(selected===i?'hh-current ':'')+(task>=0?'hh-busy ':'')+pose+",'''    const assigned=activity[h.id],activityAttr=assigned?' data-hh-activity="'+assigned.source+'" data-hh-activity-task="'+assigned.task+'" data-hh-activity-fixture="'+assigned.fixtureId+'"':'';
    const attr='class="hh-hero '+(selected===i?'hh-current ':'')+(task>=0?'hh-busy ':'')+pose+''')
rep("'%;z-index:'+(Math.round(py)+3)+'\"';\n    html+=button('h'+id", "'%;z-index:'+(Math.round(py)+3)+'\"'+activityAttr;\n    html+=button('h'+id")
rep("if(active(person))html+='<div>'+active(person)[0]+'</div>';","if(active(person))html+='<div>'+(activity[h.id]?.source==='auto'?'Самостоятельно · ':'')+active(person)[0]+'</div>';")
rep("if(tick!==visitTick){const next=roomPopulation(s,k,room,tick);if(s.characters.some(h=>(next[h.id]===room)!==(population[h.id]===room)))draw();}","""if(tick!==visitTick||tick!==activitySlot){
      const next=roomPopulation(s,k,room,tick);
      const membershipChanged=s.characters.some(h=>(next[h.id]===room)!==(population[h.id]===room));
      const activityChanged=!paused&&!reduced&&!hall&&(!globalThis.TBHearthMotion||globalThis.TBHearthMotion.canAnimate(node))&&JSON.stringify(activityPlan(heroes,tick))!==JSON.stringify(activity);
      if(membershipChanged||activityChanged)draw();else if(!paused&&!reduced)activitySlot=tick;
    }""")
rep("activity:active(person)?people[person]?.task:-1","activity:taskFor(person)")
pathlib.Path(sys.argv[2]).write_text(src)
