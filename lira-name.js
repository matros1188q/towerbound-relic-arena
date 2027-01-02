(()=>{'use strict';
if(window.TowerboundLiraName)return;
const NAME='МИРЕЛЬ',PER=50,FREE=3;
const heroId=()=>window.TowerboundReworkUI?.liraNameHero?.();
function validClaimKey(key){return typeof key==='string'&&/^[a-z0-9_:-]{1,160}$/i.test(key)&&!['__proto__','prototype','constructor'].includes(key)}
function norm(v){v=v||{};const n=Math.max(0,Math.min(6,Math.floor(Number(v.n)||0))),used=new Set(),claims=Object.fromEntries(Object.entries(v.claims&&typeof v.claims==='object'?v.claims:{}).filter(([key,index])=>validClaimKey(key)&&Number.isInteger(index)&&index>=1&&index<=n&&!used.has(index)&&(used.add(index),true)).slice(0,6));return{n,gold:!!v.gold,paid:Math.max(0,Number(v.paid)||0),claims}}
function read(){return norm(window.TowerboundReworkUI?.liraNameGet?.())}
function write(v){return !!heroId()&&window.TowerboundReworkUI.liraNameSet(norm(v))}
function progress(){let p={level:1,highest:0,tower:0};try{const r=window.TowerboundReworkUI?.progress?.();if(r)p={...p,...r}}catch(e){}try{p.tower=Number(window.TowerboundEndgame?.getTowerRecord?.())||0}catch(e){}return p}
function goals(){const p=progress();return[{t:'Пройти 250 этажей',v:Math.min(250,p.highest),m:250},{t:'Достичь 70-го уровня',v:Math.min(70,p.level),m:70},{t:'Дойти до 100-го этажа Бесконечной башни',v:Math.min(100,p.tower),m:100}]}
function allGoals(){return goals().every(g=>g.v>=g.m)}
function state(){const s=read();return{n:s.n,letters:NAME.slice(0,s.n),done:s.n>=6,gold:s.gold&&s.n>=6,gated:s.n>=FREE&&!allGoals()}}
function conceal(value){const text=String(value??"");if(state().done)return text;return text.replace(/мирел[ьяиюем]+|mirel(?:le)?/giu,"…");}
function grant(choiceKey){const s=read(),key=validClaimKey(choiceKey)?choiceKey:null;if(key&&Object.hasOwn(s.claims,key))return{letter:NAME[s.claims[key]-1],diamonds:0,done:s.n>=6,already:true};if(s.n>=6)return null;if(s.n>=FREE&&!allGoals())return{gated:true};const letter=NAME[s.n];s.n+=1;s.paid=s.n*PER;if(key)s.claims[key]=s.n;if(!write(s))return null;refresh();return{letter,diamonds:PER,done:s.n>=6}}
function applyGold(){document.documentElement.classList.toggle('tb-gold-nick',state().gold)}
let shown=state().n,owner=heroId();
function panel(){const s=state(),fresh=owner===heroId()&&s.n>shown,locale=window.TowerboundLocale,en=locale?.getLanguage?.()==='en',t=(ru,eng)=>en?eng:ru;owner=heroId();if(s.n!==shown)shown=s.n;const cells=NAME.split('').map((ch,i)=>'<i class="'+(i<s.n?'on':'')+(fresh&&i===s.n-1?' new':'')+'">'+(i<s.n?ch:'?')+'</i>').join('');
const need=s.n>=FREE&&!s.done?'<ul class="tb-name-goals">'+goals().map(g=>'<li class="'+(g.v>=g.m?'ok':'')+'"><span>'+(locale?.text?.(g.t)??g.t)+'</span><b>'+g.v+' / '+g.m+'</b></li>').join('')+'</ul>':'';
const msg=s.done?t('Имя собрано: <b>'+NAME+'</b>. Её настоящее имя — только для тебя.','Name assembled: <b>'+NAME+'</b>. Her true name is for you alone.'):t('Лира открывает по одной букве своего имени за разговор. За каждую букву +'+PER+' ◆.','Lira reveals one letter of her name per conversation. Each letter grants +'+PER+' ◆.')+(s.n>=FREE?t(' Чтобы узнать последние три буквы, выполни все три условия.',' To learn the last three letters, complete all three requirements.'):'');
const gold=s.done?'<button type="button" class="tb-name-gold" data-liraname="gold">'+(s.gold?t('Золотой ник: включён','Golden nickname: enabled'):t('Включить золотой светящийся ник','Enable golden glowing nickname'))+'</button>':'';
return '<section class="tb-name-panel" data-liraname-panel><small>'+t('НАСТОЯЩЕЕ ИМЯ ЛИРЫ','LIRA’S TRUE NAME')+'</small><div class="tb-name-letters">'+cells+'</div><p>'+msg+'</p>'+need+gold+'</section>'}
function refresh(){applyGold();document.querySelectorAll('[data-liraname-panel]').forEach(n=>{const t=document.createElement('div');t.innerHTML=panel();n.replaceWith(t.firstChild)})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-liraname="gold"]');if(!b)return;e.preventDefault();e.stopPropagation();const s=read();if(s.n<6)return;s.gold=!s.gold;write(s);refresh()},true);
window.TowerboundLiraName={NAME,state,grant,panel,refresh,goals,conceal};
applyGold();setInterval(applyGold,500);
})();
