/* #161–170. Existing event identities only; no encounter or arena mutations. */
(function(root){
"use strict";
if(root.TowerboundEventScenes210)return;
const scenes={merchant:"merchant",wanderer:"merchant",treasure:"treasure",chest:"treasure",cache:"treasure",rest:"camp",altar:"altar",healing:"spring",trap:"trap",seal_portal:"portal",destroy_portal:"portal",secret:"secret",secret_cache:"treasure",secret_boss:"trial",trial:"trial",champion:"trial",guardian:"trial"};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function scene(kind,eventKind){return scenes[kind==="event"?eventKind:kind]||null;}
function markup(kind,eventKind){const s=scene(kind,eventKind);return s?'<span class="tb210-event-illustration" data-v210-scene="'+s+'" aria-hidden="true"><i></i></span>':"";}
function seal(){return '<span class="tb210-event-result-seal" aria-hidden="true"></span>';}
function prisoner(id){return id==="rescue"?'<i class="tb210-rescue-art" aria-hidden="true"></i>':"";}
let resolver=null;
function setLocationResolver(fn){if(typeof fn==="function")resolver=fn;}
function archive(row){if(!row||!(row.normal||row.heroic))return "";const src=resolver?resolver(row.stage):null;if(!src)return "";return '<span class="tb210-location-archive" aria-hidden="true"><img src="'+esc(src)+'" alt="" loading="lazy" decoding="async"></span>';}
root.TowerboundEventScenes210=Object.freeze({scene,markup,seal,prisoner,archive,setLocationResolver});
})(typeof window!=="undefined"?window:globalThis);
