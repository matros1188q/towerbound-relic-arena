/* Firefly illustrated UI glyphs. Pure presentation; source labels remain unchanged. */
(function(root){
'use strict';
const icons=Object.freeze({
 '⚔':'sword','🩸':'blood','☠':'ghost','💀':'ghost','🔥':'fire','❄':'frost',
 '🧱':'shield','🛡':'shield','💚':'heart','💥':'hammer','🌑':'curse','🪞':'mirror',
 '🌋':'hammer','⚡':'lightning','✦':'star','✧':'seal','♛':'crown','🃏':'book',
 '🎁':'chest','💎':'gem','♜':'chest'
});
const symbols=/[⚔🩸☠💀🔥❄🧱🛡💚💥🌑🪞🌋⚡✦✧♛🃏🎁💎♜]\uFE0F?/gu;
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function label(value){
 const raw=String(value??'');
 return escape(raw).replace(symbols,mark=>{
   const char=mark.replace(/\uFE0F/g,'');
   const token=char==='☠'&&/яд/i.test(raw)?'poison':icons[char];
   return '<span data-tb-art-token="'+token+'" aria-hidden="true"></span>';
 });
}
const api=Object.freeze({label});
if(typeof module==='object'&&module.exports)module.exports=api;
else root.TowerboundArtPolish=api;
})(typeof window==='undefined'?globalThis:window);
