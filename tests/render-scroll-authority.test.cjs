'use strict';
// Exercise the actual extracted render scheduling with controlled RAF delivery.
// The viewport can move before either delayed frame, especially in WebKit.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(process.env.TB_SCROLL_UI||path.join(__dirname,'..','rpg-rework-ui.js'),'utf8');
const start=src.indexOf(' function renderWithScrollSave(){'),end=src.indexOf(' function ensureBottomNav(){',start);assert.ok(start>=0&&end>start);
function host(screen='map',top=0){return{dataset:{screen,profileTab:'gear'},scrollTop:top,querySelector:()=>null,querySelectorAll:()=>[],children:[]};}
function setup(old='map',screen='map',top=275){
 const frames=[],window={scrollX:0,scrollY:0,scrollTo(x,y){this.scrollX=x;this.scrollY=y},getComputedStyle:()=>({overflowY:'auto'})};
 let current=host(old,top);const ctx=vm.createContext({window,screen,profileTab:'gear',document:{getElementById:()=>null},root:{querySelector:()=>current},requestAnimationFrame:fn=>{frames.push(fn)},renderView(){current=host(ctx.screen,0);}});
 vm.runInContext(src.slice(start,end)+';globalThis.renderScroll=renderWithScrollSave;',ctx);
 return {ctx,current:()=>current,tick(){const f=frames.shift();assert.ok(f);f();},drain(){while(frames.length)frames.shift()();}};
}
{
 const a=setup();a.ctx.renderScroll();a.drain();assert.equal(a.current().scrollTop,275,'same-view untouched scroll restores');
}
{
 const a=setup();a.ctx.renderScroll();a.current().scrollTop=510;a.drain();assert.equal(a.current().scrollTop,510,'new user scroll before first delayed frame is authoritative');
}
{
 const a=setup();a.ctx.renderScroll();a.tick();assert.equal(a.current().scrollTop,275);a.current().scrollTop=450;a.drain();assert.equal(a.current().scrollTop,450,'second delayed restore must not overwrite newer scroll');
}
{
 const a=setup('profile','map');a.ctx.renderScroll();a.current().scrollTop=430;a.drain();assert.equal(a.current().scrollTop,430,'navigation reset cannot rewind a new scroll');
}
{
 const a=setup();a.ctx.renderScroll();a.current().scrollTop=100;a.ctx.renderScroll();a.current().scrollTop=620;a.drain();assert.equal(a.current().scrollTop,620,'old render callbacks cannot affect newer host');
}
console.log('Render scroll authority: untouched restore, first/second frame user movement, navigation and stale host PASS');
