const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),modulePath=path.join(root,'hearth-room-art.js');
function art(){assert.ok(fs.existsSync(modulePath),'production room-art mapping module exists');delete globalThis.TBHearthRoomArt;delete require.cache[modulePath];require(modulePath);return globalThis.TBHearthRoomArt}
const close=(a,b,eps=1e-8)=>Math.abs(a-b)<=eps;
test('all twenty actual room assets resolve without changing availability',()=>{
 const api=art();let n=0;for(let rank=0;rank<5;rank++)for(let room=0;room<6;room++){const e=api.get(rank,room);if(room>rank&&room!==5){assert.equal(e,null);assert.ok(api.preview(rank,room));continue}n++;assert.ok(e&&fs.existsSync(path.join(root,e.path)));assert.ok(e.width>0&&e.height>0);assert.equal(e.rank,rank);assert.equal(e.room,room);assert.equal(api.preview(rank,room),e);assert.ok(Object.isFrozen(e));assert.match(api.stageStyle(e),new RegExp('aspect-ratio:'+e.width+'/'+e.height));}assert.equal(n,20);for(const args of [[-1,0],[5,0],[0,6],[1.5,0],['0',0],[null,0]])assert.equal(api.get(...args),null)
});
test('canonical coordinates roundtrip; rendering never clamps or mutates accepted coordinates',()=>{
 const api=art();let n=0;for(let rank=0;rank<5;rank++)for(let room=0;room<6;room++){const e=api.get(rank,room);if(!e)continue;for(let x=0;x<=100;x++)for(let y=0;y<=100;y++){const p=[x,y],v=api.display(e,x,y),q=api.inverse(e,...v);assert.ok(close(q[0],x)&&close(q[1],y),JSON.stringify({rank,room,p,v,q}));assert.deepEqual(p,[x,y]);assert.ok(v[0]>=14&&v[0]<=86&&v[1]>=38&&v[1]<=95);if(y<100)assert.ok(api.display(e,x,y+1)[1]>v[1]);if(x<100)assert.ok(api.display(e,x+1,y)[0]>v[0]);n++}}assert.equal(n,20*101*101)
});
test('existing wall snap remains distinct from floor; transient actors anchor inside actual floor',()=>{
 const api=art();for(let rank=0;rank<5;rank++)for(let room=0;room<6;room++){const e=api.get(rank,room);if(!e)continue;for(const x of [14,18,24,28,32,49,50,66,72,76,81,86]){const wall=api.wallY(x),snap=api.display(e,x,wall),upper=api.display(e,x,38),bottom=api.display(e,x,92),band=api.floorBand(e,snap[0]);assert.ok(upper[1]<snap[1]&&snap[1]<bottom[1]);assert.ok(snap[1]>=band[0]&&bottom[1]<=band[1]);for(const y of [59,60,65,66,70,74,77,82,88,94]){const p=api.actor(e,x,y),f=api.floorBand(e,p[0]);assert.ok(p[1]>=f[0]&&p[1]<=f[1]);}}}
});
test('drag is inverse mapped and clamps only explicit gesture canonical limits',()=>{
 const api=art();for(let rank=0;rank<5;rank++)for(let room=0;room<6;room++){let e=api.get(rank,room);if(!e)continue;for(const initial of [[14,38],[24,65],[50,84],[86,92],[50,51]]){let p=api.display(e,...initial);assert.deepEqual(api.drag(e,...initial,0,0),initial);for(const target of [[14,38],[86,92],[50,51],[35,76],[15,72]]){let q=api.display(e,...target);assert.deepEqual(api.drag(e,...initial,q[0]-p[0],q[1]-p[1]),target)}assert.deepEqual(api.drag(e,...initial,-999,-999),[14,38]);assert.deepEqual(api.drag(e,...initial,999,999),[86,92])}}
});
test('missing-art fallback has unchanged coordinate identity and existing zoom defaults',()=>{
 const api=art();assert.deepEqual(api.display(null,24,65),[24,65]);assert.deepEqual(api.inverse(null,24,65),[24,65]);assert.deepEqual(api.actor(null,24,65),[24,65]);assert.equal(api.stageStyle(null),'');assert.equal(api.defaultZoom(null,true),1);assert.equal(api.defaultZoom(api.get(0,0),true),0);assert.equal(api.defaultZoom(api.get(1,1),true),0);assert.equal(api.defaultZoom(api.get(2,2),true),1);assert.equal(api.defaultZoom(api.get(4,4),false),0)
});
