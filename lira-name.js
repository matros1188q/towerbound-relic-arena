(()=>{'use strict';
if(window.TowerboundLiraName)return;
const NAME='МИРЕЛЬ',PER=50,FREE=3;
const heroId=()=>window.TowerboundReworkUI?.liraNameHero?.();
function norm(v){v=v||{};return{n:Math.max(0,Math.min(6,Math.floor(Number(v.n)||0))),gold:!!v.gold,paid:Math.max(0,Number(v.paid)||0)}}
function read(){return norm(window.TowerboundReworkUI?.liraNameGet?.())}
function write(v){return !!heroId()&&window.TowerboundReworkUI.liraNameSet(norm(v))}
function progress(){let p={level:1,highest:0,tower:0};try{const r=window.TowerboundReworkUI?.progress?.();if(r)p={...p,...r}}catch(e){}try{p.tower=Number(window.TowerboundEndgame?.getTowerRecord?.())||0}catch(e){}return p}
function goals(){const p=progress();return[{t:'Пройти 250 этажей',v:Math.min(250,p.highest),m:250},{t:'Достичь 70 уровня',v:Math.min(70,p.level),m:70},{t:'Бесконечная башня: 100 этаж',v:Math.min(100,p.tower),m:100}]}
function allGoals(){return goals().every(g=>g.v>=g.m)}
function state(){const s=read();return{n:s.n,letters:NAME.slice(0,s.n),done:s.n>=6,gold:s.gold&&s.n>=6,gated:s.n>=FREE&&!allGoals()}}
function conceal(value){const text=String(value??"");if(state().done)return text;return text.replace(/мирел[ьяиюем]+|mirel(?:le)?/giu,"…");}
function grant(){const s=read();if(s.n>=6)return null;if(s.n>=FREE&&!allGoals())return{gated:true};const letter=NAME[s.n];s.n+=1;s.paid=s.n*PER;if(!write(s))return null;try{window.TowerboundReworkUI?.grantDiamonds?.(PER)}catch(e){}refresh();return{letter,diamonds:PER,done:s.n>=6}}
function applyGold(){document.documentElement.classList.toggle('tb-gold-nick',state().gold)}
let shown=state().n,owner=heroId();
function panel(){const s=state(),fresh=owner===heroId()&&s.n>shown;owner=heroId();if(s.n!==shown)shown=s.n;const cells=NAME.split('').map((ch,i)=>'<i class="'+(i<s.n?'on':'')+(fresh&&i===s.n-1?' new':'')+'">'+(i<s.n?ch:'?')+'</i>').join('');
const need=s.n>=FREE&&!s.done?'<ul class="tb-name-goals">'+goals().map(g=>'<li class="'+(g.v>=g.m?'ok':'')+'"><span>'+g.t+'</span><b>'+g.v+' / '+g.m+'</b></li>').join('')+'</ul>':'';
const msg=s.done?'Имя собрано: <b>'+NAME+'</b>. Её настоящее имя — только для тебя.':'Лира не называет имя прямо. Разговаривай с ней — по одной букве за разговор, +'+PER+' ◆ за каждую.'+(s.n>=FREE?' Последние буквы откроются, когда выполнены все три условия:':'');
const gold=s.done?'<button type="button" class="tb-name-gold" data-liraname="gold">'+(s.gold?'Золотой ник: включён':'Включить золотой светящийся ник')+'</button>':'';
return '<section class="tb-name-panel" data-liraname-panel><small>НАСТОЯЩЕЕ ИМЯ ЛИРЫ</small><div class="tb-name-letters">'+cells+'</div><p>'+msg+'</p>'+need+gold+'</section>'}
function refresh(){applyGold();document.querySelectorAll('[data-liraname-panel]').forEach(n=>{const t=document.createElement('div');t.innerHTML=panel();n.replaceWith(t.firstChild)})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-liraname="gold"]');if(!b)return;e.preventDefault();e.stopPropagation();const s=read();if(s.n<6)return;s.gold=!s.gold;write(s);refresh()},true);
window.TowerboundLiraName={NAME,state,grant,panel,refresh,goals,conceal};
applyGold();setInterval(applyGold,500);
})();
