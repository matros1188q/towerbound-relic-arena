const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(process.env.OLD_MOTION||path.join(__dirname,'../towerbound-motion.js'),'utf8');
const listeners=[],callbacks=[],timers=[];
let view=createView('map');
function createView(screen){let classes=new Set();return {dataset:{screen},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},addEventListener:(name,fn)=>listeners.push(fn),offsetWidth:440};}
const root={dataset:{},querySelector:()=>view};
class Obs{constructor(fn){callbacks.push(fn);}observe(){}disconnect(){}}
vm.runInNewContext(src,{document:{getElementById:()=>root},MutationObserver:Obs,setTimeout:(fn)=>timers.push(fn)});
view=createView('battle');callbacks[1]();
assert.equal(view.classList.contains('tb-motion-screen-enter'),false,'battle viewport may never shift its entire hit area');
view=createView('profile');callbacks[1]();
assert.equal(view.classList.contains('tb-motion-screen-enter'),true,'noncombat transition preserved');
timers.forEach(fn=>fn());
assert.equal(view.classList.contains('tb-motion-screen-enter'),false,'safety timeout settles canceled animation');
console.log('PASS battle viewport stays fixed; noncombat transitions settle on fallback timer');
