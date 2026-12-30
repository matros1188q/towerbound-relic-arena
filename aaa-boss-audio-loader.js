/* Original late-boss Foley banks on demand. No audio bytes copied or changed.
 * Cue metadata is extracted from each immutable, checked-in bank; contract tests
 * compare paths, metadata and PCM output with the original eager catalogue. */
(function(w){"use strict";
const banks={
 "4": {
  "path": "./assets/audio/gameplay/enemy-extra-4.js?v=1754",
  "sha": "de99d4fe901eea7bb0c46a65008880489a51c32e",
  "cues": {
   "boss-intro-mirror-executioner": {
    "seconds": 1.13,
    "peak": 0.66,
    "design": "Зеркальный палач: shattering reflections around an armor-masked growl"
   },
   "boss-intro-root-titan": {
    "seconds": 1.15,
    "peak": 0.66,
    "design": "Корневой титан: massive timber straining, root ripping and heavy earth tremor"
   },
   "boss-intro-soul-devourer": {
    "seconds": 1.21,
    "peak": 0.66,
    "design": "Пожиратель душ: vacuum pull, deep hollow wail and falling dust"
   },
   "boss-intro-void-hunter-boss": {
    "seconds": 1.04,
    "peak": 0.66,
    "design": "Охотник Бездны: quick stalking inhale, predatory bark and dissonant air tearing"
   },
   "boss-intro-crimson-regent": {
    "seconds": 1.08,
    "peak": 0.66,
    "design": "Багровый регент: regal restrained growl, crown scrape and blood-magic pressure"
   }
  }
 },
 "6": {
  "path": "./assets/audio/gameplay/enemy-extra-6.js?v=1754",
  "sha": "173d5e1471dff14da5b8e7e68342aae42fdae591",
  "cues": {
   "boss-intro-warden-24": {
    "seconds": 1.22,
    "peak": 0.66,
    "design": "Вулканар: caldera rumble erupting into a rough fire roar"
   },
   "boss-intro-warden-25": {
    "seconds": 1.18,
    "peak": 0.66,
    "design": "Феникс Алара: fiery wing burst and high avian cry decaying into cinders"
   },
   "boss-intro-warden-26": {
    "seconds": 1.24,
    "peak": 0.66,
    "design": "Бык Каторги: dragged shackles, bovine-like snort and huge hoof landing"
   },
   "boss-intro-warden-27": {
    "seconds": 1.09,
    "peak": 0.66,
    "design": "Аспид пепла: crackling serpent hiss and sharp scale rattle"
   },
   "boss-intro-warden-28": {
    "seconds": 1.14,
    "peak": 0.66,
    "design": "Адмирал Нерей: water pours from a dragging ship chain before submerged growl"
   }
  }
 },
 "7": {
  "path": "./assets/audio/gameplay/enemy-extra-7.js?v=1754",
  "sha": "ceb496439c2266a735cf66da1429d141f5449bdc",
  "cues": {
   "boss-intro-warden-29": {
    "seconds": 1.24,
    "peak": 0.66,
    "design": "Отец глубин: deep pressure bubble burst and rushing abyssal gurgle"
   },
   "boss-intro-warden-30": {
    "seconds": 1.08,
    "peak": 0.66,
    "design": "Чёрная Жемчужина: wet pearls scattering and brittle underwater magical breath"
   },
   "boss-intro-warden-31": {
    "seconds": 1.18,
    "peak": 0.66,
    "design": "Водолаз Тартар: heavy pressurized helmet release and corroded metal clunk"
   },
   "boss-intro-warden-32": {
    "seconds": 1.15,
    "peak": 0.66,
    "design": "Ковач небес: staggered smith hammer strikes and furnace-stone resonance"
   },
   "boss-intro-warden-33": {
    "seconds": 1.14,
    "peak": 0.66,
    "design": "Серафим часов: irregular mechanical ticks, escapement jerk and spectral inhale"
   }
  }
 },
 "8": {
  "path": "./assets/audio/gameplay/enemy-extra-8.js?v=1754",
  "sha": "39538c7778b19e0b0daaa1b66cbd10441e4d2f7d",
  "cues": {
   "boss-intro-warden-34": {
    "seconds": 1.2,
    "peak": 0.66,
    "design": "Иней Вечный: crystalline slab cracking, cold wind and glacial rumble"
   },
   "boss-intro-warden-35": {
    "seconds": 1.19,
    "peak": 0.66,
    "design": "Змей Грозовых Врат: coiling hiss, sudden thunder crack and ground hiss"
   },
   "boss-intro-warden-36": {
    "seconds": 1.22,
    "peak": 0.66,
    "design": "Мать затмения: air darkens, broad descending breath and deep pressure pulse"
   },
   "boss-intro-warden-37": {
    "seconds": 1.25,
    "peak": 0.66,
    "design": "Древо плача: groaning deep roots and hollow wind through split timber"
   },
   "boss-intro-warden-38": {
    "seconds": 1.11,
    "peak": 0.66,
    "design": "Князь Кровавой Клятвы: chain oath with armored sword strike, restrained threatening growl"
   }
  }
 }
};
const manifest=Object.create(null),byCue=Object.create(null),state=new Map();
for(const [key,bank] of Object.entries(banks)){Object.freeze(bank.cues);for(const [id,m] of Object.entries(bank.cues)){manifest[id]=Object.freeze(m);byCue[id]=key;}state.set(key,{attempts:0,failedAt:0,loading:false,queued:false});}
Object.freeze(manifest);const queue=[];let active=null,loaded=false,timer=null,background=false,backgroundAllowed=false;
const validated=new Map();
const ready=id=>{const encoded=w.TowerboundGameplayPcm?.[id],m=manifest[id];if(!m||typeof encoded!=='string')return false;if(validated.get(id)===encoded)return true;const n=Math.round(m.seconds*24000)*2;if(encoded.length!==Math.ceil(n/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))return false;validated.set(id,encoded);return true;};
const bankReady=key=>Object.keys(banks[key].cues).every(ready);
const visible=()=>!w.document?.hidden;
const fast=()=>{const n=w.navigator;if(n?.onLine===false)return false;const c=n?.connection;if(c?.saveData)return false;return c?.effectiveType==='4g'||c?.type==='wifi'||c?.type==='ethernet';};
function later(delay=0){if(timer!==null)return;timer=w.setTimeout(()=>{timer=null;pump();},delay);}
function pump(){
 if(active||!visible())return;
 while(queue.length){const item=queue.shift(),key=item.key,s=state.get(key);s.queued=false;if(bankReady(key))continue;if(!item.urgent&&!loaded){s.queued=true;queue.unshift(item);return;}if(s.attempts>=2||s.failedAt&&Date.now()-s.failedAt<15000)continue;
  active=key;s.loading=true;s.attempts++;const script=w.document.createElement('script');script.async=true;script.src=banks[key].path;script.fetchPriority=item.urgent?'high':'low';let done=false,timeout=null;
  const finish=ok=>{if(done)return;done=true;if(timeout!==null)w.clearTimeout(timeout);script.onload=null;script.onerror=null;script.remove();s.loading=false;active=null;if(!ok||!bankReady(key))s.failedAt=Date.now();else s.failedAt=0;if(item.background&&backgroundAllowed)background=true;later(item.background?4000:0);};
  script.onload=()=>finish(true);script.onerror=()=>finish(false);timeout=w.setTimeout(()=>finish(false),25000);w.document.head.appendChild(script);return;
 }
 if(background&&backgroundAllowed&&loaded&&fast()){for(const key of state.keys()){const s=state.get(key);if(!bankReady(key)&&!s.attempts){s.queued=true;queue.push({key,urgent:false,background:true});background=false;later(4000);return;}}}
}
function request(id,{urgent=false}={}){const key=byCue[id];if(!key||ready(id))return !!key;const s=state.get(key);if(s.attempts>=2||s.failedAt&&Date.now()-s.failedAt<15000)return false;if(s.loading)return true;
 if(s.queued){if(urgent){const i=queue.findIndex(x=>x.key===key);if(i>=0){queue.splice(i,1);queue.unshift({key,urgent:true,background:false});}}}else{s.queued=true;queue.unshift({key,urgent,background:false});}
 if(urgent&&timer!==null){w.clearTimeout(timer);timer=null;}pump();return true;
}
function enableBackground(){if(!backgroundAllowed||!loaded||!fast()||!visible())return;background=true;if(!active)later(4000);}
function allowBackground(allowed){const was=backgroundAllowed;backgroundAllowed=!!allowed;if(!backgroundAllowed){background=false;for(let i=queue.length-1;i>=0;i--)if(queue[i].background){state.get(queue[i].key).queued=false;queue.splice(i,1);}return;}if(!was&&loaded&&fast())w.setTimeout(enableBackground,10000);}
function loadReady(){loaded=true;pump();if(backgroundAllowed&&fast())w.setTimeout(enableBackground,10000);}
if(w.document.readyState==='complete')loadReady();else w.addEventListener('load',loadReady,{once:true});
w.document.addEventListener('visibilitychange',()=>{if(visible())pump();});
w.addEventListener('online',()=>{if(visible())pump();});
// No replay of a missed intro. Requests load bytes only, never start WebAudio.
function status(){return Object.fromEntries([...state].map(([key,s])=>[key,{ready:bankReady(key),loading:s.loading,queued:s.queued,attempts:s.attempts,failed:!!s.failedAt}]));}
w.TowerboundBossAudioBanks=Object.freeze({manifest,ready,request,allowBackground,status});
})(window);
