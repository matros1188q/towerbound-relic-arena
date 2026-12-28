const assert=require('node:assert/strict');
const A=require('../living-tower-adventures.js');
const map=stage=>({stage,living:{},currentNodeId:'start',completed:false});
let c={progress:{highestEver:0},run:{playerHp:50},silver:100};
assert.equal(A.storyView(c,map(1)).options.length,2);
assert.equal(A.chooseStory(c,map(1),'memory',100),true);
assert.equal(A.chooseStory(c,map(1),'mercy',100),false);
assert.equal(A.finishStory(c,{...map(3),completed:true},100),null,'cannot skip story stages');
for(let floor=1;floor<=7;floor++){
 const m=map(floor);
 if(floor===4){ assert.equal(A.chooseStory(c,m,'keep',100),true);assert.equal(A.chooseStory(c,m,'release',100),false); }
 assert.equal(A.finishStory(c,m,100),null,'must finish the real map');
 m.completed=true;c.progress.highestEver=floor;
 assert.match(A.finishStory(c,m,100),/Семь печатей/);
 assert.equal(A.finishStory(c,m,100),null,'duplicate receipt rejected');
 c=JSON.parse(JSON.stringify(c));
}
assert.equal(c.progression.towerStories['echo-1'].claimed,true);
assert.equal(c.silver,206);
assert.equal(A.storyView(c,map(7)),null);
const second={progress:{highestEver:50},run:{playerHp:30},silver:0};
assert.equal(A.chooseStory(second,map(51),'mercy',100),true);
for(let f=51;f<=57;f++){
 const m=map(f);
 if(f===54)assert.equal(A.chooseStory(second,m,'release',100),true);
 m.completed=true;second.progress.highestEver=f;A.finishStory(second,m,100);
}
assert.equal(second.run.playerHp,65);assert.equal(second.silver,0);
console.log('Story: 7 first-clear floors, branch and consequence, reload, duplicate/out-of-order denied');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx={window:{}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../living-tower-view.js'),'utf8'),ctx);
const render=ctx.window.TowerboundLivingTowerView.render;
const skipped={progress:{highestEver:0},run:{playerHp:40}};
assert(A.chooseStory(skipped,map(1),'memory',100));
assert.equal(A.storyView(skipped,map(3)).path,'Цепочка прервана');
assert.deepEqual(A.storyView(skipped,map(3)).options,[]);
assert.equal(A.finishStory(skipped,{...map(3),completed:true},100),null);
const titles=[],arts=[];
for(const floor of [1,51,101,151,201]){
 const hero={progress:{highestEver:floor-1},run:{playerHp:50}};
 const m={...map(floor),nodes:[{id:'start',type:'start',status:'cleared'}]};
 const story=A.storyView(hero,m);titles.push(story.title);arts.push(story.art);
 assert.equal(story.progress,0);
 const args={map:m,current:m.nodes[0],choices:[],selected:null,portrait:'hero.png',background:story.art,location:'Test',route:m.nodes,trials:{story,options:[]},hp:50,maxHp:100};
 const routeHtml=render(args);assert.match(routeHtml,/data-living-panel="events"/,'actual route still exposes events panel');
 const html=render({...args,panel:'events'});assert.match(html,/data-living-panel="route"/,'story panel returns to actual route');
 assert.match(html,/class="tb-lt-story"/);assert.ok(html.includes('src="'+story.art+'"'));assert.ok(html.includes('0 / 7 печатей'));
 assert.equal((html.match(/data-living-story=/g)||[]).length,2);
}
assert.equal(new Set(titles).size,5);assert.equal(new Set(arts).size,5);
