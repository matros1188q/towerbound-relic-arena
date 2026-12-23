/* New TowerBound battle arena: isolated Flexbox/Grid styles. */
(function(){
 "use strict";
 var cssText = [
 '#tbRpg .tb-v2:has(.new-battle-wrap){box-sizing:border-box;width:100%;max-width:none;height:100dvh;min-height:0;margin:0;padding:0;overflow:hidden}',
 '#tbRpg .new-battle-wrap{box-sizing:border-box;position:relative;display:flex!important;flex-direction:column!important;width:100%;height:100dvh!important;min-height:0;overflow:hidden!important;background-color:#0a0c10!important;background-image:linear-gradient(180deg,rgba(5,9,16,.38),rgba(5,9,16,.76)),var(--tb-arena-background,none)!important;background-size:cover!important;background-position:center!important;background-repeat:no-repeat!important;color:#fff;padding:10px 10px calc(10px + env(safe-area-inset-bottom))!important;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}',
 '#tbRpg .new-battle-top{display:flex!important;align-items:center;justify-content:space-between;gap:8px;flex:0 0 auto;padding:0 0 10px;color:#fff;font-size:12px;border-bottom:1px solid #333}',
 '#tbRpg .new-round-label{font-weight:800;white-space:nowrap}#tbRpg .new-battle-relics{display:flex;align-items:center;gap:4px;min-width:0;overflow:hidden}#tbRpg .new-battle-relic{font-size:16px}#tbRpg .new-battle-actions{display:flex;align-items:center;gap:6px}',
 '#tbRpg .new-battle-actions button{min-height:32px;padding:5px 9px;border:1px solid #555;border-radius:7px;background:#1a1e26;color:#fff;font-weight:800}',
 '#tbRpg .new-battle-middle{display:flex!important;flex:1 1 auto!important;min-height:0;gap:10px;overflow:hidden;margin-top:10px}',
  '#tbRpg .tb-arena-bg-layer{position:absolute;inset:0;z-index:0;pointer-events:none;background-image:var(--tb-arena-background);background-size:cover;background-position:center;opacity:1}',
  '#tbRpg .new-battle-wrap>*:not(.tb-arena-bg-layer){position:relative;z-index:1}',
 '#tbRpg .new-hero-side{box-sizing:border-box;width:35%;min-width:0;flex:0 0 35%;display:flex!important;flex-direction:column!important;align-items:center;justify-content:center;gap:5px;border-right:1px solid #333;padding:4px 10px 4px 0;overflow:hidden}',
 '#tbRpg .new-hero-img{display:block;width:100%;height:150px;max-height:38%;object-fit:contain;flex:0 1 auto}#tbRpg .new-hero-name{color:#fff;font-size:13px;font-weight:900;text-align:center;overflow-wrap:anywhere}',
 '#tbRpg .new-hp-bar,#tbRpg .new-enemy-hp-bar{display:block;width:100%;height:7px;flex:0 0 7px;overflow:hidden;border-radius:8px;background:#343434}#tbRpg .new-hp-bar>div{height:100%;background:#36bd72}',
 '#tbRpg .new-hero-hp-text,#tbRpg .new-hero-resource-text{font-size:10px;color:#d7d7d7;text-align:center}#tbRpg .new-hero-potions{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px;font-size:9px;color:#aaa}',
 '#tbRpg .new-enemies-side{box-sizing:border-box;width:65%;min-width:0;flex:1 1 65%;display:flex!important;flex-direction:row!important;flex-wrap:wrap!important;justify-content:center;align-content:center;align-items:center;gap:12px;overflow-y:auto;overflow-x:hidden;padding:5px}',
 '#tbRpg .new-enemy-item{box-sizing:border-box;position:relative;display:flex!important;flex:0 1 88px;flex-direction:column!important;align-items:center;justify-content:flex-start;width:88px;min-width:72px;max-width:110px;gap:3px;padding:3px;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;color:#fff;text-align:center;cursor:pointer;outline-offset:3px}',
 '#tbRpg .new-enemy-item.selected{outline:1px solid #d7b56d;border-radius:7px;background:rgba(215,181,109,.08)!important}#tbRpg .new-enemy-item.defeated{opacity:.28}#tbRpg .new-enemy-img{display:block;width:100%;height:90px;object-fit:contain}',
 '#tbRpg .new-enemy-name{color:#fff;font-size:11px;font-weight:800;line-height:1.2;text-align:center;overflow-wrap:anywhere}#tbRpg .new-enemy-intent{color:#e78b76;font-size:11px;font-weight:800;line-height:1.2;text-align:center}',
 '#tbRpg .new-enemy-countdown,#tbRpg .new-enemy-statuses,#tbRpg .new-enemy-status{color:#bfc5ce;font-size:9px;line-height:1.2;text-align:center}#tbRpg .new-enemy-status-icon{display:inline-block;width:14px;height:14px;object-fit:contain;vertical-align:-3px;margin-right:2px;filter:drop-shadow(0 0 2px rgba(100,170,255,.25))}#tbRpg .new-enemy-hp-bar{height:5px;flex-basis:5px}#tbRpg .new-enemy-hp-bar>div{height:100%;background:#e74c3c}#tbRpg .new-enemy-hp-text{font-size:9px;color:#ccc}',
 '#tbRpg .new-battle-bottom{box-sizing:border-box;display:flex!important;flex:0 0 auto!important;flex-direction:column!important;gap:7px;margin-top:10px;min-height:0}#tbRpg .new-turn-guidance{min-height:13px;color:#c7c7c7;font-size:10px;text-align:center}',
 '#tbRpg .new-stats-row{box-sizing:border-box;display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:7px;color:#fff;font-size:11px;padding:6px 9px;background:#1a1e26;border-radius:6px}#tbRpg .new-energy-summary,#tbRpg .new-deck-controls{display:flex;align-items:center;gap:7px;min-width:0}#tbRpg .new-deck-controls{flex-wrap:wrap;justify-content:flex-end}#tbRpg .new-deck-counts{font-size:9px;color:#bbb}',
 '#tbRpg .new-stats-row button{border:1px solid #565656;border-radius:5px;background:#252b35;color:#f5d99d;padding:4px 7px;font-size:10px;font-weight:800}',
 '#tbRpg .new-hand-row{box-sizing:border-box;display:flex!important;flex:0 0 142px!important;align-items:flex-end;justify-content:flex-start;gap:6px;width:100%;height:142px;min-height:142px;overflow-x:auto;overflow-y:hidden;padding:7px 4px 4px;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}#tbRpg .new-hand-row .v2-card{flex:0 0 76px!important;width:76px!important;min-width:76px!important;height:120px!important;min-height:120px!important}',
 '#tbRpg .new-log-row{box-sizing:border-box;height:42px;min-height:42px;overflow-y:auto;font-size:10px;color:#aaa;background:#111;padding:5px;border-radius:5px}#tbRpg .new-log-row .tb-combat-log{max-height:100%;overflow-y:auto}',
 '#tbRpg .new-end-turn{box-sizing:border-box;display:flex!important;align-items:center;justify-content:center;width:100%;min-height:46px;padding:11px;background:#2c3e50;color:#fff;border:1px solid #657386;border-radius:8px;font-weight:900;font-size:15px}#tbRpg .new-end-turn:disabled{opacity:.55}',
 '@media(max-width:560px){#tbRpg .new-battle-wrap{padding:8px 7px calc(8px + env(safe-area-inset-bottom))!important}#tbRpg .new-battle-middle{gap:6px}#tbRpg .new-hero-side{width:34%;flex-basis:34%;padding-right:6px}#tbRpg .new-hero-img{height:125px}#tbRpg .new-enemies-side{gap:8px;padding:2px}#tbRpg .new-enemy-item{flex-basis:76px;width:76px;min-width:68px}#tbRpg .new-enemy-img{height:78px}#tbRpg .new-battle-bottom{gap:5px;margin-top:7px}#tbRpg .new-hand-row{height:130px;min-height:130px;flex-basis:130px!important}#tbRpg .new-hand-row .v2-card{height:112px!important;min-height:112px!important}#tbRpg .new-log-row{height:34px;min-height:34px}#tbRpg .new-end-turn{min-height:46px;font-size:14px}}',
 '@media(max-height:650px){#tbRpg .new-hero-img{height:100px}#tbRpg .new-enemy-img{height:65px}#tbRpg .new-hand-row{height:112px;min-height:112px;flex-basis:112px!important}#tbRpg .new-hand-row .v2-card{height:100px!important;min-height:100px!important}#tbRpg .new-log-row{height:28px;min-height:28px}}'
 ].join("\n");
 var style=document.getElementById("towerbound-new-arena-css");
 if(!style){style=document.createElement("style");style.id="towerbound-new-arena-css";document.head.appendChild(style);}
 style.textContent=cssText;
})();

/* Map screen width recovery — valid runtime style injection. */
(function(){
 'use strict';
 var mapStyle=document.getElementById('towerbound-map-width-recovery-css');
 if(!mapStyle){mapStyle=document.createElement('style');mapStyle.id='towerbound-map-width-recovery-css';document.head.appendChild(mapStyle);}
 mapStyle.textContent="#tbRpg .tb-v2:not(:has(.new-battle-wrap)),\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-map-screen,\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-stage-panel,\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-chapter-card{\n box-sizing:border-box!important;\n width:100%!important;\n min-width:100%!important;\n max-width:100%!important;\n}\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-chapter-card,\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-map-screen,\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-stage-panel{\n display:flex!important;\n flex-direction:column!important;\n padding:15px!important;\n}\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-chapter-card .tb-eyebrow,\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-chapter-card h2,\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-chapter-card p,\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-map-screen .tb-eyebrow,\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-map-screen h2,\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-map-screen p,\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-stage-panel .tb-eyebrow,\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-stage-panel h2,\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)) .tb-stage-panel p{\n box-sizing:border-box!important;\n width:100%!important;\n min-width:100%!important;\n white-space:normal!important;\n word-break:normal!important;\n writing-mode:horizontal-tb!important;\n text-align:left!important;\n overflow-wrap:normal!important;\n}\n#tbRpg .tb-v2:not(:has(.new-battle-wrap)){\n width:100%!important;\n min-width:0!important;\n max-width:100%!important;\n}";

 /* Towerbound explicit screen viewport contract (2026-11-23). */
 (function(){
  "use strict";
  var id="towerbound-screen-viewport-css";
  var style=document.getElementById(id);
  if(!style){style=document.createElement("style");style.id=id;document.head.appendChild(style);}
  style.textContent=[
   "#tbRpg{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;min-height:100svh!important;max-height:100dvh!important;margin:0!important;padding:0!important;overflow:hidden!important;z-index:20!important;}",
   "#tbRpg .tb-v2{position:absolute!important;inset:0!important;display:block!important;width:100%!important;height:100%!important;min-height:100%!important;max-height:100%!important;overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior:contain!important;-webkit-overflow-scrolling:touch!important;padding:calc(10px + env(safe-area-inset-top,0px)) 12px calc(90px + env(safe-area-inset-bottom,0px))!important;box-sizing:border-box!important;}",
   "#tbRpg .tb-v2[data-screen='battle']{padding:0!important;overflow:hidden!important;height:100%!important;}",
   "#tbRpg .tb-v2[data-screen='shop']>section.tb-shop,#tbRpg .tb-v2[data-screen='progress']>section.tb-systems{display:block!important;position:relative!important;width:100%!important;max-width:1100px!important;min-width:0!important;margin:0 auto 24px!important;padding:12px!important;box-sizing:border-box!important;}",
   "#tbRpg .tb-v2[data-screen='shop'] .tb-product-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important;width:100%!important;min-width:0!important;}",
   "#tbRpg .tb-v2[data-screen='shop'] .tb-product{display:flex!important;flex-direction:column!important;align-items:stretch!important;min-width:0!important;width:100%!important;}",
   "#tbRpg .tb-v2[data-screen='progress'] .tb-system-card,#tbRpg .tb-v2[data-screen='progress'] .weekly-tasks-container,#tbRpg .tb-v2[data-screen='progress'] .speedrun-container{display:block!important;width:100%!important;max-width:100%!important;min-width:0!important;margin:12px 0!important;box-sizing:border-box!important;}",
   "#tbRpg .tb-v2[data-screen='progress'] .tb-system-row{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:10px!important;width:100%!important;min-width:0!important;}",
   "#tbRpg .tb-v2[data-screen='death']{display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:flex-start!important;overflow-x:hidden!important;overflow-y:auto!important;padding-top:calc(8px + env(safe-area-inset-top,0px))!important;padding-bottom:calc(20px + env(safe-area-inset-bottom,0px))!important;}",
   "#tbRpg .tb-v2[data-screen='death']>section.tb-death.tb-death-overlay{display:block!important;position:relative!important;flex:0 0 auto!important;width:min(520px,calc(100% - 8px))!important;max-width:520px!important;min-width:0!important;height:auto!important;max-height:none!important;margin:10px auto 22px!important;padding:clamp(10px,2.8vw,18px)!important;transform:none!important;overflow:visible!important;box-sizing:border-box!important;}",
   "#tbRpg .tb-v2[data-screen='death'] .tb-death-overlay button{display:block!important;width:100%!important;min-height:42px!important;margin:7px 0 0!important;white-space:normal!important;}",
   "@media(max-height:680px){#tbRpg .tb-v2[data-screen='death']>section.tb-death.tb-death-overlay{margin:4px auto 10px!important;padding:8px!important;}#tbRpg .tb-v2[data-screen='death'] .tb-death-mark{font-size:26px!important;}#tbRpg .tb-v2[data-screen='death'] h1{font-size:20px!important;margin:4px 0!important;}#tbRpg .tb-v2[data-screen='death'] p{font-size:11px!important;line-height:1.25!important;margin:4px 0!important;}#tbRpg .tb-v2[data-screen='death'] .tb-death-losses{gap:4px!important;margin:6px 0!important;}#tbRpg .tb-v2[data-screen='death'] .tb-death-losses>div{padding:5px 2px!important;}#tbRpg .tb-v2[data-screen='death'] button{min-height:38px!important;margin-top:5px!important;padding:7px!important;}}",
   "@media(max-width:560px){#tbRpg .tb-v2[data-screen='shop'] .tb-product-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:7px!important;}#tbRpg .tb-v2[data-screen='shop'] .tb-product{padding:8px!important;}#tbRpg .tb-v2[data-screen='progress'] .tb-system-row{align-items:flex-start!important;flex-wrap:wrap!important;}#tbRpg .tb-v2[data-screen='progress'] .tb-system-row>button{flex:0 0 auto!important;}}"    ,
    /* Final screen viewport contract: keep all content in one visible scroll surface on iOS Safari. */
    "#tbRpg .tb-v2[data-screen='shop'],#tbRpg .tb-v2[data-screen='progress'],#tbRpg .tb-v2[data-screen='death']{display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-height:100%!important;max-height:100%!important;overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior:contain!important;-webkit-overflow-scrolling:touch!important;visibility:visible!important;opacity:1!important;transform:none!important;pointer-events:auto!important;box-sizing:border-box!important;padding:calc(10px + env(safe-area-inset-top,0px)) 12px calc(104px + env(safe-area-inset-bottom,0px))!important;}",
    "#tbRpg .tb-v2[data-screen='shop']>section.tb-shop,#tbRpg .tb-v2[data-screen='progress']>section.tb-systems{display:block!important;position:relative!important;flex:none!important;float:none!important;clear:both!important;width:100%!important;min-width:0!important;max-width:1100px!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;visibility:visible!important;opacity:1!important;transform:none!important;margin:0 auto 24px!important;padding:12px!important;box-sizing:border-box!important;}",
    "#tbRpg .tb-v2[data-screen='shop']>section.tb-shop>* ,#tbRpg .tb-v2[data-screen='progress']>section.tb-systems>*{min-width:0!important;max-width:100%!important;}",
    "#tbRpg .tb-v2[data-screen='shop'] .tb-product-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;align-items:stretch!important;width:100%!important;min-width:0!important;}",
    "#tbRpg .tb-v2[data-screen='progress'] .tb-system-card,#tbRpg .tb-v2[data-screen='progress'] .weekly-tasks-container,#tbRpg .tb-v2[data-screen='progress'] .speedrun-container{display:block!important;position:relative!important;float:none!important;width:100%!important;min-width:0!important;max-width:100%!important;height:auto!important;max-height:none!important;overflow:visible!important;visibility:visible!important;opacity:1!important;transform:none!important;margin:12px 0!important;}",
    "#tbRpg .tb-v2[data-screen='death']>section.tb-death.tb-death-overlay{display:block!important;position:relative!important;isolation:isolate!important;float:none!important;flex:none!important;width:min(520px,100%)!important;max-width:520px!important;min-width:0!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;visibility:visible!important;opacity:1!important;transform:none!important;inset:auto!important;margin:clamp(8px,2vh,18px) auto 20px!important;padding:clamp(10px,2.6vw,18px)!important;box-sizing:border-box!important;}",
    "#tbRpg .tb-v2[data-screen='death'] .tb-death-losses{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:5px!important;width:100%!important;margin:8px 0!important;}",
    "#tbRpg .tb-v2[data-screen='death'] .tb-death-losses>div{min-width:0!important;padding:7px 3px!important;overflow-wrap:anywhere!important;}",
    "#tbRpg .tb-v2[data-screen='death'] .tb-death-overlay button{display:block!important;width:100%!important;min-width:0!important;min-height:42px!important;margin:7px 0 0!important;white-space:normal!important;}",
    "#tbRpg .tb-v2[data-screen='shop'] .tb-bottom-nav,#tbRpg .tb-v2[data-screen='progress'] .tb-bottom-nav{z-index:10050!important;}"

  ].join(" ");
 })();
 })();


/* Run modifier picker: keep all three choices inside the iPhone viewport. */
(function(){
 "use strict";
 var id="towerbound-run-modifier-fit-css";
 var style=document.getElementById(id);
 if(!style){style=document.createElement("style");style.id=id;document.head.appendChild(style);}
 style.textContent=[
  "#tbRpg .tb-v2 .tb-run-modifier-panel{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;column-gap:7px!important;row-gap:9px!important;align-items:stretch!important;box-sizing:border-box!important;width:100%!important;max-width:100%!important;min-width:0!important;overflow:hidden!important;padding:clamp(10px,2.5vw,16px)!important;margin:12px 0!important;}",
  "#tbRpg .tb-v2 .tb-run-modifier-panel>.tb-daily-heading,#tbRpg .tb-v2 .tb-run-modifier-panel>p{grid-column:1/-1!important;}",
  "#tbRpg .tb-v2 .tb-run-modifier-panel .tb-daily-heading{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;flex-wrap:wrap!important;width:100%!important;min-width:0!important;margin-bottom:4px!important;}",
  "#tbRpg .tb-v2 .tb-run-modifier-panel [data-run-modifier]{display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:flex-start!important;gap:6px!important;box-sizing:border-box!important;grid-column:auto!important;float:none!important;width:100%!important;min-width:0!important;max-width:100%!important;min-height:108px!important;height:100%!important;margin:0!important;padding:10px 8px!important;white-space:normal!important;text-align:left!important;overflow-wrap:anywhere!important;}",
  "#tbRpg .tb-v2 .tb-run-modifier-panel [data-run-modifier] b{display:block!important;width:100%!important;min-width:0!important;font-size:clamp(10px,2.8vw,13px)!important;line-height:1.2!important;white-space:normal!important;overflow-wrap:anywhere!important;}",
  "#tbRpg .tb-v2 .tb-run-modifier-panel [data-run-modifier] small{display:block!important;width:100%!important;min-width:0!important;font-size:clamp(8px,2.35vw,10px)!important;line-height:1.3!important;white-space:normal!important;overflow-wrap:anywhere!important;}",
  "#tbRpg .tb-v2 .tb-run-modifier-panel .tb-daily-heading h3{font-size:clamp(14px,4vw,19px)!important;line-height:1.2!important;}",
  "@media(max-width:380px){#tbRpg .tb-v2 .tb-run-modifier-panel{column-gap:5px!important;padding:8px!important;}#tbRpg .tb-v2 .tb-run-modifier-panel [data-run-modifier]{padding:8px 5px!important;min-height:116px!important;}#tbRpg .tb-v2 .tb-run-modifier-panel [data-run-modifier] b{font-size:10px!important;}#tbRpg .tb-v2 .tb-run-modifier-panel [data-run-modifier] small{font-size:8px!important;line-height:1.25!important;}}"
 ].join("\n");
})();

/* Character hero portrait — use the real class artwork instead of the temporary emoji. */
(()=>{
 const style=document.createElement("style");
 style.id="tb-character-hero-art-fix";
 style.textContent=String.raw`#tbRpg .tb-profile-hub .tb-profile-hero-art{position:relative;align-self:stretch;overflow:hidden;background:radial-gradient(ellipse at 50% 72%,rgba(195,139,62,.28),transparent 62%),linear-gradient(180deg,#101923,#05090e)}
#tbRpg .tb-profile-hub .tb-profile-hero-art:after{content:"";position:absolute;inset:35% 0 0;background:linear-gradient(180deg,transparent,rgba(4,8,13,.72));pointer-events:none}
#tbRpg .tb-profile-hub .tb-profile-hero-art img{display:block;width:100%;height:100%;min-height:218px;object-fit:cover;object-position:center top;filter:drop-shadow(0 12px 18px #000b);}
@media(max-width:520px){#tbRpg .tb-profile-hub .tb-profile-hero-art img{min-height:218px;object-fit:cover;object-position:center top}}`;
 document.head.appendChild(style);
})();


/* Branching expedition map — parchment atlas and interactive route nodes. */
(()=>{
 const style=document.createElement("style");
 style.id="tb-expedition-map-style";
 style.textContent=String.raw`
 .tb-expedition-overlay{position:fixed;inset:0;z-index:1000005;background:rgba(5,7,9,.96);display:flex;align-items:stretch;justify-content:stretch;padding:0;overflow:hidden;backdrop-filter:blur(8px)}
 .tb-expedition-book{box-sizing:border-box;width:100%;height:100dvh;min-height:0;max-height:100dvh;display:flex;flex-direction:column;overflow:hidden;border:0;border-radius:0;background:radial-gradient(ellipse at 18% 12%,#fff4d8 0,#e8d6b2 44%,#cdb58b 100%);color:#4a3524;box-shadow:none;font-family:Georgia,serif}
 .tb-expedition-book header{padding:calc(16px + env(safe-area-inset-top,0px)) calc(20px + env(safe-area-inset-right,0px)) 12px calc(20px + env(safe-area-inset-left,0px));text-align:center;border-bottom:1px solid #9d805a88;background:linear-gradient(180deg,#fff6dfaa,#e6d2ad55)}
 .tb-expedition-book header>small{letter-spacing:.2em;font-size:10px;color:#8b6746;font-weight:700}
 .tb-expedition-book h2{font-size:clamp(22px,5vw,32px);margin:5px 0;color:#493321;text-shadow:0 1px #fff8}
 .tb-expedition-book header p{font:12px/1.4 system-ui,sans-serif;margin:0;color:#765b3e}
 .tb-expedition-legend{display:flex;justify-content:center;gap:8px 14px;flex-wrap:wrap;margin-top:12px;font:10px system-ui,sans-serif;color:#765b3e}
 .tb-expedition-scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain}
 .tb-expedition-graph{position:relative;min-width:300px;width:100%;max-width:900px;margin:0 auto}
 .tb-expedition-graph svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
 .tb-expedition-graph svg path{fill:none;stroke:#866747;stroke-width:2.4;stroke-dasharray:5 7;opacity:.7}
 .tb-expedition-node{position:absolute;transform:translate(-50%,-50%);box-sizing:border-box;width:42px;height:42px;min-height:42px;padding:2px;border:1px solid #8c6d4b;border-radius:10px;background:linear-gradient(145deg,#f8e8c9,#cbb18a);color:#563c27;box-shadow:0 3px 8px #65462855,inset 0 1px #fff9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;cursor:pointer}
 .tb-expedition-node span{font-size:20px;line-height:1}.tb-expedition-node small{position:absolute;top:50%;left:calc(100% + 5px);right:auto;transform:translateY(-50%);display:none;box-sizing:border-box;width:66px;max-width:26vw;padding:2px;border:0;border-radius:3px;background:#30271def;color:#f1dfba;font:700 7px/1.1 system-ui,sans-serif;text-align:center;white-space:nowrap;pointer-events:none}.tb-expedition-node[data-label-side="left"] small{left:auto;right:calc(100% + 5px)}.tb-expedition-node.is-available small,.tb-expedition-node.is-current small{display:block}.tb-expedition-node.is-start small,.tb-expedition-node.is-boss small{display:none}
 .tb-expedition-node:disabled{opacity:.48;filter:grayscale(.7);cursor:default}
 .tb-expedition-node.is-current{border:2px solid #a34e25;box-shadow:0 0 0 4px #d58d3c66,0 4px 12px #53351b77}
 .tb-expedition-node.is-cleared{background:linear-gradient(145deg,#c8c1a6,#958a70);color:#514a3a;opacity:.85}
 .tb-expedition-node.is-boss{background:linear-gradient(145deg,#704238,#301b1c);color:#f4d9ae;border-color:#4b2422}
 .tb-expedition-node.is-elite{border-color:#9c4b31}
 .tb-expedition-node.is-treasure,.tb-expedition-node.is-cache{background:linear-gradient(145deg,#f5e2a6,#c28a3e)}
 .tb-expedition-book footer{display:flex;justify-content:space-between;gap:8px;padding:12px calc(16px + env(safe-area-inset-right,0px)) calc(12px + env(safe-area-inset-bottom,0px)) calc(16px + env(safe-area-inset-left,0px));border-top:1px solid #9d805a88;font:10px system-ui,sans-serif;color:#6c5034;background:#e5d1ac}
 .tb-expedition-book footer b{color:#493321}
 @media(max-width:430px){.tb-expedition-overlay{padding:0}.tb-expedition-book{height:100dvh;max-height:100dvh;border-radius:0}.tb-expedition-book header{padding:calc(13px + env(safe-area-inset-top,0px)) calc(10px + env(safe-area-inset-right,0px)) 9px calc(10px + env(safe-area-inset-left,0px))}.tb-expedition-legend{gap:6px 9px;font-size:9px}.tb-expedition-node{width:36px;height:36px;min-height:36px}.tb-expedition-node span{font-size:17px}.tb-expedition-node small{display:none;font-size:7px}.tb-expedition-node.is-available small,.tb-expedition-node.is-current small{display:block}.tb-expedition-book footer{font-size:9px;padding:10px calc(10px + env(safe-area-inset-right,0px)) calc(10px + env(safe-area-inset-bottom,0px)) calc(10px + env(safe-area-inset-left,0px))}}
 `;
 document.head.appendChild(style);
})();

/* Equipment set progression — nine class-bound slots and branch card bonuses. */
(()=>{
 const style=document.createElement("style");
 style.id="tb-equipment-set-rework";
 style.textContent=String.raw`
 #tbRpg .tb-equipment-set-panel,#tbRpg .tb-equipment-card-bonus{box-sizing:border-box;width:100%;margin:12px 0;padding:13px;border:1px solid rgba(188,151,87,.36);border-radius:12px;background:linear-gradient(145deg,rgba(29,31,34,.97),rgba(12,15,19,.98));color:#eee4d0;box-shadow:inset 0 1px rgba(255,255,255,.035),0 8px 18px rgba(0,0,0,.2)}
 #tbRpg .tb-equipment-set-panel>header,#tbRpg .tb-equipment-card-bonus>header{display:flex;align-items:center;justify-content:space-between;gap:12px}
 #tbRpg .tb-equipment-set-panel header small,#tbRpg .tb-equipment-card-bonus header small{display:block;color:#b79a6c;font-size:9px;font-weight:800;letter-spacing:.13em}
 #tbRpg .tb-equipment-set-panel h3{margin:4px 0;color:#f2e4c9;font:700 15px/1.2 system-ui,sans-serif}
 #tbRpg .tb-equipment-set-panel header p,#tbRpg .tb-equipment-card-bonus p{margin:5px 0 0;color:#c6b99f;font-size:11px;line-height:1.4}
 #tbRpg .tb-equipment-set-panel header>strong{flex:0 0 auto;color:#e0bc79;font-size:23px;text-align:right}
 #tbRpg .tb-equipment-set-panel header>strong small{margin-top:2px;color:#a89b84;font-size:8px;letter-spacing:.08em}
 #tbRpg .tb-equipment-set-progress{height:6px;margin:12px 0 10px;overflow:hidden;border-radius:20px;background:#07090d;box-shadow:inset 0 1px 3px #000}
 #tbRpg .tb-equipment-set-progress i{display:block;height:100%;border-radius:20px;background:linear-gradient(90deg,#8a6134,#d6b36f);box-shadow:0 0 10px #d6b36f55}
 #tbRpg .tb-equipment-set-milestones{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
 #tbRpg .tb-equipment-set-milestone{display:flex;flex-direction:column;gap:4px;min-width:0;padding:8px 7px;border:1px solid #ffffff12;border-radius:8px;background:#070a0e88}
 #tbRpg .tb-equipment-set-milestone>span{color:#a99b84;font-size:10px;font-weight:800}
 #tbRpg .tb-equipment-set-milestone b{display:block;color:#d4c7b0;font-size:9px;line-height:1.2}
 #tbRpg .tb-equipment-set-milestone small{display:block;margin-top:3px;color:#9d927f;font-size:8px;line-height:1.25}
 #tbRpg .tb-equipment-set-milestone strong{margin-top:auto;color:#777064;font-size:7px;letter-spacing:.07em}
 #tbRpg .tb-equipment-set-milestone.is-active{border-color:#aa834d88;background:linear-gradient(145deg,#5b452322,#17130d88)}
 #tbRpg .tb-equipment-set-milestone.is-active>span,#tbRpg .tb-equipment-set-milestone.is-active strong{color:#d8b576}
 #tbRpg .tb-equipment-set-active-bonuses{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
 #tbRpg .tb-equipment-set-active-bonuses span{padding:5px 8px;border:1px solid #b18b4d66;border-radius:6px;background:#8b642622;color:#e6c88f;font-size:10px;font-weight:700}
 #tbRpg .tb-equipment-set-locked-copy{margin:10px 0 0;color:#a99f8c;font-size:10px;line-height:1.45}
 #tbRpg .tb-equipment-card-bonus{border-color:#79639c55;background:linear-gradient(145deg,#211b2a,#11121a)}
 #tbRpg .tb-equipment-card-bonus header b{display:block;margin-top:4px;color:#d7c6f0;font-size:13px}
 #tbRpg .tb-equipment-card-bonus header>strong{color:#d1b3fa;font-size:21px}
 @media(max-width:390px){#tbRpg .tb-equipment-set-panel,#tbRpg .tb-equipment-card-bonus{padding:10px}#tbRpg .tb-equipment-set-milestones{gap:4px}#tbRpg .tb-equipment-set-milestone{padding:6px 5px}}
 `;
 document.head.appendChild(style);
})();
