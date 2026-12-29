'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
let observer,urls=[],sources=[],audioCalls=0,stops=0,resolveFetch;
class Node{constructor(doc){this.ownerDocument=doc;this.children=[];this.dataset={};this.isConnected=true;this.attrs={};this.className='';this.classList={contains:n=>this.className.split(' ').includes(n)}}append(...args){this.children.push(...args)}querySelector(){return this.children.find(x=>Object.hasOwn(x.dataset,'aaaSpeechControls'))||null}remove(){this.isConnected=false;}setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]}addEventListener(k,v){this[k]=v}}
const doc={hidden:false,body:{},createElement(){return new Node(doc)},addEventListener(){}};
const context={state:'running',currentTime:1,destination:{},decodeAudioData:async(data)=>({duration:2,data}),createGain(){return {gain:{value:0},connect(){},disconnect(){}}},createBufferSource(){return {connect(){},disconnect(){},start(t){sources.push({source:this,t,data:this.buffer.data});},stop(){stops++}}}};
const window={document:doc,Audio:class{constructor(){audioCalls++}},fetch:async(url)=>{urls.push(url);return {ok:true,arrayBuffer:async()=>url}},MutationObserver:class{constructor(cb){observer=cb}observe(){}disconnect(){}},addEventListener(){},TowerboundLiraChatVoiceManifest:{version:'v1',lines:{'one':{file:'one.mp3',text:'Первое.'},'two':{file:'two.mp3',text:'Второе.'}}}};
const box={window,setTimeout};vm.runInNewContext(fs.readFileSync(require.resolve('../aaa-speech.js'),'utf8'),box);
const S=window.TowerboundSpeech;S.configure({context:()=>context,prefs:()=>({sound_enabled:true,volume_master:1,volume_effects:.8})});
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 const p=new Node(doc);S.mountLira(p,'Первое. Второе.','smirk','normal','ru');await flush();
 assert.equal(audioCalls,0);assert.equal(sources.length,2);assert.equal(urls.length,2);assert(sources[1].t>sources[0].t+2);
 p.className='is-hidden';observer();assert.equal(S.isPlaying(),false);assert.equal(stops,2);
 const p2=new Node(doc);window.fetch=(url)=>new Promise(resolve=>{resolveFetch=()=>resolve({ok:true,arrayBuffer:async()=>url})});S.mountLira(p2,'Первое.','smirk','other','ru');p2.className='is-hidden';observer();resolveFetch();await flush();assert.equal(sources.length,2,'stale async download may not play');
 console.log('PASS real decoded Lira sequence scheduling, complete matching and stale view cancel');
})().catch(err=>{console.error(err);process.exit(1)});
