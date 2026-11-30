(()=>{'use strict';
if(window.TowerboundUtils)return;
const HTML_ESCAPES=Object.freeze({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'});
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,char=>HTML_ESCAPES[char]);
const clamp=(value,min,max)=>Math.max(min,Math.min(max,Number(value)||0));
window.TowerboundUtils=Object.freeze({escapeHTML,clamp});
})();