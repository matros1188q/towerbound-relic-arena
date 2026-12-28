// Combat animations: overlay effects that survive battle re-renders.
// Purely visual; no game state. Respects reduced motion and the screen-shake setting.
(function(root){
 "use strict";
 const doc=root.document;if(!doc)return;
 const STYLE=`
#tbAnimLayer{position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden}
#tbAnimLayer .fx{position:absolute;pointer-events:none;will-change:transform,opacity}
.fx-proj{width:46px;height:62px;border-radius:9px;background:linear-gradient(145deg,#f5dfa0,#8a6a2c);box-shadow:0 0 18px #ffd77a99;border:1px solid #fff6d0}
.fx-slash{width:120px;height:6px;border-radius:6px;background:linear-gradient(90deg,transparent,#fff,transparent);box-shadow:0 0 14px #fff,0 0 26px #9bd}
.fx-slash-art{width:150px;height:100px;background:url("./assets/vfx/physical-slash.svg") center/contain no-repeat;filter:drop-shadow(0 0 8px #f4c66b) drop-shadow(0 0 18px #ff8a32);transform-origin:center;mix-blend-mode:screen}
.fx-slash-art.fx-slash-blood{filter:hue-rotate(315deg) saturate(1.55) drop-shadow(0 0 10px #e43c4d)}
.fx-slash-art.fx-slash-assassin{filter:hue-rotate(278deg) saturate(1.7) drop-shadow(0 0 12px #a24cff)}
.fx-slash-art.fx-slash-bishop{filter:hue-rotate(18deg) brightness(1.35) drop-shadow(0 0 15px #fff0a8)}
.fx-slash-art.fx-slash-dragonkin{filter:hue-rotate(345deg) saturate(1.9) drop-shadow(0 0 14px #ff5b24)}
.fx-slash-art.fx-slash-destroyer{filter:contrast(1.3) saturate(.8) drop-shadow(0 0 16px #f4a94b)}
.fx-slash-art.fx-slash-duelist{filter:hue-rotate(8deg) brightness(1.22) drop-shadow(0 0 12px #ffe4a0)}
.fx-slash-art.fx-slash-elemental{filter:hue-rotate(185deg) saturate(1.5) drop-shadow(0 0 14px #6edcff)}
.fx-slash-art.fx-slash-shaman{filter:hue-rotate(105deg) saturate(1.35) drop-shadow(0 0 14px #8cffc6)}

.fx-ring{border-radius:50%;border:3px solid #fff;box-shadow:0 0 18px currentColor}
.fx-dot{width:10px;height:10px;border-radius:50%}
.fx-flash{border-radius:50%;filter:blur(3px)}
.fx-arrow{height:5px;border-radius:3px;background:linear-gradient(90deg,#6b4a2b,#c9a46a 55%,#f4f1e6);box-shadow:0 0 6px #fff9}
.fx-arrow::after{content:"";position:absolute;right:-7px;top:-4px;border-left:9px solid #e8e8ef;border-top:6.5px solid transparent;border-bottom:6.5px solid transparent}
.fx-orb{border-radius:50%}
.fx-beam{border-radius:8px;background:linear-gradient(90deg,transparent,#fff6c8 40%,#ffd34e 50%,#fff6c8 60%,transparent);box-shadow:0 0 18px #ffd34e}
.fx-bolt{height:4px;border-radius:4px;background:#fff;box-shadow:0 0 10px #9be,0 0 20px #5cc8ff}
.fx-splat{border-radius:50%}
.tb-lunge-r{animation:tbLungeR .34s cubic-bezier(.2,.8,.3,1)}
.tb-lunge-l{animation:tbLungeL .34s cubic-bezier(.2,.8,.3,1)}
.tb-lunge-d{animation:tbLungeD .34s cubic-bezier(.2,.8,.3,1)}
.tb-flinch{animation:tbFlinch .3s ease-out}
.tb-crit-hit{animation:tbCritHit .42s ease-out}
.tb-idle-breathe{animation:tbBreathe 3.2s ease-in-out infinite}
@keyframes tbLungeR{0%{transform:translateX(0)}40%{transform:translateX(26px) scale(1.06)}100%{transform:translateX(0)}}
@keyframes tbLungeL{0%{transform:translateX(0)}40%{transform:translateX(-26px) scale(1.06)}100%{transform:translateX(0)}}
@keyframes tbLungeD{0%{transform:translateY(0)}40%{transform:translateY(22px) scale(1.06)}100%{transform:translateY(0)}}
@keyframes tbFlinch{0%{transform:translateX(0)}25%{transform:translateX(-7px)}55%{transform:translateX(6px)}100%{transform:translateX(0)}}
@keyframes tbCritHit{0%{transform:scale(1)}30%{transform:scale(1.12);filter:brightness(2.2)}100%{transform:scale(1)}}
@keyframes tbBreathe{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
#tbRpg .new-enemy-item .new-enemy-img,#tbRpg .new-hero-stage-img{animation:tbBreatheT 3.4s ease-in-out infinite;transform-origin:50% 100%}
#tbRpg .new-enemy-item:nth-child(2n) img{animation-delay:-1.1s}#tbRpg .new-enemy-item:nth-child(3n) img{animation-delay:-2.2s}
#tbRpg .new-enemy-item.tb-telegraph{animation:tbTelegraph .9s ease-in-out infinite}
@keyframes tbBreatheT{0%,100%{scale:1}50%{scale:1.012 1.016}}
@keyframes tbTelegraph{0%,100%{filter:none}50%{filter:drop-shadow(0 0 10px #ff3b3b) brightness(1.12)}}

#tbRpg .new-hero-stage[data-hero-class="assassin"] .new-hero-stage-img{animation:tbIdleAssassin 2.65s ease-in-out infinite!important;transform-origin:50% 100%}
#tbRpg .new-hero-stage[data-hero-class="bishop"] .new-hero-stage-img{animation:tbIdleBishop 3.8s ease-in-out infinite!important;filter:drop-shadow(0 0 9px #fff0a866)}
#tbRpg .new-hero-stage[data-hero-class="dragonkin"] .new-hero-stage-img{animation:tbIdleDragon 2.8s ease-in-out infinite!important;filter:drop-shadow(0 0 10px #ff692e77)}
#tbRpg .new-hero-stage[data-hero-class="destroyer"] .new-hero-stage-img{animation:tbIdleDestroyer 3.6s ease-in-out infinite!important;transform-origin:50% 100%}
#tbRpg .new-hero-stage[data-hero-class="duelist"] .new-hero-stage-img{animation:tbIdleDuelist 2.4s ease-in-out infinite!important;transform-origin:50% 100%}
#tbRpg .new-hero-stage[data-hero-class="elemental"] .new-hero-stage-img{animation:tbIdleElemental 3.3s ease-in-out infinite!important;filter:drop-shadow(0 0 10px #6acbff66)}
#tbRpg .new-hero-stage[data-hero-class="shaman"] .new-hero-stage-img{animation:tbIdleShaman 3.5s ease-in-out infinite!important;filter:drop-shadow(0 0 9px #75e8a466)}
#tbRpg .new-hero-stage[data-hero-class] .new-hero-stage-aura{animation:tbClassAura 4.8s ease-in-out infinite;transform-origin:center}
#tbRpg .new-enemy-item.tb-boss-enemy .new-enemy-img{animation:tbBossIdle 3.1s ease-in-out infinite!important;filter:drop-shadow(0 0 10px #b72d3c66)}
#tbRpg .new-enemy-item.tb-boss-enemy[data-boss-phase="2"] .new-enemy-img{filter:drop-shadow(0 0 13px #d85b3d99)}
#tbRpg .new-enemy-item.tb-boss-enemy[data-boss-phase="3"] .new-enemy-img{filter:drop-shadow(0 0 16px #ed493eaa) brightness(1.05)}
#tbRpg .new-enemy-item.tb-boss-enemy[data-boss-phase="4"] .new-enemy-img{filter:drop-shadow(0 0 20px #ff3c4dcc) brightness(1.1)}
#tbRpg .new-enemy-item.tb-elite-enemy .new-enemy-img{filter:drop-shadow(0 0 7px #c79a5c66)}
@keyframes tbIdleAssassin{0%,100%{transform:translateY(0) rotate(0) scale(1)}45%{transform:scale(1.005,1.012) rotate(-.6deg)}70%{transform:rotate(.4deg)}}
@keyframes tbIdleBishop{0%,100%{transform:translateY(0) scale(1)}50%{transform:scale(1.005,1.016)}}
@keyframes tbIdleDragon{0%,100%{transform:translateY(0) scale(1);filter:brightness(1)}35%{transform:scale(1.01,1.018);filter:brightness(1.08)}70%{transform:translateY(0) scale(1.005);filter:brightness(1.02)}}
@keyframes tbIdleDestroyer{0%,100%{transform:translateY(0) scale(1)}30%{transform:scale(1.017,1.008)}65%{transform:translateY(0) scale(.995,1)}}
@keyframes tbIdleDuelist{0%,100%{transform:translateX(0) rotate(0)}35%{transform:rotate(.6deg)}70%{transform:rotate(-.4deg)}}
@keyframes tbIdleElemental{0%,100%{transform:translateY(0) rotate(0) scale(1)}50%{transform:rotate(.35deg) scale(1.005,1.015)}}
@keyframes tbIdleShaman{0%,100%{transform:translateY(0) rotate(0)}40%{transform:rotate(-.45deg)}75%{transform:rotate(.35deg)}}
@keyframes tbClassAura{0%,100%{opacity:.35;transform:scale(.94)}50%{opacity:.85;transform:scale(1.08)}}
@keyframes tbBossIdle{0%,100%{transform:translateY(0) scale(1);filter:drop-shadow(0 0 8px #b72d3c66)}50%{transform:scale(1.009,1.018);filter:drop-shadow(0 0 17px #e13c4eaa) brightness(1.06)}}
/* Enemy silhouettes: role-specific idle motion; visual only. */
#tbRpg .new-enemy-item[data-enemy-role="tank"] .new-enemy-img{animation:tbEnemyTank 3.8s ease-in-out infinite!important;transform-origin:50% 100%;filter:drop-shadow(0 0 7px #b8a17a66)}
#tbRpg .new-enemy-item[data-enemy-role="healer"] .new-enemy-img{animation:tbEnemyHealer 3.6s ease-in-out infinite!important;filter:drop-shadow(0 0 10px #8dffc477)}
#tbRpg .new-enemy-item[data-enemy-role="poison"] .new-enemy-img{animation:tbEnemyPoison 2.9s ease-in-out infinite!important;filter:drop-shadow(0 0 10px #83e85d88)}
#tbRpg .new-enemy-item[data-enemy-role="saboteur"] .new-enemy-img{animation:tbEnemySaboteur 2.35s steps(2,end) infinite!important;filter:drop-shadow(0 0 9px #bd8cff88)}
#tbRpg .new-enemy-item[data-enemy-role="ranged"] .new-enemy-img{animation:tbEnemyRanged 3.1s ease-in-out infinite!important;transform-origin:50% 90%}
#tbRpg .new-enemy-item.tb-elite-enemy .new-enemy-img{filter:drop-shadow(0 0 5px #f0bf6b88) drop-shadow(0 0 13px #d34b3f55)}
#tbRpg .new-enemy-item.tb-boss-enemy .new-enemy-img{animation:tbBossIdle 3.1s ease-in-out infinite!important}
#tbRpg .new-enemy-item.tb-boss-enemy[data-boss-phase="2"] .new-enemy-img{filter:drop-shadow(0 0 13px #e58b48aa) saturate(1.12)}
#tbRpg .new-enemy-item.tb-boss-enemy[data-boss-phase="3"] .new-enemy-img{filter:drop-shadow(0 0 16px #b64cffbb) saturate(1.25)}
#tbRpg .new-enemy-item.tb-boss-enemy[data-boss-phase="4"] .new-enemy-img{filter:drop-shadow(0 0 20px #ff334dcc) saturate(1.45) brightness(1.08)}
#tbRpg .new-enemy-item[data-enemy-id*="abyss"] .new-enemy-img{filter:drop-shadow(0 0 13px #8056d9aa)}
#tbRpg .new-enemy-item[data-enemy-id*="ice"] .new-enemy-img{filter:drop-shadow(0 0 13px #7edbffaa)}
#tbRpg .new-enemy-item[data-enemy-id*="crimson"] .new-enemy-img{filter:drop-shadow(0 0 13px #e43e4aaa)}
@keyframes tbEnemyTank{0%,100%{transform:translateY(0) scale(1)}45%{transform:scale(1.017,1.008)}70%{transform:translateY(1px) scale(.99,1)}}
@keyframes tbEnemyHealer{0%,100%{transform:translateY(0) rotate(0)}50%{transform:rotate(.45deg) scale(1,1.015)}}
@keyframes tbEnemyPoison{0%,100%{transform:translateY(0) scale(1);filter:drop-shadow(0 0 5px #6ddc4c66)}50%{transform:scale(1.008,1.02);filter:drop-shadow(0 0 16px #8dff55cc) saturate(1.3)}}
@keyframes tbEnemySaboteur{0%,100%{transform:translate(0,0) skew(0)}35%{transform:skew(-.4deg) scale(1.006,1.013)}70%{transform:skew(.4deg)}}
@keyframes tbEnemyRanged{0%,100%{transform:translateX(0) rotate(0)}50%{transform:rotate(.4deg) scale(1,1.012)}}
/* Legendary reward reveal: the artifact arrives with a restrained cinematic pulse. */
.tb-relic-reward-overlay{isolation:isolate;overflow:hidden}
.tb-relic-reward-overlay::before{content:"";position:absolute;inset:-35%;pointer-events:none;background:conic-gradient(from 0deg,transparent 0 42%,#e8c87922 48%,#fff0bd66 50%,#e8c87922 52%,transparent 58% 100%);animation:tbRewardHalo 9s linear infinite}
.tb-relic-reward-modal{position:relative;animation:tbRewardModalIn .62s cubic-bezier(.18,.85,.25,1) both}
.tb-relic-reward-grid .tb-relic-reward-card{transform-origin:50% 70%;animation:tbRewardCardIn .58s cubic-bezier(.16,.86,.25,1) both;transition:transform .22s ease,filter .22s ease,box-shadow .22s ease}
.tb-relic-reward-grid .tb-relic-reward-card:nth-child(2){animation-delay:.11s}
.tb-relic-reward-grid .tb-relic-reward-card:nth-child(3){animation-delay:.22s}
.tb-relic-reward-grid .tb-relic-reward-card:hover,.tb-relic-reward-grid .tb-relic-reward-card:focus-visible{transform:translateY(-5px) scale(1.025);filter:brightness(1.16);box-shadow:0 0 0 1px #f4d58a88,0 0 28px #dcae4b44}
.tb-relic-reward-card>span:first-child{position:relative;isolation:isolate}
.tb-relic-reward-card>span:first-child::before{content:"";position:absolute;z-index:-1;inset:8%;border-radius:50%;background:radial-gradient(circle,#f2d18b55,transparent 68%);animation:tbRelicCore 2.8s ease-in-out infinite}
.tb-relic-acquired-overlay{isolation:isolate;overflow:hidden}
.tb-relic-acquired-overlay::before{content:"";position:absolute;inset:-40%;pointer-events:none;background:conic-gradient(from 0deg,transparent 0 43%,#f1d38b22 48%,#fff1c466 50%,#f1d38b22 52%,transparent 58% 100%);animation:tbRewardHalo 12s linear infinite}
.tb-relic-acquired-modal{position:relative;animation:tbRelicAcquiredIn .8s cubic-bezier(.16,.9,.22,1) both}
.tb-relic-acquired-art{animation:tbRelicArtifactFloat 3.2s ease-in-out .65s infinite}
.tb-relic-acquired-art i{animation:tbRelicCore 2.4s ease-in-out infinite}
@keyframes tbRewardHalo{to{transform:rotate(360deg)}}
@keyframes tbRewardModalIn{0%{opacity:0;transform:translateY(24px) scale(.94);filter:blur(7px)}100%{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}}
@keyframes tbRewardCardIn{0%{opacity:0;transform:translateY(28px) rotateX(12deg) scale(.9);filter:brightness(.55)}100%{opacity:1;transform:translateY(0) rotateX(0) scale(1);filter:brightness(1)}}
@keyframes tbRelicCore{0%,100%{opacity:.55;transform:scale(.88)}50%{opacity:1;transform:scale(1.12)}}
@keyframes tbRelicAcquiredIn{0%{opacity:0;transform:translateY(34px) scale(.78);filter:blur(10px)}55%{opacity:1;transform:translateY(-5px) scale(1.035);filter:blur(0)}100%{transform:translateY(0) scale(1)}}
@keyframes tbRelicArtifactFloat{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-7px) rotate(1deg)}}
@media(prefers-reduced-motion:reduce){.tb-relic-reward-overlay::before,.tb-relic-reward-modal,.tb-relic-reward-card,.tb-relic-reward-card>span:first-child::before,.tb-relic-acquired-overlay::before,.tb-relic-acquired-modal,.tb-relic-acquired-art,.tb-relic-acquired-art i{animation:none!important;transition:none!important}}

/* Class-specific attack silhouettes; visual-only choreography on the existing character art. */
@keyframes tbAttackAssassin{0%{transform:translate(0,0) rotate(0) scale(1)}22%{transform:translate(-5px,2px) rotate(-5deg) scale(.96)}52%{transform:translate(18px,-3px) rotate(8deg) scale(1.055)}72%{transform:translate(9px,0) rotate(2deg)}100%{transform:translate(0,0) rotate(0) scale(1)}}
@keyframes tbAttackBishop{0%{transform:translateY(0) scale(1);filter:brightness(1)}35%{transform:translateY(-8px) scale(1.025);filter:brightness(1.35)}58%{transform:translateY(2px) scale(.99);filter:brightness(1.7)}100%{transform:translateY(0) scale(1);filter:brightness(1)}}
@keyframes tbAttackDragonkin{0%{transform:translate(0,0) scale(1)}28%{transform:translateY(-5px) scale(1.04)}55%{transform:translate(15px,2px) scale(1.09);filter:brightness(1.7) saturate(1.5)}100%{transform:translate(0,0) scale(1);filter:none}}
@keyframes tbAttackDestroyer{0%{transform:translate(0,0) scale(1)}25%{transform:translate(-6px,2px) scale(.94,1.04)}58%{transform:translate(16px,5px) scale(1.1,.94)}78%{transform:translate(5px,0) scale(1.02)}100%{transform:translate(0,0) scale(1)}}
@keyframes tbAttackDuelist{0%{transform:translateX(0) rotate(0)}24%{transform:translateX(-4px) rotate(-3deg)}48%{transform:translateX(14px) rotate(5deg)}68%{transform:translateX(7px) rotate(-2deg)}100%{transform:translateX(0) rotate(0)}}
@keyframes tbAttackElemental{0%{transform:translateY(0) scale(1);filter:brightness(1)}30%{transform:translateY(-7px) scale(1.035);filter:brightness(1.45)}60%{transform:translateY(0) scale(1.08);filter:brightness(1.8) saturate(1.4)}100%{transform:translateY(0) scale(1);filter:brightness(1)}}
@keyframes tbAttackShaman{0%{transform:translateY(0) rotate(0)}28%{transform:translateY(-5px) rotate(-3deg) scale(1.03)}58%{transform:translateY(2px) rotate(3deg) scale(1.06);filter:brightness(1.45)}100%{transform:translateY(0) rotate(0) scale(1);filter:none}}
#tbRpg .tb-attack-assassin{animation:tbAttackAssassin .48s cubic-bezier(.16,.8,.25,1)!important}
#tbRpg .tb-attack-bishop{animation:tbAttackBishop .58s ease-out!important}
#tbRpg .tb-attack-dragonkin{animation:tbAttackDragonkin .56s cubic-bezier(.18,.8,.2,1)!important}
#tbRpg .tb-attack-destroyer{animation:tbAttackDestroyer .52s cubic-bezier(.15,.85,.25,1)!important}
#tbRpg .tb-attack-duelist{animation:tbAttackDuelist .44s cubic-bezier(.18,.8,.2,1)!important}
#tbRpg .tb-attack-elemental{animation:tbAttackElemental .62s ease-out!important}
#tbRpg .tb-attack-shaman{animation:tbAttackShaman .58s ease-out!important}
/* Role-based enemy attacks and readable hero reactions. */
@keyframes tbEnemyAttackTank{0%{transform:translate(0,0) scale(1)}22%{transform:translate(-5px,1px) scale(.96,1.04)}58%{transform:translate(-17px,5px) scale(1.09,.94)}78%{transform:translate(-4px,0) scale(1.02)}100%{transform:translate(0,0) scale(1)}}
@keyframes tbEnemyAttackRanged{0%{transform:translate(0,0) rotate(0)}24%{transform:translate(4px,-2px) rotate(-2deg)}48%{transform:translate(-7px,0) rotate(2deg) scale(1.04)}100%{transform:translate(0,0) rotate(0)}}
@keyframes tbEnemyAttackCaster{0%{transform:translateY(0) scale(1);filter:brightness(1)}35%{transform:translateY(-7px) scale(1.035);filter:brightness(1.45)}62%{transform:translateY(1px) scale(1.07);filter:brightness(1.8)}100%{transform:translateY(0) scale(1);filter:brightness(1)}}
@keyframes tbEnemyAttackPoison{0%{transform:translate(0,0) rotate(0)}28%{transform:translate(-4px,-2px) rotate(-4deg) scale(.97)}56%{transform:translate(-13px,3px) rotate(5deg) scale(1.08);filter:brightness(1.35) saturate(1.5)}100%{transform:translate(0,0) rotate(0);filter:none}}
@keyframes tbEnemyAttackSaboteur{0%,100%{transform:translate(0,0) skew(0)}20%{transform:translate(3px,-3px) skew(-2deg)}42%{transform:translate(-11px,2px) skew(2deg) scale(1.05)}68%{transform:translate(-3px,0) skew(-1deg)}}
@keyframes tbEnemyAttackBoss{0%{transform:translate(0,0) scale(1);filter:brightness(1)}22%{transform:translate(-7px,2px) scale(.94,1.04)}52%{transform:translate(-21px,5px) scale(1.12,.94);filter:brightness(1.65) saturate(1.35)}76%{transform:translate(-5px,0) scale(1.04)}100%{transform:translate(0,0) scale(1);filter:none}}
@keyframes tbHeroHitReact{0%{transform:translateX(0) rotate(0);filter:brightness(1)}22%{transform:translateX(-8px) rotate(-1.5deg);filter:brightness(1.8) saturate(.7)}48%{transform:translateX(5px) rotate(1deg);filter:brightness(1.25)}100%{transform:translateX(0) rotate(0);filter:none}}
@keyframes tbActorDeath{0%{opacity:1;transform:translateY(0) scale(1);filter:brightness(1)}25%{opacity:1;transform:translateY(-4px) scale(1.04);filter:brightness(1.8) saturate(.7)}100%{opacity:0;transform:translateY(18px) scale(.82);filter:brightness(1.8) grayscale(.8)}}
@keyframes tbHeroVictoryPose{0%{transform:translateY(0) scale(1)}28%{transform:translateY(-7px) scale(1.035)}58%{transform:translateY(-2px) scale(1.015)}100%{transform:translateY(0) scale(1)}}
@keyframes tbEnemyDeathHeavy{0%{opacity:1;transform:scale(1) rotate(0)}18%{transform:scale(1.03,.96) rotate(-3deg)}57%{opacity:.92;transform:translateY(5px) scale(1.08,.76) rotate(7deg)}100%{opacity:0;transform:translateY(12px) scale(.84,.46) rotate(16deg)}}
@keyframes tbEnemyDeathSwift{0%{opacity:1;transform:scale(1)}22%{opacity:1;transform:translateX(-3px) rotate(-5deg)}62%{opacity:.85;transform:translateX(6px) scale(.96,.75) rotate(14deg)}100%{opacity:0;transform:translateX(12px) scale(.78,.44) rotate(27deg)}}
@keyframes tbEnemyDeathCaster{0%{opacity:1;transform:scale(1)}28%{opacity:.88;transform:scale(.94,1.035) rotate(-2deg)}72%{opacity:.36;transform:scale(.88,.9) rotate(3deg)}100%{opacity:0;transform:scale(.72,.72)}}
@keyframes tbEnemyDeathBeast{0%{opacity:1;transform:rotate(0) scale(1)}22%{transform:rotate(-5deg) scale(1.04,.94)}62%{opacity:.85;transform:translateY(6px) rotate(18deg) scale(1.02,.64)}100%{opacity:0;transform:translateY(10px) rotate(30deg) scale(.76,.38)}}
@keyframes tbBossActorDeath{0%{opacity:1;transform:scale(1)}20%{opacity:1;transform:scale(1.06,.96) rotate(-4deg)}48%{opacity:.95;transform:translateY(4px) scale(1.03,.78) rotate(7deg)}70%{opacity:.8;transform:translateY(8px) scale(.95,.55) rotate(14deg)}100%{opacity:0;transform:translateY(14px) scale(.80,.32) rotate(22deg)}}
#tbRpg .new-enemy-item .new-enemy-img.tb-enemy-attack-tank{animation:tbEnemyAttackTank .62s cubic-bezier(.16,.8,.25,1)!important}
#tbRpg .new-enemy-item .new-enemy-img.tb-enemy-attack-ranged{animation:tbEnemyAttackRanged .52s ease-out!important}
#tbRpg .new-enemy-item .new-enemy-img.tb-enemy-attack-healer,#tbRpg .new-enemy-item .new-enemy-img.tb-enemy-attack-caster{animation:tbEnemyAttackCaster .72s ease-out!important}
#tbRpg .new-enemy-item .new-enemy-img.tb-enemy-attack-poison{animation:tbEnemyAttackPoison .58s ease-out!important}
#tbRpg .new-enemy-item .new-enemy-img.tb-enemy-attack-saboteur{animation:tbEnemyAttackSaboteur .48s steps(2,end)!important}
#tbRpg .new-enemy-item .new-enemy-img.tb-enemy-attack-boss{animation:tbEnemyAttackBoss .82s cubic-bezier(.15,.85,.25,1)!important}
#tbRpg .new-hero-stage-img.tb-hero-hit-react{animation:tbHeroHitReact .42s ease-out!important}
#tbRpg .new-enemy-img.tb-actor-death,#tbRpg .new-hero-stage-img.tb-actor-death{animation:tbActorDeath .68s ease-in forwards!important}
#tbRpg .new-enemy-img.tb-actor-death.tb-death-heavy{animation:tbEnemyDeathHeavy .82s cubic-bezier(.22,.72,.28,1) forwards!important}
#tbRpg .new-enemy-img.tb-actor-death.tb-death-swift{animation:tbEnemyDeathSwift .52s ease-in forwards!important}
#tbRpg .new-enemy-img.tb-actor-death.tb-death-caster{animation:tbEnemyDeathCaster .9s ease-out forwards!important}
#tbRpg .new-enemy-img.tb-actor-death.tb-death-beast{animation:tbEnemyDeathBeast .76s cubic-bezier(.2,.8,.25,1) forwards!important}
#tbRpg .new-enemy-item.tb-boss-enemy .new-enemy-img.tb-boss-actor-death{animation:tbBossActorDeath 1.08s cubic-bezier(.16,.78,.2,1) forwards!important}
#tbRpg .new-hero-stage-img.tb-hero-victory-pose{animation:tbHeroVictoryPose 1.25s cubic-bezier(.16,.86,.22,1)!important}
/* Branch-aware fallback choreography. Mesh rigs retain their class event bridge. */
@keyframes tbBranchAttack{0%,100%{transform:none}24%{transform:var(--tb-wind)}49%{transform:var(--tb-contact)}71%{transform:var(--tb-follow)}}
#tbRpg .new-hero-stage-img[data-tb-branch-motion][class*="tb-attack-"]{animation:tbBranchAttack var(--tb-motion-duration,.55s) cubic-bezier(.18,.8,.24,1)!important;transform-origin:50% 90%}
@keyframes tbEnemyMelee{0%,100%{transform:none}30%{transform:translateX(4px) rotate(5deg)}55%{transform:translateX(-16px) rotate(-8deg)}}
@keyframes tbEnemyBeast{0%,100%{transform:none}25%{transform:scale(1.02,.92) rotate(2deg)}55%{transform:translateX(-21px) scale(1.07,1.02) rotate(-4deg)}75%{transform:translateX(-6px) scale(1,.96)}}

@keyframes tbEnemyCriticalReact{0%,100%{transform:none;opacity:1}17%{transform:translateX(var(--tb-hit-distance,10px)) rotate(7deg) scale(1.035,.95);opacity:1}45%{transform:translateX(-3px) rotate(-2deg)}72%{transform:translateX(1px)}}
@keyframes tbEnemyBlockReact{0%,100%{transform:none}25%{transform:rotate(-3deg) scale(1.025,.97)}55%{transform:rotate(1deg)}}
@keyframes tbEnemyPoisonReact{0%,100%{transform:none;opacity:1}22%{transform:rotate(-2deg) scale(1.01,.96);opacity:.84}52%{transform:rotate(1deg) scale(.99,.97)}78%{transform:scale(1,.99)}}
#tbRpg .new-enemy-img.tb-enemy-hit-react[data-tb-reaction="critical"]{animation:tbEnemyCriticalReact .4s ease-out!important}
#tbRpg .new-enemy-img.tb-enemy-hit-react[data-tb-reaction="block"]{animation:tbEnemyBlockReact .34s ease-out!important}
#tbRpg .new-enemy-img.tb-enemy-hit-react[data-tb-reaction="poison"]{animation:tbEnemyPoisonReact .4s ease-out!important}
@keyframes tbEnemyHit{0%,100%{transform:none}25%{transform:translateX(var(--tb-hit-distance,7px)) rotate(var(--tb-hit-angle,3deg));opacity:.8}60%{transform:translateX(2px)}}
#tbRpg .new-enemy-img.tb-enemy-attack-melee{animation:tbEnemyMelee .52s ease-out!important;transform-origin:50% 90%}
#tbRpg .new-enemy-img.tb-enemy-attack-beast{animation:tbEnemyBeast .58s ease-out!important;transform-origin:50% 90%}
#tbRpg .new-enemy-img.tb-enemy-hit-react{animation:tbEnemyHit .35s ease-out!important;transform-origin:50% 90%}
#tbAnimLayer .tb-defeat-ghost{position:absolute;object-fit:contain;object-position:center bottom;pointer-events:none;transform-origin:50% 90%;animation:tbEnemyDeathSwift .52s ease-in both}
#tbAnimLayer .tb-defeat-ghost.tb-death-heavy{animation:tbEnemyDeathHeavy .82s ease-out both}
#tbAnimLayer .tb-defeat-ghost.tb-death-caster{animation:tbEnemyDeathCaster .9s ease-out both}
#tbAnimLayer .tb-defeat-ghost.tb-death-beast{animation:tbEnemyDeathBeast .76s ease-out both}
#tbAnimLayer .tb-defeat-ghost.tb-death-boss{animation:tbBossActorDeath 1.08s ease-out both}
.tb-victory-hero-art{display:block;width:100%;height:clamp(64px,12vh,116px);object-fit:contain;margin:0 auto 3px;transform-origin:50% 100%}
.tb-victory-hero-art.tb-hero-victory-pose{animation:tbHeroVictoryPose 1.25s ease-out both}
@media(prefers-reduced-motion:reduce){#tbRpg .new-enemy-img.tb-enemy-hit-react[data-tb-reaction],#tbRpg .new-hero-stage-img[data-tb-branch-motion][class*="tb-attack-"],#tbRpg .new-enemy-img.tb-enemy-hit-react,#tbRpg .new-enemy-img.tb-enemy-attack-melee,#tbRpg .new-enemy-img.tb-enemy-attack-beast,.tb-victory-hero-art.tb-hero-victory-pose{animation:none!important}}

/* Status auras live on the enemy frame, not the artwork: idle/attack transforms stay intact.
   Each status has its own layer, so poison + bleed + burn can be shown together. */
#tbRpg .new-enemy-item{position:relative;isolation:isolate;--tb-poison-aura:none;--tb-bleed-aura:none;--tb-burn-aura:none;--tb-weak-aura:none;--tb-vulnerable-aura:none}
#tbRpg .new-enemy-item.tb-status-poison{--tb-poison-aura:radial-gradient(ellipse at 50% 52%,rgba(82,255,113,.24),transparent 72%)}
#tbRpg .new-enemy-item.tb-status-bleed{--tb-bleed-aura:radial-gradient(ellipse at 50% 55%,rgba(255,45,65,.25),transparent 72%)}
#tbRpg .new-enemy-item.tb-status-burn{--tb-burn-aura:radial-gradient(ellipse at 50% 50%,rgba(255,133,43,.27),transparent 70%)}
#tbRpg .new-enemy-item.tb-status-weak{--tb-weak-aura:linear-gradient(145deg,rgba(155,164,177,.15),rgba(70,80,95,.1))}
#tbRpg .new-enemy-item.tb-status-vulnerable{--tb-vulnerable-aura:radial-gradient(ellipse at 50% 50%,rgba(255,219,119,.24),transparent 72%)}
#tbRpg .new-enemy-item.tb-status-poison::before,
#tbRpg .new-enemy-item.tb-status-bleed::before,
#tbRpg .new-enemy-item.tb-status-burn::before,
#tbRpg .new-enemy-item.tb-status-weak::before,
#tbRpg .new-enemy-item.tb-status-vulnerable::before{
 content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;
 background:var(--tb-poison-aura),var(--tb-bleed-aura),var(--tb-burn-aura),var(--tb-weak-aura),var(--tb-vulnerable-aura);
 opacity:.42;animation:tbStatusAuraPulse 1.55s ease-in-out infinite;
}
@keyframes tbStatusAuraPulse{0%,100%{opacity:.22}50%{opacity:.88}}
@media(prefers-reduced-motion:reduce){
 #tbRpg .new-enemy-item.tb-status-poison::before,
 #tbRpg .new-enemy-item.tb-status-bleed::before,
 #tbRpg .new-enemy-item.tb-status-burn::before,
 #tbRpg .new-enemy-item.tb-status-weak::before,
 #tbRpg .new-enemy-item.tb-status-vulnerable::before{animation:none!important;opacity:.62}
}
.tb-victory-overlay{animation:tbVictoryVeil .55s ease-out both}
.tb-victory-modal{animation:tbVictoryRise .72s cubic-bezier(.16,.86,.22,1) both}
@keyframes tbVictoryVeil{from{opacity:0;backdrop-filter:blur(0)}to{opacity:1;backdrop-filter:blur(5px)}}
@keyframes tbVictoryRise{0%{opacity:0;transform:translateY(28px) scale(.9)}62%{opacity:1;transform:scale(1.009,1.018)}100%{transform:translateY(0) scale(1)}}
@media(prefers-reduced-motion:reduce){.tb-victory-overlay,.tb-victory-modal{animation:none!important}}

/* Rig owns all movement; the hidden source must retain its authored ground anchor. */
#tbRpg .new-hero-stage[data-hero-class] .new-hero-stage-img:is(.tb-assassin-rig-source,.tb-class-rig-source){animation:none!important;translate:none!important;rotate:none!important;scale:none!important}
/* Compact graphics preserves health, intent text and colored status marks, not the loops. */
body:is(.tbp-low-effects,.tbv2199-low) #tbRpg :is(.new-hero-stage[data-hero-class] .new-hero-stage-img,.new-enemy-item .new-enemy-img,.new-hero-stage-aura,.new-enemy-item.tb-telegraph,.tb-victory-hero-art),body:is(.tbp-low-effects,.tbv2199-low) #tbRpg .new-enemy-item::before,body:is(.tbp-low-effects,.tbv2199-low) .tb-victory-overlay,body:is(.tbp-low-effects,.tbv2199-low) .tb-victory-modal{animation:none!important}
body:is(.tbp-low-effects,.tbv2199-low) #tbAnimLayer{display:none}
@media(prefers-reduced-motion:reduce){#tbRpg .new-hero-stage-img:not([class*="tb-attack-"]):not(.tb-hero-hit-react):not(.tb-actor-death):not(.tb-hero-victory-pose),#tbRpg .new-enemy-item img:not([class*="tb-enemy-attack-"]):not(.tb-hero-hit-react):not(.tb-actor-death){animation:none!important}#tbRpg .new-hero-stage-aura,#tbRpg .new-enemy-item.tb-telegraph{animation:none!important}#tbAnimLayer{display:none}.tb-lunge-r,.tb-lunge-l,.tb-lunge-d,.tb-idle-breathe{animation:none!important}#tbRpg .new-hero-stage-img[class*="tb-attack-"],#tbRpg .new-enemy-item .new-enemy-img[class*="tb-enemy-attack-"],#tbRpg .new-hero-stage-img.tb-hero-hit-react,#tbRpg .new-enemy-item .new-enemy-img.tb-hero-hit-react,#tbRpg .new-hero-stage-img.tb-actor-death,#tbRpg .new-enemy-item .new-enemy-img.tb-actor-death,#tbRpg .new-hero-stage-img.tb-hero-victory-pose{animation-duration:.24s!important;animation-iteration-count:1!important}.tb-flinch,.tb-crit-hit{animation-duration:.16s!important;animation-iteration-count:1!important}}`;
 const PALETTE={physical:["#ffffff","#bcd"],water:["#bcf9ef","#1b9ebd"],earth:["#e5bf7c","#85663b"],fire:["#ff9b3d","#ff4a1c"],ice:["#bfeaff","#5cc8ff"],frost:["#bfeaff","#5cc8ff"],poison:["#7dff9b","#2bdb75"],dark:["#c49bff","#6a2bd6"],holy:["#fff3b0","#ffd34e"],light:["#fff3b0","#ffd34e"],lightning:["#fff7a0","#8fd0ff"],arcane:["#e2b0ff","#8f5cff"],magic:["#e2b0ff","#8f5cff"],bleed:["#ff6577","#b0182d"],block:["#9dd8ff","#4a8fe0"],heal:["#9dffb5","#38c26a"]};
 let layer=null,style=null;
 const reduced=()=>{try{return root.matchMedia&&root.matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){return false;}};
 const ensure=()=>{
  if(!style){style=doc.createElement("style");style.id="tbAnimStyle";style.textContent=STYLE;doc.head.appendChild(style);}
  if(!layer||!layer.isConnected){layer=doc.createElement("div");layer.id="tbAnimLayer";layer.setAttribute("aria-hidden","true");doc.body.appendChild(layer);}
  return layer;
 };
 const speed=fast=>fast?.55:1;
 const center=r=>({x:r.left+r.width/2,y:r.top+r.height/2});
 const liveFx=new Map(),delayedFx=new Set(),animationTimers=new WeakMap(),activeActors=new Set(),hitStops=new Map();let fxGeneration=0;
 const low=()=>doc.body?.classList?.contains("tbp-low-effects")||doc.body?.classList?.contains("tbv2199-low")||root.TowerboundRework?.state?.account?.settings?.disable_particles===true;
 const fxBlocked=()=>doc.hidden||reduced()||low();
 function clearFx(){
  fxGeneration++;for(const id of delayedFx)clearTimeout(id);delayedFx.clear();for(const dispose of [...liveFx.values()])dispose();
  // Banner, ghost and actor pose effects also belong to this encounter.
  for(const node of Array.from(layer?.children||[])){node.getAnimations?.({subtree:true}).forEach(a=>a.cancel());node.remove();}
  for(const el of activeActors){const timers=animationTimers.get(el);for(const [cls,timer] of timers||[]){clearTimeout(timer);el.classList.remove(cls);}timers?.clear();el.style.removeProperty("animation-delay");}activeActors.clear();
  for(const stop of [...hitStops.values()])stop.restore();
 }
 function delayFx(fn,ms){if(fxBlocked()||delayedFx.size>=48)return;const gen=fxGeneration,id=setTimeout(()=>{delayedFx.delete(id);if(gen===fxGeneration&&!fxBlocked())fn();},ms);delayedFx.add(id);}
 doc.addEventListener("visibilitychange",()=>{if(doc.hidden)clearFx();});
 root.matchMedia?.("(prefers-reduced-motion: reduce)")?.addEventListener?.("change",()=>{if(reduced())clearFx();});
 if(typeof MutationObserver!=="undefined"&&doc.body)new MutationObserver(()=>{if(fxBlocked())clearFx();}).observe(doc.body,{attributes:true,attributeFilter:["class"]});
 function spawn(cls,x,y,w,h,keyframes,duration,extra){
  if(fxBlocked()||root.TowerboundPveCinema?.isActive())return null;
  while(liveFx.size>=72){const oldest=liveFx.values().next().value;oldest();}
  const l=ensure(),n=doc.createElement("div");n.className="fx "+cls;
  n.style.left=(x-w/2)+"px";n.style.top=(y-h/2)+"px";if(w)n.style.width=w+"px";if(h)n.style.height=h+"px";
  if(extra)Object.assign(n.style,extra);
  l.appendChild(n);let animation=null,timer=null,done=false;
  const dispose=()=>{if(done)return;done=true;liveFx.delete(n);clearTimeout(timer);if(animation){animation.onfinish=animation.oncancel=null;animation.cancel?.();}n.remove();};
  liveFx.set(n,dispose);
  try{animation=n.animate(keyframes,{duration,easing:"ease-out",fill:"forwards"});animation.onfinish=animation.oncancel=dispose;}catch(_){dispose();}
  if(!done)timer=setTimeout(dispose,duration+200);
  return n;
 }
 // Card flying from the hand to the target.
 function projectile(fromRect,toRect,type,fast){
  if(reduced()||!fromRect||!toRect)return;
  const a=center(fromRect),b=center(toRect),c=(PALETTE[type]||PALETTE.physical)[1],d=Math.round(230*speed(fast));
  spawn("fx-proj",a.x,a.y,46,62,[{transform:"translate(0,0) scale(1) rotate(0deg)",opacity:1},{transform:`translate(${b.x-a.x}px,${b.y-a.y}px) scale(.55) rotate(260deg)`,opacity:.9}],d,{boxShadow:"0 0 20px "+c});
 }
 function burst(p,colors,count,dist,dur,size){
  if(fxBlocked())return;
  for(let i=0;i<count;i++){
   const ang=Math.PI*2*i/count+Math.random()*.6,len=dist*(.5+Math.random()*.7),s=size*(.6+Math.random()*.8);
   spawn("fx-dot",p.x,p.y,s,s,[{transform:"translate(0,0) scale(1)",opacity:1},{transform:`translate(${Math.cos(ang)*len}px,${Math.sin(ang)*len+(colors.gravity||0)}px) scale(.2)`,opacity:0}],dur,{background:colors.c[i%colors.c.length],boxShadow:"0 0 8px "+colors.c[0]});
  }
 }
 // Impact effect on a target rect, by damage type.
 function impact(rect,type,critical,fast,weaponStyle){
  if(fxBlocked()||!rect)return;
  const p=center(rect),col=PALETTE[type]||PALETTE.physical,k=critical?1.6:1,s=speed(fast);
  spawn("fx-flash",p.x,p.y,40*k,40*k,[{transform:"scale(.3)",opacity:.7,background:col[0]},{transform:"scale(1.4)",opacity:0,background:col[1]}],Math.round(320*s));
  const shape=(name,w,h,style,frames)=>spawn("fx-element-"+name,p.x,p.y,w*k,h*k,frames,Math.round(510*s),style);
  const expand=[{transform:"scale(.15)",opacity:.95},{transform:"scale(1.7)",opacity:0}];
  if(type==="water")shape("water",68,29,{border:"3px solid "+col[0],borderRadius:"50%",boxShadow:"0 0 14px "+col[1]},[{transform:"scale(.2) rotate(-12deg)",opacity:1},{transform:"scale(2.4) translateY(-12px)",opacity:0}]);
  else if(type==="earth")shape("earth",56,18,{clipPath:"polygon(0 100%,15% 23%,34% 55%,56% 0,77% 55%,100% 100%)",background:col[0]},[{transform:"translateY(25px) scale(.5)",opacity:1},{transform:"translateY(-28px) scale(1.8)",opacity:0}]);
  else if(type==="fire")shape("fire",26,55,{background:"linear-gradient(0deg,#ff4a1c,#ffe49c,transparent)",clipPath:"polygon(50% 0,85% 43%,70% 61%,100% 80%,52% 100%,0 79%,23% 51%,17% 30%,35% 48%)"},[{transform:"scale(.4) translateY(10px)",opacity:1},{transform:"scale(1.4) translateY(-36px)",opacity:0}]);
  else if(type==="ice"||type==="frost")shape("ice",50,50,{clipPath:"polygon(50% 0,60% 38%,96% 14%,72% 45%,100% 64%,65% 62%,50% 100%,39% 61%,0 64%,28% 43%,4% 14%,40% 38%)",background:col[0]},expand);
  else if(type==="poison")shape("poison",50,34,{borderRadius:"50%",background:"radial-gradient(ellipse,#c3ff78,#268541,transparent 70%)"},[{transform:"scale(.3)",opacity:.85},{transform:"scale(2) translateY(-30px)",opacity:0}]);
  else if(type==="dark")shape("dark",66,66,{border:"4px solid "+col[1],borderRadius:"50%",boxShadow:"inset 0 0 25px "+col[0]},[{transform:"scale(1.8) rotate(0deg)",opacity:.9},{transform:"scale(.15) rotate(120deg)",opacity:0}]);
  else if(type==="lightning")shape("lightning",30,78,{clipPath:"polygon(50% 0,90% 0,58% 36%,100% 36%,4% 100%,42% 52%,0 52%)",background:"#eafaff"},[{transform:"scaleY(.5)",opacity:1},{transform:"scaleY(1.2)",opacity:.9,offset:.35},{transform:"scaleY(1.2)",opacity:0}]);
  else if(type==="holy"||type==="light")shape("holy",16,75,{background:"linear-gradient(0deg,transparent,#fff7ce,transparent)",boxShadow:"0 0 20px #ffe4a0"},expand);
  else if(type==="arcane"||type==="magic")shape("arcane",45,45,{border:"3px double "+col[0],boxShadow:"0 0 18px "+col[1]},[{transform:"rotate(0deg) scale(.25)",opacity:.9},{transform:"rotate(100deg) scale(2)",opacity:0}]);
  if(type==="physical"||type==="bleed"||!PALETTE[type]){
   const ang=(Math.random()*40-20)+(Math.random()<.5?-35:35);
   spawn("fx-slash-art"+(weaponStyle?" fx-slash-"+weaponStyle:"")+(type==="bleed"?" fx-slash-blood":""),p.x,p.y,(weaponStyle==="destroyer"?174:150)*k,(weaponStyle==="destroyer"?116:100)*k,[{transform:`rotate(${ang}deg) scale(.18)`,opacity:0},{transform:`rotate(${ang}deg) scale(1.06)`,opacity:1,offset:.28},{transform:`rotate(${ang}deg) scale(1.12)`,opacity:.72,offset:.62},{transform:`rotate(${ang}deg) scale(1.28)`,opacity:0}],Math.round(390*s));
   if(type==="bleed")burst(p,{c:["#ff6577","#b0182d"],gravity:30},8,40,Math.round(520*s),6);
  }else if(type==="fire"){burst(p,{c:["#ffcf5a","#ff7a1c","#ff4a1c"],gravity:-20},10*k,48,Math.round(560*s),8);}
  else if(type==="ice"||type==="frost"){burst(p,{c:["#e6f7ff","#8fdcff"]},9*k,52,Math.round(480*s),7);}
  else if(type==="poison"||type==="dark"){burst(p,{c:col,gravity:-26},8*k,36,Math.round(760*s),11);}
  else{spawn("fx-ring",p.x,p.y,40,40,[{transform:"scale(.4)",opacity:1},{transform:"scale(2.2)",opacity:0}],Math.round(420*s),{color:col[1],borderColor:col[0]});}
  const elemental=["water","earth","fire","ice","frost","poison","dark","holy","light","lightning","arcane","magic"].includes(type);if(elemental){const halo=type==="fire"?"#ff8b38":type==="ice"||type==="frost"?"#8fe5ff":type==="poison"?"#8dff9b":type==="dark"?"#b58aff":type==="holy"||type==="light"?"#ffe99a":type==="lightning"?"#b8eaff":"#d6a0ff";spawn("fx-ring",p.x,p.y,56,56,[{transform:"scale(.35) rotate(-18deg)",opacity:.95},{transform:"scale(2.9) rotate(38deg)",opacity:0}],Math.round(620*s),{border:"2px solid "+halo,boxShadow:"0 0 24px "+halo});burst(p,{c:type==="fire"?["#fff0a6","#ff8b38","#e94b22"]:type==="ice"||type==="frost"?["#fff","#a8eaff","#4ca8e8"]:type==="poison"?["#d7ffc1","#7dff9b","#35b85e"]:type==="dark"?["#ead6ff","#a77aff","#4b258e"]:type==="holy"||type==="light"?["#fff8d5","#ffe27b","#d9a83b"]:type==="lightning"?["#fff","#d7f4ff","#76bfff"]:["#f5d6ff","#c18aff","#8052d6"],gravity:type==="fire"?-28:type==="holy"||type==="light"?-34:12},type==="lightning"?14:10,critical?68:48,Math.round(560*s),6); }
  if(critical)spawn("fx-ring",p.x,p.y,50,50,[{transform:"scale(.3)",opacity:1},{transform:"scale(3.2)",opacity:0}],Math.round(520*s),{color:"#ffd34e",borderColor:"#ffd34e"});
 }
 function blockFx(rect,fast){if(reduced()||!rect)return;const p=center(rect);spawn("fx-ring v210-native-block",p.x,p.y,50,50,[{transform:"scale(.5)",opacity:1},{transform:"scale(2)",opacity:0}],Math.round(420*speed(fast)),{color:"#4a8fe0",borderColor:"#9dd8ff"});}
 function healFx(rect,fast){if(reduced()||!rect)return;const p=center(rect);burst(p,{c:PALETTE.heal,gravity:-34},8,34,Math.round(700*speed(fast)),8);}
 // CSS-class animation on a live element (re-triggerable).
 function classPlay(el,cls,ms,detail={}){
  if(!el||reduced())return;
  if(fxBlocked())return;
  if(detail.pose){
   const running=animationTimers.get(el);
   if(running)for(const [old,timer] of running)if(old!==cls){clearTimeout(timer);running.delete(old);el.classList.remove(old);}
   if(detail.eventId!=null)el.dataset.tbAnimationEvent=String(detail.eventId);
   el.style.setProperty("animation-delay",-(Math.min(ms||400,Math.max(0,Number(detail.elapsed)||0)))+"ms","important");
  }
  // Make sure the animation stylesheet exists before applying the class. The old
  // lazy-only path could leave idle/attack classes with no keyframes until another
  // effect happened to create the shared VFX layer.
  ensure();
  el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);
  try{el.dispatchEvent(new CustomEvent("tb:combat-animation",{detail:{className:cls,duration:ms||400,...detail}}));}catch(_){}
  const timers=animationTimers.get(el)||new Map();
  animationTimers.set(el,timers);activeActors.add(el);
  clearTimeout(timers.get(cls));
  timers.set(cls,setTimeout(()=>{el.classList.remove(cls);timers.delete(cls);if(!timers.size)activeActors.delete(el);if(detail.pose)el.style.removeProperty("animation-delay")},Math.max(0,(ms||400)-(Number(detail.elapsed)||0))));
 }
 const lunge=(el,dir)=>classPlay(el,dir==="left"?"tb-lunge-l":dir==="down"?"tb-lunge-d":"tb-lunge-r",360);
 const flinch=el=>classPlay(el,"tb-flinch",320);
 const critPunch=el=>classPlay(el,"tb-crit-hit",440);
 // Brief slow-motion feel: hold the arena for a moment on a critical hit.
 function hitStop(arena,ms){
  if(!arena||fxBlocked())return;
  const previous=hitStops.get(arena);if(previous)previous.restore();
  const style=arena.style,filter=style.filter,transition=style.transition;
  const restore=()=>{clearTimeout(timer);style.filter=filter;style.transition=transition;hitStops.delete(arena);};
  style.transition="filter .08s";style.filter="contrast(1.25) saturate(1.3)";
  const timer=setTimeout(restore,ms||90);hitStops.set(arena,{restore});
 }
 function deathBurst(rect){if(reduced()||!rect)return;const p=center(rect);burst(p,{c:["#ffe9a8","#ffb347","#ff7a1c"],gravity:-10},16,70,700,7);spawn("fx-ring",p.x,p.y,50,50,[{transform:"scale(.4)",opacity:.9},{transform:"scale(3)",opacity:0}],520,{color:"#ffb347",borderColor:"#ffe9a8"});}
 const BANNER={enemy:["#ff8a7a","rgba(120,20,20,.55)"],player:["#ffe29a","rgba(40,60,110,.5)"],boss:["#ff5c4a","rgba(140,10,10,.6)"]};
 function banner(text,kind,ms,accent){
  if(fxBlocked())return;const l=ensure(),c=accent&&/^#[a-f0-9]{6}$/i.test(accent)?[accent,accent+"25"]:BANNER[kind]||BANNER.player,n=doc.createElement("div");n.className="fx fx-banner";n.textContent=text;
  Object.assign(n.style,{left:"0",right:"0",top:"38%",textAlign:"center",font:accent?"900 clamp(18px,5vw,25px)/1.15 system-ui,sans-serif":"1000 "+(kind==="boss"?34:26)+"px/1.1 system-ui,sans-serif",letterSpacing:accent?".035em":".12em",color:c[0],textShadow:"0 2px 10px #000,0 0 22px "+c[0],background:"linear-gradient(90deg,transparent,"+c[1]+",transparent)",padding:"14px 0"});
  l.appendChild(n);const d=ms||(kind==="boss"?1300:800);
  try{const a=n.animate([{opacity:0,transform:"scale(1.35)"},{opacity:1,transform:"scale(1)",offset:.2},{opacity:1,transform:"scale(1)",offset:.75},{opacity:0,transform:"scale(.96)"}],{duration:d,easing:"ease-out",fill:"forwards"});a.onfinish=()=>n.remove();}catch(_){n.remove();}
  setTimeout(()=>n.remove(),d+200);
 }
 function bossPhase(text,theme){
  if(fxBlocked())return;const l=ensure(),f=doc.createElement("div"),accent=theme?.accent&&/^#[a-f0-9]{6}$/i.test(theme.accent)?theme.accent:null;f.className="fx";Object.assign(f.style,{inset:"0",background:accent?"radial-gradient(circle,transparent 58%,"+accent+"30 100%)":"radial-gradient(circle,rgba(255,60,40,.0) 30%,rgba(255,30,20,.55) 100%)"});l.appendChild(f);
  try{const a=f.animate([{opacity:0},{opacity:1,offset:.25},{opacity:0}],{duration:900,easing:"ease-out"});a.onfinish=()=>f.remove();}catch(_){f.remove();}
  setTimeout(()=>f.remove(),1100);banner(text+(theme?.detail?" · "+theme.detail:" · БОСС В ЯРОСТИ"),"boss",1400,accent);
 }
 function bossIntro(name){
  if(fxBlocked())return;
  const l=ensure(),scene=doc.createElement("div");scene.className="fx tb-boss-cinematic";
  Object.assign(scene.style,{inset:"0",display:"grid",placeItems:"center",overflow:"hidden",background:"radial-gradient(circle at 50% 48%,rgba(115,24,29,.46),rgba(4,5,11,.94) 68%)"});
  const veil=doc.createElement("div");Object.assign(veil.style,{position:"absolute",inset:"0",background:"radial-gradient(ellipse,transparent 12%,rgba(0,0,0,.86) 100%)"});
  scene.appendChild(veil);
  const seal=doc.createElement("div");Object.assign(seal.style,{position:"relative",width:"min(72vw,330px)",aspectRatio:"1",borderRadius:"50%",border:"1px solid rgba(255,211,145,.72)",boxShadow:"0 0 28px rgba(255,91,67,.38),inset 0 0 35px rgba(255,183,105,.16)"});
  scene.appendChild(seal);
  [0,1,2].forEach(i=>{const ring=doc.createElement("i");Object.assign(ring.style,{position:"absolute",inset:(8+i*12)+"%",borderRadius:"50%",border:"1px "+(i===1?"dashed":"solid")+" rgba(255,"+(i===2?"112":"211")+",145,"+(i===1?".38":".72")+")",boxShadow:"0 0 16px rgba(255,93,67,.18)"});seal.appendChild(ring);try{const a=ring.animate([{transform:"rotate(0deg) scale(.82)",opacity:0},{transform:"rotate("+(i%2? "-24":"24")+"deg) scale(1)",opacity:1,offset:.35},{transform:"rotate("+(i%2? "-85":"85")+"deg) scale(1.12)",opacity:0}],{duration:1550+i*180,easing:"cubic-bezier(.16,.7,.2,1)"});a.onfinish=()=>ring.remove();}catch(_){}});
  const core=doc.createElement("b");core.textContent="☠";Object.assign(core.style,{position:"absolute",inset:"0",display:"grid",placeItems:"center",font:"900 clamp(76px,20vw,132px)/1 Georgia,serif",color:"#ffe0a2",textShadow:"0 0 18px #ff9a57,0 0 54px #e63d32"});seal.appendChild(core);
  try{seal.animate([{transform:"scale(.24) rotate(-24deg)",opacity:0},{transform:"scale(1.08) rotate(8deg)",opacity:1,offset:.48},{transform:"scale(1) rotate(0deg)",opacity:1,offset:.72},{transform:"scale(1.24) rotate(16deg)",opacity:0}],{duration:1650,easing:"cubic-bezier(.16,.8,.2,1)"});core.animate([{transform:"scale(.4)",opacity:0},{transform:"scale(1.12)",opacity:1,offset:.42},{transform:"scale(1)",opacity:1,offset:.72},{transform:"scale(1.5)",opacity:0}],{duration:1500,easing:"ease-out"});}catch(_){}
  l.appendChild(scene);
  try{const a=scene.animate([{opacity:0},{opacity:1,offset:.16},{opacity:1,offset:.76},{opacity:0}],{duration:1850,easing:"ease-out"});a.onfinish=()=>scene.remove();}catch(_){scene.remove();}
  setTimeout(()=>scene.remove(),2100);
  banner("☠ "+String(name).toUpperCase(),"boss",1750);
 }
 // Where a projectile starts (just outside the caster) and stops (just before the target).
 function route(a,b,startInset,endInset){const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;const s={x:a.x+ux*startInset,y:a.y+uy*startInset},e={x:b.x-ux*endInset,y:b.y-uy*endInset};return{s,ux,uy,ang:Math.atan2(uy,ux)*180/Math.PI,tx:e.x-s.x,ty:e.y-s.y,len:Math.max(1,Math.hypot(e.x-s.x,e.y-s.y))};}
 const FLIGHT={water:310,earth:240,arrow:320,dark:380,arcane:380,light:260,fire:340,ice:320,poison:360,lightning:200};
 const ORB={water:PALETTE.water,earth:PALETTE.earth,dark:["#c49bff","#6a2bd6"],arcane:["#d7c4ff","#5b6bff"],fire:["#ffe08a","#ff5a1c"],ice:["#e6f7ff","#3fb6ff"],poison:["#c9ffd6","#2bdb75"]};
 // Ranged attack: the visual leaves the caster and reaches the target. Returns flight time in ms.
 function strike(fromRect,toRect,style,fast){
  if(reduced()||!fromRect||!toRect||!FLIGHT[style])return 0;
  const s=speed(fast),a=center(fromRect),b=center(toRect),dur=Math.round(FLIGHT[style]*s);
  if(style==="light"){spawn("fx-beam",b.x,b.y/2,16,Math.max(40,b.y),[{transform:"scaleY(0)",opacity:1},{transform:"scaleY(1)",opacity:1,offset:.45},{transform:"scaleY(1)",opacity:0}],dur+160);return dur;}
  if(style==="lightning"){const r=route(a,b,30,20),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;spawn("fx-bolt",mx,my,r.len,4,[{opacity:1},{opacity:.15,offset:.3},{opacity:1,offset:.5},{opacity:.3,offset:.7},{opacity:0}],Math.round(220*s),{transform:`rotate(${r.ang}deg)`});return Math.round(120*s);}
  const r=route(a,b,30,22);
  spawn("fx-flash",r.s.x,r.s.y,26,26,[{transform:"scale(.3)",opacity:.9},{transform:"scale(1.3)",opacity:0}],Math.round(170*s),{background:(ORB[style]||PALETTE.physical)[0]});
  if(style==="arrow"){spawn("fx-arrow",r.s.x,r.s.y,56,5,[{transform:`translate(0,0) rotate(${r.ang}deg)`,opacity:1},{transform:`translate(${r.tx}px,${r.ty}px) rotate(${r.ang}deg)`,opacity:1}],dur);return dur;}
  const col=ORB[style]||PALETTE.physical;
  for(let i=0;i<3;i++){delayFx(()=>{spawn("fx-orb",r.s.x,r.s.y,(24-i*5)*(style==="fire"?1.2:1),(24-i*5)*(style==="fire"?1.2:1),[{transform:"translate(0,0) scale(.8)",opacity:.25},{transform:`translate(${r.tx}px,${r.ty}px) scale(1)`,opacity:.25,offset:.85},{transform:`translate(${r.tx}px,${r.ty}px) scale(1.4)`,opacity:0}],dur,{background:`radial-gradient(circle,#fff 0%,${col[0]} 30%,${col[1]} 60%,transparent 72%)`,filter:"blur(1px)"});},i*40*s);}
  spawn("fx-orb",r.s.x,r.s.y,30,30,[{transform:"translate(0,0) scale(.7)",opacity:1},{transform:`translate(${r.tx}px,${r.ty}px) scale(1)`,opacity:1,offset:.85},{transform:`translate(${r.tx}px,${r.ty}px) scale(1.5)`,opacity:0}],dur,{background:`radial-gradient(circle,#fff 0%,${col[0]} 35%,${col[1]} 65%,transparent 75%)`,boxShadow:"0 0 22px "+col[1]});
  return dur;
 }
 // Splashes for hits that are not a projectile: bleed, arrow stick, poison, fire and dark damage over time.
 function splash(kind,p,fast){
  if(reduced()||!p)return;const s=speed(fast);
  if(kind==="bleed"){burst(p,{c:["#ff3347","#8e0f22"],gravity:46},12,50,Math.round(620*s),7);spawn("fx-splat",p.x,p.y,74,48,[{transform:"scale(.2)",opacity:.95},{transform:"scale(1.1)",opacity:.6,offset:.35},{transform:"scale(1.3)",opacity:0}],Math.round(700*s),{background:"radial-gradient(ellipse,#b0182d 0%,#6a0a18 45%,transparent 72%)"});}
  else if(kind==="arrow"){burst(p,{c:["#fff","#d9c08a"]},6,28,Math.round(260*s),5);}
  else if(kind==="poison"){burst(p,{c:["#7dff9b","#2bdb75"],gravity:-18},10,40,Math.round(700*s),12);}
  else if(kind==="fire"){burst(p,{c:["#ffcf5a","#ff7a1c"],gravity:-20},8,40,Math.round(520*s),8);}
  else if(kind==="dark"){burst(p,{c:["#c49bff","#6a2bd6"],gravity:-26},8,36,Math.round(700*s),11);}
 }
 // One hit: the attack visual (if any), then the impact on the target.
 function hitFx(toRect,fromRect,o,critical,fast){
  if(o?.contact>0)return delayFx(()=>hitFx(toRect,fromRect,{...o,contact:0},critical,fast),o.contact);
  if(reduced()||!toRect)return;
  const type=(o&&o.type)||"physical",style=(o&&o.style)||"",weaponStyle=["assassin","bishop","dragonkin","destroyer","duelist","elemental","shaman"].includes(style)?style:"",p=center(toRect);
  if(style.indexOf("dot-")===0){splash(style.slice(4),p,fast);return;}
  if(style==="bleed"){impact(toRect,"bleed",critical,fast);splash("bleed",p,fast);return;}
  if(style==="arrow"){const f=strike(fromRect,toRect,"arrow",fast);if(f)delayFx(()=>splash("arrow",p,fast),f);else splash("arrow",p,fast);return;}
  const flight=style?strike(fromRect,toRect,style,fast):0;
  if(flight)delayFx(()=>impact(toRect,type,critical,fast,weaponStyle),flight);else impact(toRect,type,critical,fast,weaponStyle);
 }

 function actorArt(actor){if(!actor)return null;return actor.querySelector?.(".new-enemy-img")||actor.querySelector?.(".new-hero-stage-img")||(actor.classList?.contains("new-hero-stage-img")?actor:null);}
 // Values are conservative grounded fallback poses; authored rigs continue receiving the
 // original className. No gameplay or random numbers are used in animation selection.
 const BRANCH_MOTIONS=Object.freeze({
  "assassin.bleed":[-5,-7,14,9,7,-4,500],"assassin.poison":[-3,-2,18,3,3,0,410],"assassin.execution":[-8,-10,15,12,4,0,630],
  "bishop.exorcism":[-3,-3,9,5,0,1,580],"bishop.healing":[0,-4,1,-1,0,2,660],"bishop.buffs":[-2,-5,3,3,0,-1,640],
  "dragonkin.fire_dragon":[-4,-6,16,8,7,-3,560],"dragonkin.ice_dragon":[-7,-3,11,5,2,0,680],"dragonkin.black_dragon":[-5,-8,13,6,2,-2,620],
  "destroyer.fists":[-4,-3,19,4,7,-3,440],"destroyer.greatsword":[-7,-12,14,11,5,4,690],"destroyer.wand_shield":[-2,-2,8,3,2,0,570],
  "elemental.darkness":[-2,-7,4,5,0,2,650],"elemental.water":[-3,-4,5,6,2,-5,620],"elemental.earth":[-4,-4,7,8,0,1,730],
  "duelist.dual_swords":[-5,-7,13,8,8,-6,480],"duelist.sword_shield":[-3,-3,9,5,3,0,550],"duelist.rapier":[-2,-2,19,2,3,0,430],
  "shaman.spirits":[-2,-4,3,5,1,-2,660],"shaman.dark_gods":[-4,-7,7,7,1,3,710],"shaman.nature":[-5,-8,12,8,6,-5,590]
 });
 const ENEMY_MORPHOLOGY=Object.freeze({
  "shadow-goblin":"saboteur","cursed-knight":"melee","ash-wolf":"beast","rune-golem":"tank","grave-archer":"ranged","plague-witch":"caster","ash-imp":"beast","swamp-reaper":"melee","bone-warden":"tank","crimson-executioner":"melee","void-hunter":"saboteur","spider-matron":"beast","blind-monk":"melee","stone-minotaur":"tank","cursed-alchemist":"poison","forest-horror":"beast","phantom-duelist":"saboteur","abyss-knight":"melee","soul-harvester":"caster","root-colossus":"tank",
  "warden":"tank","ash-patriarch":"caster","bone-colossus":"tank","ice-abbot":"caster","mirror-executioner":"melee","root-titan":"tank","soul-devourer":"caster","void-hunter-boss":"saboteur","crimson-regent":"melee","heart-of-tower":"caster","abyssal-wyrm":"beast","executioner-knight":"melee","frostbound-sentinel":"tank","plague-hierophant":"caster"
 });
 function enemyMotion(actor,role,type,identity){
  const id=String(identity||actor?.dataset?.enemyId||"").toLowerCase().replace(/_/g,"-"),raw=String(role||actor?.dataset?.enemyRole||"").toLowerCase();
  return ENEMY_MORPHOLOGY[id]||(["tank","ranged","healer","poison","saboteur","caster"].includes(raw)?raw: type==="boss"?"boss":"melee");
 }
 function classAttack(actor,classId,branch,eventId,elapsed,technique="normal",impactId,impactHoldMs){
  if(!actor)return;
  const id=String(classId||"").toLowerCase(),key=["assassin","bishop","dragonkin","destroyer","duelist","elemental","shaman"].find(k=>id.includes(k));
  if(!key)return;const art=actorArt(actor)||(actor.classList?.contains("new-hero-side")?doc.querySelector("#tbRpg .new-hero-stage-img"):null);
  if(!art)return;
  art.dataset.tbTechnique=technique;
  const motion=BRANCH_MOTIONS[key+"."+branch];
  delete art.dataset.tbBranchMotion;
  if(motion){const [wx,wr,cx,cr,fx,fr,duration]=motion;art.dataset.tbBranchMotion=key+"."+branch;
   art.style.setProperty("--tb-wind",`translateX(${wx}px) rotate(${wr}deg)`);art.style.setProperty("--tb-contact",`translateX(${cx}px) rotate(${cr}deg)`);art.style.setProperty("--tb-follow",`translateX(${fx}px) rotate(${fr}deg)`);art.style.setProperty("--tb-motion-duration",duration+"ms");}
  classPlay(art,"tb-attack-"+key,760,{pose:true,eventId,branch,elapsed,impactId,impactHoldMs});
 }
 function enemyAttack(actor,role,type,identity,eventId,elapsed,bossAction,enemyAction){
  const art=actorArt(actor);if(!art)return;
  const key=enemyMotion(actor,role,type,identity);art.dataset.tbEnemyMotion=key;
  classPlay(art,"tb-enemy-attack-"+key,900,{pose:true,eventId,identity,morphology:key,elapsed,enemyAction,...(type==="boss"?{bossAction}: {})});
 }
 function enemyHit(actor,role,type,identity,eventId,critical,elapsed,reaction,contact=0,impactId){
  const art=actorArt(actor);if(!art)return;const key=enemyMotion(actor,role,type,identity);
  art.dataset.tbReaction=reaction==="block"?"block":critical?"critical":reaction==="poison"?"poison":reaction==="bleed"?"bleed":"normal";
  art.style.setProperty("--tb-hit-distance",(key==="tank"?3:critical?12:7)+"px");art.style.setProperty("--tb-hit-angle",(key==="tank"?1:key==="beast"?5:3)+"deg");
  classPlay(art,"tb-enemy-hit-react",400+contact,{pose:true,eventId,identity,morphology:key,elapsed,contact,impactId});
 }
 // A removed enemy cannot animate its old DOM node. Keep only the original image
 // and measured rect, never an interactive actor/HUD clone. At most four ghosts.
 function clearDefeatGhosts(){layer?.querySelectorAll(".tb-defeat-ghost").forEach(n=>n.remove());}
 function defeatGhost(actor,role,type,identity,eventId){
  if(fxBlocked())return;const art=actorArt(actor);if(!art||!art.naturalWidth)return;const r=art.getBoundingClientRect();if(!r.width||!r.height)return;
  const key=enemyMotion(actor,role,type,identity),k=type==="boss"?"boss":key==="tank"?"heavy":key==="beast"?"beast":key==="caster"||key==="healer"?"caster":"swift";
  const l=ensure(),ghost=doc.createElement("img");ghost.className="tb-defeat-ghost tb-death-"+k;ghost.src=art.currentSrc||art.src;ghost.alt="";ghost.dataset.tbAnimationEvent=String(eventId);Object.assign(ghost.style,{left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px"});
  const old=l.querySelectorAll(".tb-defeat-ghost");if(old.length>=4)old[0].remove();l.appendChild(ghost);ghost.addEventListener("animationend",()=>ghost.remove(),{once:true});setTimeout(()=>ghost.remove(),1150);
 }
 function heroHit(actor,eventId,elapsed,technique="normal",impactId){const art=actorArt(actor)||(actor?.classList?.contains("new-hero-side")?doc.querySelector("#tbRpg .new-hero-stage-img"):null);if(art)art.dataset.tbTechnique=technique;classPlay(art,"tb-hero-hit-react",technique==="heavy"?620:460,{pose:true,eventId,elapsed,impactId});}
 function bossDeathBurst(rect){if(reduced()||!rect)return;const p=center(rect);burst(p,{c:["#fff0bd","#ffb65c","#ff5367","#8f263b"],gravity:-16},34,Math.min(115,root.innerWidth*.26),1050,8);spawn("fx-ring",p.x,p.y,76,76,[{transform:"scale(.25) rotate(-18deg)",opacity:1},{transform:"scale(3.8) rotate(75deg)",opacity:0}],850,{border:"3px solid #ff7180",boxShadow:"0 0 36px #ff4d67"});spawn("fx-ring",p.x,p.y,46,46,[{transform:"scale(.4)",opacity:.9},{transform:"scale(2.7)",opacity:0}],620,{border:"2px solid #ffe4a0",boxShadow:"0 0 28px #ffca78"});}
 function death(actor){const art=actorArt(actor);const boss=!!(actor?.classList?.contains("tb-boss-enemy")||actor?.closest?.(".tb-boss-enemy"));if(boss&&art){classPlay(art,"tb-boss-actor-death",1120);bossDeathBurst(art.getBoundingClientRect());return;}if(!art)return;const hint=[actor?.dataset?.role,actor?.dataset?.enemyType,actor?.dataset?.type,actor?.className].join(" ").toLowerCase(),kind=/tank|heavy|brute|guardian/.test(hint)?"heavy":/assassin|rogue|saboteur|swift/.test(hint)?"swift":/mage|caster|shaman|witch|priest/.test(hint)?"caster":/beast|wolf|hound|boar|creature/.test(hint)?"beast":"";art.classList.remove("tb-death-heavy","tb-death-swift","tb-death-caster","tb-death-beast");if(kind)art.classList.add("tb-death-"+kind);classPlay(art,"tb-actor-death",kind==="swift"?560:kind==="caster"?920:kind==="heavy"?840:760);if(kind){const rect=art.getBoundingClientRect(),p=center(rect),colors=kind==="caster"?["#d8b7ff","#8d5cff"]:kind==="heavy"?["#ffcf85","#a76b35"]:kind==="beast"?["#ff9b70","#8d3434"]:["#e8e4d8","#8e9ba8"];burst(p,{c:colors,gravity:kind==="caster"?-30:18},kind==="heavy"?18:12,kind==="swift"?46:kind==="caster"?58:38,kind==="swift"?520:760,kind==="heavy"?8:6);}}
 function heroVictory(){classPlay(doc.querySelector(".tb-victory-overlay .tb-victory-hero-art")||doc.querySelector("#tbRpg .new-hero-stage-img"),"tb-hero-victory-pose",1300,{pose:true});}
 function victory(){
  if(fxBlocked())return;heroVictory();
  const p={x:root.innerWidth/2,y:root.innerHeight*.34};
  burst(p,{c:["#fff0b0","#e8c879","#fff","#ffb65c"],gravity:-22},28,Math.min(150,root.innerWidth*.32),1050,7);
  spawn("fx-ring",p.x,p.y,72,72,[{transform:"scale(.35) rotate(-25deg)",opacity:0},{transform:"scale(1.15) rotate(25deg)",opacity:1,offset:.35},{transform:"scale(2.2) rotate(65deg)",opacity:0}],850,{border:"2px solid #f6d88e",boxShadow:"0 0 30px #f6d88e"});
 }
 // Inject idle/attack keyframes as soon as the document body is ready, not only after
 // the first projectile or floating effect. This makes hero/enemy idle motion visible
 // immediately when the arena opens.
 if(doc.readyState==="loading")doc.addEventListener("DOMContentLoaded",ensure,{once:true});else ensure();
 root.matchMedia?.("(prefers-reduced-motion: reduce)")?.addEventListener?.("change",()=>{if(reduced())clearDefeatGhosts();});
 root.TowerboundAnim=Object.freeze({classAttack,enemyAttack,enemyHit,enemyMotion,defeatGhost,clearDefeatGhosts,heroHit,death,bossDeathBurst,heroVictory,victory,hitFx,bossIntro,banner,bossPhase,deathBurst,projectile,impact,blockFx,healFx,lunge,flinch,critPunch,hitStop,reduced,clearFx,PALETTE});
})(typeof window!=="undefined"?window:globalThis);
