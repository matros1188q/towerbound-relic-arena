/* Locale preference is local to this device; never mutate canonical hero data. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.TowerboundLocale=api;})(typeof window==='undefined'?null:window,function(win){
'use strict';
const KEY='tb-language-v1', tables={en:Object.create(null)}, exact=Object.create(null); let memory='ru';
try{if(win?.localStorage?.getItem(KEY)==='en')memory='en';}catch(_){}
function getLanguage(){return memory;}
function setLanguage(lang){if(lang!=='ru'&&lang!=='en')return false;memory=lang;try{win?.localStorage?.setItem(KEY,lang);}catch(_){}if(win?.document?.documentElement)win.document.documentElement.lang=lang;return true;}
function format(s,v){return typeof s==='string'&&v?s.replace(/\{([a-zA-Z0-9_]+)\}/g,(m,k)=>Object.prototype.hasOwnProperty.call(v,k)?String(v[k]):m):s;}
function t(key,fallback,vars){return format(getLanguage()==='en'?(tables.en[key]??fallback??key):(fallback??key),vars);}
function register(keys,source){Object.assign(tables.en,keys||{});Object.assign(exact,source||{});}
const patterns=[];
function registerPatterns(p){patterns.push(...p);}
function text(s){if(getLanguage()!=='en'||typeof s!=='string')return s;const trimmed=s.trim(),direct=exact[trimmed];if(direct!==undefined)return s.replace(trimmed,()=>direct);for(const [re,fn] of patterns){if(re.test(trimmed))return s.replace(trimmed,()=>trimmed.replace(re,fn));}return s;}
function card(c){if(!c||getLanguage()!=='en')return c;try{const translated=win?.TowerboundCardLocale?.translate?.(c,'en');if(translated)return translated;const data=win?.TowerboundCardLocaleEN?.[c.id];if(!data)return c;return {...c,name:data.name||c.name,description:data.description||c.description,upgradedDescription:data.upgradedDescription||c.upgradedDescription};}catch(_){return c;}}
if(win?.document?.documentElement)win.document.documentElement.lang=getLanguage();
return Object.freeze({getLanguage,setLanguage,t,text,card,register,registerPatterns});
});
