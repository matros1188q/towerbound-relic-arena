'use strict';
// Local fixture drivers only. Preserve genuine browser input and explicitly
// distinguish touch emulation from desktop Firefox mouse input.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const playwright=require('playwright');
const name=process.env.TB_GOLDEN_BROWSER||'chromium';
assert.ok(['chromium','webkit','firefox'].includes(name),'unknown QA browser');
const desktop=name==='firefox';
function launch(){
 const options={headless:true};
 if(name==='chromium'){options.args=['--no-sandbox','--disable-dev-shm-usage'];if(process.env.CHROMIUM_PATH||process.env.TB_CHROMIUM_PATH)options.executablePath=process.env.CHROMIUM_PATH||process.env.TB_CHROMIUM_PATH;}
 return playwright[name].launch(options);
}
function options(viewport={width:440,height:956},forceDesktop=false){const wide=desktop||forceDesktop;return {viewport:wide?(forceDesktop?viewport:{width:1440,height:900}):viewport,isMobile:!wide,hasTouch:!wide,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'};}
async function input(locator){
 await locator.waitFor({state:'visible'});await locator.evaluate(node=>node.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
 const point=await locator.evaluate(node=>{const box=node.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2;return {x,y,width:box.width,height:box.height,hit:node.contains(document.elementFromPoint(x,y))};});
 assert.ok(point.hit&&point.width>0&&point.height>0,'actual hit-test failed '+JSON.stringify(point));
 const page=locator.page();
 if(page.viewportSize().width>=900||desktop)await page.mouse.click(point.x,point.y);else await page.touchscreen.tap(point.x,point.y);
}
async function screenshot(page,suite,step){const folder=process.env.TB_GOLDEN_ARTIFACTS;if(!folder)return Promise.resolve();fs.mkdirSync(folder,{recursive:true});try{await page.screenshot({path:path.join(folder,suite+'-'+name+'-'+step+'.png'),timeout:10000});}catch(error){console.warn('GOLDEN_CAPTURE_UNAVAILABLE '+suite+' '+name+' '+step+' '+error.name);}}
function checkpoint(suite,label,record){console.log('GOLDEN '+JSON.stringify({suite,browser:name,label,record}));}
module.exports={name,desktop,launch,options,input,screenshot,checkpoint};
